import { getPrisma } from '../prisma.js';
import { parseInstagramWebhookPayload } from '../instagram/webhook.js';
import { evaluateAutomationDecision } from '../automation/engine.js';
import { sendInstagramMessage } from '../instagram/messaging.js';
import { recordActivityLog } from './activityLog.js';

const WEBHOOK_RETENTION_DAYS = 7;

/**
 * Processes an already signature-verified Instagram webhook payload idempotently.
 */
export async function processInstagramWebhook(payload) {
  const prisma = getPrisma();
  const events = parseInstagramWebhookPayload(payload);
  const results = [];

  for (const ev of events) {
    const now = new Date();
    const webhookExpiresAt = new Date(now.getTime() + WEBHOOK_RETENTION_DAYS * 24 * 60 * 60 * 1000);

    // Find matching receiving Instagram account by entry ID or recipient ID
    const candidateIds = [...new Set([ev.accountIdHint, ev.recipientId].filter(Boolean))];
    const account =
      candidateIds.length > 0
        ? await prisma.instagramAccount.findFirst({
            where: { instagramUserId: { in: candidateIds } },
            include: { botSetting: true }
          })
        : null;

    // Strict idempotency via unique eventKey
    let eventRecord;
    try {
      eventRecord = await prisma.webhookEvent.create({
        data: {
          instagramAccountId: account?.id || null,
          eventKey: ev.eventKey,
          eventType: ev.eventType,
          processingStatus: 'RECEIVED',
          payloadSummary: {
            accountIdHint: ev.accountIdHint,
            senderId: ev.senderId || null,
            messageType: ev.messageType || null,
            timestampMs: ev.timestampMs
          },
          expiresAt: webhookExpiresAt
        }
      });
    } catch (err) {
      // Unique constraint violation -> duplicate webhook event, skip safely
      if (err?.code === 'P2002') {
        results.push({ eventKey: ev.eventKey, status: 'DUPLICATE_SKIPPED' });
        continue;
      }
      throw err;
    }

    try {
      if (!account) {
        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: {
            processingStatus: 'IGNORED',
            errorMessage: 'Akun Instagram tidak terdaftar di sistem.',
            processedAt: new Date()
          }
        });
        results.push({ eventKey: ev.eventKey, status: 'IGNORED_UNKNOWN_ACCOUNT' });
        continue;
      }

      const logRetentionDays = account.botSetting?.logRetentionDays || 14;

      if (
        ev.eventType === 'MESSAGE_ECHO' ||
        ev.eventType === 'UNSUPPORTED' ||
        (ev.eventType === 'INCOMING_MESSAGE' && ev.senderId === account.instagramUserId)
      ) {
        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: { processingStatus: 'IGNORED', processedAt: new Date() }
        });
        results.push({ eventKey: ev.eventKey, status: 'IGNORED' });
        continue;
      }

      if (ev.eventType === 'MESSAGE_DELIVERY' && Array.isArray(ev.mids) && ev.mids.length > 0) {
        await prisma.message.updateMany({
          where: { instagramMessageId: { in: ev.mids } },
          data: { deliveryStatus: 'DELIVERED' }
        });
        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: { processingStatus: 'PROCESSED', processedAt: new Date() }
        });
        results.push({ eventKey: ev.eventKey, status: 'PROCESSED_DELIVERY' });
        continue;
      }

      if (ev.eventType === 'MESSAGE_READ') {
        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: { processingStatus: 'PROCESSED', processedAt: new Date() }
        });
        results.push({ eventKey: ev.eventKey, status: 'PROCESSED_READ' });
        continue;
      }

      if (ev.eventType === 'INCOMING_MESSAGE') {
        const retentionDays = Math.max(1, account.botSetting?.retentionDays || 30);
        const expiresAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);
        const participantId = ev.senderId;

        if (!participantId) {
          throw new Error('Sender ID tidak tersedia pada event pesan masuk.');
        }

        const preview =
          ev.messageType === 'TEXT'
            ? (ev.messageText || '').slice(0, 200)
            : `[${ev.messageType}] ${ev.messageText || 'Lampiran media'}`.slice(0, 200);

        const existingConvBefore = await prisma.conversation.findUnique({
          where: {
            instagramAccountId_participantId: {
              instagramAccountId: account.id,
              participantId
            }
          },
          select: {
            id: true,
            _count: { select: { messages: true } }
          }
        });
        const isFirstDm = !existingConvBefore || existingConvBefore._count.messages === 0;

        const conversation = await prisma.conversation.upsert({
          where: {
            instagramAccountId_participantId: {
              instagramAccountId: account.id,
              participantId
            }
          },
          update: {
            lastMessageAt: now,
            lastUserMessageAt: now,
            lastMessagePreview: preview,
            unreadCount: { increment: 1 },
            expiresAt
          },
          create: {
            instagramAccountId: account.id,
            participantId,
            lastMessageAt: now,
            lastUserMessageAt: now,
            lastMessagePreview: preview,
            unreadCount: 1,
            handoverStatus: 'BOT',
            expiresAt
          }
        });

        await prisma.message.upsert({
          where: { instagramMessageId: ev.instagramMessageId },
          update: {},
          create: {
            conversationId: conversation.id,
            instagramMessageId: ev.instagramMessageId,
            senderId: participantId,
            direction: 'INCOMING',
            messageType: ev.messageType,
            messageText: ev.messageText || null,
            mediaReference: ev.mediaReference || null,
            deliveryStatus: 'RECEIVED',
            deleteAfter: expiresAt
          }
        });

        await recordActivityLog({
          instagramAccountId: account.id,
          activityType: 'INCOMING_MESSAGE',
          description: `Pesan masuk (${ev.messageType}) dari pengirim ${participantId}.`,
          metadata: { conversationId: conversation.id, messageType: ev.messageType },
          retentionDays: logRetentionDays
        });

        // Evaluate automation engine
        const rules = await prisma.autoReplyRule.findMany({
          where: { instagramAccountId: account.id, isActive: true },
          include: { conditions: true },
          orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }]
        });

        const decision = evaluateAutomationDecision({
          messageText: ev.messageText,
          messageType: ev.messageType,
          channel: 'DM',
          rules,
          settings: account.botSetting,
          account,
          conversation,
          isFirstDm,
          now
        });

        if (decision.action !== 'SKIP' && (decision.replyText || decision.replyMediaUrl)) {
          if (decision.replyText) {
            await sendInstagramMessage({
              account,
              conversation,
              messageType: 'TEXT',
              messageText: decision.replyText,
              idempotencyKey: `auto:text:${ev.eventKey}`,
              retentionDays
            });
          }

          if (decision.replyMediaType && decision.replyMediaType !== 'NONE' && decision.replyMediaUrl) {
            await sendInstagramMessage({
              account,
              conversation,
              messageType: decision.replyMediaType,
              mediaUrl: decision.replyMediaUrl,
              idempotencyKey: `auto:media:${ev.eventKey}`,
              retentionDays
            });
          }

          if (decision.rule?.id) {
            await prisma.autoReplyRule.update({
              where: { id: decision.rule.id },
              data: { hitCount: { increment: 1 } }
            });
          }

          await recordActivityLog({
            instagramAccountId: account.id,
            activityType: decision.action,
            description: decision.rule
              ? `Rule "${decision.rule.name}" membalas pesan dari ${participantId}.`
              : `Balasan otomatis (${decision.reason}) dikirim ke ${participantId}.`,
            metadata: {
              conversationId: conversation.id,
              ruleId: decision.rule?.id || null,
              matchedKeyword: decision.matchedKeyword,
              reason: decision.reason
            },
            retentionDays: logRetentionDays
          });
        } else {
          await recordActivityLog({
            instagramAccountId: account.id,
            activityType: 'AUTOMATION_SKIPPED',
            description: `Otomasi dilewati (${decision.reason}) untuk pengirim ${participantId}.`,
            metadata: { conversationId: conversation.id, reason: decision.reason },
            retentionDays: logRetentionDays
          });
        }

        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: { processingStatus: 'PROCESSED', processedAt: new Date() }
        });
        results.push({ eventKey: ev.eventKey, status: 'PROCESSED_MESSAGE', action: decision.action });
      }
    } catch (err) {
      const errMsg = err?.message || 'Gagal memproses event webhook';
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: {
          processingStatus: 'FAILED',
          errorMessage: errMsg,
          processedAt: new Date()
        }
      });
      await recordActivityLog({
        instagramAccountId: account?.id || null,
        activityType: 'WEBHOOK_PROCESSING_FAILED',
        description: `Gagal memproses webhook (${ev.eventType}): ${errMsg}`,
        metadata: { eventKey: ev.eventKey }
      });
      results.push({ eventKey: ev.eventKey, status: 'FAILED', error: errMsg });
    }
  }

  return results;
}

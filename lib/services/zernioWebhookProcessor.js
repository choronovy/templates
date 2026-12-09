import { getPrisma } from '../prisma.js';
import { parseZernioWebhookPayload } from '../zernio/webhook.js';
import { evaluateAutomationDecision } from '../automation/engine.js';
import { sendInstagramMessage } from '../instagram/messaging.js';
import { recordActivityLog } from './activityLog.js';

const WEBHOOK_RETENTION_DAYS = 7;

/**
 * Processes an already signature-verified Zernio webhook event idempotently.
 */
export async function processZernioWebhook(payload, headerEventId = '') {
  const prisma = getPrisma();
  const ev = parseZernioWebhookPayload(payload, headerEventId);
  if (!ev) return { status: 'EMPTY_PAYLOAD' };

  const now = new Date();
  const webhookExpiresAt = new Date(now.getTime() + WEBHOOK_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  const accountMatchers = [];
  if (ev.externalAccountId) {
    accountMatchers.push({ externalAccountId: ev.externalAccountId }, { instagramUserId: ev.externalAccountId });
  }
  if (ev.accountUsername) {
    accountMatchers.push({ provider: 'ZERNIO', username: ev.accountUsername });
  }

  const account = accountMatchers.length
    ? await prisma.instagramAccount.findFirst({
        where: { OR: accountMatchers },
        include: { botSetting: true }
      })
    : null;

  let eventRecord;
  try {
    eventRecord = await prisma.webhookEvent.create({
      data: {
        instagramAccountId: account?.id || null,
        eventKey: ev.eventKey,
        eventType: ev.eventType,
        processingStatus: 'RECEIVED',
        payloadSummary: {
          provider: 'ZERNIO',
          externalAccountId: ev.externalAccountId || null,
          senderId: ev.senderId || null,
          messageType: ev.messageType || null
        },
        expiresAt: webhookExpiresAt
      }
    });
  } catch (err) {
    if (err?.code === 'P2002') {
      return { eventKey: ev.eventKey, status: 'DUPLICATE_SKIPPED' };
    }
    throw err;
  }

  try {
    if (ev.eventType === 'ACCOUNT_DISCONNECTED') {
      if (account) {
        await prisma.instagramAccount.update({
          where: { id: account.id },
          data: {
            connectionStatus: 'DISCONNECTED',
            lastError: `Koneksi diputus (${ev.disconnectionType}).`
          }
        });
        await recordActivityLog({
          instagramAccountId: account.id,
          activityType: 'ACCOUNT_DISCONNECTED',
          description: `Zernio melaporkan akun @${account.username} terputus (${ev.disconnectionType}).`
        });
      }
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: { processingStatus: 'PROCESSED', processedAt: new Date() }
      });
      return { eventKey: ev.eventKey, status: 'PROCESSED_DISCONNECT' };
    }

    if (!account) {
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: {
          processingStatus: 'IGNORED',
          errorMessage: 'Akun Zernio Instagram belum terdaftar di workspace ini.',
          processedAt: new Date()
        }
      });
      return { eventKey: ev.eventKey, status: 'IGNORED_UNKNOWN_ACCOUNT' };
    }

    const logRetentionDays = account.botSetting?.logRetentionDays || 14;

    if (ev.eventType !== 'INCOMING_MESSAGE') {
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: { processingStatus: 'IGNORED', processedAt: new Date() }
      });
      return { eventKey: ev.eventKey, status: 'IGNORED' };
    }

    const cleanSenderUser = (ev.senderUsername || '').replace(/^@/, '').toLowerCase();
    const cleanAccUser = (account.username || '').replace(/^@/, '').toLowerCase();
    if (
      ev.senderId === account.instagramUserId ||
      (account.externalAccountId && ev.senderId === account.externalAccountId) ||
      (cleanSenderUser && cleanAccUser && cleanSenderUser === cleanAccUser)
    ) {
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: { processingStatus: 'IGNORED', processedAt: new Date() }
      });
      return { eventKey: ev.eventKey, status: 'IGNORED_SELF_ECHO' };
    }

    const trimmedIncomingText = (ev.messageText || '').trim();
    if (trimmedIncomingText || ev.mediaReference) {
      const recentEchoWindow = new Date(now.getTime() - 20_000);
      const convOr = [{ participantId: ev.senderId }];
      if (ev.conversationRef) {
        convOr.push({ conversationReference: ev.conversationRef });
      }
      const existingConv = await prisma.conversation.findFirst({
        where: {
          instagramAccountId: account.id,
          OR: convOr
        },
        select: { id: true }
      });
      if (existingConv) {
        const recentOutgoing = await prisma.message.findFirst({
          where: {
            conversationId: existingConv.id,
            direction: 'OUTGOING',
            createdAt: { gte: recentEchoWindow },
            ...(trimmedIncomingText
              ? { messageText: trimmedIncomingText }
              : { mediaReference: ev.mediaReference })
          },
          select: { id: true }
        });
        if (recentOutgoing) {
          await prisma.webhookEvent.update({
            where: { id: eventRecord.id },
            data: { processingStatus: 'IGNORED', processedAt: new Date() }
          });
          return { eventKey: ev.eventKey, status: 'IGNORED_OUTBOUND_ECHO' };
        }
      }
    }

    const retentionDays = Math.max(1, account.botSetting?.retentionDays || 30);
    const expiresAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);
    const participantId = ev.senderId;

    if (!participantId) {
      throw new Error('Sender ID tidak tersedia pada webhook Zernio.');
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
        participantUsername: ev.senderUsername || undefined,
        conversationReference: ev.conversationRef || undefined,
        lastMessageAt: now,
        lastUserMessageAt: now,
        lastMessagePreview: preview,
        unreadCount: { increment: 1 },
        expiresAt
      },
      create: {
        instagramAccountId: account.id,
        participantId,
        participantUsername: ev.senderUsername,
        conversationReference: ev.conversationRef || null,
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
      description: `Pesan masuk (${ev.messageType}) via Zernio dari ${ev.senderUsername || participantId}.`,
      metadata: { conversationId: conversation.id, messageType: ev.messageType },
      retentionDays: logRetentionDays
    });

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
          ? `Rule "${decision.rule.name}" membalas ${ev.senderUsername || participantId} via Zernio.`
          : `Balasan otomatis (${decision.reason}) dikirim ke ${ev.senderUsername || participantId}.`,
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
        description: `Otomasi dilewati (${decision.reason}) untuk ${ev.senderUsername || participantId}.`,
        metadata: { conversationId: conversation.id, reason: decision.reason },
        retentionDays: logRetentionDays
      });
    }

    await prisma.webhookEvent.update({
      where: { id: eventRecord.id },
      data: { processingStatus: 'PROCESSED', processedAt: new Date() }
    });

    return { eventKey: ev.eventKey, status: 'PROCESSED_MESSAGE', action: decision.action };
  } catch (err) {
    const errMsg = err?.message || 'Gagal memproses event webhook Zernio';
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
      description: `Gagal memproses webhook Zernio (${ev.eventType}): ${errMsg}`,
      metadata: { eventKey: ev.eventKey }
    });
    return { eventKey: ev.eventKey, status: 'FAILED', error: errMsg };
  }
}

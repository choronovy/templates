import { getPrisma } from '../prisma.js';
import { getZernioConfig, zernioRequest } from './client.js';

function classifyZernioMessage(msg) {
  const attachments = Array.isArray(msg?.attachments) ? msg.attachments : [];
  let messageType = 'TEXT';
  let mediaReference = null;

  if (attachments.length > 0) {
    const first = attachments[0];
    const attType = String(first?.type || first?.mimeType || '').toLowerCase();
    mediaReference = first?.url || first?.payload?.url || null;
    if (attType.includes('image')) messageType = 'IMAGE';
    else if (attType.includes('video')) messageType = 'VIDEO';
    else if (attType.includes('audio') || attType.includes('share') || attType.includes('story') || attType.includes('reel')) {
      messageType = 'REFERENCE';
    } else {
      messageType = 'UNSUPPORTED';
    }
  } else if (!msg?.text && !msg?.message) {
    messageType = 'UNSUPPORTED';
  }

  const text = typeof msg?.text === 'string' ? msg.text : typeof msg?.message === 'string' ? msg.message : '';
  return { messageType, mediaReference, text };
}

/**
 * Pulls recent Instagram DM conversations and messages from Zernio's official Inbox API
 * so the dashboard stays up-to-date even for messages received prior to webhook setup.
 */
export async function syncZernioInboxForUser(userId, { activeConversationId = '', limitConversations = 20 } = {}) {
  const cfg = getZernioConfig();
  if (!cfg.isConfigured) {
    return { skipped: true, reason: 'Zernio belum dikonfigurasi.', syncedConversations: 0, syncedMessages: 0 };
  }

  const prisma = getPrisma();
  const zernioAccounts = await prisma.instagramAccount.findMany({
    where: {
      userId,
      provider: 'ZERNIO',
      connectionStatus: 'CONNECTED'
    },
    include: { botSetting: true }
  });

  if (zernioAccounts.length === 0) {
    return { skipped: true, reason: 'Tidak ada akun Zernio aktif.', syncedConversations: 0, syncedMessages: 0 };
  }

  const byExternalId = new Map(zernioAccounts.filter((a) => a.externalAccountId).map((a) => [a.externalAccountId, a]));
  const byUsername = new Map(zernioAccounts.map((a) => [a.username.toLowerCase(), a]));

  const convRes = await zernioRequest('/inbox/conversations', {
    method: 'GET',
    query: {
      platform: 'instagram',
      limit: limitConversations
    }
  });

  const remoteConversations = Array.isArray(convRes?.data)
    ? convRes.data
    : Array.isArray(convRes?.conversations)
    ? convRes.conversations
    : Array.isArray(convRes)
    ? convRes
    : [];

  let syncedConversations = 0;
  let syncedMessages = 0;
  const targetMessageSync = [];

  for (const rc of remoteConversations) {
    const extAccId = String(rc.accountId || rc.account?.id || rc.account?._id || '');
    const accUser = String(rc.accountUsername || rc.account?.username || '').replace(/^@/, '').toLowerCase();
    const account = (extAccId && byExternalId.get(extAccId)) || (accUser && byUsername.get(accUser));
    if (!account) continue;

    const conversationRef = String(rc.id || rc._id || '');
    const participantObj = Array.isArray(rc.participants) ? rc.participants[0] : null;
    const participantId = String(
      rc.platformConversationId || rc.participantId || participantObj?.id || conversationRef || ''
    );
    if (!conversationRef || !participantId) continue;

    const participantUsername =
      rc.participantUsername || rc.participantName || participantObj?.username || participantObj?.name || null;
    const lastMessageAt = rc.lastMessageAt ? new Date(rc.lastMessageAt) : rc.updatedAt ? new Date(rc.updatedAt) : new Date();
    const retentionDays = Math.max(1, account.botSetting?.retentionDays || 30);
    const expiresAt = new Date(lastMessageAt.getTime() + retentionDays * 24 * 60 * 60 * 1000);
    const preview = String(rc.lastMessage || '').slice(0, 200) || null;

    const conv = await prisma.conversation.upsert({
      where: {
        instagramAccountId_participantId: {
          instagramAccountId: account.id,
          participantId
        }
      },
      update: {
        conversationReference: conversationRef,
        participantUsername: participantUsername ? String(participantUsername) : undefined,
        lastMessageAt,
        lastMessagePreview: preview || undefined,
        expiresAt
      },
      create: {
        instagramAccountId: account.id,
        participantId,
        participantUsername: participantUsername ? String(participantUsername) : null,
        conversationReference: conversationRef,
        lastMessageAt,
        lastUserMessageAt: lastMessageAt,
        lastMessagePreview: preview,
        unreadCount: 0,
        handoverStatus: 'BOT',
        expiresAt
      }
    });

    syncedConversations += 1;
    if (conv.id === activeConversationId || targetMessageSync.length < 6) {
      targetMessageSync.push({ conv, account, conversationRef, retentionDays });
    }
  }

  for (const item of targetMessageSync) {
    const extId = item.account.externalAccountId;
    if (!extId) continue;

    try {
      const msgRes = await zernioRequest(`/inbox/conversations/${encodeURIComponent(item.conversationRef)}/messages`, {
        method: 'GET',
        query: { accountId: extId, limit: 40 }
      });

      const remoteMessages = Array.isArray(msgRes?.data)
        ? msgRes.data
        : Array.isArray(msgRes?.messages)
        ? msgRes.messages
        : Array.isArray(msgRes)
        ? msgRes
        : [];

      let latestIncomingAt = null;
      const accUsernameLower = String(item.account.username || '').replace(/^@/, '').toLowerCase();

      for (const rm of remoteMessages) {
        const msgId = String(rm.platformMessageId || rm.id || rm._id || '');
        const altMsgId = String(rm.id || rm._id || '');
        if (!msgId) continue;

        const dirRaw = String(rm.direction || 'inbound').toLowerCase();
        const rmSenderId = String(rm.sender?.id || rm.senderId || '');
        const rmSenderUser = String(rm.sender?.username || rm.sender?.name || '').replace(/^@/, '').toLowerCase();
        const isSelfSender =
          (rmSenderId && (rmSenderId === item.account.instagramUserId || rmSenderId === item.account.externalAccountId)) ||
          (rmSenderUser && accUsernameLower && rmSenderUser === accUsernameLower) ||
          Boolean(rm.isEcho || rm.fromSelf || rm.isFromPage);

        const direction =
          isSelfSender || dirRaw === 'outbound' || dirRaw === 'outgoing' || dirRaw === 'sent'
            ? 'OUTGOING'
            : 'INCOMING';
        const sentAt = rm.sentAt ? new Date(rm.sentAt) : rm.createdAt ? new Date(rm.createdAt) : new Date();
        const deleteAfter = new Date(sentAt.getTime() + item.retentionDays * 24 * 60 * 60 * 1000);
        const { messageType, mediaReference, text } = classifyZernioMessage(rm);

        if (direction === 'INCOMING' && (!latestIncomingAt || sentAt > latestIncomingAt)) {
          latestIncomingAt = sentAt;
        }

        const possibleIds = [...new Set([msgId, altMsgId].filter(Boolean))];
        const existingById = await prisma.message.findFirst({
          where: { instagramMessageId: { in: possibleIds } },
          select: { id: true }
        });
        if (existingById) continue;

        const trimmedText = (text || '').trim();
        if (trimmedText || mediaReference) {
          const windowStart = new Date(sentAt.getTime() - 25_000);
          const windowEnd = new Date(sentAt.getTime() + 25_000);
          const existingLocalEcho = await prisma.message.findFirst({
            where: {
              conversationId: item.conv.id,
              direction: 'OUTGOING',
              createdAt: { gte: windowStart, lte: windowEnd },
              ...(trimmedText ? { messageText: trimmedText } : { mediaReference })
            },
            select: { id: true }
          });
          if (existingLocalEcho) continue;
        }

        await prisma.message.upsert({
          where: { instagramMessageId: msgId },
          update: {},
          create: {
            conversationId: item.conv.id,
            instagramMessageId: msgId,
            senderId: direction === 'INCOMING' ? item.conv.participantId : item.account.instagramUserId,
            direction,
            messageType,
            messageText: text || null,
            mediaReference: mediaReference || null,
            deliveryStatus: direction === 'INCOMING' ? 'RECEIVED' : 'SENT',
            createdAt: sentAt,
            deleteAfter
          }
        });

        syncedMessages += 1;
      }

      if (latestIncomingAt) {
        await prisma.conversation.update({
          where: { id: item.conv.id },
          data: { lastUserMessageAt: latestIncomingAt }
        });
      }
    } catch (_) {
      // Skip individual conversation message fetch errors cleanly.
    }
  }

  return { skipped: false, syncedConversations, syncedMessages };
}

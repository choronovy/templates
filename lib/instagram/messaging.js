import crypto from 'node:crypto';
import { getPrisma } from '../prisma.js';
import { decryptSecret } from '../encryption.js';
import { graphRequest, MetaApiError } from './client.js';
import { zernioRequest, ZernioApiError } from '../zernio/client.js';
import { recordActivityLog } from '../services/activityLog.js';

const WINDOW_24H_MS = 24 * 60 * 60 * 1000;
const MAX_RETRY_ATTEMPTS = 2;

export function isWithinMessagingWindow(lastUserMessageAt, now = new Date()) {
  if (!lastUserMessageAt) return false;
  const diff = now.getTime() - new Date(lastUserMessageAt).getTime();
  return diff >= 0 && diff <= WINDOW_24H_MS;
}

function buildMetaMessagePayload({ recipientId, messageType, messageText, mediaUrl }) {
  if (messageType === 'IMAGE' || messageType === 'VIDEO') {
    if (!mediaUrl) {
      throw new MetaApiError(`URL media wajib diisi untuk pesan bertipe ${messageType}.`, { status: 400 });
    }
    return {
      recipient: { id: recipientId },
      message: {
        attachment: {
          type: messageType === 'VIDEO' ? 'video' : 'image',
          payload: {
            url: mediaUrl,
            is_reusable: true
          }
        }
      }
    };
  }

  const cleanText = String(messageText || '').trim();
  if (!cleanText) {
    throw new MetaApiError('Teks pesan tidak boleh kosong.', { status: 400 });
  }

  return {
    recipient: { id: recipientId },
    message: {
      text: cleanText
    }
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sends a message through Meta's official Instagram Messaging API, enforcing:
 * - Connected account status
 * - 24-hour messaging window validation
 * - Idempotency key deduplication
 * - Limited retries for transient failures only
 * - Server-side encrypted token decryption
 */
export async function sendInstagramMessage({
  account,
  conversation,
  messageType = 'TEXT',
  messageText = '',
  mediaUrl = null,
  idempotencyKey = null,
  retentionDays = 30,
  skipWindowCheck = false
}) {
  const prisma = getPrisma();
  const now = new Date();

  if (!account || account.connectionStatus !== 'CONNECTED') {
    throw new MetaApiError('Akun Instagram belum terhubung atau token sudah tidak aktif.', { status: 400 });
  }

  if (!skipWindowCheck && !isWithinMessagingWindow(conversation.lastUserMessageAt, now)) {
    throw new MetaApiError(
      'Di luar jendela pesan 24 jam Meta. Pelanggan harus mengirim pesan terlebih dahulu sebelum bot/admin dapat membalas.',
      { status: 400 }
    );
  }

  const effectiveKey =
    idempotencyKey ||
    crypto
      .createHash('sha256')
      .update(`${conversation.id}:${messageType}:${messageText}:${mediaUrl || ''}:${Math.floor(now.getTime() / 5000)}`)
      .digest('hex');

  const existing = await prisma.message.findUnique({
    where: { idempotencyKey: effectiveKey }
  });
  if (existing) {
    return { message: existing, deduplicated: true };
  }

  const isZernio = account.provider === 'ZERNIO';
  const accessToken = isZernio ? null : decryptSecret(account.accessTokenEncrypted);
  const deleteAfter = new Date(now.getTime() + Math.max(1, Number(retentionDays) || 30) * 24 * 60 * 60 * 1000);

  if (isZernio && (!account.externalAccountId || !conversation.conversationReference)) {
    throw new ZernioApiError(
      'Referensi percakapan Zernio belum tersedia. Pelanggan harus mengirim pesan masuk terlebih dahulu.',
      { status: 400 }
    );
  }

  const messageRecord = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      idempotencyKey: effectiveKey,
      senderId: account.instagramUserId,
      direction: 'OUTGOING',
      messageType,
      messageText: messageText || null,
      mediaReference: mediaUrl || null,
      deliveryStatus: 'PENDING',
      deleteAfter
    }
  });

  const payload = isZernio
    ? {
        accountId: account.externalAccountId,
        ...(messageText ? { message: String(messageText).trim() } : {}),
        ...(mediaUrl
          ? {
              attachmentUrl: mediaUrl,
              attachmentType: messageType === 'VIDEO' ? 'video' : 'image'
            }
          : {})
      }
    : buildMetaMessagePayload({
        recipientId: conversation.participantId,
        messageType,
        messageText,
        mediaUrl
      });

  let lastError = null;
  let attempts = 0;

  while (attempts <= MAX_RETRY_ATTEMPTS) {
    try {
      const apiRes = isZernio
        ? await zernioRequest(
            `/inbox/conversations/${encodeURIComponent(conversation.conversationReference)}/messages`,
            {
              method: 'POST',
              body: payload
            }
          )
        : await graphRequest('/me/messages', {
            method: 'POST',
            accessToken,
            body: payload
          });

      const remoteMsgId =
        apiRes.platformMessageId ||
        apiRes.message?.platformMessageId ||
        apiRes.messageId ||
        apiRes.message_id ||
        apiRes.message?.id ||
        apiRes.id ||
        apiRes.data?.platformMessageId ||
        apiRes.data?.id ||
        null;

      const updated = await prisma.message.update({
        where: { id: messageRecord.id },
        data: {
          instagramMessageId: remoteMsgId ? String(remoteMsgId) : null,
          deliveryStatus: 'SENT',
          retryCount: attempts,
          errorMessage: null
        }
      });

      const preview =
        messageType === 'TEXT'
          ? String(messageText || '').slice(0, 200)
          : `[${messageType}] ${messageText || mediaUrl || ''}`.slice(0, 200);

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: now,
          lastMessagePreview: preview,
          expiresAt: deleteAfter
        }
      });

      await recordActivityLog({
        instagramAccountId: account.id,
        activityType: 'OUTGOING_MESSAGE_SENT',
        description: `Pesan ${messageType} terkirim ke ${conversation.participantUsername || conversation.participantId} (${isZernio ? 'Zernio' : 'Meta'}).`,
        metadata: {
          conversationId: conversation.id,
          messageId: updated.id,
          messageType,
          provider: account.provider || 'META_DIRECT'
        }
      });

      return { message: updated, deduplicated: false };
    } catch (err) {
      lastError = err;
      const isTransient = err instanceof MetaApiError || err instanceof ZernioApiError ? err.isTransient : false;

      // Mark token expired/revoked if Meta returns OAuth invalid token error (code 190)
      if (err instanceof MetaApiError && Number(err.code) === 190) {
        await prisma.instagramAccount.update({
          where: { id: account.id },
          data: {
            connectionStatus: 'EXPIRED',
            lastError: err.message
          }
        });
      }

      if (!isTransient || attempts >= MAX_RETRY_ATTEMPTS) {
        break;
      }

      attempts += 1;
      await sleep(500 * attempts);
    }
  }

  const errMsg = lastError?.message || 'Gagal mengirim pesan ke Meta API';
  const failed = await prisma.message.update({
    where: { id: messageRecord.id },
    data: {
      deliveryStatus: 'FAILED',
      retryCount: attempts,
      errorMessage: errMsg
    }
  });

  await recordActivityLog({
    instagramAccountId: account.id,
    activityType: 'OUTGOING_MESSAGE_FAILED',
    description: `Gagal mengirim pesan ${messageType} ke ${conversation.participantUsername || conversation.participantId}: ${errMsg}`,
    metadata: {
      conversationId: conversation.id,
      messageId: failed.id,
      code: lastError?.code || null
    }
  });

  throw lastError instanceof Error ? lastError : new Error(errMsg);
}

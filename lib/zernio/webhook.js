import crypto from 'node:crypto';

/**
 * Verifies Zernio's X-Zernio-Signature header (lowercase hex HMAC-SHA256 of raw body).
 */
export function verifyZernioSignature(rawBody, signatureHeader, webhookSecret) {
  if (!webhookSecret || !signatureHeader || typeof rawBody !== 'string') {
    return false;
  }

  const normalized = signatureHeader.startsWith('sha256=')
    ? signatureHeader.slice(7).trim()
    : signatureHeader.trim();

  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    return false;
  }

  const computedHex = crypto.createHmac('sha256', webhookSecret).update(rawBody, 'utf8').digest('hex');
  const a = Buffer.from(normalized.toLowerCase(), 'hex');
  const b = Buffer.from(computedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Normalizes Zernio webhook payloads (`message.received`, `message.sent`, `account.disconnected`).
 */
export function parseZernioWebhookPayload(payload, headerEventId = '') {
  if (!payload || typeof payload !== 'object') return null;

  const eventTypeRaw = String(payload.event || '').trim();
  const baseEventId = String(headerEventId || payload.id || '').trim();

  if (eventTypeRaw === 'account.disconnected') {
    const accountId = String(payload.account?.id || payload.account?._id || payload.accountId || payload.data?.accountId || '');
    return {
      eventKey: `zernio:${baseEventId || `disc:${accountId}:${payload.timestamp || Date.now()}`}`,
      eventType: 'ACCOUNT_DISCONNECTED',
      externalAccountId: accountId,
      disconnectionType: payload.disconnectionType || 'unknown'
    };
  }

  if (eventTypeRaw === 'message.sent') {
    return {
      eventKey: `zernio:${baseEventId || `sent:${payload.message?.id || Date.now()}`}`,
      eventType: 'MESSAGE_ECHO',
      externalAccountId: String(payload.account?.id || payload.account?._id || payload.accountId || '')
    };
  }

  if (eventTypeRaw === 'message.received') {
    const msg = payload.message || {};
    const platform = String(payload.account?.platform || msg.platform || payload.platform || '').toLowerCase();
    if (platform && platform !== 'instagram') {
      return {
        eventKey: `zernio:${baseEventId || `other:${Date.now()}`}`,
        eventType: 'IGNORED_PLATFORM',
        platform
      };
    }

    const direction = String(msg.direction || 'inbound').toLowerCase();
    if (direction === 'outbound' || direction === 'outgoing' || direction === 'sent' || msg.isEcho === true) {
      return {
        eventKey: `zernio:${baseEventId || `echo:${msg.id || Date.now()}`}`,
        eventType: 'MESSAGE_ECHO',
        externalAccountId: String(payload.account?.id || payload.account?._id || payload.accountId || '')
      };
    }

    const externalAccountId = String(payload.account?.id || payload.account?._id || payload.accountId || '');
    const accountUsername = String(payload.account?.username || payload.accountUsername || '').replace(/^@/, '') || null;
    const conversationRef = String(payload.conversation?.id || payload.conversation?._id || payload.conversationId || '');
    const senderId = String(
      msg.sender?.id ||
        msg.senderId ||
        payload.contact?.id ||
        payload.conversation?.platformConversationId ||
        payload.senderId ||
        ''
    );
    const senderUsername =
      msg.sender?.username ||
      payload.contact?.handle ||
      payload.contact?.username ||
      msg.sender?.name ||
      payload.contact?.name ||
      null;
    const instagramMessageId = String(msg.platformMessageId || msg.id || `${senderId}:${Date.now()}`);

    const attachments = Array.isArray(msg.attachments) ? msg.attachments : [];
    let messageType = 'TEXT';
    let mediaReference = null;

    if (attachments.length > 0) {
      const first = attachments[0];
      const attType = String(first?.type || first?.mimeType || '').toLowerCase();
      const url = first?.url || first?.payload?.url || null;
      if (attType.includes('image')) {
        messageType = 'IMAGE';
        mediaReference = url;
      } else if (attType.includes('video')) {
        messageType = 'VIDEO';
        mediaReference = url;
      } else if (attType.includes('audio') || attType.includes('share') || attType.includes('story') || attType.includes('reel')) {
        messageType = 'REFERENCE';
        mediaReference = url;
      } else {
        messageType = 'UNSUPPORTED';
        mediaReference = url;
      }
    } else if (!msg.text) {
      messageType = 'UNSUPPORTED';
    }

    return {
      eventKey: `zernio:${baseEventId || `msg:${instagramMessageId}`}`,
      eventType: 'INCOMING_MESSAGE',
      externalAccountId,
      accountUsername,
      conversationRef,
      senderId,
      senderUsername: senderUsername ? String(senderUsername) : null,
      instagramMessageId,
      messageType,
      messageText: typeof msg.text === 'string' ? msg.text : '',
      mediaReference
    };
  }

  return {
    eventKey: `zernio:${baseEventId || `unsupported:${eventTypeRaw || 'unknown'}:${Date.now()}`}`,
    eventType: 'UNSUPPORTED',
    rawEvent: eventTypeRaw
  };
}

import crypto from 'node:crypto';

/**
 * Verifies Meta's X-Hub-Signature-256 header against raw request body using timing-safe comparison.
 */
export function verifyWebhookSignature(rawBody, signatureHeader, appSecret) {
  if (!appSecret || !signatureHeader || typeof rawBody !== 'string') {
    return false;
  }
  const expectedPrefix = 'sha256=';
  if (!signatureHeader.startsWith(expectedPrefix)) {
    return false;
  }
  const providedHex = signatureHeader.slice(expectedPrefix.length).trim();
  if (!/^[0-9a-fA-F]{64}$/.test(providedHex)) {
    return false;
  }

  const computedHex = crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex');
  const a = Buffer.from(providedHex, 'hex');
  const b = Buffer.from(computedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Meta webhook GET challenge parameters.
 */
export function verifyWebhookChallenge(searchParams, configuredVerifyToken) {
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode !== 'subscribe' || !configuredVerifyToken || !token || !challenge) {
    return { valid: false, challenge: null };
  }

  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(configuredVerifyToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, challenge: null };
  }

  return { valid: true, challenge };
}

/**
 * Parses Meta Instagram Messaging webhook payloads into normalized event descriptors.
 * Handles text, image/video attachments, story/post references, delivery/read receipts,
 * echoes, and unsupported event types safely.
 */
export function parseInstagramWebhookPayload(payload) {
  if (!payload || payload.object !== 'instagram' || !Array.isArray(payload.entry)) {
    return [];
  }

  const normalized = [];

  for (const entry of payload.entry) {
    const accountIdHint = String(entry.id || '');
    const messagingList = Array.isArray(entry.messaging) ? entry.messaging : [];

    for (let idx = 0; idx < messagingList.length; idx += 1) {
      const ev = messagingList[idx];
      const senderId = ev?.sender?.id ? String(ev.sender.id) : '';
      const recipientId = ev?.recipient?.id ? String(ev.recipient.id) : '';
      const timestampMs = Number(ev?.timestamp || entry.time || Date.now());

      if (ev?.delivery) {
        const mids = Array.isArray(ev.delivery.mids) ? ev.delivery.mids : [];
        const eventKey = `delivery:${accountIdHint}:${mids.join(',') || timestampMs}`;
        normalized.push({
          eventKey,
          eventType: 'MESSAGE_DELIVERY',
          accountIdHint,
          senderId,
          recipientId,
          timestampMs,
          mids
        });
        continue;
      }

      if (ev?.read) {
        const watermark = ev.read.watermark || timestampMs;
        const eventKey = `read:${accountIdHint}:${senderId}:${watermark}`;
        normalized.push({
          eventKey,
          eventType: 'MESSAGE_READ',
          accountIdHint,
          senderId,
          recipientId,
          timestampMs,
          watermark
        });
        continue;
      }

      if (ev?.message) {
        const msg = ev.message;
        const mid = msg.mid ? String(msg.mid) : `${senderId}:${timestampMs}:${idx}`;
        const isEcho = Boolean(msg.is_echo);

        if (isEcho) {
          normalized.push({
            eventKey: `echo:${mid}`,
            eventType: 'MESSAGE_ECHO',
            accountIdHint,
            senderId,
            recipientId,
            instagramMessageId: mid,
            timestampMs
          });
          continue;
        }

        const attachments = Array.isArray(msg.attachments) ? msg.attachments : [];
        let messageType = 'TEXT';
        let mediaReference = null;

        if (attachments.length > 0) {
          const first = attachments[0];
          const attType = String(first?.type || '').toLowerCase();
          const url = first?.payload?.url || null;
          if (attType === 'image') {
            messageType = 'IMAGE';
            mediaReference = url;
          } else if (attType === 'video') {
            messageType = 'VIDEO';
            mediaReference = url;
          } else if (
            ['audio', 'story_mention', 'story_reply', 'ig_story', 'share', 'reel', 'ig_reel'].includes(attType)
          ) {
            messageType = 'REFERENCE';
            mediaReference = url || first?.payload?.reel_video_id || null;
          } else {
            messageType = 'UNSUPPORTED';
            mediaReference = url;
          }
        } else if (msg.reply_to?.story?.url || msg.reply_to?.mid) {
          messageType = typeof msg.text === 'string' && msg.text.trim() ? 'TEXT' : 'REFERENCE';
          mediaReference = msg.reply_to?.story?.url || msg.reply_to?.mid || null;
        } else if (!msg.text) {
          messageType = 'UNSUPPORTED';
        }

        normalized.push({
          eventKey: `msg:${mid}`,
          eventType: 'INCOMING_MESSAGE',
          accountIdHint,
          senderId,
          recipientId,
          instagramMessageId: mid,
          timestampMs,
          messageType,
          messageText: typeof msg.text === 'string' ? msg.text : '',
          quickReplyPayload: msg.quick_reply?.payload ? String(msg.quick_reply.payload) : null,
          mediaReference
        });
        continue;
      }

      normalized.push({
        eventKey: `unsupported:${accountIdHint}:${timestampMs}:${idx}`,
        eventType: 'UNSUPPORTED',
        accountIdHint,
        senderId,
        recipientId,
        timestampMs
      });
    }
  }

  return normalized;
}

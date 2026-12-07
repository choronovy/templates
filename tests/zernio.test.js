import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { verifyZernioSignature, parseZernioWebhookPayload } from '../lib/zernio/webhook.js';
import { getZernioConfig } from '../lib/zernio/client.js';

test('Zernio webhook signature verification validates X-Zernio-Signature HMAC-SHA256', () => {
  const secret = 'zernio_whsec_test_12345';
  const rawBody = JSON.stringify({ event: 'message.received', id: 'evt_1' });
  const sig = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');

  assert.equal(verifyZernioSignature(rawBody, sig, secret), true);
  assert.equal(verifyZernioSignature(rawBody, `sha256=${sig}`, secret), true);
  assert.equal(verifyZernioSignature(`${rawBody} `, sig, secret), false);
  assert.equal(verifyZernioSignature(rawBody, 'invalid', secret), false);
});

test('Zernio webhook parser handles Instagram message.received (text, image, video), outbound echo, and disconnect', () => {
  const textEvent = parseZernioWebhookPayload(
    {
      id: 'evt_text_1',
      event: 'message.received',
      account: { id: 'acc_z_1', platform: 'instagram', username: 'toko_ig' },
      conversation: { id: 'conv_z_1', platformConversationId: 'igsid_99' },
      message: {
        id: 'm_1',
        platformMessageId: 'mid_ig_1',
        direction: 'inbound',
        text: 'Halo harga berapa?',
        sender: { id: 'igsid_99', username: '@pembeli' },
        attachments: []
      }
    },
    'evt_header_1'
  );

  assert.equal(textEvent.eventType, 'INCOMING_MESSAGE');
  assert.equal(textEvent.eventKey, 'zernio:evt_header_1');
  assert.equal(textEvent.externalAccountId, 'acc_z_1');
  assert.equal(textEvent.conversationRef, 'conv_z_1');
  assert.equal(textEvent.senderId, 'igsid_99');
  assert.equal(textEvent.senderUsername, '@pembeli');
  assert.equal(textEvent.messageType, 'TEXT');
  assert.equal(textEvent.messageText, 'Halo harga berapa?');

  const imgEvent = parseZernioWebhookPayload({
    id: 'evt_img_1',
    event: 'message.received',
    account: { id: 'acc_z_1', platform: 'instagram' },
    conversation: { id: 'conv_z_1' },
    message: {
      id: 'm_2',
      direction: 'inbound',
      sender: { id: 'igsid_99' },
      attachments: [{ type: 'image', url: 'https://cdn.example.com/pic.jpg' }]
    }
  });
  assert.equal(imgEvent.messageType, 'IMAGE');
  assert.equal(imgEvent.mediaReference, 'https://cdn.example.com/pic.jpg');

  const vidEvent = parseZernioWebhookPayload({
    id: 'evt_vid_1',
    event: 'message.received',
    account: { id: 'acc_z_1', platform: 'instagram' },
    conversation: { id: 'conv_z_1' },
    message: {
      id: 'm_3',
      direction: 'inbound',
      sender: { id: 'igsid_99' },
      attachments: [{ type: 'video', url: 'https://cdn.example.com/vid.mp4' }]
    }
  });
  assert.equal(vidEvent.messageType, 'VIDEO');
  assert.equal(vidEvent.mediaReference, 'https://cdn.example.com/vid.mp4');

  const echoEvent = parseZernioWebhookPayload({
    id: 'evt_echo_1',
    event: 'message.received',
    account: { id: 'acc_z_1', platform: 'instagram' },
    message: { id: 'm_4', direction: 'outbound', text: 'Reply' }
  });
  assert.equal(echoEvent.eventType, 'MESSAGE_ECHO');

  const otherPlatform = parseZernioWebhookPayload({
    id: 'evt_wa_1',
    event: 'message.received',
    account: { id: 'acc_wa_1', platform: 'whatsapp' },
    message: { id: 'm_5', direction: 'inbound', text: 'Hi' }
  });
  assert.equal(otherPlatform.eventType, 'IGNORED_PLATFORM');

  const discEvent = parseZernioWebhookPayload({
    id: 'evt_disc_1',
    event: 'account.disconnected',
    disconnectionType: 'intentional',
    account: { id: 'acc_z_1' }
  });
  assert.equal(discEvent.eventType, 'ACCOUNT_DISCONNECTED');
  assert.equal(discEvent.externalAccountId, 'acc_z_1');

  const flatEvent = parseZernioWebhookPayload({
    id: 'evt_flat_1',
    event: 'message.received',
    accountId: 'acc_flat_1',
    conversationId: 'conv_flat_1',
    contact: { id: 'cont_1', handle: 'pembeli_baru' },
    message: { id: 'm_flat_1', platform: 'instagram', direction: 'inbound', text: 'Ada stok?' }
  });
  assert.equal(flatEvent.eventType, 'INCOMING_MESSAGE');
  assert.equal(flatEvent.externalAccountId, 'acc_flat_1');
  assert.equal(flatEvent.conversationRef, 'conv_flat_1');
  assert.equal(flatEvent.senderId, 'cont_1');
  assert.equal(flatEvent.senderUsername, 'pembeli_baru');
});

test('getZernioConfig reflects required Zernio environment variables', () => {
  process.env.ZERNIO_API_KEY = 'zk_test_key';
  process.env.ZERNIO_REDIRECT_URI = 'https://bot.example.com/api/zernio/callback';
  const cfg = getZernioConfig();
  assert.equal(cfg.isConfigured, true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  verifyWebhookSignature,
  verifyWebhookChallenge,
  parseInstagramWebhookPayload
} from '../lib/instagram/webhook.js';
import { isWithinMessagingWindow } from '../lib/instagram/messaging.js';

test('webhook challenge verification validates mode and verify_token', () => {
  const okParams = new URLSearchParams({
    'hub.mode': 'subscribe',
    'hub.verify_token': 'my_verify_token',
    'hub.challenge': 'challenge_12345'
  });
  assert.deepEqual(verifyWebhookChallenge(okParams, 'my_verify_token'), {
    valid: true,
    challenge: 'challenge_12345'
  });

  const badParams = new URLSearchParams({
    'hub.mode': 'subscribe',
    'hub.verify_token': 'wrong_token',
    'hub.challenge': 'challenge_12345'
  });
  assert.deepEqual(verifyWebhookChallenge(badParams, 'my_verify_token'), {
    valid: false,
    challenge: null
  });
});

test('webhook signature verification validates X-Hub-Signature-256 HMAC', () => {
  const secret = 'meta_app_secret_example';
  const rawBody = JSON.stringify({ object: 'instagram', entry: [] });
  const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');

  assert.equal(verifyWebhookSignature(rawBody, sig, secret), true);
  assert.equal(verifyWebhookSignature(rawBody + ' ', sig, secret), false);
  assert.equal(verifyWebhookSignature(rawBody, 'sha256=deadbeef', secret), false);
});

test('webhook payload parser extracts text, image, video, echo, delivery, and unsupported events safely', () => {
  const payload = {
    object: 'instagram',
    entry: [
      {
        id: '17841400000000001',
        time: 1700000000000,
        messaging: [
          {
            sender: { id: 'user_1' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000100,
            message: { mid: 'mid.text.1', text: 'Halo harga?' }
          },
          {
            sender: { id: 'user_2' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000200,
            message: {
              mid: 'mid.img.1',
              attachments: [{ type: 'image', payload: { url: 'https://cdn.example.com/photo.jpg' } }]
            }
          },
          {
            sender: { id: 'user_2' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000250,
            message: {
              mid: 'mid.vid.1',
              attachments: [{ type: 'video', payload: { url: 'https://cdn.example.com/clip.mp4' } }]
            }
          },
          {
            sender: { id: 'user_2' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000270,
            message: {
              mid: 'mid.story.1',
              text: 'Info produk ini kak',
              reply_to: { story: { url: 'https://cdn.example.com/story.jpg', id: 'story_1' } }
            }
          },
          {
            sender: { id: '17841400000000001' },
            recipient: { id: 'user_1' },
            timestamp: 1700000000300,
            message: { mid: 'mid.echo.1', is_echo: true, text: 'Auto reply' }
          },
          {
            sender: { id: 'user_1' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000400,
            delivery: { mids: ['mid.echo.1'] }
          },
          {
            sender: { id: 'user_3' },
            recipient: { id: '17841400000000001' },
            timestamp: 1700000000500,
            reaction: { mid: 'mid.text.1', action: 'react' }
          }
        ]
      }
    ]
  };

  const events = parseInstagramWebhookPayload(payload);
  assert.equal(events.length, 7);
  assert.equal(events[0].eventType, 'INCOMING_MESSAGE');
  assert.equal(events[0].messageType, 'TEXT');
  assert.equal(events[0].eventKey, 'msg:mid.text.1');

  assert.equal(events[1].messageType, 'IMAGE');
  assert.equal(events[1].mediaReference, 'https://cdn.example.com/photo.jpg');

  assert.equal(events[2].messageType, 'VIDEO');
  assert.equal(events[2].mediaReference, 'https://cdn.example.com/clip.mp4');

  assert.equal(events[3].messageType, 'TEXT');
  assert.equal(events[3].mediaReference, 'https://cdn.example.com/story.jpg');

  assert.equal(events[4].eventType, 'MESSAGE_ECHO');
  assert.equal(events[5].eventType, 'MESSAGE_DELIVERY');
  assert.equal(events[6].eventType, 'UNSUPPORTED');
});

test('24-hour messaging window validation blocks expired threads', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  assert.equal(isWithinMessagingWindow(new Date('2026-12-05T10:00:00Z'), now), true);
  assert.equal(isWithinMessagingWindow(new Date('2026-12-04T11:59:59Z'), now), false);
  assert.equal(isWithinMessagingWindow(null, now), false);
});

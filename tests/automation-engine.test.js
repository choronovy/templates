import test from 'node:test';
import assert from 'node:assert/strict';

import { matchKeywordRule } from '../lib/automation/matcher.js';
import { evaluateConditions, isWithinBusinessHours } from '../lib/automation/conditions.js';
import { evaluateAutomationDecision } from '../lib/automation/engine.js';

test('keyword matcher supports exact, contains, startsWith, and case-insensitive matching', () => {
  assert.deepEqual(matchKeywordRule('  HALO  ', ['halo', 'hai'], 'EXACT'), {
    matched: true,
    matchedKeyword: 'halo'
  });
  assert.equal(matchKeywordRule('Halo admin', ['halo'], 'EXACT').matched, false);

  assert.deepEqual(matchKeywordRule('Kak, berapa HARGA paket ini?', ['biaya', 'harga'], 'CONTAINS'), {
    matched: true,
    matchedKeyword: 'harga'
  });

  assert.equal(matchKeywordRule('Order paket A', ['order'], 'STARTS_WITH').matched, true);
  assert.equal(matchKeywordRule('Mau order paket A', ['order'], 'STARTS_WITH').matched, false);
});

test('condition evaluator handles AND + OR logical groups and message types', () => {
  const conditions = [
    { conditionType: 'MESSAGE_TYPE', operator: 'EQUALS', conditionValue: 'TEXT', logicalGroup: 'AND' },
    { conditionType: 'ACCOUNT_STATUS', operator: 'EQUALS', conditionValue: 'CONNECTED', logicalGroup: 'AND' },
    { conditionType: 'MESSAGE_CONTAINS', operator: 'EQUALS', conditionValue: 'promo', logicalGroup: 'OR' },
    { conditionType: 'MESSAGE_CONTAINS', operator: 'EQUALS', conditionValue: 'diskon', logicalGroup: 'OR' }
  ];

  const ctxOk = {
    messageText: 'Ada promo hari ini?',
    messageType: 'TEXT',
    account: { connectionStatus: 'CONNECTED' },
    conversation: { handoverStatus: 'BOT' }
  };
  assert.equal(evaluateConditions(conditions, ctxOk), true);

  const ctxWrongType = { ...ctxOk, messageType: 'IMAGE' };
  assert.equal(evaluateConditions(conditions, ctxWrongType), false);

  const ctxNoOrMatch = { ...ctxOk, messageText: 'Jam buka kapan?' };
  assert.equal(evaluateConditions(conditions, ctxNoOrMatch), false);
});

test('business hours check respects timezone and weekday window', () => {
  const cfg = { start: '09:00', end: '17:00', days: [1, 2, 3, 4, 5] };
  // Monday 2026-12-07 03:00 UTC = 10:00 Asia/Jakarta (inside business hours)
  assert.equal(isWithinBusinessHours(cfg, 'Asia/Jakarta', new Date('2026-12-07T03:00:00Z')), true);
  // Monday 2026-12-07 15:00 UTC = 22:00 Asia/Jakarta (outside business hours)
  assert.equal(isWithinBusinessHours(cfg, 'Asia/Jakarta', new Date('2026-12-07T15:00:00Z')), false);
});

test('automation engine selects highest-priority matching rule and prevents duplicate replies', () => {
  const rules = [
    {
      id: 'low',
      name: 'Low Priority',
      channel: 'DM',
      matchType: 'CONTAINS',
      keywords: ['harga'],
      replyText: 'Balasan prioritas rendah',
      priority: 5,
      isActive: true,
      conditions: []
    },
    {
      id: 'high',
      name: 'High Priority',
      channel: 'DM',
      matchType: 'CONTAINS',
      keywords: ['harga'],
      replyText: 'Balasan prioritas tinggi',
      priority: 50,
      isActive: true,
      conditions: []
    },
    {
      id: 'inactive',
      name: 'Inactive Higher',
      channel: 'DM',
      matchType: 'CONTAINS',
      keywords: ['harga'],
      replyText: 'Tidak boleh jalan',
      priority: 100,
      isActive: false,
      conditions: []
    }
  ];

  const decision = evaluateAutomationDecision({
    messageText: 'Berapa harga katalog?',
    rules,
    settings: { isBotEnabled: true, isAutoReplyEnabled: true, fallbackReply: 'Fallback' },
    account: { connectionStatus: 'CONNECTED' },
    conversation: { handoverStatus: 'BOT' }
  });

  assert.equal(decision.action, 'SEND_RULE_REPLY');
  assert.equal(decision.rule.id, 'high');
  assert.equal(decision.replyText, 'Balasan prioritas tinggi');
});

test('automation engine honors human handover, stopAutomation, and fallback reply', () => {
  const settings = {
    isBotEnabled: true,
    isAutoReplyEnabled: true,
    fallbackReply: 'Mohon tunggu balasan admin kami.'
  };
  const account = { connectionStatus: 'CONNECTED' };
  const rules = [
    {
      id: 'stop-rule',
      name: 'Stop on complaint',
      channel: 'DM',
      matchType: 'CONTAINS',
      keywords: ['komplain'],
      replyText: 'N/A',
      priority: 20,
      isActive: true,
      stopAutomation: true,
      conditions: []
    }
  ];

  // Human handover skips all automation
  const handoverDecision = evaluateAutomationDecision({
    messageText: 'halo',
    rules,
    settings,
    account,
    conversation: { handoverStatus: 'HUMAN' }
  });
  assert.equal(handoverDecision.action, 'SKIP');
  assert.equal(handoverDecision.reason, 'HUMAN_HANDOVER_ACTIVE');

  // Stop automation rule prevents fallback
  const stopDecision = evaluateAutomationDecision({
    messageText: 'Saya mau komplain',
    rules,
    settings,
    account,
    conversation: { handoverStatus: 'BOT' }
  });
  assert.equal(stopDecision.action, 'SKIP');
  assert.equal(stopDecision.reason, 'STOP_AUTOMATION_RULE');

  // Unmatched message triggers fallback reply
  const fallbackDecision = evaluateAutomationDecision({
    messageText: 'Pertanyaan acak',
    rules,
    settings,
    account,
    conversation: { handoverStatus: 'BOT' }
  });
  assert.equal(fallbackDecision.action, 'SEND_FALLBACK_REPLY');
  assert.equal(fallbackDecision.replyText, 'Mohon tunggu balasan admin kami.');
});

test('automation engine sends welcome greeting on first-time DM when enabled', () => {
  const account = { connectionStatus: 'CONNECTED' };
  const rules = [
    {
      id: 'price',
      name: 'Harga',
      channel: 'DM',
      matchType: 'CONTAINS',
      keywords: ['harga'],
      replyText: 'Daftar harga kami...',
      priority: 10,
      isActive: true,
      conditions: []
    }
  ];

  // First DM triggers welcome greeting even before keyword rules
  const firstDmDefault = evaluateAutomationDecision({
    messageText: 'P',
    rules,
    settings: { isBotEnabled: true, isAutoReplyEnabled: true },
    account,
    conversation: { handoverStatus: 'BOT' },
    isFirstDm: true
  });
  assert.equal(firstDmDefault.action, 'SEND_WELCOME_REPLY');
  assert.equal(firstDmDefault.reason, 'FIRST_DM_GREETING');
  assert.ok(firstDmDefault.replyText.includes('Halo'));

  // Custom welcome greeting from settings
  const firstDmCustom = evaluateAutomationDecision({
    messageText: 'Halo kak',
    rules,
    settings: {
      isBotEnabled: true,
      isAutoReplyEnabled: true,
      businessHoursJson: { welcomeEnabled: true, welcomeReply: 'Selamat datang di toko kami!' }
    },
    account,
    conversation: { handoverStatus: 'BOT' },
    isFirstDm: true
  });
  assert.equal(firstDmCustom.action, 'SEND_WELCOME_REPLY');
  assert.equal(firstDmCustom.replyText, 'Selamat datang di toko kami!');

  // Subsequent DM evaluates rules normally
  const secondDm = evaluateAutomationDecision({
    messageText: 'harga berapa?',
    rules,
    settings: {
      isBotEnabled: true,
      isAutoReplyEnabled: true,
      businessHoursJson: { welcomeEnabled: true, welcomeReply: 'Selamat datang di toko kami!' }
    },
    account,
    conversation: { handoverStatus: 'BOT' },
    isFirstDm: false
  });
  assert.equal(secondDm.action, 'SEND_RULE_REPLY');
  assert.equal(secondDm.rule.id, 'price');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { botSettingsSchema } from '../lib/security/validation.js';

const MIGRATIONS_DIR = path.resolve('prisma/migrations');
const CLEANUP_SERVICE_PATH = path.resolve('lib/services/cleanup.js');

function readAllMigrationsSql() {
  const dirs = fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.ok(dirs.length > 0, 'Expected at least one Prisma migration directory');
  return dirs
    .map((dir) => fs.readFileSync(path.join(MIGRATIONS_DIR, dir, 'migration.sql'), 'utf8'))
    .join('\n');
}

test('MySQL migration contains all required tables, constraints, and retention columns', () => {
  const sql = readAllMigrationsSql();

  const requiredTables = [
    'users',
    'user_sessions',
    'instagram_accounts',
    'bot_settings',
    'auto_reply_rules',
    'auto_reply_conditions',
    'quick_replies',
    'conversations',
    'messages',
    'webhook_events',
    'bot_activity_logs'
  ];

  for (const table of requiredTables) {
    assert.equal(sql.includes(`CREATE TABLE \`${table}\``), true, `Missing table ${table}`);
  }

  // Primary keys, foreign keys, unique constraints, indexes, and retention columns
  assert.equal(sql.includes('ADD CONSTRAINT `instagram_accounts_userId_fkey`'), true);
  assert.equal(sql.includes('ADD CONSTRAINT `conversations_instagramAccountId_fkey`'), true);
  assert.equal(sql.includes('ADD CONSTRAINT `messages_conversationId_fkey`'), true);
  assert.equal(sql.includes('UNIQUE INDEX `conversations_instagramAccountId_participantId_key`'), true);
  assert.equal(sql.includes('INDEX `conversations_expiresAt_idx`'), true);
  assert.equal(sql.includes('INDEX `messages_deleteAfter_idx`'), true);
  assert.equal(sql.includes('`retentionDays` INTEGER NOT NULL DEFAULT 30'), true);
});

test('retention settings validation enforces 1..365 days range', () => {
  const valid = botSettingsSchema.safeParse({
    instagramAccountId: 'acc_1',
    isBotEnabled: true,
    isAutoReplyEnabled: true,
    retentionDays: 30,
    logRetentionDays: 14
  });
  assert.equal(valid.success, true);

  const invalidZero = botSettingsSchema.safeParse({
    instagramAccountId: 'acc_1',
    isBotEnabled: true,
    isAutoReplyEnabled: true,
    retentionDays: 0
  });
  assert.equal(invalidZero.success, false);

  const invalidTooHigh = botSettingsSchema.safeParse({
    instagramAccountId: 'acc_1',
    isBotEnabled: true,
    isAutoReplyEnabled: true,
    retentionDays: 999
  });
  assert.equal(invalidTooHigh.success, false);
});

test('cleanup service only deletes temporary records and never deletes rules, settings, or accounts', () => {
  const src = fs.readFileSync(CLEANUP_SERVICE_PATH, 'utf8');
  assert.equal(src.includes('prisma.message.deleteMany'), true);
  assert.equal(src.includes('prisma.conversation.deleteMany'), true);
  assert.equal(src.includes('prisma.webhookEvent.deleteMany'), true);
  assert.equal(src.includes('prisma.botActivityLog.deleteMany'), true);

  assert.equal(src.includes('autoReplyRule.delete'), false);
  assert.equal(src.includes('botSetting.delete'), false);
  assert.equal(src.includes('instagramAccount.delete'), false);
  assert.equal(src.includes('quickReply.delete'), false);
});

import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  email: z.string().trim().email('Format email tidak valid').max(160).toLowerCase(),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').max(160).toLowerCase(),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(128),
  remember: z.boolean().optional().default(true)
});

export const conditionSchema = z.object({
  conditionType: z.enum([
    'MESSAGE_CONTAINS',
    'MESSAGE_EXACT',
    'MESSAGE_STARTS_WITH',
    'MESSAGE_TYPE',
    'BUSINESS_HOURS',
    'ACCOUNT_STATUS',
    'AUTOMATION_ENABLED',
    'HANDOVER_STATUS'
  ]),
  operator: z.enum(['EQUALS', 'NOT_EQUALS', 'CONTAINS', 'STARTS_WITH', 'IN']).default('EQUALS'),
  conditionValue: z.string().trim().max(500),
  logicalGroup: z.enum(['AND', 'OR']).default('AND')
});

export const ruleSchema = z.object({
  instagramAccountId: z.string().trim().min(1, 'Akun Instagram wajib dipilih'),
  name: z.string().trim().min(2, 'Nama rule minimal 2 karakter').max(120),
  description: z.string().trim().max(500).optional().nullable(),
  channel: z.enum(['DM', 'ALL']).default('DM'),
  matchType: z.enum(['EXACT', 'CONTAINS', 'STARTS_WITH']).default('CONTAINS'),
  keywords: z.union([
    z.array(z.string().trim().min(1).max(80)).min(1),
    z.string().trim().min(1)
  ]),
  replyText: z.string().trim().min(1, 'Teks balasan wajib diisi').max(1000),
  replyMediaType: z.enum(['NONE', 'IMAGE', 'VIDEO']).default('NONE'),
  replyMediaUrl: z
    .string()
    .trim()
    .url('URL media harus valid (HTTPS)')
    .optional()
    .or(z.literal(''))
    .nullable(),
  priority: z.coerce.number().int().min(0).max(1000).default(10),
  isActive: z.boolean().default(true),
  stopAutomation: z.boolean().default(false),
  conditions: z.array(conditionSchema).optional().default([])
});

export const quickReplySchema = z.object({
  instagramAccountId: z.string().trim().min(1, 'Akun Instagram wajib dipilih'),
  title: z.string().trim().min(2, 'Judul minimal 2 karakter').max(100),
  message: z.string().trim().min(1, 'Pesan quick reply wajib diisi').max(1000)
});

export const sendMessageSchema = z.object({
  messageType: z.enum(['TEXT', 'IMAGE', 'VIDEO']).default('TEXT'),
  messageText: z.string().trim().max(1000).optional().default(''),
  mediaUrl: z.string().trim().url('URL media harus valid').optional().or(z.literal('')).nullable()
});

export const handoverSchema = z.object({
  handoverStatus: z.enum(['BOT', 'HUMAN'])
});

export const botSettingsSchema = z.object({
  instagramAccountId: z.string().trim().min(1, 'Akun Instagram wajib dipilih'),
  isBotEnabled: z.boolean(),
  isAutoReplyEnabled: z.boolean(),
  defaultReply: z.string().trim().max(1000).optional().nullable(),
  fallbackReply: z.string().trim().max(1000).optional().nullable(),
  businessHoursEnabled: z.boolean().default(false),
  businessHoursJson: z
    .object({
      start: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam mulai harus HH:MM').default('09:00'),
      end: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam selesai harus HH:MM').default('17:00'),
      days: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5]),
      welcomeEnabled: z.boolean().optional().default(true),
      welcomeReply: z.string().trim().max(1000).optional().nullable()
    })
    .optional()
    .nullable(),
  timezone: z.string().trim().min(2).max(64).default('Asia/Jakarta'),
  minDelaySeconds: z.coerce.number().int().min(0).max(120).default(5),
  maxRepliesPerHour: z.coerce.number().int().min(1).max(500).default(60),
  retentionDays: z.coerce.number().int().min(1).max(365).default(30),
  logRetentionDays: z.coerce.number().int().min(1).max(365).default(14),
  handoverPauseMinutes: z.coerce.number().int().min(0).max(10080).default(1440)
});

export function normalizeKeywords(input) {
  const list = Array.isArray(input) ? input : String(input || '').split(',');
  return [...new Set(list.map((k) => k.trim().toLowerCase()).filter(Boolean))];
}

export function formatZodError(error) {
  return error.issues.map((issue) => issue.message).join('; ');
}

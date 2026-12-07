import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedAccount } from '@/lib/security/permissions';
import { botSettingsSchema, formatZodError } from '@/lib/security/validation';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const prisma = getPrisma();
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId') || '';

  const accounts = await prisma.instagramAccount.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      username: true,
      connectionStatus: true,
      botSetting: true
    },
    orderBy: { createdAt: 'desc' }
  });

  const targetAccount = accountId
    ? accounts.find((a) => a.id === accountId) || null
    : accounts[0] || null;

  let storageStats = null;
  if (targetAccount) {
    const now = new Date();
    const [conversationsCount, messagesCount, expiredMessagesCount, logsCount] = await Promise.all([
      prisma.conversation.count({ where: { instagramAccountId: targetAccount.id } }),
      prisma.message.count({ where: { conversation: { instagramAccountId: targetAccount.id } } }),
      prisma.message.count({
        where: { conversation: { instagramAccountId: targetAccount.id }, deleteAfter: { lte: now } }
      }),
      prisma.botActivityLog.count({ where: { instagramAccountId: targetAccount.id } })
    ]);
    storageStats = {
      conversationsCount,
      messagesCount,
      expiredMessagesCount,
      logsCount
    };
  }

  return Response.json({
    accounts: accounts.map((a) => ({ id: a.id, username: a.username, connectionStatus: a.connectionStatus })),
    selectedAccountId: targetAccount?.id || null,
    settings: targetAccount?.botSetting || null,
    storageStats
  });
}

export async function PUT(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = botSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }

  const data = parsed.data;
  const account = await getOwnedAccount(user.id, data.instagramAccountId);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 403 });
  }

  const prisma = getPrisma();
  const prevSetting = await prisma.botSetting.findUnique({
    where: { instagramAccountId: account.id }
  });

  const settings = await prisma.botSetting.upsert({
    where: { instagramAccountId: account.id },
    update: {
      isBotEnabled: data.isBotEnabled,
      isAutoReplyEnabled: data.isAutoReplyEnabled,
      defaultReply: data.defaultReply || null,
      fallbackReply: data.fallbackReply || null,
      businessHoursEnabled: data.businessHoursEnabled,
      businessHoursJson: data.businessHoursJson || undefined,
      timezone: data.timezone,
      minDelaySeconds: data.minDelaySeconds,
      maxRepliesPerHour: data.maxRepliesPerHour,
      retentionDays: data.retentionDays,
      logRetentionDays: data.logRetentionDays,
      handoverPauseMinutes: data.handoverPauseMinutes
    },
    create: {
      instagramAccountId: account.id,
      isBotEnabled: data.isBotEnabled,
      isAutoReplyEnabled: data.isAutoReplyEnabled,
      defaultReply: data.defaultReply || null,
      fallbackReply: data.fallbackReply || null,
      businessHoursEnabled: data.businessHoursEnabled,
      businessHoursJson: data.businessHoursJson || undefined,
      timezone: data.timezone,
      minDelaySeconds: data.minDelaySeconds,
      maxRepliesPerHour: data.maxRepliesPerHour,
      retentionDays: data.retentionDays,
      logRetentionDays: data.logRetentionDays,
      handoverPauseMinutes: data.handoverPauseMinutes
    }
  });

  // Synchronize temporary history deadlines when retentionDays is updated from dashboard
  if (!prevSetting || prevSetting.retentionDays !== data.retentionDays) {
    const retentionMs = data.retentionDays * 24 * 60 * 60 * 1000;
    const conversations = await prisma.conversation.findMany({
      where: { instagramAccountId: account.id },
      select: { id: true, lastMessageAt: true, createdAt: true }
    });

    for (const conv of conversations) {
      const baseTime = (conv.lastMessageAt || conv.createdAt).getTime();
      await prisma.conversation.update({
        where: { id: conv.id },
        data: { expiresAt: new Date(baseTime + retentionMs) }
      });
    }

    const messages = await prisma.message.findMany({
      where: { conversation: { instagramAccountId: account.id } },
      select: { id: true, createdAt: true }
    });

    for (const msg of messages) {
      await prisma.message.update({
        where: { id: msg.id },
        data: { deleteAfter: new Date(msg.createdAt.getTime() + retentionMs) }
      });
    }
  }

  await recordActivityLog({
    instagramAccountId: account.id,
    activityType: 'SETTINGS_UPDATED',
    description: `Pengaturan bot untuk @${account.username} diperbarui (Bot: ${settings.isBotEnabled ? 'AKTIF' : 'NONAKTIF'}, Retensi: ${settings.retentionDays} hari).`,
    retentionDays: settings.logRetentionDays
  });

  return Response.json({ settings });
}

import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedAccount } from '@/lib/security/permissions';
import { evaluateAutomationDecision } from '@/lib/automation/engine';

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const instagramAccountId = String(body?.instagramAccountId || '').trim();
  const messageText = String(body?.messageText || '').trim();
  const messageType = String(body?.messageType || 'TEXT').toUpperCase();

  if (!instagramAccountId || !messageText) {
    return Response.json({ error: 'Akun Instagram dan teks pesan uji wajib diisi.' }, { status: 400 });
  }

  const account = await getOwnedAccount(user.id, instagramAccountId);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();
  const [settings, rules] = await Promise.all([
    prisma.botSetting.findUnique({ where: { instagramAccountId: account.id } }),
    prisma.autoReplyRule.findMany({
      where: { instagramAccountId: account.id },
      include: { conditions: true },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }]
    })
  ]);

  const effectiveSettings = settings || {
    isBotEnabled: true,
    isAutoReplyEnabled: true,
    businessHoursEnabled: false,
    timezone: 'Asia/Jakarta'
  };

  const decision = evaluateAutomationDecision({
    messageText,
    messageType,
    channel: 'DM',
    rules,
    settings: effectiveSettings,
    account,
    conversation: { handoverStatus: 'BOT' }
  });

  return Response.json({
    decision: {
      action: decision.action,
      reason: decision.reason,
      matchedRuleId: decision.rule?.id || null,
      matchedRuleName: decision.rule?.name || null,
      matchedKeyword: decision.matchedKeyword,
      replyText: decision.replyText,
      replyMediaType: decision.replyMediaType,
      replyMediaUrl: decision.replyMediaUrl
    }
  });
}

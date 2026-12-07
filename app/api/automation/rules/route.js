import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedAccount } from '@/lib/security/permissions';
import { formatZodError, normalizeKeywords, ruleSchema } from '@/lib/security/validation';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const prisma = getPrisma();
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId') || '';
    const status = searchParams.get('status') || 'all';
    const q = (searchParams.get('q') || '').trim().toLowerCase();

    const where = {
      instagramAccount: { userId: user.id }
    };
    if (accountId) where.instagramAccountId = accountId;
    if (status === 'active') where.isActive = true;
    if (status === 'inactive') where.isActive = false;

    const rules = await prisma.autoReplyRule.findMany({
      where,
      include: {
        conditions: { orderBy: { createdAt: 'asc' } },
        instagramAccount: { select: { id: true, username: true } }
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }]
    });

    const filtered = q
      ? rules.filter((r) => {
          const kwList = Array.isArray(r.keywords) ? r.keywords.join(' ') : String(r.keywords || '');
          return (
            r.name.toLowerCase().includes(q) ||
            r.replyText.toLowerCase().includes(q) ||
            kwList.toLowerCase().includes(q)
          );
        })
      : rules;

    return Response.json({ rules: filtered });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memuat rules.' }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = ruleSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const data = parsed.data;
    const account = await getOwnedAccount(user.id, data.instagramAccountId);
    if (!account) {
      return Response.json({ error: 'Akun Instagram tidak ditemukan atau bukan milik Anda.' }, { status: 403 });
    }

    const keywords = normalizeKeywords(data.keywords);
    if (keywords.length === 0) {
      return Response.json({ error: 'Minimal 1 kata kunci wajib diisi.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const created = await prisma.autoReplyRule.create({
      data: {
        instagramAccountId: account.id,
        name: data.name,
        description: data.description || null,
        channel: data.channel,
        matchType: data.matchType,
        keywords,
        replyText: data.replyText,
        replyMediaType: data.replyMediaType,
        replyMediaUrl: data.replyMediaType === 'NONE' ? null : data.replyMediaUrl || null,
        priority: data.priority,
        isActive: data.isActive,
        stopAutomation: data.stopAutomation,
        conditions:
          data.conditions.length > 0
            ? {
                create: data.conditions.map((c) => ({
                  conditionType: c.conditionType,
                  operator: c.operator,
                  conditionValue: c.conditionValue,
                  logicalGroup: c.logicalGroup
                }))
              }
            : undefined
      },
      include: {
        conditions: true,
        instagramAccount: { select: { id: true, username: true } }
      }
    });

    await recordActivityLog({
      instagramAccountId: account.id,
      activityType: 'RULE_CREATED',
      description: `Rule baru "${created.name}" dibuat (prioritas ${created.priority}).`
    });

    return Response.json({ rule: created }, { status: 201 });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal menyimpan rule.' }, { status: 500 });
  }
}

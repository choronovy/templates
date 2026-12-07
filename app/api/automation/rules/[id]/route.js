import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedRule } from '@/lib/security/permissions';
import { formatZodError, normalizeKeywords, ruleSchema } from '@/lib/security/validation';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function PATCH(request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const existing = await getOwnedRule(user.id, id);
  if (!existing) {
    return Response.json({ error: 'Rule tidak ditemukan.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }

  const prisma = getPrisma();

  // Fast toggle of isActive without requiring full payload
  if (Object.keys(body).length === 1 && typeof body.isActive === 'boolean') {
    const updated = await prisma.autoReplyRule.update({
      where: { id: existing.id },
      data: { isActive: body.isActive },
      include: {
        conditions: true,
        instagramAccount: { select: { id: true, username: true } }
      }
    });

    await recordActivityLog({
      instagramAccountId: existing.instagramAccountId,
      activityType: 'RULE_TOGGLED',
      description: `Rule "${existing.name}" ${updated.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`
    });

    return Response.json({ rule: updated });
  }

  const parsed = ruleSchema.safeParse({
    ...body,
    instagramAccountId: existing.instagramAccountId
  });
  if (!parsed.success) {
    return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }

  const data = parsed.data;
  const keywords = normalizeKeywords(data.keywords);
  if (keywords.length === 0) {
    return Response.json({ error: 'Minimal 1 kata kunci wajib diisi.' }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.autoReplyCondition.deleteMany({ where: { ruleId: existing.id } });
    return tx.autoReplyRule.update({
      where: { id: existing.id },
      data: {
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
  });

  await recordActivityLog({
    instagramAccountId: existing.instagramAccountId,
    activityType: 'RULE_UPDATED',
    description: `Rule "${updated.name}" diperbarui.`
  });

  return Response.json({ rule: updated });
}

export async function DELETE(_request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const existing = await getOwnedRule(user.id, id);
  if (!existing) {
    return Response.json({ error: 'Rule tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();
  await prisma.autoReplyRule.delete({ where: { id: existing.id } });

  await recordActivityLog({
    instagramAccountId: existing.instagramAccountId,
    activityType: 'RULE_DELETED',
    description: `Rule "${existing.name}" dihapus.`
  });

  return Response.json({ ok: true });
}

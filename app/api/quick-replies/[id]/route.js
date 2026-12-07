import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedQuickReply } from '@/lib/security/permissions';

export async function DELETE(_request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const existing = await getOwnedQuickReply(user.id, id);
  if (!existing) {
    return Response.json({ error: 'Quick reply tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();
  await prisma.quickReply.delete({ where: { id: existing.id } });
  return Response.json({ ok: true });
}

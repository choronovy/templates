import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedConversation } from '@/lib/security/permissions';
import { formatZodError, handoverSchema } from '@/lib/security/validation';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const conversation = await getOwnedConversation(user.id, id);
  if (!conversation) {
    return Response.json({ error: 'Percakapan tidak ditemukan.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = handoverSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }

  const prisma = getPrisma();
  const nextStatus = parsed.data.handoverStatus;

  const updated = await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      handoverStatus: nextStatus,
      handoverAt: nextStatus === 'HUMAN' ? new Date() : null
    }
  });

  await recordActivityLog({
    instagramAccountId: conversation.instagramAccountId,
    activityType: nextStatus === 'HUMAN' ? 'HUMAN_HANDOVER_ENABLED' : 'HUMAN_HANDOVER_RESUMED_BOT',
    description:
      nextStatus === 'HUMAN'
        ? `Admin mengambil alih percakapan dengan ${conversation.participantUsername || conversation.participantId} (auto-reply dijeda).`
        : `Percakapan dengan ${conversation.participantUsername || conversation.participantId} dikembalikan ke bot otomatis.`
  });

  return Response.json({ conversation: updated });
}

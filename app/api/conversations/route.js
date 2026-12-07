import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const prisma = getPrisma();
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId') || '';
  const handover = searchParams.get('handover') || 'all';
  const q = (searchParams.get('q') || '').trim().toLowerCase();

  const where = {
    instagramAccount: { userId: user.id }
  };
  if (accountId) where.instagramAccountId = accountId;
  if (handover === 'BOT' || handover === 'HUMAN') where.handoverStatus = handover;

  const conversations = await prisma.conversation.findMany({
    where,
    include: {
      instagramAccount: {
        select: { id: true, username: true, connectionStatus: true }
      }
    },
    orderBy: [{ lastMessageAt: 'desc' }, { createdAt: 'desc' }]
  });

  const filtered = q
    ? conversations.filter(
        (c) =>
          (c.participantUsername || '').toLowerCase().includes(q) ||
          c.participantId.toLowerCase().includes(q) ||
          (c.lastMessagePreview || '').toLowerCase().includes(q)
      )
    : conversations;

  return Response.json(
    { conversations: filtered },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

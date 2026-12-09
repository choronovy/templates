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
      },
      messages: {
        select: { direction: true },
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    },
    orderBy: [{ lastMessageAt: 'desc' }, { createdAt: 'desc' }]
  });

  const mapped = conversations.map(({ messages, ...rest }) => ({
    ...rest,
    lastMessageDirection: messages?.[0]?.direction || null
  }));

  const filtered = q
    ? mapped.filter(
        (c) =>
          (c.participantUsername || '').toLowerCase().includes(q) ||
          c.participantId.toLowerCase().includes(q) ||
          (c.lastMessagePreview || '').toLowerCase().includes(q)
      )
    : mapped;

  return Response.json(
    { conversations: filtered },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

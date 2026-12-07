import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedConversation } from '@/lib/security/permissions';
import { isWithinMessagingWindow } from '@/lib/instagram/messaging';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const conversation = await getOwnedConversation(user.id, id);
  if (!conversation) {
    return Response.json({ error: 'Percakapan tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();

  if (conversation.unreadCount > 0) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { unreadCount: 0 }
    });
  }

  const messages = await prisma.message.findMany({
    where: {
      conversationId: conversation.id,
      deleteAfter: { gt: new Date() }
    },
    orderBy: { createdAt: 'asc' }
  });

  return Response.json(
    {
      conversation: {
        id: conversation.id,
        instagramAccountId: conversation.instagramAccountId,
        accountUsername: conversation.instagramAccount.username,
        accountStatus: conversation.instagramAccount.connectionStatus,
        participantId: conversation.participantId,
        participantUsername: conversation.participantUsername,
        handoverStatus: conversation.handoverStatus,
        handoverAt: conversation.handoverAt,
        lastMessageAt: conversation.lastMessageAt,
        lastUserMessageAt: conversation.lastUserMessageAt,
        expiresAt: conversation.expiresAt,
        windowActive: isWithinMessagingWindow(conversation.lastUserMessageAt)
      },
      messages
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

import { requireApiUser } from '@/lib/auth';
import { syncZernioInboxForUser } from '@/lib/zernio/inboxSync';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const activeConversationId = typeof body?.conversationId === 'string' ? body.conversationId : '';
    const result = await syncZernioInboxForUser(user.id, { activeConversationId });
    return Response.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' }
    });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal menyinkronkan inbox Zernio.' }, { status: 500 });
  }
}

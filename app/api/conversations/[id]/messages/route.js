import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedConversation } from '@/lib/security/permissions';
import { formatZodError, sendMessageSchema } from '@/lib/security/validation';
import { sendInstagramMessage } from '@/lib/instagram/messaging';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rl = checkRateLimit(`send:${user.id}:${getClientIp(request)}`, { limit: 40, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ error: 'Terlalu banyak permintaan kirim pesan. Coba lagi sebentar.' }, { status: 429 });
  }

  const { id } = await params;
  const conversation = await getOwnedConversation(user.id, id);
  if (!conversation) {
    return Response.json({ error: 'Percakapan tidak ditemukan.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }

  const { messageType, messageText, mediaUrl } = parsed.data;
  if (messageType === 'TEXT' && !messageText) {
    return Response.json({ error: 'Teks pesan tidak boleh kosong.' }, { status: 400 });
  }
  if ((messageType === 'IMAGE' || messageType === 'VIDEO') && !mediaUrl) {
    return Response.json({ error: 'URL media HTTPS wajib diisi untuk mengirim gambar/video.' }, { status: 400 });
  }

  const prisma = getPrisma();
  const settings = await prisma.botSetting.findUnique({
    where: { instagramAccountId: conversation.instagramAccountId }
  });

  try {
    const result = await sendInstagramMessage({
      account: conversation.instagramAccount,
      conversation,
      messageType,
      messageText,
      mediaUrl: mediaUrl || null,
      retentionDays: settings?.retentionDays || 30
    });

    return Response.json({ message: result.message, deduplicated: result.deduplicated }, { status: 201 });
  } catch (err) {
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 502;
    return Response.json({ error: err?.message || 'Gagal mengirim pesan melalui Meta API.' }, { status });
  }
}

import { requireApiUser } from '@/lib/auth';
import { getOwnedAccount } from '@/lib/security/permissions';
import { runRetentionCleanup } from '@/lib/services/cleanup';

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const accountId = String(body?.instagramAccountId || '').trim();
  if (!accountId) {
    return Response.json({ error: 'Akun Instagram wajib dipilih.' }, { status: 400 });
  }

  const account = await getOwnedAccount(user.id, accountId);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 403 });
  }

  const summary = await runRetentionCleanup({ instagramAccountId: account.id });
  return Response.json({ ok: true, summary });
}

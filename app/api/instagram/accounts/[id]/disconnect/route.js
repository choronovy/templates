import { requireApiUser } from '@/lib/auth';
import { getOwnedAccount } from '@/lib/security/permissions';
import { getPrisma } from '@/lib/prisma';
import { disconnectZernioAccount } from '@/lib/zernio/oauth';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const account = await getOwnedAccount(user.id, id);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();
  const body = await request.json().catch(() => ({}));
  const shouldDelete = Boolean(body?.permanentDelete);

  if (account.provider === 'ZERNIO' && account.externalAccountId) {
    try {
      await disconnectZernioAccount(account.externalAccountId);
    } catch (_) {
      // Proceed with local disconnection even if Zernio already removed the account
    }
  }

  if (shouldDelete) {
    await recordActivityLog({
      instagramAccountId: null,
      activityType: 'ACCOUNT_REMOVED',
      description: `Akun @${account.username} dihapus dari workspace oleh pengguna.`
    });
    await prisma.instagramAccount.delete({ where: { id: account.id } });
    return Response.json({ ok: true, deleted: true });
  }

  const updated = await prisma.instagramAccount.update({
    where: { id: account.id },
    data: {
      connectionStatus: 'DISCONNECTED',
      accessTokenEncrypted: '',
      tokenExpiresAt: null,
      lastError: null
    },
    select: {
      id: true,
      username: true,
      connectionStatus: true
    }
  });

  await recordActivityLog({
    instagramAccountId: account.id,
    activityType: 'ACCOUNT_DISCONNECTED',
    description: `Koneksi akun @${account.username} diputus secara manual.`
  });

  return Response.json({ ok: true, account: updated });
}

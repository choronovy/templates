import { requireApiUser } from '@/lib/auth';
import { getOwnedAccount } from '@/lib/security/permissions';
import { getPrisma } from '@/lib/prisma';
import { decryptSecret, encryptSecret } from '@/lib/encryption';
import { fetchInstagramProfile, refreshLongLivedToken } from '@/lib/instagram/oauth';
import { recordActivityLog } from '@/lib/services/activityLog';

export async function POST(_request, { params }) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const account = await getOwnedAccount(user.id, id);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 404 });
  }

  const prisma = getPrisma();
  try {
    const currentToken = decryptSecret(account.accessTokenEncrypted);
    const refreshed = await refreshLongLivedToken(currentToken);
    const profile = await fetchInstagramProfile(refreshed.accessToken);

    const updated = await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        username: profile.username || account.username,
        accessTokenEncrypted: encryptSecret(refreshed.accessToken),
        tokenType: refreshed.tokenType,
        tokenExpiresAt: refreshed.expiresAt,
        connectionStatus: profile.eligible ? 'CONNECTED' : 'ERROR',
        lastError: profile.eligible ? null : `Tipe akun berubah menjadi ${profile.accountType}`,
        lastSyncedAt: new Date()
      },
      select: {
        id: true,
        instagramUserId: true,
        username: true,
        accountType: true,
        tokenExpiresAt: true,
        connectionStatus: true,
        lastError: true,
        lastSyncedAt: true
      }
    });

    await recordActivityLog({
      instagramAccountId: account.id,
      activityType: 'TOKEN_REFRESHED',
      description: `Token akses untuk @${updated.username} berhasil diperbarui.`
    });

    return Response.json({ account: updated });
  } catch (err) {
    const errMsg = err?.message || 'Gagal memperbarui token Instagram.';
    await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        connectionStatus: Number(err?.code) === 190 ? 'EXPIRED' : 'ERROR',
        lastError: errMsg
      }
    });
    await recordActivityLog({
      instagramAccountId: account.id,
      activityType: 'TOKEN_REFRESH_FAILED',
      description: `Gagal refresh token @${account.username}: ${errMsg}`
    });
    return Response.json({ error: errMsg }, { status: 400 });
  }
}

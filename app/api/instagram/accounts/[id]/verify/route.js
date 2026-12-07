import { requireApiUser } from '@/lib/auth';
import { getOwnedAccount } from '@/lib/security/permissions';
import { getPrisma } from '@/lib/prisma';
import { decryptSecret } from '@/lib/encryption';
import { fetchInstagramProfile } from '@/lib/instagram/oauth';
import { fetchZernioInstagramAccounts } from '@/lib/zernio/oauth';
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

  if (account.provider === 'ZERNIO') {
    try {
      const remoteList = await fetchZernioInstagramAccounts({ profileId: account.externalProfileId || '' });
      const matched = remoteList.find((a) => a.externalAccountId === account.externalAccountId);

      const nextStatus = matched && matched.isActive ? 'CONNECTED' : 'DISCONNECTED';
      const nextError =
        matched && matched.isActive
          ? null
          : 'Akun tidak ditemukan atau sudah terputus di Zernio. Silakan hubungkan ulang.';

      const updated = await prisma.instagramAccount.update({
        where: { id: account.id },
        data: {
          username: matched?.username || account.username,
          accountType: matched?.accountType || account.accountType,
          connectionStatus: nextStatus,
          lastError: nextError,
          lastSyncedAt: new Date()
        },
        select: {
          id: true,
          username: true,
          connectionStatus: true,
          lastError: true,
          lastSyncedAt: true
        }
      });

      await recordActivityLog({
        instagramAccountId: account.id,
        activityType: 'ACCOUNT_VERIFIED',
        description: `Status koneksi Zernio @${updated.username} diverifikasi: ${updated.connectionStatus}.`
      });

      if (nextStatus !== 'CONNECTED') {
        return Response.json({ error: nextError, account: updated }, { status: 400 });
      }
      return Response.json({ account: updated });
    } catch (err) {
      const errMsg = err?.message || 'Gagal memverifikasi akun ke Zernio API.';
      await prisma.instagramAccount.update({
        where: { id: account.id },
        data: { connectionStatus: 'ERROR', lastError: errMsg }
      });
      return Response.json({ error: errMsg }, { status: 400 });
    }
  }

  if (!account.accessTokenEncrypted) {
    return Response.json({ error: 'Akun belum memiliki token aktif. Silakan hubungkan ulang via OAuth.' }, { status: 400 });
  }

  try {
    const token = decryptSecret(account.accessTokenEncrypted);
    const profile = await fetchInstagramProfile(token);

    const nextStatus = profile.eligible ? 'CONNECTED' : 'ERROR';
    const nextError = profile.eligible
      ? null
      : `Tipe akun terdeteksi sebagai ${profile.accountType || 'PERSONAL'} (wajib Business atau Creator).`;

    const updated = await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        username: profile.username || account.username,
        accountType: profile.accountType === 'BUSINESS' ? 'BUSINESS' : 'CREATOR',
        connectionStatus: nextStatus,
        lastError: nextError,
        lastSyncedAt: new Date()
      },
      select: {
        id: true,
        username: true,
        connectionStatus: true,
        lastError: true,
        lastSyncedAt: true
      }
    });

    await recordActivityLog({
      instagramAccountId: account.id,
      activityType: 'ACCOUNT_VERIFIED',
      description: `Status koneksi @${updated.username} diverifikasi: ${updated.connectionStatus}.`
    });

    return Response.json({ account: updated });
  } catch (err) {
    const errMsg = err?.message || 'Verifikasi koneksi ke Meta API gagal.';
    const isAuthFailure = Number(err?.code) === 190 || err?.status === 401;
    const status = isAuthFailure ? 'REVOKED' : 'ERROR';

    await prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        connectionStatus: status,
        lastError: errMsg
      }
    });

    await recordActivityLog({
      instagramAccountId: account.id,
      activityType: 'ACCOUNT_VERIFICATION_FAILED',
      description: `Verifikasi koneksi @${account.username} gagal (${status}): ${errMsg}`
    });

    return Response.json({ error: errMsg, connectionStatus: status }, { status: 400 });
  }
}

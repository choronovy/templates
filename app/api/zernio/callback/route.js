import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { ensureEnvLoaded } from '@/lib/env';
import { getPrisma } from '@/lib/prisma';
import { verifyOAuthStateToken } from '@/lib/instagram/oauth';
import { fetchZernioInstagramAccounts } from '@/lib/zernio/oauth';
import { recordActivityLog } from '@/lib/services/activityLog';
import { buildPublicUrl } from '@/lib/url';

const ZERNIO_STATE_COOKIE = 'chronovyr_zernio_state';

function redirectAccounts(request, params) {
  const target = buildPublicUrl('/accounts', request);
  for (const [k, v] of Object.entries(params)) {
    if (v) target.searchParams.set(k, v);
  }
  return NextResponse.redirect(target);
}

export async function GET(request) {
  ensureEnvLoaded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildPublicUrl('/login?error=session_expired', request));
  }

  const cookieStore = await cookies();
  const stateToken = cookieStore.get(ZERNIO_STATE_COOKIE)?.value || '';
  cookieStore.delete(ZERNIO_STATE_COOKIE);

  if (!verifyOAuthStateToken(stateToken, user.id)) {
    return redirectAccounts(request, {
      oauth_error: 'Sesi otorisasi Zernio tidak valid atau sudah kedaluwarsa. Silakan coba lagi.'
    });
  }

  const { searchParams } = new URL(request.url);
  const error = searchParams.get('error') || searchParams.get('error_description');
  if (error) {
    return redirectAccounts(request, { oauth_error: error });
  }

  const accountId = searchParams.get('accountId') || '';
  const profileId = searchParams.get('profileId') || '';
  const usernameHint = (searchParams.get('username') || '').replace(/^@/, '');

  if (!accountId) {
    return redirectAccounts(request, {
      oauth_error: 'Callback Zernio tidak menyertakan accountId. Koneksi belum berhasil.'
    });
  }

  try {
    // Verify the connected account directly with Zernio API before persisting
    const remoteAccounts = await fetchZernioInstagramAccounts({ profileId });
    const matched = remoteAccounts.find((a) => a.externalAccountId === accountId);

    if (!matched || !matched.isActive) {
      return redirectAccounts(request, {
        oauth_error: 'Akun Instagram belum terverifikasi aktif di Zernio.'
      });
    }

    const prisma = getPrisma();
    const existingByExternal = await prisma.instagramAccount.findFirst({
      where: {
        OR: [{ externalAccountId: matched.externalAccountId }, { instagramUserId: matched.instagramUserId }]
      }
    });

    if (existingByExternal && existingByExternal.userId !== user.id) {
      return redirectAccounts(request, {
        oauth_error: 'Akun Instagram ini sudah terhubung dengan pengguna lain.'
      });
    }

    const finalUsername = matched.username || usernameHint || matched.instagramUserId;

    const saved = existingByExternal
      ? await prisma.instagramAccount.update({
          where: { id: existingByExternal.id },
          data: {
            provider: 'ZERNIO',
            externalAccountId: matched.externalAccountId,
            externalProfileId: matched.externalProfileId || profileId || null,
            instagramUserId: matched.instagramUserId,
            username: finalUsername,
            accountType: matched.accountType,
            accessTokenEncrypted: 'MANAGED_BY_ZERNIO',
            connectionStatus: 'CONNECTED',
            lastError: null,
            lastSyncedAt: new Date()
          }
        })
      : await prisma.instagramAccount.create({
          data: {
            userId: user.id,
            provider: 'ZERNIO',
            externalAccountId: matched.externalAccountId,
            externalProfileId: matched.externalProfileId || profileId || null,
            instagramUserId: matched.instagramUserId,
            username: finalUsername,
            accountType: matched.accountType,
            accessTokenEncrypted: 'MANAGED_BY_ZERNIO',
            scopes: 'zernio:instagram_inbox',
            connectionStatus: 'CONNECTED',
            lastSyncedAt: new Date(),
            botSetting: {
              create: {
                isBotEnabled: true,
                isAutoReplyEnabled: true,
                timezone: 'Asia/Jakarta',
                retentionDays: 30,
                logRetentionDays: 14
              }
            }
          }
        });

    await recordActivityLog({
      instagramAccountId: saved.id,
      activityType: 'ACCOUNT_CONNECTED',
      description: `Akun @${saved.username} (${saved.accountType}) terhubung melalui Zernio.`
    });

    return redirectAccounts(request, { connected: saved.username });
  } catch (err) {
    return redirectAccounts(request, {
      oauth_error: err?.message || 'Gagal memverifikasi akun Instagram di Zernio.'
    });
  }
}

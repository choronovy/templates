import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { encryptSecret } from '@/lib/encryption';
import {
  exchangeCodeForShortLivedToken,
  exchangeForLongLivedToken,
  fetchInstagramProfile,
  verifyOAuthStateToken
} from '@/lib/instagram/oauth';
import { recordActivityLog } from '@/lib/services/activityLog';
import { buildPublicUrl } from '@/lib/url';

function redirectAccounts(request, params) {
  const target = buildPublicUrl('/accounts', request);
  for (const [k, v] of Object.entries(params)) {
    if (v) target.searchParams.set(k, v);
  }
  return NextResponse.redirect(target);
}

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildPublicUrl('/login?error=session_expired', request));
  }

  const { searchParams } = new URL(request.url);
  const errorReason = searchParams.get('error_reason') || searchParams.get('error');
  const errorDescription = searchParams.get('error_description');
  if (errorReason) {
    return redirectAccounts(request, {
      oauth_error: errorDescription || 'Otorisasi Instagram dibatalkan atau ditolak.'
    });
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (!code || !state || !verifyOAuthStateToken(state, user.id)) {
    return redirectAccounts(request, {
      oauth_error: 'Parameter state OAuth tidak valid atau sudah kedaluwarsa.'
    });
  }

  try {
    const shortToken = await exchangeCodeForShortLivedToken(code);
    const longToken = await exchangeForLongLivedToken(shortToken.accessToken);
    const profile = await fetchInstagramProfile(longToken.accessToken);

    if (!profile.eligible) {
      return redirectAccounts(request, {
        oauth_error: `Akun @${profile.username || 'Instagram'} bertipe ${profile.accountType || 'PERSONAL'}. Hanya akun Business atau Creator yang didukung oleh Instagram Messaging API.`
      });
    }

    const prisma = getPrisma();
    const existingByIgId = await prisma.instagramAccount.findUnique({
      where: { instagramUserId: profile.instagramUserId }
    });

    if (existingByIgId && existingByIgId.userId !== user.id) {
      return redirectAccounts(request, {
        oauth_error: 'Akun Instagram ini sudah terhubung dengan pengguna lain.'
      });
    }

    const encryptedToken = encryptSecret(longToken.accessToken);
    const mappedType = profile.accountType === 'BUSINESS' ? 'BUSINESS' : 'CREATOR';

    const account = await prisma.instagramAccount.upsert({
      where: { instagramUserId: profile.instagramUserId },
      update: {
        username: profile.username,
        accountType: mappedType,
        accessTokenEncrypted: encryptedToken,
        tokenType: longToken.tokenType,
        scopes: 'instagram_business_basic,instagram_business_manage_messages',
        tokenExpiresAt: longToken.expiresAt,
        connectionStatus: 'CONNECTED',
        lastError: null,
        lastSyncedAt: new Date()
      },
      create: {
        userId: user.id,
        instagramUserId: profile.instagramUserId,
        username: profile.username,
        accountType: mappedType,
        accessTokenEncrypted: encryptedToken,
        tokenType: longToken.tokenType,
        scopes: 'instagram_business_basic,instagram_business_manage_messages',
        tokenExpiresAt: longToken.expiresAt,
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
      instagramAccountId: account.id,
      activityType: 'ACCOUNT_CONNECTED',
      description: `Akun @${account.username} (${account.accountType}) berhasil dihubungkan melalui Meta OAuth.`
    });

    return redirectAccounts(request, { connected: account.username });
  } catch (err) {
    return redirectAccounts(request, {
      oauth_error: err?.message || 'Gagal menyelesaikan otorisasi akun Instagram.'
    });
  }
}

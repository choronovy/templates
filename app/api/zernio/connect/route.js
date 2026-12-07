import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth';
import { createOAuthStateToken } from '@/lib/instagram/oauth';
import { getZernioConfig } from '@/lib/zernio/client';
import { getZernioInstagramConnectUrl, resolveZernioProfileId } from '@/lib/zernio/oauth';
import { buildPublicUrl } from '@/lib/url';

const ZERNIO_STATE_COOKIE = 'chronovyr_zernio_state';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const isJsonMode = url.searchParams.get('mode') === 'json';
  const cfg = getZernioConfig();

  if (!cfg.isConfigured) {
    const errText = 'Konfigurasi Zernio belum lengkap di server (.env): ZERNIO_API_KEY dan ZERNIO_REDIRECT_URI.';
    if (isJsonMode) {
      return Response.json({ error: errText, missingConfig: true }, { status: 503 });
    }
    const target = buildPublicUrl('/accounts', request);
    target.searchParams.set('oauth_error', errText);
    return NextResponse.redirect(target);
  }

  try {
    const profileId = await resolveZernioProfileId(user);
    const stateToken = createOAuthStateToken(user.id);
    const cookieStore = await cookies();
    cookieStore.set(ZERNIO_STATE_COOKIE, stateToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 900
    });

    const authorizeUrl = await getZernioInstagramConnectUrl({
      profileId,
      redirectUrl: cfg.redirectUri,
      loginMethod: url.searchParams.get('loginMethod') || 'instagram_login'
    });

    if (isJsonMode) {
      return Response.json({ authorizeUrl });
    }
    return NextResponse.redirect(authorizeUrl);
  } catch (err) {
    const errText = err?.message || 'Gagal memulai koneksi Instagram melalui Zernio.';
    if (isJsonMode) {
      return Response.json({ error: errText }, { status: 500 });
    }
    const target = buildPublicUrl('/accounts', request);
    target.searchParams.set('oauth_error', errText);
    return NextResponse.redirect(target);
  }
}

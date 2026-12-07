import { NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth';
import {
  buildInstagramAuthorizeUrl,
  createOAuthStateToken,
  getMetaOAuthConfig
} from '@/lib/instagram/oauth';
import { buildPublicUrl } from '@/lib/url';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const isJsonMode = url.searchParams.get('mode') === 'json';

  const cfg = getMetaOAuthConfig();
  if (!cfg.isConfigured) {
    const errText =
      'Konfigurasi Meta OAuth belum lengkap di server (.env): META_APP_ID, META_APP_SECRET, META_REDIRECT_URI.';
    if (isJsonMode) {
      return Response.json({ error: errText, missingConfig: true }, { status: 503 });
    }
    const target = buildPublicUrl('/accounts', request);
    target.searchParams.set('oauth_error', errText);
    return NextResponse.redirect(target);
  }

  try {
    const stateToken = createOAuthStateToken(user.id);
    const authorizeUrl = buildInstagramAuthorizeUrl(stateToken);
    if (isJsonMode) {
      return Response.json({ authorizeUrl });
    }
    return NextResponse.redirect(authorizeUrl);
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memulai otorisasi Meta OAuth.' }, { status: 500 });
  }
}

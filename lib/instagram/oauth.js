import crypto from 'node:crypto';
import { graphRequest, MetaApiError } from './client.js';

const INSTAGRAM_SCOPES = ['instagram_business_basic', 'instagram_business_manage_messages'];

export function getMetaOAuthConfig() {
  const appId = (process.env.META_APP_ID || '').trim();
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  const redirectUri = (process.env.META_REDIRECT_URI || '').trim();
  return {
    appId,
    appSecret,
    redirectUri,
    isConfigured: Boolean(appId && appSecret && redirectUri)
  };
}

/**
 * Generates a signed OAuth state token bound to the current user ID to prevent CSRF.
 */
export function createOAuthStateToken(userId) {
  const secret = process.env.SESSION_SECRET || process.env.ENCRYPTION_KEY || '';
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET must be configured before starting OAuth.');
  }
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ userId, nonce, ts: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOAuthStateToken(stateToken, expectedUserId, maxAgeMs = 15 * 60_000) {
  const secret = process.env.SESSION_SECRET || process.env.ENCRYPTION_KEY || '';
  if (!secret || !stateToken || typeof stateToken !== 'string') return false;
  const parts = stateToken.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.userId !== expectedUserId) return false;
    if (Date.now() - Number(data.ts || 0) > maxAgeMs) return false;
    return true;
  } catch (_) {
    return false;
  }
}

export function buildInstagramAuthorizeUrl(stateToken) {
  const { appId, redirectUri, isConfigured } = getMetaOAuthConfig();
  if (!isConfigured) {
    throw new Error('META_APP_ID, META_APP_SECRET, and META_REDIRECT_URI must be configured.');
  }
  const url = new URL('https://www.instagram.com/oauth/authorize');
  url.searchParams.set('enable_fb_login', '0');
  url.searchParams.set('force_authentication', '1');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', INSTAGRAM_SCOPES.join(','));
  url.searchParams.set('state', stateToken);
  return url.toString();
}

export async function exchangeCodeForShortLivedToken(code) {
  const { appId, appSecret, redirectUri, isConfigured } = getMetaOAuthConfig();
  if (!isConfigured) {
    throw new Error('Meta OAuth environment variables are not configured.');
  }

  const form = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code
  });

  const res = await fetch('https://api.instagram.com/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.error_message || !data.access_token) {
    throw new MetaApiError(data.error_message || data.error?.message || 'Failed to exchange OAuth code', {
      status: res.status || 400
    });
  }

  return {
    accessToken: data.access_token,
    userId: String(data.user_id || '')
  };
}

export async function exchangeForLongLivedToken(shortLivedToken) {
  const { appSecret } = getMetaOAuthConfig();
  const data = await graphRequest('/access_token', {
    method: 'GET',
    query: {
      grant_type: 'ig_exchange_token',
      client_secret: appSecret,
      access_token: shortLivedToken
    }
  });

  const expiresInSec = Number(data.expires_in || 5184000); // default 60 days
  return {
    accessToken: data.access_token,
    tokenType: data.token_type || 'bearer',
    expiresAt: new Date(Date.now() + expiresInSec * 1000)
  };
}

export async function refreshLongLivedToken(currentToken) {
  const data = await graphRequest('/refresh_access_token', {
    method: 'GET',
    query: {
      grant_type: 'ig_refresh_token',
      access_token: currentToken
    }
  });

  const expiresInSec = Number(data.expires_in || 5184000);
  return {
    accessToken: data.access_token,
    tokenType: data.token_type || 'bearer',
    expiresAt: new Date(Date.now() + expiresInSec * 1000)
  };
}

export async function fetchInstagramProfile(accessToken) {
  const data = await graphRequest('/me', {
    method: 'GET',
    accessToken,
    query: {
      fields: 'id,user_id,username,account_type'
    }
  });

  const accountType = String(data.account_type || '').toUpperCase();
  const eligible = ['BUSINESS', 'MEDIA_CREATOR', 'CREATOR'].includes(accountType);

  return {
    instagramUserId: String(data.user_id || data.id || ''),
    scopedId: String(data.id || ''),
    username: data.username || '',
    accountType,
    eligible
  };
}

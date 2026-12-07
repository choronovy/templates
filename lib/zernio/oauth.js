import { getZernioConfig, zernioRequest, ZernioApiError } from './client.js';

/**
 * Resolves a Zernio profileId for the user (from env ZERNIO_PROFILE_ID,
 * existing profiles in Zernio, or by creating one).
 */
export async function resolveZernioProfileId(user) {
  const cfg = getZernioConfig();
  if (cfg.profileId) return cfg.profileId;

  const listRes = await zernioRequest('/profiles', { method: 'GET' });
  const profiles = Array.isArray(listRes?.profiles)
    ? listRes.profiles
    : Array.isArray(listRes?.data)
    ? listRes.data
    : Array.isArray(listRes)
    ? listRes
    : [];

  const targetName = `workspace_${user.id}`;
  const existing = profiles.find((p) => p?.name === targetName) || profiles[0];
  if (existing) {
    return String(existing.id || existing._id || '');
  }

  const created = await zernioRequest('/profiles', {
    method: 'POST',
    body: {
      name: targetName,
      description: `Workspace for ${user.email || user.id}`
    }
  });

  const profileObj = created?.profile || created?.data || created;
  const createdId = String(profileObj?.id || profileObj?._id || '');
  if (!createdId) {
    throw new ZernioApiError('Gagal membuat atau menemukan Profile ID di Zernio.', { status: 502 });
  }
  return createdId;
}

/**
 * Requests an official Zernio Instagram OAuth connect URL.
 */
export async function getZernioInstagramConnectUrl({ profileId, redirectUrl, loginMethod = 'instagram_login' }) {
  const data = await zernioRequest('/connect/instagram', {
    method: 'GET',
    query: {
      profileId,
      redirect_url: redirectUrl,
      loginMethod
    }
  });

  const authUrl = data?.authUrl || data?.data?.authUrl || data?.url;
  if (!authUrl) {
    throw new ZernioApiError('Zernio tidak mengembalikan authUrl untuk koneksi Instagram.', { status: 502 });
  }
  return authUrl;
}

/**
 * Lists connected Instagram accounts from Zernio to verify connection state server-side.
 */
export async function fetchZernioInstagramAccounts({ profileId = '' } = {}) {
  const data = await zernioRequest('/accounts', {
    method: 'GET',
    query: {
      profileId: profileId || undefined,
      platform: 'instagram'
    }
  });

  const list = Array.isArray(data?.accounts)
    ? data.accounts
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  return list.map((acc) => ({
    externalAccountId: String(acc.id || acc._id || ''),
    externalProfileId: String(acc.profileId || acc.profile || profileId || ''),
    instagramUserId: String(acc.platformUserId || acc.accountId || acc.id || acc._id || ''),
    username: String(acc.username || acc.displayName || '').replace(/^@/, ''),
    accountType: String(acc.accountType || 'BUSINESS').toUpperCase() === 'CREATOR' ? 'CREATOR' : 'BUSINESS',
    isActive: acc.isActive !== false && acc.status !== 'disconnected'
  }));
}

export async function disconnectZernioAccount(externalAccountId) {
  if (!externalAccountId) return null;
  return zernioRequest(`/accounts/${encodeURIComponent(externalAccountId)}`, {
    method: 'DELETE'
  });
}

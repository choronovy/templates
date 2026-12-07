import { ensureEnvLoaded } from '../env.js';

const ZERNIO_BASE_URL = 'https://zernio.com/api/v1';
const REQUEST_TIMEOUT_MS = 12_000;

export function getZernioConfig() {
  ensureEnvLoaded();
  const apiKey = (process.env.ZERNIO_API_KEY || '').trim();
  const profileId = (process.env.ZERNIO_PROFILE_ID || '').trim();
  const redirectUri = (process.env.ZERNIO_REDIRECT_URI || '').trim();
  const webhookSecret = (process.env.ZERNIO_WEBHOOK_SECRET || '').trim();

  return {
    apiKey,
    profileId,
    redirectUri,
    webhookSecret,
    isConfigured: Boolean(apiKey && redirectUri)
  };
}

export class ZernioApiError extends Error {
  constructor(message, { status = 500, isTransient = false } = {}) {
    super(message);
    this.name = 'ZernioApiError';
    this.status = status;
    this.isTransient = isTransient;
  }
}

/**
 * Executes an authenticated HTTPS request against Zernio's official v1 API.
 * Never logs or exposes ZERNIO_API_KEY.
 */
export async function zernioRequest(path, { method = 'GET', query = {}, body = null } = {}) {
  const { apiKey } = getZernioConfig();
  if (!apiKey) {
    throw new ZernioApiError('ZERNIO_API_KEY belum dikonfigurasi di server (.env).', { status: 503 });
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${ZERNIO_BASE_URL}${cleanPath}`);

  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${apiKey}`
  };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg = data?.error || data?.message || `Zernio API error (${res.status})`;
      const isTransient = res.status === 429 || res.status >= 500;
      throw new ZernioApiError(errMsg, {
        status: res.status,
        isTransient
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ZernioApiError) throw err;
    const isTimeout = err?.name === 'AbortError';
    throw new ZernioApiError(
      isTimeout ? 'Permintaan ke Zernio API timeout' : err?.message || 'Gagal terhubung ke Zernio API',
      { status: isTimeout ? 504 : 502, isTransient: true }
    );
  } finally {
    clearTimeout(timer);
  }
}

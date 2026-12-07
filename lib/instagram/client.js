const DEFAULT_GRAPH_VERSION = 'v21.0';
const REQUEST_TIMEOUT_MS = 12_000;

export function getGraphApiVersion() {
  return (process.env.META_GRAPH_API_VERSION || DEFAULT_GRAPH_VERSION).trim();
}

export class MetaApiError extends Error {
  constructor(message, { status = 500, code = null, subcode = null, isTransient = false } = {}) {
    super(message);
    this.name = 'MetaApiError';
    this.status = status;
    this.code = code;
    this.subcode = subcode;
    this.isTransient = isTransient;
  }
}

/**
 * Executes an HTTPS request against Meta's official Instagram Graph API.
 * Never logs raw access tokens.
 */
export async function graphRequest(path, { method = 'GET', accessToken, query = {}, body = null } = {}) {
  const version = getGraphApiVersion();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = path.startsWith('/access_token') || path.startsWith('/refresh_access_token')
    ? `https://graph.instagram.com${cleanPath}`
    : `https://graph.instagram.com/${version}${cleanPath}`;

  const url = new URL(baseUrl);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const headers = {
    Accept: 'application/json'
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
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

    if (!res.ok || data?.error) {
      const errObj = data?.error || {};
      const code = errObj.code ?? null;
      const subcode = errObj.error_subcode ?? null;
      // HTTP 429 or 5xx, or Meta transient error codes (1, 2, 4, 17, 613)
      const isTransient =
        res.status === 429 ||
        res.status >= 500 ||
        [1, 2, 4, 17, 613].includes(Number(code));

      throw new MetaApiError(errObj.message || `Meta API error (${res.status})`, {
        status: res.status,
        code,
        subcode,
        isTransient
      });
    }

    return data;
  } catch (err) {
    if (err instanceof MetaApiError) throw err;
    const isTimeout = err?.name === 'AbortError';
    throw new MetaApiError(isTimeout ? 'Meta API request timed out' : err?.message || 'Network error calling Meta API', {
      status: isTimeout ? 504 : 502,
      isTransient: true
    });
  } finally {
    clearTimeout(timer);
  }
}

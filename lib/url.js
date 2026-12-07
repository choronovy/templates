function isLocalHostHeader(host) {
  const clean = String(host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return !clean || clean.startsWith('localhost') || clean.startsWith('127.0.0.1') || clean.startsWith('0.0.0.0');
}

/**
 * Resolves the public external origin (scheme + host) for server-side redirects,
 * avoiding `localhost:3000` leakage behind LiteSpeed/Passenger/Nginx reverse proxies.
 */
export function getPublicOrigin(request) {
  const forwardedHost = request.headers.get('x-forwarded-host') || '';
  const forwardedProto = (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim();

  if (forwardedHost && !isLocalHostHeader(forwardedHost)) {
    const host = forwardedHost.split(',')[0].trim();
    const proto = forwardedProto || 'https';
    return `${proto}://${host}`;
  }

  const hostHeader = request.headers.get('host') || '';
  if (hostHeader && !isLocalHostHeader(hostHeader)) {
    const proto = forwardedProto || (request.url.startsWith('http://') && process.env.NODE_ENV !== 'production' ? 'http' : 'https');
    return `${proto}://${hostHeader}`;
  }

  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      return new URL(appUrl).origin;
    } catch (_) {}
  }

  return new URL(request.url).origin;
}

export function buildPublicUrl(pathname, request) {
  return new URL(pathname, getPublicOrigin(request));
}

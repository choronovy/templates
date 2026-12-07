import crypto from 'node:crypto';
import { runRetentionCleanup } from '@/lib/services/cleanup';

function isAuthorizedCron(request) {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return false;

  const authHeader = request.headers.get('authorization') || '';
  const headerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : request.headers.get('x-cron-secret') || '';

  if (!headerToken) return false;
  const a = Buffer.from(headerToken, 'utf8');
  const b = Buffer.from(secret, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: 'Unauthorized cron invocation.' }, { status: 401 });
  }

  try {
    const summary = await runRetentionCleanup();
    return Response.json({ ok: true, summary });
  } catch (err) {
    return Response.json({ error: err?.message || 'Cleanup failed.' }, { status: 500 });
  }
}

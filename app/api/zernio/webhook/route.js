import { ensureEnvLoaded } from '@/lib/env';
import { verifyZernioSignature } from '@/lib/zernio/webhook';
import { processZernioWebhook } from '@/lib/services/zernioWebhookProcessor';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  ensureEnvLoaded();
  const webhookSecret = (process.env.ZERNIO_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    console.error('[zernio/webhook] ZERNIO_WEBHOOK_SECRET is not configured.');
    return Response.json({ error: 'ZERNIO_WEBHOOK_SECRET is not configured on the server.' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-zernio-signature') || '';
  const headerEventId = request.headers.get('x-zernio-event-id') || '';

  if (!verifyZernioSignature(rawBody, signature, webhookSecret)) {
    console.error('[zernio/webhook] Signature mismatch. Check ZERNIO_WEBHOOK_SECRET in Zernio dashboard & .env.');
    return Response.json({ error: 'Invalid Zernio webhook signature' }, { status: 401 });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch (_) {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  try {
    const result = await processZernioWebhook(payload, headerEventId);
    return Response.json({ received: true, status: result?.status || 'OK' }, { status: 200 });
  } catch (err) {
    console.error('[zernio/webhook] Processing error:', err?.message || err);
    return Response.json({ received: true, error: 'Processing deferred' }, { status: 200 });
  }
}

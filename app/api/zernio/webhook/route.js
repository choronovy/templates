import { after } from 'next/server';
import { ensureEnvLoaded } from '@/lib/env';
import { verifyZernioSignature } from '@/lib/zernio/webhook';
import { processZernioWebhook } from '@/lib/services/zernioWebhookProcessor';

export async function POST(request) {
  ensureEnvLoaded();
  const webhookSecret = (process.env.ZERNIO_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    return Response.json({ error: 'ZERNIO_WEBHOOK_SECRET is not configured on the server.' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-zernio-signature') || '';
  const headerEventId = request.headers.get('x-zernio-event-id') || '';

  if (!verifyZernioSignature(rawBody, signature, webhookSecret)) {
    return Response.json({ error: 'Invalid Zernio webhook signature' }, { status: 401 });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch (_) {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  after(async () => {
    try {
      await processZernioWebhook(payload, headerEventId);
    } catch (err) {
      console.error('[zernio/webhook] Async processing error:', err?.message || err);
    }
  });

  return Response.json({ received: true }, { status: 200 });
}

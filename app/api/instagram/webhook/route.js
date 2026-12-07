import { after } from 'next/server';
import { verifyWebhookChallenge, verifyWebhookSignature } from '@/lib/instagram/webhook';
import { processInstagramWebhook } from '@/lib/services/webhookProcessor';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const configuredToken = (process.env.META_WEBHOOK_VERIFY_TOKEN || '').trim();
  const result = verifyWebhookChallenge(searchParams, configuredToken);

  if (!result.valid) {
    return new Response('Forbidden', { status: 403 });
  }

  return new Response(result.challenge, {
    status: 200,
    headers: { 'Content-Type': 'text/plain' }
  });
}

export async function POST(request) {
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  if (!appSecret) {
    return Response.json({ error: 'META_APP_SECRET is not configured on the server.' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-hub-signature-256') || '';

  if (!verifyWebhookSignature(rawBody, signature, appSecret)) {
    return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch (_) {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  // Acknowledge webhook promptly and process events asynchronously
  after(async () => {
    try {
      await processInstagramWebhook(payload);
    } catch (err) {
      console.error('[instagram/webhook] Async processing error:', err?.message || err);
    }
  });

  return Response.json({ received: true }, { status: 200 });
}

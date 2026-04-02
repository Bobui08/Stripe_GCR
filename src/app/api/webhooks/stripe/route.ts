import Stripe from 'stripe';
import { headers } from 'next/headers';

import { handleStripeWebhookEvent } from '@/features/billing';
import { env } from '@/server/env/env';
import { recordWebhookSnapshot } from '@/server/stripe/debug-store';
import { getStripeServerClient } from '@/server/stripe/client';
import { routes } from '@/shared/constants/routes';

function getEventObjectId(event: Stripe.Event) {
  const object = event.data.object as { id?: string };

  return object.id ?? null;
}

export async function POST(request: Request) {
  const payload = await request.text();
  const headerStore = await headers();
  const signature = headerStore.get('stripe-signature');

  const baseSnapshot = {
    endpoint: routes.apiStripeWebhook,
    receivedAt: new Date().toISOString(),
    payloadSize: payload.length,
    signaturePresent: Boolean(signature),
  };

  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    const responseBody = { error: 'Webhook Stripe chua duoc cau hinh day du.' };

    recordWebhookSnapshot({
      ...baseSnapshot,
      verification: 'failed',
      responseStatus: 503,
      eventId: null,
      eventType: null,
      objectId: null,
      livemode: null,
      error: responseBody.error,
      responseBody,
    });

    return Response.json(responseBody, { status: 503 });
  }

  if (!signature) {
    const responseBody = { error: 'Thieu header stripe-signature.' };

    recordWebhookSnapshot({
      ...baseSnapshot,
      verification: 'failed',
      responseStatus: 400,
      eventId: null,
      eventType: null,
      objectId: null,
      livemode: null,
      error: responseBody.error,
      responseBody,
    });

    return Response.json(responseBody, { status: 400 });
  }

  try {
    const stripe = getStripeServerClient();
    const event = stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);

    await handleStripeWebhookEvent(event);

    const responseBody = {
      received: true,
      eventId: event.id,
      eventType: event.type,
    };

    recordWebhookSnapshot({
      ...baseSnapshot,
      verification: 'passed',
      responseStatus: 200,
      eventId: event.id,
      eventType: event.type,
      objectId: getEventObjectId(event),
      livemode: event.livemode,
      error: null,
      responseBody,
    });

    return Response.json(responseBody);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Loi webhook Stripe khong xac dinh.';
    const responseBody = { error: message };

    recordWebhookSnapshot({
      ...baseSnapshot,
      verification: 'failed',
      responseStatus: 400,
      eventId: null,
      eventType: null,
      objectId: null,
      livemode: null,
      error: message,
      responseBody,
    });

    return Response.json(responseBody, { status: 400 });
  }
}

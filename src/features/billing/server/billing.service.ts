import { randomUUID } from 'node:crypto';

import Stripe from 'stripe';

import { recordStripeDebugEvent, recordViewedSession } from '@/server/stripe/debug-store';
import { getAppBaseUrl } from '@/server/http/get-app-base-url';
import { getStripeServerClient } from '@/server/stripe/client';

import type {
  CheckoutSessionSummary,
  StripeViewedSessionSnapshot,
} from '../types/billing-debug';
import type { CreateCheckoutSessionInput } from '../schemas/create-checkout-session.schema';

type CheckoutMode = 'payment' | 'subscription';
type StripePriceType = 'one_time' | 'recurring';

function toCheckoutSessionSummary(session: Stripe.Checkout.Session): CheckoutSessionSummary {
  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  return {
    sessionId: session.id,
    clientReferenceId: session.client_reference_id,
    status: session.status,
    paymentStatus: session.payment_status,
    customerEmail: session.customer_details?.email ?? null,
    customerName: session.customer_details?.name ?? null,
    amountTotal: session.amount_total,
    currency: session.currency,
    mode: session.mode,
    paymentIntentId,
    url: session.url,
  };
}

async function resolveCheckoutSetup(stripe: Stripe, priceId: string) {
  const price = await stripe.prices.retrieve(priceId);
  const priceType: StripePriceType = price.type;
  const mode: CheckoutMode = priceType === 'recurring' ? 'subscription' : 'payment';

  return {
    mode,
    priceType,
  };
}

export async function createCheckoutSession(input: CreateCheckoutSessionInput) {
  const stripe = getStripeServerClient();
  const baseUrl = await getAppBaseUrl();
  const traceId = randomUUID();
  const { mode, priceType } = await resolveCheckoutSetup(stripe, input.priceId);

  recordStripeDebugEvent({
    source: 'stripe-api',
    status: 'info',
    title: 'Dang goi Stripe API',
    summary: `Stripe se tao Checkout Session voi mode ${mode}.`,
    details: {
      priceId: input.priceId,
      quantity: input.quantity,
      mode,
      priceType,
    },
  });

  const session = await stripe.checkout.sessions.create({
    mode,
    billing_address_collection: 'auto',
    allow_promotion_codes: true,
    client_reference_id: traceId,
    metadata: {
      sandboxTraceId: traceId,
      sandboxPriceType: priceType,
    },
    line_items: [
      {
        price: input.priceId,
        quantity: input.quantity,
      },
    ],
    success_url: `${baseUrl}/dashboard/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/dashboard/billing/cancelled`,
  });

  return toCheckoutSessionSummary(session);
}

export async function retrieveCheckoutSession(
  sessionId: string,
  source: StripeViewedSessionSnapshot['source'],
) {
  const stripe = getStripeServerClient();

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['payment_intent'],
  });

  const summary = toCheckoutSessionSummary(session);

  recordViewedSession({
    viewedAt: new Date().toISOString(),
    source,
    session: summary,
  });

  return summary;
}

export async function handleStripeWebhookEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;

      recordStripeDebugEvent({
        source: 'webhook',
        status: 'success',
        title: 'Stripe gui checkout.session.completed',
        summary: 'Khach da hoan tat buoc Checkout tren Stripe.',
        details: {
          sessionId: session.id,
          paymentStatus: session.payment_status,
          customerEmail: session.customer_details?.email ?? null,
        },
      });
      return;
    }
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;

      recordStripeDebugEvent({
        source: 'webhook',
        status: 'success',
        title: 'Stripe gui payment_intent.succeeded',
        summary: 'Payment Intent da sang trang thai thanh cong.',
        details: {
          paymentIntentId: paymentIntent.id,
          amountReceived: paymentIntent.amount_received,
          currency: paymentIntent.currency,
        },
      });
      return;
    }
    default: {
      recordStripeDebugEvent({
        source: 'webhook',
        status: 'warning',
        title: `Event chua xu ly: ${event.type}`,
        summary: 'Webhook da verify thanh cong, nhung app chua co business logic rieng cho event nay.',
        details: {
          eventId: event.id,
          livemode: event.livemode,
        },
      });
    }
  }
}

import { randomUUID } from 'node:crypto';

import Stripe from 'stripe';

import { env } from '@/server/env/env';
import { getAppBaseUrl } from '@/server/http/get-app-base-url';
import { recordStripeDebugEvent, recordViewedSession } from '@/server/stripe/debug-store';
import { getStripeServerClient } from '@/server/stripe/client';

import type { CreateCheckoutSessionInput } from '../schemas/create-checkout-session.schema';
import type { CheckoutSessionSummary, StripeViewedSessionSnapshot } from '../types/billing-debug';
import type { CheckoutKind, StripePriceType } from '../types/checkout';
import { isCheckoutKind, isStripePriceType } from '../types/checkout';

type CheckoutMode = 'payment' | 'subscription';

type CheckoutSetup = {
  checkoutKind: CheckoutKind;
  featureLabel: string;
  mode: CheckoutMode;
  priceType: StripePriceType;
  resolvedPriceId: string;
};

export class BillingError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'BillingError';
  }
}

function getFeatureLabel(checkoutKind: CheckoutKind) {
  return checkoutKind === 'one_time' ? 'one-time payment' : 'subscription';
}

function getConfiguredPriceId(checkoutKind: CheckoutKind) {
  if (checkoutKind === 'one_time') {
    return {
      envKey: 'STRIPE_ONE_TIME_PRICE_ID',
      expectedPriceType: 'one_time' as const,
      mode: 'payment' as const,
      priceId: env.STRIPE_ONE_TIME_PRICE_ID,
    };
  }

  return {
    envKey: 'STRIPE_SUBSCRIPTION_PRICE_ID',
    expectedPriceType: 'recurring' as const,
    mode: 'subscription' as const,
    priceId: env.STRIPE_SUBSCRIPTION_PRICE_ID,
  };
}

function getMaybeExpandedId(value: string | { id: string } | null | undefined) {
  if (typeof value === 'string') {
    return value;
  }

  return value?.id ?? null;
}

function getInvoiceSubscriptionId(invoice: Stripe.Invoice) {
  const invoiceWithSubscription = invoice as Stripe.Invoice & {
    subscription?: string | { id: string } | null;
  };

  return getMaybeExpandedId(invoiceWithSubscription.subscription);
}

function getPaymentIntentId(session: Stripe.Checkout.Session) {
  if (typeof session.payment_intent === 'string') {
    return session.payment_intent;
  }

  return session.payment_intent?.id ?? null;
}

function toCheckoutSessionSummary(session: Stripe.Checkout.Session): CheckoutSessionSummary {
  const checkoutKind = isCheckoutKind(session.metadata?.sandboxCheckoutKind)
    ? session.metadata.sandboxCheckoutKind
    : null;
  const priceType = isStripePriceType(session.metadata?.sandboxPriceType)
    ? session.metadata.sandboxPriceType
    : null;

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
    paymentIntentId: getPaymentIntentId(session),
    subscriptionId: getMaybeExpandedId(session.subscription),
    checkoutKind,
    resolvedPriceId: session.metadata?.sandboxResolvedPriceId ?? null,
    priceType,
    url: session.url,
  };
}

async function resolveCheckoutSetup(stripe: Stripe, checkoutKind: CheckoutKind): Promise<CheckoutSetup> {
  const config = getConfiguredPriceId(checkoutKind);
  const featureLabel = getFeatureLabel(checkoutKind);

  if (!config.priceId) {
    throw new BillingError(
      `Missing ${config.envKey}. Add it before starting the ${featureLabel} flow.`,
      503,
    );
  }

  const price = await stripe.prices.retrieve(config.priceId);
  const priceType: StripePriceType = price.type;

  if (priceType !== config.expectedPriceType) {
    throw new BillingError(
      `${config.envKey} must reference a Stripe ${config.expectedPriceType === 'one_time' ? 'one-time' : 'recurring'} price.`,
      503,
    );
  }

  return {
    checkoutKind,
    featureLabel,
    mode: config.mode,
    priceType,
    resolvedPriceId: config.priceId,
  };
}

export async function createCheckoutSession(input: CreateCheckoutSessionInput) {
  const stripe = getStripeServerClient();
  const baseUrl = await getAppBaseUrl();
  const traceId = randomUUID();
  const setup = await resolveCheckoutSetup(stripe, input.checkoutKind);

  recordStripeDebugEvent({
    source: 'stripe-api',
    status: 'info',
    title: 'Dang goi Stripe API',
    summary: `Stripe se tao Checkout Session cho flow ${setup.featureLabel}.`,
    details: {
      checkoutKind: setup.checkoutKind,
      quantity: input.quantity,
      mode: setup.mode,
      priceType: setup.priceType,
      resolvedPriceId: setup.resolvedPriceId,
    },
  });

  const session = await stripe.checkout.sessions.create({
    mode: setup.mode,
    billing_address_collection: 'auto',
    allow_promotion_codes: true,
    client_reference_id: traceId,
    metadata: {
      sandboxTraceId: traceId,
      sandboxCheckoutKind: setup.checkoutKind,
      sandboxResolvedPriceId: setup.resolvedPriceId,
      sandboxPriceType: setup.priceType,
    },
    line_items: [
      {
        price: setup.resolvedPriceId,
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
    expand: ['payment_intent', 'subscription'],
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
          checkoutKind: isCheckoutKind(session.metadata?.sandboxCheckoutKind)
            ? session.metadata.sandboxCheckoutKind
            : null,
          priceType: isStripePriceType(session.metadata?.sandboxPriceType)
            ? session.metadata.sandboxPriceType
            : null,
          resolvedPriceId: session.metadata?.sandboxResolvedPriceId ?? null,
          mode: session.mode,
          paymentStatus: session.payment_status,
          subscriptionId: getMaybeExpandedId(session.subscription),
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
    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;

      recordStripeDebugEvent({
        source: 'webhook',
        status: 'success',
        title: 'Stripe gui invoice.paid',
        summary: 'Stripe da xac nhan invoice cua subscription da duoc thanh toan.',
        details: {
          invoiceId: invoice.id,
          subscriptionId: getInvoiceSubscriptionId(invoice),
          customerId: typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id ?? null,
          amountPaid: invoice.amount_paid,
          currency: invoice.currency,
        },
      });
      return;
    }
    case 'customer.subscription.created': {
      const subscription = event.data.object as Stripe.Subscription;

      recordStripeDebugEvent({
        source: 'webhook',
        status: 'success',
        title: 'Stripe gui customer.subscription.created',
        summary: 'Stripe da tao subscription moi cho customer.',
        details: {
          subscriptionId: subscription.id,
          customerId: typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id ?? null,
          status: subscription.status,
          itemCount: subscription.items.data.length,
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
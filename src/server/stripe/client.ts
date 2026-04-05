import 'server-only';

import Stripe from 'stripe';

import type { CheckoutKind } from '@/features/billing/types/checkout';
import { env } from '@/server/env/env';

const STRIPE_API_VERSION: Stripe.LatestApiVersion = '2026-03-25.dahlia';

let stripeClient: Stripe | null = null;

export function isStripeCheckoutConfigured() {
  return Boolean(
    env.STRIPE_SECRET_KEY && (env.STRIPE_ONE_TIME_PRICE_ID || env.STRIPE_SUBSCRIPTION_PRICE_ID),
  );
}

export function isStripeCheckoutConfiguredForKind(checkoutKind: CheckoutKind) {
  if (!env.STRIPE_SECRET_KEY) {
    return false;
  }

  if (checkoutKind === 'one_time') {
    return Boolean(env.STRIPE_ONE_TIME_PRICE_ID);
  }

  return Boolean(env.STRIPE_SUBSCRIPTION_PRICE_ID);
}

export function isStripeWebhookConfigured() {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}

export function getStripeServerClient() {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error('Missing STRIPE_SECRET_KEY. Add it to .env.local before using Stripe.');
  }

  stripeClient ??= new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: STRIPE_API_VERSION,
  });

  return stripeClient;
}
import 'server-only';

import Stripe from 'stripe';

import { env } from '@/server/env/env';

const STRIPE_API_VERSION: Stripe.LatestApiVersion = '2026-03-25.dahlia';

let stripeClient: Stripe | null = null;

export function isStripeCheckoutConfigured() {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_ID);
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

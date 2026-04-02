import { env } from '@/server/env/env';
import { isStripeCheckoutConfigured, isStripeWebhookConfigured } from '@/server/stripe/client';

export async function GET() {
  return Response.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    runtime: {
      node: process.version,
      environment: env.NODE_ENV,
    },
    integrations: {
      stripeCheckoutConfigured: isStripeCheckoutConfigured(),
      stripeWebhookConfigured: isStripeWebhookConfigured(),
    },
  });
}

'use server';

import { redirect } from 'next/navigation';

import { env } from '@/server/env/env';

import { createCheckoutSessionInputSchema } from '../schemas/create-checkout-session.schema';
import { createCheckoutSession } from '../server/billing.service';

export async function createCheckoutSessionAction(formData: FormData) {
  if (!env.STRIPE_PRICE_ID) {
    throw new Error('Missing STRIPE_PRICE_ID. Add Stripe env values before creating a checkout session.');
  }

  const input = createCheckoutSessionInputSchema.parse({
    priceId: formData.get('priceId') ?? env.STRIPE_PRICE_ID,
    quantity: formData.get('quantity') ?? 1,
  });

  const session = await createCheckoutSession(input);

  if (!session.url) {
    throw new Error('Stripe Checkout Session did not return a redirect URL.');
  }

  redirect(session.url);
}

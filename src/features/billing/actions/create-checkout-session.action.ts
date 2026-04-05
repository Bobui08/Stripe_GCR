'use server';

import { redirect } from 'next/navigation';

import { createCheckoutSessionInputSchema } from '../schemas/create-checkout-session.schema';
import { createCheckoutSession } from '../server/billing.service';

export async function createCheckoutSessionAction(formData: FormData) {
  const input = createCheckoutSessionInputSchema.parse({
    checkoutKind: formData.get('checkoutKind'),
    quantity: formData.get('quantity') ?? 1,
  });

  const session = await createCheckoutSession(input);

  if (!session.url) {
    throw new Error('Stripe Checkout Session did not return a redirect URL.');
  }

  redirect(session.url);
}
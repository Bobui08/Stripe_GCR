import { z } from 'zod';

export const createCheckoutSessionInputSchema = z.object({
  priceId: z.string().min(1, 'Can truyen Stripe price id.'),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionInputSchema>;

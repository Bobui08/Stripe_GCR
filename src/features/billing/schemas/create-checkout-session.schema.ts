import { z } from 'zod';

import { checkoutKinds } from '../types/checkout';

const checkoutKindSchema = z.custom<(typeof checkoutKinds)[number]>(
  (value) => typeof value === 'string' && checkoutKinds.includes(value as (typeof checkoutKinds)[number]),
  'Can truyen checkout kind hop le.',
);

export const createCheckoutSessionInputSchema = z.object({
  checkoutKind: checkoutKindSchema,
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export type CreateCheckoutSessionInput = z.infer<typeof createCheckoutSessionInputSchema>;
export const checkoutKinds = ['one_time', 'subscription'] as const;

export type CheckoutKind = (typeof checkoutKinds)[number];
export type StripePriceType = 'one_time' | 'recurring';

export function isCheckoutKind(value: unknown): value is CheckoutKind {
  return value === 'one_time' || value === 'subscription';
}

export function isStripePriceType(value: unknown): value is StripePriceType {
  return value === 'one_time' || value === 'recurring';
}
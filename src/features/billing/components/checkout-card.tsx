import { env } from '@/server/env/env';
import { getStripeDebugState } from '@/server/stripe/debug-store';
import {
  isStripeCheckoutConfigured,
  isStripeCheckoutConfiguredForKind,
  isStripeWebhookConfigured,
} from '@/server/stripe/client';
import { routes } from '@/shared/constants/routes';

import { CheckoutWorkbench } from './checkout-workbench';

export function CheckoutCard() {
  return (
    <CheckoutWorkbench
      initialState={getStripeDebugState()}
      checkoutConfigured={isStripeCheckoutConfigured()}
      webhookConfigured={isStripeWebhookConfigured()}
      envStatus={{
        hasSecretKey: Boolean(env.STRIPE_SECRET_KEY),
        hasWebhookSecret: Boolean(env.STRIPE_WEBHOOK_SECRET),
        hasOneTimePriceId: Boolean(env.STRIPE_ONE_TIME_PRICE_ID),
        hasSubscriptionPriceId: Boolean(env.STRIPE_SUBSCRIPTION_PRICE_ID),
      }}
      flowStatus={{
        one_time: isStripeCheckoutConfiguredForKind('one_time'),
        subscription: isStripeCheckoutConfiguredForKind('subscription'),
      }}
      priceByKind={{
        one_time: env.STRIPE_ONE_TIME_PRICE_ID ?? null,
        subscription: env.STRIPE_SUBSCRIPTION_PRICE_ID ?? null,
      }}
      routes={{
        checkout: routes.apiStripeCheckout,
        debug: routes.apiStripeDebug,
        webhook: routes.apiStripeWebhook,
      }}
    />
  );
}
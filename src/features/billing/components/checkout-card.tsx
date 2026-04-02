import { env } from '@/server/env/env';
import { getStripeDebugState } from '@/server/stripe/debug-store';
import { isStripeCheckoutConfigured, isStripeWebhookConfigured } from '@/server/stripe/client';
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
        hasPriceId: Boolean(env.STRIPE_PRICE_ID),
      }}
      priceId={env.STRIPE_PRICE_ID ?? null}
      routes={{
        checkout: routes.apiStripeCheckout,
        debug: routes.apiStripeDebug,
        webhook: routes.apiStripeWebhook,
      }}
    />
  );
}

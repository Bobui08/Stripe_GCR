import Stripe from 'stripe';

import { BillingError, createCheckoutSession, createCheckoutSessionInputSchema } from '@/features/billing';
import { env } from '@/server/env/env';
import {
  recordCheckoutError,
  recordCheckoutRequest,
  recordCheckoutResponse,
} from '@/server/stripe/debug-store';
import { routes } from '@/shared/constants/routes';

import type { CheckoutKind } from '@/features/billing/types/checkout';

function isStripeInvalidRequestError(error: unknown) {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'type' in error &&
      error.type === 'StripeInvalidRequestError',
  );
}

function translateStripeErrorMessage(message: string) {
  if (message.includes('No such price')) {
    return 'Khong tim thay Stripe Price da cau hinh cho flow da chon.';
  }

  if (message.includes('This price is not active')) {
    return 'Stripe Price da cau hinh hien khong con active.';
  }

  return 'Stripe tu choi yeu cau. Hay kiem tra lai Price ID va cau hinh san pham trong Stripe.';
}

function toCheckoutError(error: unknown) {
  if (error instanceof BillingError) {
    return {
      status: error.status,
      message: error.message,
    };
  }

  if (isStripeInvalidRequestError(error)) {
    return {
      status: 400,
      message: translateStripeErrorMessage(
        error instanceof Error ? error.message : 'Stripe invalid request.',
      ),
    };
  }

  if (error instanceof Stripe.errors.StripeError) {
    return {
      status: 400,
      message: error.message,
    };
  }

  return {
    status: 500,
    message: error instanceof Error ? error.message : 'Khong the tao Checkout Session.',
  };
}

function getConfigurationStatus() {
  return {
    hasSecretKey: Boolean(env.STRIPE_SECRET_KEY),
    hasOneTimePriceId: Boolean(env.STRIPE_ONE_TIME_PRICE_ID),
    hasSubscriptionPriceId: Boolean(env.STRIPE_SUBSCRIPTION_PRICE_ID),
  };
}

function getRequestedCheckoutKind(body: unknown): CheckoutKind | null {
  if (!body || typeof body !== 'object' || !('checkoutKind' in body)) {
    return null;
  }

  const value = body.checkoutKind;
  return value === 'one_time' || value === 'subscription' ? value : null;
}

export async function GET() {
  return Response.json(
    {
      ok: true,
      endpoint: routes.apiStripeCheckout,
      method: 'POST',
      message: 'Route nay dung POST de tao Checkout Session.',
      sampleBody: {
        checkoutKind: 'one_time',
        quantity: 1,
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const requestedCheckoutKind = getRequestedCheckoutKind(body);

  if (!env.STRIPE_SECRET_KEY) {
    const message = 'Stripe Checkout chua duoc cau hinh. Hay them STRIPE_SECRET_KEY truoc.';

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: 503,
      message,
      checkoutKind: requestedCheckoutKind,
    });

    return Response.json(
      {
        ok: false,
        endpoint: routes.apiStripeCheckout,
        error: message,
        configuration: getConfigurationStatus(),
      },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  const parsedInput = createCheckoutSessionInputSchema.safeParse({
    checkoutKind: body?.checkoutKind,
    quantity: body?.quantity ?? 1,
  });

  if (!parsedInput.success) {
    const message = parsedInput.error.issues[0]?.message ?? 'Request tao Checkout khong hop le.';

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: 400,
      message,
      checkoutKind: requestedCheckoutKind,
    });

    return Response.json(
      {
        ok: false,
        endpoint: routes.apiStripeCheckout,
        error: message,
      },
      {
        status: 400,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  recordCheckoutRequest({
    endpoint: routes.apiStripeCheckout,
    requestedAt: new Date().toISOString(),
    checkoutKind: parsedInput.data.checkoutKind,
    quantity: parsedInput.data.quantity,
  });

  try {
    const session = await createCheckoutSession(parsedInput.data);

    recordCheckoutResponse({
      endpoint: routes.apiStripeCheckout,
      respondedAt: new Date().toISOString(),
      responseStatus: 201,
      session,
    });

    return Response.json(
      {
        ok: true,
        endpoint: routes.apiStripeCheckout,
        request: {
          checkoutKind: parsedInput.data.checkoutKind,
          quantity: parsedInput.data.quantity,
        },
        response: {
          session,
        },
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (error) {
    const checkoutError = toCheckoutError(error);
    const shouldIncludeConfiguration = checkoutError.status === 503;

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: checkoutError.status,
      message: checkoutError.message,
      checkoutKind: parsedInput.data.checkoutKind,
    });

    return Response.json(
      {
        ok: false,
        endpoint: routes.apiStripeCheckout,
        error: checkoutError.message,
        ...(shouldIncludeConfiguration ? { configuration: getConfigurationStatus() } : {}),
      },
      {
        status: checkoutError.status,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}
import Stripe from 'stripe';

import { createCheckoutSession, createCheckoutSessionInputSchema } from '@/features/billing';
import { env } from '@/server/env/env';
import {
  recordCheckoutError,
  recordCheckoutRequest,
  recordCheckoutResponse,
} from '@/server/stripe/debug-store';
import { routes } from '@/shared/constants/routes';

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
    return 'Khong tim thay Price trong Stripe. Hay kiem tra lai STRIPE_PRICE_ID.';
  }

  if (message.includes('This price is not active')) {
    return 'Price hien tai dang khong hoat dong trong Stripe.';
  }

  if (message.includes('You specified `payment` mode but passed a recurring price')) {
    return 'Price hien tai la recurring. He thong da duoc sua de tu chon mode, hay thu lai mot lan nua.';
  }

  return 'Stripe tu choi yeu cau. Hay kiem tra lai Price ID va cau hinh san pham trong Stripe.';
}

function toCheckoutError(error: unknown) {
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

export async function GET() {
  return Response.json(
    {
      ok: true,
      endpoint: routes.apiStripeCheckout,
      method: 'POST',
      message: 'Route nay dung POST de tao Checkout Session.',
      sampleBody: {
        priceId: env.STRIPE_PRICE_ID || 'price_xxx',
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

  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    const message = 'Stripe Checkout chua duoc cau hinh. Hay them STRIPE_SECRET_KEY va STRIPE_PRICE_ID truoc.';

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: 503,
      message,
    });

    return Response.json(
      {
        ok: false,
        endpoint: routes.apiStripeCheckout,
        error: message,
        configuration: {
          hasSecretKey: Boolean(env.STRIPE_SECRET_KEY),
          hasPriceId: Boolean(env.STRIPE_PRICE_ID),
        },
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
    priceId: body?.priceId ?? env.STRIPE_PRICE_ID,
    quantity: body?.quantity ?? 1,
  });

  if (!parsedInput.success) {
    const message = parsedInput.error.issues[0]?.message ?? 'Request tao Checkout khong hop le.';

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: 400,
      message,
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
    priceId: parsedInput.data.priceId,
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
          priceId: parsedInput.data.priceId,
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

    recordCheckoutError({
      endpoint: routes.apiStripeCheckout,
      failedAt: new Date().toISOString(),
      responseStatus: checkoutError.status,
      message: checkoutError.message,
    });

    return Response.json(
      {
        ok: false,
        endpoint: routes.apiStripeCheckout,
        error: checkoutError.message,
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

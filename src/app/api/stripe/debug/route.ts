import { getStripeDebugState } from '@/server/stripe/debug-store';
import { routes } from '@/shared/constants/routes';

export async function GET() {
  return Response.json(
    {
      routes: {
        checkout: routes.apiStripeCheckout,
        webhook: routes.apiStripeWebhook,
      },
      debug: getStripeDebugState(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

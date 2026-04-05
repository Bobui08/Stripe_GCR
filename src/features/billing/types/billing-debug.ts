import type { CheckoutKind, StripePriceType } from './checkout';

export type CheckoutSessionSummary = {
  sessionId: string;
  clientReferenceId: string | null;
  status: string | null;
  paymentStatus: string | null;
  customerEmail: string | null;
  customerName: string | null;
  amountTotal: number | null;
  currency: string | null;
  mode: string | null;
  paymentIntentId: string | null;
  subscriptionId: string | null;
  checkoutKind: CheckoutKind | null;
  resolvedPriceId: string | null;
  priceType: StripePriceType | null;
  url: string | null;
};

export type StripeDebugEventSource =
  | 'browser'
  | 'local-api'
  | 'stripe-api'
  | 'webhook'
  | 'return-page';

export type StripeDebugEventStatus = 'info' | 'success' | 'warning' | 'error';

export type StripeDebugEvent = {
  id: string;
  createdAt: string;
  source: StripeDebugEventSource;
  status: StripeDebugEventStatus;
  title: string;
  summary: string;
  details?: Record<string, unknown>;
};

export type StripeCheckoutRequestSnapshot = {
  endpoint: string;
  requestedAt: string;
  checkoutKind: CheckoutKind;
  quantity: number;
};

export type StripeCheckoutResponseSnapshot = {
  endpoint: string;
  respondedAt: string;
  responseStatus: number;
  session: CheckoutSessionSummary;
};

export type StripeCheckoutErrorSnapshot = {
  endpoint: string;
  failedAt: string;
  responseStatus: number;
  message: string;
  checkoutKind: CheckoutKind | null;
};

export type StripeWebhookSnapshot = {
  endpoint: string;
  receivedAt: string;
  payloadSize: number;
  signaturePresent: boolean;
  verification: 'pending' | 'passed' | 'failed';
  responseStatus: number | null;
  eventId: string | null;
  eventType: string | null;
  objectId: string | null;
  livemode: boolean | null;
  error: string | null;
  responseBody: Record<string, unknown> | null;
};

export type StripeViewedSessionSnapshot = {
  viewedAt: string;
  source: 'billing-success-page' | 'billing-page';
  session: CheckoutSessionSummary;
};

export type StripeDebugState = {
  latestCheckoutRequest: StripeCheckoutRequestSnapshot | null;
  latestCheckoutResponse: StripeCheckoutResponseSnapshot | null;
  latestCheckoutError: StripeCheckoutErrorSnapshot | null;
  latestWebhook: StripeWebhookSnapshot | null;
  latestViewedSession: StripeViewedSessionSnapshot | null;
  events: StripeDebugEvent[];
};

export type CreateCheckoutApiSuccessResponse = {
  ok: true;
  endpoint: string;
  request: {
    checkoutKind: CheckoutKind;
    quantity: number;
  };
  response: {
    session: CheckoutSessionSummary;
  };
};

export type CreateCheckoutApiErrorResponse = {
  ok: false;
  endpoint: string;
  error: string;
  configuration?: {
    hasSecretKey: boolean;
    hasOneTimePriceId: boolean;
    hasSubscriptionPriceId: boolean;
  };
};

export type CreateCheckoutApiResponse =
  | CreateCheckoutApiSuccessResponse
  | CreateCheckoutApiErrorResponse;
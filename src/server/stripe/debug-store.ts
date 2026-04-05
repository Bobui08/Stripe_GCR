import 'server-only';

import { randomUUID } from 'node:crypto';

import type {
  StripeCheckoutErrorSnapshot,
  StripeCheckoutRequestSnapshot,
  StripeCheckoutResponseSnapshot,
  StripeDebugEvent,
  StripeDebugEventSource,
  StripeDebugEventStatus,
  StripeDebugState,
  StripeViewedSessionSnapshot,
  StripeWebhookSnapshot,
} from '@/features/billing/types/billing-debug';

type StripeDebugStore = StripeDebugState;

type GlobalStripeDebug = typeof globalThis & {
  __stripeDebugStore?: StripeDebugStore;
};

const MAX_DEBUG_EVENTS = 40;

function createInitialState(): StripeDebugStore {
  return {
    latestCheckoutRequest: null,
    latestCheckoutResponse: null,
    latestCheckoutError: null,
    latestWebhook: null,
    latestViewedSession: null,
    events: [],
  };
}

function getStore() {
  const globalStripeDebug = globalThis as GlobalStripeDebug;
  globalStripeDebug.__stripeDebugStore ??= createInitialState();

  return globalStripeDebug.__stripeDebugStore;
}

function nowIso() {
  return new Date().toISOString();
}

export function recordStripeDebugEvent(input: {
  source: StripeDebugEventSource;
  status: StripeDebugEventStatus;
  title: string;
  summary: string;
  details?: Record<string, unknown>;
}) {
  const store = getStore();
  const event: StripeDebugEvent = {
    id: randomUUID(),
    createdAt: nowIso(),
    ...input,
  };

  store.events = [event, ...store.events].slice(0, MAX_DEBUG_EVENTS);
}

export function recordCheckoutRequest(snapshot: StripeCheckoutRequestSnapshot) {
  const store = getStore();

  store.latestCheckoutRequest = snapshot;
  store.latestCheckoutError = null;

  recordStripeDebugEvent({
    source: 'local-api',
    status: 'info',
    title: 'API noi bo nhan request tao session',
    summary: `Frontend da goi API noi bo cho flow ${snapshot.checkoutKind}.`,
    details: {
      endpoint: snapshot.endpoint,
      checkoutKind: snapshot.checkoutKind,
      quantity: snapshot.quantity,
    },
  });
}

export function recordCheckoutResponse(snapshot: StripeCheckoutResponseSnapshot) {
  const store = getStore();

  store.latestCheckoutResponse = snapshot;
  store.latestCheckoutError = null;

  recordStripeDebugEvent({
    source: 'local-api',
    status: 'success',
    title: 'API noi bo tra ve Checkout Session',
    summary: `Session va URL Stripe Checkout da san sang cho flow ${snapshot.session.checkoutKind ?? 'unknown'}.`,
    details: {
      endpoint: snapshot.endpoint,
      responseStatus: snapshot.responseStatus,
      checkoutKind: snapshot.session.checkoutKind,
      resolvedPriceId: snapshot.session.resolvedPriceId,
      priceType: snapshot.session.priceType,
      sessionId: snapshot.session.sessionId,
      paymentStatus: snapshot.session.paymentStatus,
      status: snapshot.session.status,
      mode: snapshot.session.mode,
    },
  });
}

export function recordCheckoutError(snapshot: StripeCheckoutErrorSnapshot) {
  const store = getStore();

  store.latestCheckoutError = snapshot;

  recordStripeDebugEvent({
    source: 'local-api',
    status: 'error',
    title: 'API noi bo tao session that bai',
    summary: snapshot.message,
    details: {
      endpoint: snapshot.endpoint,
      responseStatus: snapshot.responseStatus,
      checkoutKind: snapshot.checkoutKind,
    },
  });
}

export function recordWebhookSnapshot(snapshot: StripeWebhookSnapshot) {
  const store = getStore();

  store.latestWebhook = snapshot;

  recordStripeDebugEvent({
    source: 'webhook',
    status:
      snapshot.verification === 'passed'
        ? 'success'
        : snapshot.verification === 'failed'
          ? 'error'
          : 'warning',
    title: 'Webhook tu Stripe da vao app',
    summary:
      snapshot.verification === 'passed'
        ? `Da verify thanh cong event ${snapshot.eventType ?? 'khong ro ten'}.`
        : snapshot.error ?? 'Khong verify duoc webhook.',
    details: {
      endpoint: snapshot.endpoint,
      responseStatus: snapshot.responseStatus,
      eventId: snapshot.eventId,
      eventType: snapshot.eventType,
      objectId: snapshot.objectId,
      signaturePresent: snapshot.signaturePresent,
      payloadSize: snapshot.payloadSize,
    },
  });
}

export function recordViewedSession(snapshot: StripeViewedSessionSnapshot) {
  const store = getStore();

  store.latestViewedSession = snapshot;

  recordStripeDebugEvent({
    source: 'return-page',
    status: 'success',
    title: 'Trang quay ve da lay lai session',
    summary: 'Trang success goi Stripe de lay trang thai session moi nhat.',
    details: {
      source: snapshot.source,
      sessionId: snapshot.session.sessionId,
      checkoutKind: snapshot.session.checkoutKind,
      paymentStatus: snapshot.session.paymentStatus,
      status: snapshot.session.status,
    },
  });
}

export function getStripeDebugState(): StripeDebugState {
  const store = getStore();

  return JSON.parse(JSON.stringify(store)) as StripeDebugState;
}
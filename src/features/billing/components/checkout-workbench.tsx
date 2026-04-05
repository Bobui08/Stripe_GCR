'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/shared/utils/cn';

import type {
  CreateCheckoutApiResponse,
  StripeDebugEvent,
  StripeDebugState,
} from '../types/billing-debug';
import type { CheckoutKind } from '../types/checkout';
import { checkoutKinds } from '../types/checkout';

type CheckoutWorkbenchProps = {
  initialState: StripeDebugState;
  checkoutConfigured: boolean;
  webhookConfigured: boolean;
  envStatus: {
    hasSecretKey: boolean;
    hasWebhookSecret: boolean;
    hasOneTimePriceId: boolean;
    hasSubscriptionPriceId: boolean;
  };
  flowStatus: Record<CheckoutKind, boolean>;
  priceByKind: Record<CheckoutKind, string | null>;
  routes: {
    checkout: string;
    debug: string;
    webhook: string;
  };
};

type StripeDebugApiResponse = {
  routes: {
    checkout: string;
    webhook: string;
  };
  debug: StripeDebugState;
};

const workflowSteps = [
  {
    step: '01',
    title: 'UI goi API noi bo',
    note: 'Browser khong goi Stripe truc tiep.',
  },
  {
    step: '02',
    title: 'API map flow sang Stripe Price',
    note: 'Backend quyet dinh mode va Price tu checkoutKind.',
  },
  {
    step: '03',
    title: 'Mo Stripe Checkout',
    note: 'Nguoi dung thanh toan tren trang do Stripe quan ly.',
  },
  {
    step: '04',
    title: 'Webhook quay ve server',
    note: 'Server verify chu ky va ghi lai timeline.',
  },
] as const;

const flowLabels: Record<CheckoutKind, string> = {
  one_time: 'one-time payment',
  subscription: 'subscription',
};

const flowActionLabels: Record<CheckoutKind, string> = {
  one_time: 'Start one-time payment',
  subscription: 'Start subscription',
};

const flowDescriptions: Record<CheckoutKind, string> = {
  one_time: 'Tao Checkout Session cho one-time payment voi payment mode va Stripe one-time price.',
  subscription: 'Tao Checkout Session cho subscription voi subscription mode va recurring price.',
};

const envKeyByKind: Record<CheckoutKind, string> = {
  one_time: 'STRIPE_ONE_TIME_PRICE_ID',
  subscription: 'STRIPE_SUBSCRIPTION_PRICE_ID',
};

const sourceLabels: Record<StripeDebugEvent['source'], string> = {
  browser: 'Trinh duyet',
  'local-api': 'API noi bo',
  'stripe-api': 'Stripe API',
  webhook: 'Webhook',
  'return-page': 'Trang quay ve',
};

const statusLabels: Record<StripeDebugEvent['status'], string> = {
  info: 'Thong tin',
  success: 'Thanh cong',
  warning: 'Can luu y',
  error: 'Loi',
};

function formatMoney(amountTotal: number | null, currency: string | null) {
  if (amountTotal == null || !currency) {
    return 'Chua co';
  }

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amountTotal / 100);
}

function getEventAccent(status: StripeDebugEvent['status']) {
  switch (status) {
    case 'success':
      return 'border-emerald-200 bg-emerald-50/80';
    case 'warning':
      return 'border-amber-200 bg-amber-50/80';
    case 'error':
      return 'border-rose-200 bg-rose-50/80';
    default:
      return 'border-slate-200 bg-slate-50/80';
  }
}

function getEventBadgeVariant(status: StripeDebugEvent['status']) {
  switch (status) {
    case 'success':
      return 'success' as const;
    case 'warning':
      return 'warning' as const;
    case 'error':
      return 'danger' as const;
    default:
      return 'neutral' as const;
  }
}

function getVerificationLabel(value: 'pending' | 'passed' | 'failed') {
  if (value === 'passed') {
    return 'Da xac thuc';
  }

  if (value === 'failed') {
    return 'That bai';
  }

  return 'Dang cho';
}

function getStatusCardClasses(isReady: boolean) {
  return isReady
    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
    : 'border-amber-200 bg-amber-50 text-amber-900';
}

function JsonPanel({ value }: { value: unknown }) {
  return (
    <div className="w-full max-w-full overflow-hidden rounded-[22px] border border-slate-800/80 bg-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <pre className="max-h-[320px] w-full overflow-auto whitespace-pre-wrap break-all px-4 py-4 text-[11px] leading-5 text-slate-100">
        <code>{JSON.stringify(value, null, 2)}</code>
      </pre>
    </div>
  );
}

function InfoTile({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn('rounded-2xl border px-4 py-3', className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 break-all text-sm font-semibold text-inherit">{value}</p>
    </div>
  );
}

export function CheckoutWorkbench({
  initialState,
  checkoutConfigured,
  webhookConfigured,
  envStatus,
  flowStatus,
  priceByKind,
  routes,
}: CheckoutWorkbenchProps) {
  const [debugState, setDebugState] = useState(initialState);
  const [latestApiResponse, setLatestApiResponse] = useState<CreateCheckoutApiResponse | null>(null);
  const [isCreating, setIsCreating] = useState<CheckoutKind | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const latestSession =
    debugState.latestViewedSession?.session ?? debugState.latestCheckoutResponse?.session ?? null;

  const checkoutRequestPreviewByKind = useMemo(
    () => ({
      one_time: {
        endpoint: routes.checkout,
        method: 'POST',
        body: {
          checkoutKind: 'one_time',
          quantity: 1,
        },
      },
      subscription: {
        endpoint: routes.checkout,
        method: 'POST',
        body: {
          checkoutKind: 'subscription',
          quantity: 1,
        },
      },
    }),
    [routes.checkout],
  );

  const latestApiSnapshot = useMemo<CreateCheckoutApiResponse | null>(() => {
    if (latestApiResponse) {
      return latestApiResponse;
    }

    if (debugState.latestCheckoutResponse) {
      return {
        ok: true,
        endpoint: debugState.latestCheckoutResponse.endpoint,
        request: {
          checkoutKind:
            debugState.latestCheckoutResponse.session.checkoutKind ??
            debugState.latestCheckoutRequest?.checkoutKind ??
            'one_time',
          quantity: debugState.latestCheckoutRequest?.quantity ?? 1,
        },
        response: {
          session: debugState.latestCheckoutResponse.session,
        },
      };
    }

    if (debugState.latestCheckoutError) {
      return {
        ok: false,
        endpoint: debugState.latestCheckoutError.endpoint,
        error: debugState.latestCheckoutError.message,
      };
    }

    return null;
  }, [
    debugState.latestCheckoutError,
    debugState.latestCheckoutRequest,
    debugState.latestCheckoutResponse,
    latestApiResponse,
  ]);

  const latestFlow = latestApiSnapshot?.ok
    ? latestApiSnapshot.request.checkoutKind
    : debugState.latestCheckoutError?.checkoutKind ?? null;

  const refreshDebugState = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const response = await fetch(routes.debug, {
        cache: 'no-store',
      });
      const data = (await response.json()) as StripeDebugApiResponse;
      setDebugState(data.debug);
    } finally {
      setIsRefreshing(false);
    }
  }, [routes.debug]);

  async function handleCreateCheckoutSession(checkoutKind: CheckoutKind) {
    setIsCreating(checkoutKind);

    try {
      const response = await fetch(routes.checkout, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          checkoutKind,
          quantity: 1,
        }),
      });

      const data = (await response.json()) as CreateCheckoutApiResponse;
      setLatestApiResponse(data);
      await refreshDebugState();
    } finally {
      setIsCreating(null);
    }
  }

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void refreshDebugState();
    }, 3500);

    return () => window.clearInterval(intervalId);
  }, [refreshDebugState]);

  return (
    <div className="min-w-0 space-y-6">
      <Card className="overflow-hidden bg-[linear-gradient(135deg,rgba(15,118,110,0.12),rgba(255,255,255,0.95),rgba(245,158,11,0.10))]">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="brand">API noi bo truoc</Badge>
                <Badge variant={checkoutConfigured ? 'success' : 'warning'}>
                  {checkoutConfigured ? 'Co it nhat 1 flow san sang' : 'Thieu cau hinh Checkout'}
                </Badge>
                <Badge variant={webhookConfigured ? 'success' : 'warning'}>
                  {webhookConfigured ? 'Webhook san sang' : 'Webhook chua du'}
                </Badge>
              </div>
              <div>
                <CardTitle>Bam va quan sat 2 flow Checkout Stripe</CardTitle>
                <CardDescription className="mt-2 max-w-3xl">
                  Xem ro request, response, resolved Price, session Stripe va webhook theo dung thu tu xay ra.
                </CardDescription>
              </div>
            </div>
            <Button type="button" variant="secondary" onClick={() => void refreshDebugState()}>
              {isRefreshing ? 'Dang tai lai...' : 'Tai lai'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
            {workflowSteps.map((item) => (
              <div
                key={item.step}
                className="min-w-0 rounded-[24px] border border-white/70 bg-white/88 px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-sm font-semibold text-teal-700 ring-1 ring-teal-100">
                    {item.step}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-slate-950">{item.title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{item.note}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">
        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">Buoc chinh</Badge>
              <Badge variant="neutral">POST {routes.checkout}</Badge>
            </div>
            <CardTitle className="mt-2">1. Tao Checkout Session theo flow</CardTitle>
            <CardDescription>
              Frontend chi gui `checkoutKind`. API cua ban se map flow sang Stripe Price tu env, validate loai Price va tra ve URL Stripe Checkout.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 xl:grid-cols-2">
              {checkoutKinds.map((checkoutKind) => {
                const priceId = priceByKind[checkoutKind];
                const isReady = flowStatus[checkoutKind];

                return (
                  <div
                    key={checkoutKind}
                    className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="brand">{flowLabels[checkoutKind]}</Badge>
                          <Badge variant={isReady ? 'success' : 'warning'}>
                            {isReady ? 'Flow san sang' : 'Thieu cau hinh'}
                          </Badge>
                        </div>
                        <p className="text-sm leading-6 text-slate-700">{flowDescriptions[checkoutKind]}</p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <InfoTile
                        label="Mode"
                        value={checkoutKind === 'one_time' ? 'payment' : 'subscription'}
                        className="border-slate-200 bg-white text-slate-900"
                      />
                      <InfoTile
                        label={envKeyByKind[checkoutKind]}
                        value={isReady ? 'Da co' : 'Thieu'}
                        className={getStatusCardClasses(isReady)}
                      />
                    </div>

                    <div className="mt-4 rounded-[22px] border border-slate-200 bg-white px-4 py-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">Resolved Price ID</p>
                      <p className="mt-2 break-all font-mono text-xs leading-6 text-slate-900">
                        {priceId ?? 'Chua khai bao'}
                      </p>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral">Request mau</Badge>
                      </div>
                      <JsonPanel value={checkoutRequestPreviewByKind[checkoutKind]} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        onClick={() => void handleCreateCheckoutSession(checkoutKind)}
                        disabled={!isReady || isCreating !== null}
                      >
                        {isCreating === checkoutKind ? 'Dang tao...' : flowActionLabels[checkoutKind]}
                      </Button>
                      {!isReady ? (
                        <p className="text-sm leading-6 text-amber-800">
                          Can them {envKeyByKind[checkoutKind]} de bat flow nay.
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {latestApiSnapshot ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={latestApiSnapshot.ok ? 'success' : 'danger'}>
                    {latestApiSnapshot.ok ? 'API thanh cong' : 'API loi'}
                  </Badge>
                  <Badge variant="neutral">Phan hoi API</Badge>
                  {latestFlow ? <Badge variant="brand">{flowLabels[latestFlow]}</Badge> : null}
                </div>
                <JsonPanel value={latestApiSnapshot} />
              </div>
            ) : null}

            {latestApiSnapshot?.ok ? (
              <div className="rounded-[24px] border border-emerald-200 bg-[linear-gradient(135deg,rgba(16,185,129,0.12),rgba(255,255,255,0.96))] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="success">Session da tao</Badge>
                      {latestApiSnapshot.response.session.checkoutKind ? (
                        <Badge variant="brand">
                          {flowLabels[latestApiSnapshot.response.session.checkoutKind]}
                        </Badge>
                      ) : null}
                      <Badge variant="neutral">
                        {latestApiSnapshot.response.session.mode ?? 'chua ro mode'}
                      </Badge>
                    </div>
                    <p className="break-all text-sm leading-6 text-emerald-900">
                      Session ID: {latestApiSnapshot.response.session.sessionId}
                    </p>
                    <p className="break-all text-sm leading-6 text-emerald-900">
                      Resolved Price: {latestApiSnapshot.response.session.resolvedPriceId ?? 'chua co'}
                    </p>
                  </div>
                  {latestApiSnapshot.response.session.url ? (
                    <Button asChild>
                      <a href={latestApiSnapshot.response.session.url}>Mo Stripe Checkout</a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {latestApiSnapshot && !latestApiSnapshot.ok ? (
              <div className="rounded-[24px] border border-rose-200 bg-rose-50/90 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="danger">Can xu ly</Badge>
                  {latestFlow ? <Badge variant="neutral">{flowLabels[latestFlow]}</Badge> : null}
                  <p className="text-sm leading-6 text-rose-900">{latestApiSnapshot.error}</p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">Tom tat nhanh</Badge>
              <Badge variant="neutral">Thong tin cau hinh</Badge>
            </div>
            <CardTitle className="mt-2">Cau hinh va diem cham</CardTitle>
            <CardDescription>
              Nhin nhanh de biet flow nao da du dieu kien chay full local demo va flow nao con thieu env.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <InfoTile
                label="STRIPE_SECRET_KEY"
                value={envStatus.hasSecretKey ? 'Da co' : 'Thieu'}
                className={getStatusCardClasses(envStatus.hasSecretKey)}
              />
              <InfoTile
                label="STRIPE_WEBHOOK_SECRET"
                value={envStatus.hasWebhookSecret ? 'Da co' : 'Thieu'}
                className={getStatusCardClasses(envStatus.hasWebhookSecret)}
              />
              <InfoTile
                label="STRIPE_ONE_TIME_PRICE_ID"
                value={envStatus.hasOneTimePriceId ? 'Da co' : 'Thieu'}
                className={getStatusCardClasses(envStatus.hasOneTimePriceId)}
              />
              <InfoTile
                label="STRIPE_SUBSCRIPTION_PRICE_ID"
                value={envStatus.hasSubscriptionPriceId ? 'Da co' : 'Thieu'}
                className={getStatusCardClasses(envStatus.hasSubscriptionPriceId)}
              />
            </div>

            <div className="grid gap-3">
              {checkoutKinds.map((checkoutKind) => (
                <div
                  key={checkoutKind}
                  className="rounded-[24px] border border-slate-200 bg-slate-50/90 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{flowLabels[checkoutKind]}</Badge>
                    <Badge variant={flowStatus[checkoutKind] ? 'success' : 'warning'}>
                      {flowStatus[checkoutKind] ? 'San sang' : 'Chua san sang'}
                    </Badge>
                  </div>
                  <p className="mt-3 break-all font-mono text-xs leading-6 text-slate-900">
                    {priceByKind[checkoutKind] ?? 'Chua khai bao'}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Route noi bo</Badge>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                <p className="break-all">
                  API tao session: <span className="font-mono text-slate-900">{routes.checkout}</span>
                </p>
                <p className="break-all">
                  Webhook: <span className="font-mono text-slate-900">{routes.webhook}</span>
                </p>
              </div>
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,rgba(15,118,110,0.06),rgba(255,255,255,0.96))] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">Lenh Stripe CLI</Badge>
                <Badge variant="neutral">Webhook local</Badge>
              </div>
              <p className="mt-3 break-all font-mono text-xs leading-6 text-slate-900">
                stripe listen --forward-to localhost:3000{routes.webhook}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 2xl:grid-cols-2">
        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">Snapshot</Badge>
              <Badge variant="neutral">Checkout Session</Badge>
            </div>
            <CardTitle className="mt-2">2. Session moi nhat</CardTitle>
            <CardDescription>Day la session Stripe moi nhat ma app vua tao hoac vua lay lai.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {latestSession ? (
              <>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <InfoTile
                    label="Session ID"
                    value={latestSession.sessionId}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Flow"
                    value={latestSession.checkoutKind ? flowLabels[latestSession.checkoutKind] : 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Mode"
                    value={latestSession.mode ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Price type"
                    value={latestSession.priceType ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Thanh toan"
                    value={latestSession.paymentStatus ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="So tien"
                    value={formatMoney(latestSession.amountTotal, latestSession.currency)}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <InfoTile
                    label="Resolved Price ID"
                    value={latestSession.resolvedPriceId ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Subscription ID"
                    value={latestSession.subscriptionId ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                </div>
                <JsonPanel value={latestSession} />
              </>
            ) : (
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
                Chua co session nao duoc tao.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">Webhook</Badge>
              <Badge variant="neutral">Lan gan nhat</Badge>
            </div>
            <CardTitle className="mt-2">3. Webhook moi nhat</CardTitle>
            <CardDescription>
              Cho ban biet webhook da vao app chua va app da tra gi lai cho Stripe.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {debugState.latestWebhook ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <InfoTile
                    label="Xac thuc"
                    value={getVerificationLabel(debugState.latestWebhook.verification)}
                    className={
                      debugState.latestWebhook.verification === 'passed'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : debugState.latestWebhook.verification === 'failed'
                          ? 'border-rose-200 bg-rose-50 text-rose-900'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                    }
                  />
                  <InfoTile
                    label="Ma HTTP"
                    value={String(debugState.latestWebhook.responseStatus ?? 'Dang cho')}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Event"
                    value={debugState.latestWebhook.eventType ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Object ID"
                    value={debugState.latestWebhook.objectId ?? 'Chua co'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                </div>
                <JsonPanel value={debugState.latestWebhook} />
              </>
            ) : (
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
                Chua co webhook nao di vao app.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white/92">
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">Timeline</Badge>
            <Badge variant="neutral">End-to-end</Badge>
          </div>
          <CardTitle className="mt-2">4. Dong thoi gian</CardTitle>
          <CardDescription>
            Xem tu tren xuong de biet buoc nao vua chay va ai la ben goi buoc tiep theo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {debugState.events.length ? (
            <div className="space-y-3">
              {debugState.events.map((event) => (
                <div
                  key={event.id}
                  className={cn('min-w-0 rounded-[24px] border px-4 py-4', getEventAccent(event.status))}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={getEventBadgeVariant(event.status)}>{statusLabels[event.status]}</Badge>
                        <Badge variant="neutral">{sourceLabels[event.source]}</Badge>
                      </div>
                      <p className="font-semibold text-slate-950">{event.title}</p>
                      <p className="text-sm leading-6 text-slate-700">{event.summary}</p>
                    </div>
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                      {new Date(event.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  {event.details ? (
                    <div className="mt-4">
                      <JsonPanel value={event.details} />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
              Chua co su kien nao.
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/92">
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">Dieu huong nhanh</Badge>
          </div>
          <CardTitle className="mt-2">5. Trang doi chieu</CardTitle>
          <CardDescription>Mo nhanh 2 trang quay ve de kiem tra nhanh nhanh canh thanh cong hoac huy.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href="/dashboard/billing/success">Trang thanh cong</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard/billing/cancelled">Trang huy</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
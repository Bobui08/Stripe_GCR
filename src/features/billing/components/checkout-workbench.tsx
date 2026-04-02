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

type CheckoutWorkbenchProps = {
  initialState: StripeDebugState;
  checkoutConfigured: boolean;
  webhookConfigured: boolean;
  envStatus: {
    hasSecretKey: boolean;
    hasWebhookSecret: boolean;
    hasPriceId: boolean;
  };
  priceId: string | null;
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
    title: 'UI gọi API nội bộ',
    note: 'Browser không gọi Stripe trực tiếp.',
  },
  {
    step: '02',
    title: 'API tạo Checkout Session',
    note: 'Backend quyết định mode phù hợp với Price.',
  },
  {
    step: '03',
    title: 'Mở Stripe Checkout',
    note: 'Người dùng thanh toán trên trang do Stripe quản lý.',
  },
  {
    step: '04',
    title: 'Webhook quay về server',
    note: 'Server verify chữ ký và ghi lại timeline.',
  },
] as const;

const sourceLabels: Record<StripeDebugEvent['source'], string> = {
  browser: 'Trình duyệt',
  'local-api': 'API nội bộ',
  'stripe-api': 'Stripe API',
  webhook: 'Webhook',
  'return-page': 'Trang quay về',
};

const statusLabels: Record<StripeDebugEvent['status'], string> = {
  info: 'Thông tin',
  success: 'Thành công',
  warning: 'Cần lưu ý',
  error: 'Lỗi',
};

function formatMoney(amountTotal: number | null, currency: string | null) {
  if (amountTotal == null || !currency) {
    return 'Chưa có';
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
    return 'Đã xác thực';
  }

  if (value === 'failed') {
    return 'Thất bại';
  }

  return 'Đang chờ';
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
      <p className="mt-2 text-sm font-semibold text-inherit break-all">{value}</p>
    </div>
  );
}

export function CheckoutWorkbench({
  initialState,
  checkoutConfigured,
  webhookConfigured,
  envStatus,
  priceId,
  routes,
}: CheckoutWorkbenchProps) {
  const [debugState, setDebugState] = useState(initialState);
  const [latestApiResponse, setLatestApiResponse] = useState<CreateCheckoutApiResponse | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const latestSession =
    debugState.latestViewedSession?.session ?? debugState.latestCheckoutResponse?.session ?? null;

  const checkoutRequestPreview = useMemo(
    () => ({
      endpoint: routes.checkout,
      method: 'POST',
      body: {
        priceId: priceId ?? 'missing-price-id',
        quantity: 1,
      },
    }),
    [priceId, routes.checkout],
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
          priceId: debugState.latestCheckoutRequest?.priceId ?? priceId ?? '',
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
    priceId,
  ]);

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

  async function handleCreateCheckoutSession() {
    setIsCreating(true);

    try {
      const response = await fetch(routes.checkout, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          quantity: 1,
        }),
      });

      const data = (await response.json()) as CreateCheckoutApiResponse;
      setLatestApiResponse(data);
      await refreshDebugState();
    } finally {
      setIsCreating(false);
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
                <Badge variant="brand">API nội bộ trước</Badge>
                <Badge variant={checkoutConfigured ? 'success' : 'warning'}>
                  {checkoutConfigured ? 'Checkout sẵn sàng' : 'Thiếu cấu hình Checkout'}
                </Badge>
                <Badge variant={webhookConfigured ? 'success' : 'warning'}>
                  {webhookConfigured ? 'Webhook sẵn sàng' : 'Webhook chưa đủ'}
                </Badge>
              </div>
              <div>
                <CardTitle>Bàn quan sát Checkout Stripe</CardTitle>
                <CardDescription className="mt-2 max-w-3xl">
                  Xem rõ request, response, session Stripe và webhook theo đúng thứ tự xảy ra.
                </CardDescription>
              </div>
            </div>
            <Button type="button" variant="secondary" onClick={() => void refreshDebugState()}>
              {isRefreshing ? 'Đang tải lại...' : 'Tải lại'}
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
              <Badge variant="brand">Bước chính</Badge>
              <Badge variant="neutral">POST {routes.checkout}</Badge>
            </div>
            <CardTitle className="mt-2">1. Tạo Checkout Session</CardTitle>
            <CardDescription>
              Frontend gọi API của mình. API sẽ tạo session và trả về URL Stripe Checkout.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Request mẫu</Badge>
                <Badge variant="brand">Quan trọng</Badge>
              </div>
              <JsonPanel value={checkoutRequestPreview} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                onClick={() => void handleCreateCheckoutSession()}
                disabled={!checkoutConfigured || isCreating}
              >
                {isCreating ? 'Đang tạo...' : 'Tạo Checkout'}
              </Button>
              <p className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700 break-all">
                Điểm gọi: <span className="font-mono text-slate-900">{routes.checkout}</span>
              </p>
            </div>

            {latestApiSnapshot ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={latestApiSnapshot.ok ? 'success' : 'danger'}>
                    {latestApiSnapshot.ok ? 'API thành công' : 'API lỗi'}
                  </Badge>
                  <Badge variant="neutral">Phản hồi API</Badge>
                </div>
                <JsonPanel value={latestApiSnapshot} />
              </div>
            ) : null}

            {latestApiSnapshot?.ok ? (
              <div className="rounded-[24px] border border-emerald-200 bg-[linear-gradient(135deg,rgba(16,185,129,0.12),rgba(255,255,255,0.96))] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="success">Session đã tạo</Badge>
                      <Badge variant="brand">{latestApiSnapshot.response.session.mode ?? 'chưa rõ mode'}</Badge>
                    </div>
                    <p className="break-all text-sm leading-6 text-emerald-900">
                      Session ID: {latestApiSnapshot.response.session.sessionId}
                    </p>
                  </div>
                  {latestApiSnapshot.response.session.url ? (
                    <Button asChild>
                      <a href={latestApiSnapshot.response.session.url}>Mở Stripe Checkout</a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {latestApiSnapshot && !latestApiSnapshot.ok ? (
              <div className="rounded-[24px] border border-rose-200 bg-rose-50/90 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="danger">Cần xử lý</Badge>
                  <p className="text-sm leading-6 text-rose-900">{latestApiSnapshot.error}</p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">Tóm tắt nhanh</Badge>
              <Badge variant="neutral">Thông tin cấu hình</Badge>
            </div>
            <CardTitle className="mt-2">Cấu hình và điểm chạm</CardTitle>
            <CardDescription>
              Những thông tin quan trọng nhất để biết local demo đã đủ điều kiện chạy full flow hay chưa.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <InfoTile
                label="STRIPE_SECRET_KEY"
                value={envStatus.hasSecretKey ? 'Đã có' : 'Thiếu'}
                className={getStatusCardClasses(envStatus.hasSecretKey)}
              />
              <InfoTile
                label="STRIPE_WEBHOOK_SECRET"
                value={envStatus.hasWebhookSecret ? 'Đã có' : 'Thiếu'}
                className={getStatusCardClasses(envStatus.hasWebhookSecret)}
              />
              <InfoTile
                label="STRIPE_PRICE_ID"
                value={envStatus.hasPriceId ? 'Đã có' : 'Thiếu'}
                className={getStatusCardClasses(envStatus.hasPriceId)}
              />
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Price đang dùng</Badge>
                <Badge variant="brand">Quan trọng</Badge>
              </div>
              <p className="mt-3 break-all font-mono text-xs leading-6 text-slate-900">
                {priceId ?? 'Chưa khai báo'}
              </p>
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Route nội bộ</Badge>
              </div>
              <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                <p className="break-all">
                  API tạo session: <span className="font-mono text-slate-900">{routes.checkout}</span>
                </p>
                <p className="break-all">
                  Webhook: <span className="font-mono text-slate-900">{routes.webhook}</span>
                </p>
              </div>
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,rgba(15,118,110,0.06),rgba(255,255,255,0.96))] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">Lệnh Stripe CLI</Badge>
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
            <CardTitle className="mt-2">2. Session mới nhất</CardTitle>
            <CardDescription>Đây là session Stripe mới nhất mà app vừa tạo hoặc vừa lấy lại.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {latestSession ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <InfoTile
                    label="Session ID"
                    value={latestSession.sessionId}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Thanh toán"
                    value={latestSession.paymentStatus ?? 'Chưa có'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Mode"
                    value={latestSession.mode ?? 'Chưa có'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Số tiền"
                    value={formatMoney(latestSession.amountTotal, latestSession.currency)}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                </div>
                <JsonPanel value={latestSession} />
              </>
            ) : (
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
                Chưa có session nào được tạo.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/92">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">Webhook</Badge>
              <Badge variant="neutral">Lần gần nhất</Badge>
            </div>
            <CardTitle className="mt-2">3. Webhook mới nhất</CardTitle>
            <CardDescription>
              Cho bạn biết webhook đã vào app chưa và app đã trả gì lại cho Stripe.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {debugState.latestWebhook ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <InfoTile
                    label="Xác thực"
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
                    label="Mã HTTP"
                    value={String(debugState.latestWebhook.responseStatus ?? 'Đang chờ')}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Event"
                    value={debugState.latestWebhook.eventType ?? 'Chưa có'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                  <InfoTile
                    label="Object ID"
                    value={debugState.latestWebhook.objectId ?? 'Chưa có'}
                    className="border-slate-200 bg-slate-50/90 text-slate-900"
                  />
                </div>
                <JsonPanel value={debugState.latestWebhook} />
              </>
            ) : (
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
                Chưa có webhook nào đi vào app.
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
          <CardTitle className="mt-2">4. Dòng thời gian</CardTitle>
          <CardDescription>
            Xem từ trên xuống để biết bước nào vừa chạy và ai là bên gọi bước tiếp theo.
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
              Chưa có sự kiện nào.
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/92">
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">Điều hướng nhanh</Badge>
          </div>
          <CardTitle className="mt-2">5. Trang đối chiếu</CardTitle>
          <CardDescription>Mở nhanh 2 trang quay về để kiểm tra nhánh thành công hoặc hủy.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href="/dashboard/billing/success">Trang thành công</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard/billing/cancelled">Trang hủy</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

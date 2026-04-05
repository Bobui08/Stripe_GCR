import Link from 'next/link';

import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Button } from '@/components/ui/button';
import { retrieveCheckoutSession } from '@/features/billing';
import { routes } from '@/shared/constants/routes';

export const dynamic = 'force-dynamic';

type BillingSuccessPageProps = {
  searchParams: Promise<{
    session_id?: string;
  }>;
};

export default async function BillingSuccessPage({ searchParams }: BillingSuccessPageProps) {
  const resolvedSearchParams = await searchParams;
  const sessionId = resolvedSearchParams.session_id;
  const session = sessionId
    ? await retrieveCheckoutSession(sessionId, 'billing-success-page')
    : null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Trang quay ve"
        title="Checkout da xong va trinh duyet da quay lai app."
        description="Trang nay xac nhan Stripe redirect thanh cong va app co the lay lai Checkout Session moi nhat."
        actions={
          <Button asChild>
            <Link href={routes.billing}>Ve man hinh billing</Link>
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <SectionCard
          title="Session tu Stripe"
          description="Trang success da doc session_id va goi Stripe lay lai du lieu session."
        >
          {session ? (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Session ID</p>
                  <p className="mt-2 break-all text-sm font-semibold text-slate-900">{session.sessionId}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Flow</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{session.checkoutKind ?? 'chua co'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Mode</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{session.mode ?? 'chua co'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Payment</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{session.paymentStatus ?? 'chua co'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Price type</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{session.priceType ?? 'chua co'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Email</p>
                  <p className="mt-2 break-all text-sm font-semibold text-slate-900">{session.customerEmail ?? 'chua co'}</p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Resolved Price ID</p>
                  <p className="mt-2 break-all text-sm font-semibold text-slate-900">{session.resolvedPriceId ?? 'chua co'}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Subscription ID</p>
                  <p className="mt-2 break-all text-sm font-semibold text-slate-900">{session.subscriptionId ?? 'chua co'}</p>
                </div>
              </div>

              <pre className="max-h-[320px] overflow-auto whitespace-pre-wrap break-all rounded-[22px] bg-slate-950 px-4 py-4 text-[11px] leading-5 text-slate-100">
                <code>{JSON.stringify(session, null, 2)}</code>
              </pre>
            </div>
          ) : (
            <p className="text-sm leading-6 text-[var(--muted)]">Chua co session_id tren URL.</p>
          )}
        </SectionCard>

        <SectionCard
          title="Luu y"
          description="Trang success giup UX ro hon, nhung webhook van la nguon du lieu quan trong nhat cho backend."
        >
          <p className="text-sm leading-6 text-slate-700">
            Neu nguoi dung dong trinh duyet som, webhook van co the ve server. Vi vay hay doi chieu ket qua o timeline billing.
          </p>
        </SectionCard>
      </div>
    </div>
  );
}
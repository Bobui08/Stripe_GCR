import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Badge } from '@/components/ui/badge';
import { CheckoutCard } from '@/features/billing';
import { routes } from '@/shared/constants/routes';

const nextSteps = [
  `UI goi ${routes.apiStripeCheckout} voi checkoutKind`,
  'API noi bo map flow sang Stripe Price',
  'Nguoi dung mo Stripe Checkout',
  `Stripe CLI day webhook vao ${routes.apiStripeWebhook}`,
  'Webhook verify chu ky va ghi timeline',
] as const;

export const dynamic = 'force-dynamic';

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Khu vuc billing"
        title="Theo doi ca one-time payment va subscription o mot noi."
        description="Man hinh nay de ban xem request API, resolved Price, response, session Stripe va webhook quay lai app theo dung trinh tu."
      />

      <SectionCard
        title="Luong dang test"
        description="Frontend chi gui checkoutKind. Backend cua ban tu map flow sang Stripe Price va mode phu hop."
        className="overflow-hidden bg-[linear-gradient(135deg,rgba(15,118,110,0.08),rgba(255,255,255,0.96),rgba(245,158,11,0.08))]"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge variant="brand">one-time payment</Badge>
          <Badge variant="success">subscription</Badge>
          <Badge variant="neutral">Webhook quay ve app</Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-5">
          {nextSteps.map((item, index) => (
            <div key={item} className="rounded-[24px] border border-white/70 bg-white/85 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand)]">
                Buoc {String(index + 1).padStart(2, '0')}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-800">{item}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <CheckoutCard />
    </div>
  );
}
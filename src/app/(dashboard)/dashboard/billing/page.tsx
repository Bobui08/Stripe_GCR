import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Badge } from '@/components/ui/badge';
import { CheckoutCard } from '@/features/billing';
import { routes } from '@/shared/constants/routes';

const nextSteps = [
  `UI gọi ${routes.apiStripeCheckout}`,
  'API nội bộ tạo Checkout Session',
  'Người dùng mở Stripe Checkout',
  `Stripe CLI đẩy webhook vào ${routes.apiStripeWebhook}`,
  'Webhook verify chữ ký và ghi timeline',
] as const;

export const dynamic = 'force-dynamic';

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Khu vực thanh toán"
        title="Theo dõi toàn bộ flow Stripe Checkout ở một nơi."
        description="Màn hình này để bạn xem request API, response, session Stripe và webhook quay lại app theo đúng trình tự."
      />

      <SectionCard
        title="Luồng đang test"
        description="Frontend gọi backend của mình trước. Sau này chỉ cần chuyển phần backend sang Cloud Run service."
        className="overflow-hidden bg-[linear-gradient(135deg,rgba(15,118,110,0.08),rgba(255,255,255,0.96),rgba(245,158,11,0.08))]"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge variant="brand">Frontend → API nội bộ</Badge>
          <Badge variant="success">Stripe Checkout</Badge>
          <Badge variant="neutral">Webhook quay về app</Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-5">
          {nextSteps.map((item, index) => (
            <div key={item} className="rounded-[24px] border border-white/70 bg-white/85 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand)]">
                Bước {String(index + 1).padStart(2, '0')}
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

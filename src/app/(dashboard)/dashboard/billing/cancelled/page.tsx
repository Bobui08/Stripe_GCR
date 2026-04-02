import Link from 'next/link';

import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Button } from '@/components/ui/button';
import { routes } from '@/shared/constants/routes';

export default function BillingCancelledPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Trang quay ve"
        title="Nguoi dung da huy Checkout truoc khi thanh toan xong."
        description="Route nay de ban test nhanh nhanh canh huy, tach biet voi luong thanh cong."
        actions={
          <Button asChild variant="secondary">
            <Link href={routes.billing}>Ve man hinh billing</Link>
          </Button>
        }
      />

      <SectionCard
        title="Can kiem tra gi"
        description="Trang huy chu yeu de doi chieu UX; backend van nen theo webhook va timeline o trang billing."
      >
        <ul className="space-y-3 text-sm leading-6 text-slate-700">
          <li className="rounded-2xl bg-slate-50 px-4 py-3">
            Xac nhan Stripe tra trinh duyet ve dung route huy.
          </li>
          <li className="rounded-2xl bg-slate-50 px-4 py-3">
            Quay lai billing de xem response API va timeline cua lan tao session gan nhat.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}

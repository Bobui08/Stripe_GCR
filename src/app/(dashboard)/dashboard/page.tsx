import Link from 'next/link';

import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { routes } from '@/shared/constants/routes';

const checklist = [
  'Chay local truoc khi noi dich vu ngoai',
  'Khoa Stripe chi can them khi bat dau test that',
  'Webhook tach khoi UI de de doi sang service rieng',
  'San endpoint health cho Cloud Run sau nay',
] as const;

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Bang dieu khien"
        title="Day la khu vuc de ban test flow truoc khi cham vao du an chinh."
        description="Chi giu lai nhung be mat can thiet nhat cho viec test Stripe: local run, billing sandbox, webhook va endpoint health."
        actions={
          <Button asChild>
            <Link href={routes.billing}>Mo man hinh thanh toan</Link>
          </Button>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <SectionCard
          title="Trang thai"
          description="Du an generic de ban test ha tang ma khong bi nhieu context nghiep vu."
        >
          <div className="flex flex-wrap gap-3">
            <Badge variant="success">Next.js san sang</Badge>
            <Badge variant="neutral">Stripe bat buoc khi can test</Badge>
            <Badge variant="warning">Cloud Run chua deploy</Badge>
          </div>
        </SectionCard>

        <SectionCard
          title="Checklist ngan"
          description="Day la duong di ngan nhat de xac nhan integration."
        >
          <ul className="space-y-3 text-sm leading-6 text-slate-700">
            {checklist.map((item) => (
              <li key={item} className="rounded-2xl bg-slate-50 px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}

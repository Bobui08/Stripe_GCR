import Link from 'next/link';

import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { routes } from '@/shared/constants/routes';

const highlights = [
  'App Router, transport layer mong',
  'Tach feature ro rang de scale sau nay',
  'Checkout va webhook tach biet',
  'San sang dong goi Docker cho Cloud Run',
] as const;

const architecture = [
  'src/app: route, page, handler',
  'src/features: domain nghiep vu',
  'src/server: ha tang chi dung tren server',
  'src/shared: hang so va utility dung chung',
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="space-y-8 rounded-[36px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-12">
          <Badge variant="success">Du an test</Badge>
          <PageHeader
            eyebrow="Nen tang Next.js"
            title="Cho nay de ban thu Stripe an toan truoc khi dua vao du an chinh."
            description="Tap trung vao luong test can thiet: API noi bo, Checkout Session, webhook va kha nang tach backend sau nay."
            actions={
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href={routes.dashboard}>Mo bang dieu khien</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href={routes.billing}>Mo man hinh thanh toan</Link>
                </Button>
              </div>
            }
          />

          <div className="grid gap-3 md:grid-cols-2">
            {highlights.map((item) => (
              <div
                key={item}
                className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4 text-sm text-slate-700"
              >
                {item}
              </div>
            ))}
          </div>
        </section>

        <SectionCard
          title="Kien truc nhanh"
          description="Base generic, nhung ranh gioi da du ro de mo rong tiep."
        >
          <ul className="space-y-3 text-sm leading-6 text-slate-700">
            {architecture.map((item) => (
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


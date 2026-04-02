import Link from 'next/link';
import type { PropsWithChildren } from 'react';

import { dashboardNavigation } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

export default function DashboardLayout({ children }: PropsWithChildren) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 lg:flex-row">
      <aside className="lg:w-64 lg:shrink-0">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/85 p-5 shadow-[0_16px_48px_rgba(15,23,42,0.06)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand)]">Khu vực test</p>
          <div className="mt-5 space-y-2">
            {dashboardNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'block rounded-2xl px-4 py-3 text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-950',
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

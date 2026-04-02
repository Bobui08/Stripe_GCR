import Link from 'next/link';

import { appConfig } from '@/shared/constants/app';
import { routes, siteNavigation } from '@/shared/constants/routes';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="min-w-0">
          <Link
            href={routes.home}
            className="font-[family-name:var(--font-display)] text-xl font-semibold text-slate-950"
          >
            {appConfig.name}
          </Link>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Sandbox fullstack để test Stripe và luồng tách backend.
          </p>
        </div>

        <nav className="flex max-w-full flex-wrap items-center gap-2 rounded-full border border-[var(--border)] bg-white/90 p-1 text-sm shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
          {siteNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

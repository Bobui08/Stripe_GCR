import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="space-y-3">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand)]">{eyebrow}</p>
        ) : null}
        <div className="space-y-2">
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold text-slate-950">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-7 text-[var(--muted)]">{description}</p>
        </div>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

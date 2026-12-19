import React, { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface PageBreadcrumbItem {
  label: string;
  href?: string;
}

export const CONTAINER_WIDTH_CLASS = {
  hub: 'mx-auto w-full max-w-7xl',
  reading: 'mx-auto w-full max-w-4xl',
} as const;

export interface PageHeaderProps {
  title: string;
  description: string;
  badge?: string;
  badgeIcon?: LucideIcon;
  backHref?: string;
  backLabel?: string;
  breadcrumbs?: ReadonlyArray<PageBreadcrumbItem>;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  badgeIcon: BadgeIcon,
  backHref,
  backLabel = 'Quay lại',
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('lc-surface-1 p-5 sm:p-6', className)}>
      {(backHref || (breadcrumbs && breadcrumbs.length > 0)) && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{backLabel}</span>
            </Link>
          )}

          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight
                      className="h-3.5 w-3.5 text-slate-400"
                      strokeWidth={1.75}
                    />
                  )}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="transition hover:text-emerald-700 dark:hover:text-emerald-300"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1.5">
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
              {BadgeIcon && (
                <BadgeIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              )}
              <span>{badge}</span>
            </span>
          )}
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px] dark:text-slate-50">
            {title}
          </h1>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

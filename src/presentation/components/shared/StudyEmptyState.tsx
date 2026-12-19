import React from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: LucideIcon;
}

export interface StudyEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  tone?: 'emerald' | 'indigo' | 'amber' | 'slate';
  compact?: boolean;
  className?: string;
}

const TONE_CIRCLE_STYLES: Record<
  NonNullable<StudyEmptyStateProps['tone']>,
  string
> = {
  emerald:
    'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300',
  indigo:
    'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300',
  amber:
    'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300',
  slate:
    'border-slate-200/80 bg-slate-100 text-slate-600 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-300',
};

const PRIMARY_CTA_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950';

const SECONDARY_CTA_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800';

function ActionButton({
  action,
  primary,
}: {
  action: EmptyStateAction;
  primary: boolean;
}) {
  const Icon = action.icon;
  const classes = primary ? PRIMARY_CTA_CLASS : SECONDARY_CTA_CLASS;

  if (action.href) {
    return (
      <Link href={action.href} className={classes}>
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />}
        <span>{action.label}</span>
      </Link>
    );
  }

  return (
    <button type="button" onClick={action.onClick} className={classes}>
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />}
      <span>{action.label}</span>
    </button>
  );
}

export function StudyEmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  tone = 'emerald',
  compact = false,
  className,
}: StudyEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200/90 bg-white/90 text-center shadow-sm dark:border-white/15 dark:bg-slate-900/75',
        compact ? 'px-5 py-7' : 'px-6 py-11',
        className
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-full border',
          compact ? 'h-11 w-11' : 'h-14 w-14',
          TONE_CIRCLE_STYLES[tone]
        )}
      >
        <Icon
          className={compact ? 'h-5 w-5' : 'h-6 w-6'}
          strokeWidth={1.75}
        />
      </div>

      <h3 className="mt-3.5 text-base font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
        {description}
      </p>

      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action && <ActionButton action={action} primary />}
          {secondaryAction && (
            <ActionButton action={secondaryAction} primary={false} />
          )}
        </div>
      )}
    </div>
  );
}

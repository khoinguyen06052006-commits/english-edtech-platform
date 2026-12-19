import React from 'react';
import { cn } from '@/shared/utils/cn';

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'lc-skeleton rounded-xl bg-slate-200/75 dark:bg-slate-800/75',
        className
      )}
    />
  );
}

export function CardSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Đang tải danh sách thẻ"
      className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-3xl border border-slate-200/90 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/75"
        >
          <div className="flex items-center justify-between gap-2">
            <SkeletonBlock className="h-5 w-20 rounded-full" />
            <SkeletonBlock className="h-5 w-14 rounded-full" />
          </div>
          <SkeletonBlock className="mt-4 h-5 w-3/4" />
          <SkeletonBlock className="mt-2 h-3.5 w-full" />
          <SkeletonBlock className="mt-1.5 h-3.5 w-5/6" />
          <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-white/10">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-8 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Đang tải danh sách"
      className={cn('space-y-3', className)}
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/75"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <SkeletonBlock className="h-10 w-10 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBlock className="h-4 w-2/5" />
              <SkeletonBlock className="h-3 w-3/4" />
            </div>
          </div>
          <SkeletonBlock className="h-8 w-20 shrink-0 rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function ReadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Đang tải bài đọc"
      className={cn('space-y-6', className)}
    >
      {/* Slim FocusSessionBar skeleton */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
        <SkeletonBlock className="h-7 w-40" />
        <SkeletonBlock className="hidden h-2 w-48 rounded-full md:block" />
        <SkeletonBlock className="h-7 w-24" />
      </div>

      {/* 70/30 split workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-sm lg:col-span-8 dark:border-white/10 dark:bg-slate-900/75">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-6 w-16 rounded-full" />
            <SkeletonBlock className="h-6 w-28 rounded-full" />
          </div>
          <SkeletonBlock className="h-8 w-4/5" />
          <SkeletonBlock className="h-4 w-3/5" />
          <div className="space-y-3 pt-4">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-11/12" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-4/5" />
          </div>
          <div className="space-y-3 pt-4">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-10/12" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-3/4" />
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-sm lg:col-span-4 dark:border-white/10 dark:bg-slate-900/75">
          <div className="grid grid-cols-2 gap-2">
            <SkeletonBlock className="h-9 w-full" />
            <SkeletonBlock className="h-9 w-full" />
          </div>
          <SkeletonBlock className="h-32 w-full rounded-2xl" />
          <SkeletonBlock className="h-14 w-full rounded-2xl" />
          <SkeletonBlock className="h-14 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function ChartSkeleton({ className }: { className?: string }) {
  const barHeights = ['h-20', 'h-32', 'h-24', 'h-40', 'h-28', 'h-36', 'h-16'];
  return (
    <div
      role="status"
      aria-label="Đang tải biểu đồ thống kê"
      className={cn(
        'flex h-full min-h-[260px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-white/10 dark:bg-slate-800/60',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-4 w-20" />
      </div>
      <div className="mt-6 flex flex-1 items-end justify-around gap-3 px-2">
        {barHeights.map((heightClass, idx) => (
          <div key={idx} className="flex flex-1 flex-col items-center gap-2">
            <SkeletonBlock className={cn('w-full max-w-[36px] rounded-t-xl', heightClass)} />
            <SkeletonBlock className="h-2.5 w-8" />
          </div>
        ))}
      </div>
    </div>
  );
}

import {
  CardSkeleton,
  ChartSkeleton,
} from '@/presentation/components/shared/StudySkeleton';

export default function ProfileLoading() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex items-center gap-4">
          <div className="lc-skeleton h-14 w-14 rounded-2xl bg-slate-200/75 dark:bg-slate-800/75" />
          <div className="flex-1 space-y-2">
            <div className="lc-skeleton h-6 w-44 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
            <div className="lc-skeleton h-4 w-64 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
          </div>
        </div>
      </div>
      <ChartSkeleton className="h-72" />
      <CardSkeleton count={3} />
    </div>
  );
}

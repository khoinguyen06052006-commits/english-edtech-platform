import {
  CardSkeleton,
  ChartSkeleton,
} from '@/presentation/components/shared/StudySkeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/75">
        <div className="lc-skeleton h-5 w-36 rounded-full bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="lc-skeleton mt-3 h-7 w-2/3 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="lc-skeleton mt-2 h-4 w-1/2 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
      </div>
      <CardSkeleton count={3} />
      <ChartSkeleton className="min-h-[220px]" />
    </div>
  );
}

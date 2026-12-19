import { CardSkeleton } from '@/presentation/components/shared/StudySkeleton';

export default function PracticeHubLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="lc-surface-1 p-6">
        <div className="lc-skeleton h-5 w-40 rounded-full bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="lc-skeleton mt-3 h-7 w-1/2 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="lc-skeleton mt-2 h-4 w-2/3 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
      </div>
      <CardSkeleton count={6} />
    </div>
  );
}

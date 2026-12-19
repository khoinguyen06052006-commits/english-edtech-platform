import { CardSkeleton } from '@/presentation/components/shared/StudySkeleton';

export default function ReadingCatalogLoading() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/75">
        <div className="lc-skeleton h-6 w-52 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="lc-skeleton mt-2 h-4 w-1/2 rounded-xl bg-slate-200/75 dark:bg-slate-800/75" />
      </div>
      <CardSkeleton count={6} />
    </div>
  );
}

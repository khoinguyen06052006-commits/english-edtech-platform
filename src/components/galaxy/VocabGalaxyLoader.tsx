'use client';

import dynamic from 'next/dynamic';
import { CardSkeleton } from '@/presentation/components/shared/StudySkeleton';

const VocabGalaxyCanvasDynamic = dynamic(
  () =>
    import('@/components/galaxy/VocabGalaxyCanvas').then(
      (mod) => mod.VocabGalaxyCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Đang khởi tạo Vũ Trụ Từ Vựng 2D Canvas...
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Đang tải bản đồ chòm sao và liên kết ngữ nghĩa từ kho từ vựng của bạn.
          </p>
        </div>
        <CardSkeleton count={3} />
      </div>
    ),
  }
);

export function VocabGalaxyLoader({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  return <VocabGalaxyCanvasDynamic userDisplayName={userDisplayName} />;
}

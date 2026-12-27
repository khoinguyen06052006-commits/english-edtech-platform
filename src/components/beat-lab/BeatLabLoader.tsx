'use client';

import dynamic from 'next/dynamic';
import type { Card } from '@/core/entities/flashcard.entity';
import type { BeatLabDeckOption } from '@/components/beat-lab/BeatLabStudio';
import { CardSkeleton } from '@/presentation/components/shared/StudySkeleton';

const BeatLabStudioDynamic = dynamic(
  () =>
    import('@/components/beat-lab/BeatLabStudio').then(
      (mod) => mod.BeatLabStudio
    ),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Đang khởi động Phòng Rap Từ Vựng (Web Audio Sequencer)...
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Chuẩn bị bộ tổng hợp nhịp điệu và danh sách từ vựng theo nhịp.
          </p>
        </div>
        <CardSkeleton count={3} />
      </div>
    ),
  }
);

export function BeatLabLoader({
  decks,
  initialCards,
}: {
  decks: BeatLabDeckOption[];
  initialCards: Card[];
}) {
  return <BeatLabStudioDynamic decks={decks} initialCards={initialCards} />;
}

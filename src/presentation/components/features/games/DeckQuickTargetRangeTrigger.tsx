'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Crosshair, Target } from 'lucide-react';
import { TargetRangeMode } from '@/domain/games/target-range-engine';
import { Button } from '@/presentation/components/ui/button';
import { Modal } from '@/presentation/components/ui/modal';

interface DeckQuickTargetRangeTriggerProps {
  deckId: string;
  deckTitle: string;
  cardsCount: number;
  compact?: boolean;
  className?: string;
}

export function DeckQuickTargetRangeTrigger({
  deckId,
  deckTitle,
  cardsCount,
  compact = false,
  className,
}: DeckQuickTargetRangeTriggerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [questionCount, setQuestionCount] = useState<10 | 15 | 'all'>(
    cardsCount > 0 && cardsCount <= 12 ? 'all' : 10
  );
  const [mode, setMode] = useState<TargetRangeMode>('en_to_vi');

  const handleLaunchGame = () => {
    setOpen(false);
    const params = new URLSearchParams({
      deckId,
      count: String(questionCount),
      mode,
      autostart: '1',
    });
    router.push(`/games/target-range?${params.toString()}`);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'lg'}
        disabled={cardsCount === 0}
        onClick={() => setOpen(true)}
        className={
          className ??
          (compact
            ? 'border-orange-200 bg-orange-50 font-bold text-orange-700 hover:bg-orange-100 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30'
            : 'border-orange-300 border-b-4 bg-gradient-to-r from-orange-50 to-amber-50 font-extrabold text-orange-700 hover:from-orange-100 hover:to-amber-100 dark:border-orange-400/45 dark:border-b-orange-500/60 dark:from-orange-500/20 dark:to-amber-500/20 dark:text-orange-200 dark:hover:from-orange-500/30 dark:hover:to-amber-500/30')
        }
      >
        <Target className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        {compact ? 'Bắn mục tiêu' : '🎯 Bắn Mục Tiêu'}
      </Button>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Bắn Mục Tiêu Từ Vựng"
        description={`Luyện phản xạ từ "${deckTitle}" (${cardsCount} thẻ) — đếm ngược 45 giây/câu, nhân chuỗi +75% & rương 2X câu cuối.`}
      >
        <div className="space-y-5">
          {/* Quick count */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Chọn số lượng mục tiêu
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 10, label: '10 câu', sub: 'Khởi động nhanh' },
                  { id: 15, label: '15 câu', sub: 'Tiêu chuẩn' },
                  {
                    id: 'all',
                    label:
                      cardsCount > 50
                        ? 'Tối đa (50 câu)'
                        : `Tất cả (${cardsCount} câu)`,
                    sub:
                      cardsCount > 50
                        ? 'Giới hạn an toàn 50/ván'
                        : `${cardsCount} từ trong bộ`,
                  },
                ] as const
              ).map((opt) => {
                const selected = questionCount === opt.id;
                return (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => setQuestionCount(opt.id)}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      selected
                        ? 'border-orange-500 bg-orange-50/80 dark:border-orange-400/60 dark:bg-orange-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {opt.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {opt.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Play mode */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chế độ ngắm bắn
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('en_to_vi')}
                className={`rounded-2xl border-2 p-3 text-left transition ${
                  mode === 'en_to_vi'
                    ? 'border-orange-500 bg-orange-50/80 ring-2 ring-orange-500/20 dark:border-orange-400/60 dark:bg-orange-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Anh → Việt
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Hiện từ tiếng Anh &amp; IPA, bắn nghĩa Việt đúng
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('vi_listen_to_en')}
                className={`rounded-2xl border-2 p-3 text-left transition ${
                  mode === 'vi_listen_to_en'
                    ? 'border-orange-500 bg-orange-50/80 ring-2 ring-orange-500/20 dark:border-orange-400/60 dark:bg-orange-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Việt / Nghe → Anh
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Nghe phát âm &amp; đọc nghĩa, bắn từ tiếng Anh đúng
                </p>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="rounded-xl"
            >
              Đóng
            </Button>
            <Button
              type="button"
              onClick={handleLaunchGame}
              className="rounded-xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 font-extrabold text-white shadow-md hover:opacity-95"
            >
              <Crosshair className="h-4 w-4" />
              Vào sân bắn ngay!
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

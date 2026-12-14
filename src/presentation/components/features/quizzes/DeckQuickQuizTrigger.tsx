'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckSquare, Loader2, Sparkles } from 'lucide-react';
import type {
  VocabQuizQuestionMode,
  VocabQuizSessionResponse,
} from '@/application/dtos/vocab-quiz.dto';
import { Button } from '@/presentation/components/ui/button';
import { Modal } from '@/presentation/components/ui/modal';
import {
  loadSavedMistakeCards,
  saveEphemeralVocabQuiz,
} from '@/shared/data/demo-learning-data';

interface DeckQuickQuizTriggerProps {
  deckId: string;
  deckTitle: string;
  cardsCount: number;
  compact?: boolean;
  className?: string;
}

export function DeckQuickQuizTrigger({
  deckId,
  deckTitle,
  cardsCount,
  compact = false,
  className,
}: DeckQuickQuizTriggerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [questionCount, setQuestionCount] = useState<10 | 20 | 'all'>(
    cardsCount > 0 && cardsCount <= 15 ? 'all' : 10
  );
  const [questionMode, setQuestionMode] =
    useState<VocabQuizQuestionMode>('mixed');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isLocalMistakeDeck = deckId === 'demo-deck-mistakes';

  const handleStartQuiz = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const payloadBody = isLocalMistakeDeck
        ? {
            sourceMode: 'learned_and_mistakes',
            questionMode,
            questionCount,
            localMistakes: loadSavedMistakeCards(),
          }
        : {
            sourceMode: 'decks',
            deckIds: [deckId],
            questionMode,
            questionCount,
          };

      const res = await fetch('/api/quiz/vocab-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });

      const data = (await res.json()) as VocabQuizSessionResponse & {
        error?: string;
      };

      if (!res.ok || !data.quizId || !data.questions) {
        setErrorMsg(
          data.error ?? 'Không thể tạo bài kiểm tra cho bộ thẻ này.'
        );
        setIsGenerating(false);
        return;
      }

      if (!data.persistedToDb) {
        saveEphemeralVocabQuiz({
          quizId: data.quizId,
          title: data.title,
          description: data.description,
          timeLimitSeconds: data.timeLimitSeconds,
          passScorePercent: data.passScorePercent,
          gradingToken: data.gradingToken,
          questions: data.questions,
        });
      }

      setOpen(false);
      router.push(`/quizzes/${data.quizId}`);
    } catch {
      setErrorMsg('Lỗi kết nối khi tạo đề kiểm tra.');
      setIsGenerating(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? 'sm' : 'lg'}
        disabled={cardsCount === 0}
        onClick={() => {
          setErrorMsg(null);
          setOpen(true);
        }}
        className={
          className ??
          (compact
            ? 'border-indigo-200 bg-indigo-50/70 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30'
            : 'border-indigo-200 border-b-4 bg-indigo-50/80 font-extrabold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:border-b-indigo-500/60 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30')
        }
      >
        <CheckSquare className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        {compact ? 'Kiểm tra' : 'Kiểm tra bộ thẻ này'}
      </Button>

      <Modal
        open={open}
        onOpenChange={(nextOpen) => {
          if (!isGenerating) setOpen(nextOpen);
        }}
        title="Kiểm tra bộ thẻ này"
        description={`Tự động tạo bài Test thông minh 100% từ "${deckTitle}" (${cardsCount} thẻ) — vào thẳng phòng thi QuizRoom.`}
      >
        <div className="space-y-5">
          {/* Quick count */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chọn số lượng câu hỏi
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 10, label: '10 câu', sub: 'Kiểm tra nhanh' },
                  { id: 20, label: '20 câu', sub: 'Ôn tập tiêu chuẩn' },
                  {
                    id: 'all',
                    label: `Toàn bộ`,
                    sub: `${cardsCount} thẻ trong deck`,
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
                        ? 'border-indigo-500 bg-indigo-50/80 dark:border-indigo-400/60 dark:bg-indigo-500/20'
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

          {/* Question mode */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Hình thức câu hỏi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'mixed', label: 'Hỗn hợp' },
                  { id: 'multiple_choice', label: 'Chỉ trắc nghiệm' },
                  { id: 'fill_in_blank', label: 'Chỉ gõ từ' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuestionMode(m.id)}
                  className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                    questionMode === m.id
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              disabled={isGenerating}
              onClick={() => setOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleStartQuiz()}
              className="border-b-4 border-emerald-700 bg-emerald-500 font-extrabold text-white hover:bg-emerald-600"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tạo đề...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Vào phòng thi ngay
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

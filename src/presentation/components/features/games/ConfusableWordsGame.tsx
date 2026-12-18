'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Flame,
  Gamepad2,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { persistSavedMistakeCard } from '@/shared/data/demo-learning-data';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CONFUSABLE_WORD_SETS,
  ConfusableContextQuestion,
  ConfusableWordSet,
} from '@/shared/constants/confusable-words';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

export interface ConfusableWordsGameProps {
  userId: string;
  userDisplayName: string;
}

type ConfusableStage = 'lobby' | 'playing' | 'summary';
type CategoryFilter =
  | 'all'
  | 'IELTS / Học thuật'
  | 'TOEIC / Công sở'
  | 'Giao tiếp dễ nhầm'
  | 'weak_only';
type LevelFilter = 'all' | 'A2' | 'B1' | 'B2' | 'C1';

interface BuiltConfusableQuestion {
  id: string;
  set: ConfusableWordSet;
  context: ConfusableContextQuestion;
}

interface ConfusionStatEntry {
  setId: string;
  missCount: number;
  lastMissedAt: string;
}

const POS_VI_MAP: Record<string, string> = {
  noun: 'n.',
  verb: 'v.',
  adjective: 'adj.',
  adverb: 'adv.',
  preposition: 'prep.',
  conjunction: 'conj.',
};

function shuffleItems<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const candidates = [
    target as HTMLElement | null,
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null,
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el) continue;
    if (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    ) {
      return true;
    }
  }
  return false;
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-extrabold text-indigo-700 dark:text-amber-300">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function ConfusableWordsGame({
  userId,
  userDisplayName,
}: ConfusableWordsGameProps) {
  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.94,
  });

  const highScoreKey = `linguacore_confusable_best_${userId}`;
  const statsKey = `linguacore_confusable_mistakes_${userId}`;

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [questionCount, setQuestionCount] = useState<10 | 20 | 30>(10);

  const [stage, setStage] = useState<ConfusableStage>('lobby');
  const [bestScore, setBestScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [confusionStats, setConfusionStats] = useState<
    Record<string, ConfusionStatEntry>
  >({});

  // Round state
  const [questions, setQuestions] = useState<BuiltConfusableQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [chosenWord, setChosenWord] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [roundMissedSetIds, setRoundMissedSetIds] = useState<string[]>([]);
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [streakSavedMsg, setStreakSavedMsg] = useState<string | null>(null);
  const [isSavingMistakes, setIsSavingMistakes] = useState(false);
  const [mistakesSavedCount, setMistakesSavedCount] = useState<number | null>(
    null
  );
  const sessionSavedRef = useRef(false);

  useEffect(() => {
    try {
      const storedBest = window.localStorage.getItem(highScoreKey);
      if (storedBest) {
        const parsed = Number.parseInt(storedBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) setBestScore(parsed);
      }

      const rawStats = window.localStorage.getItem(statsKey);
      if (rawStats) {
        const parsedStats = JSON.parse(rawStats) as Record<
          string,
          ConfusionStatEntry
        >;
        if (parsedStats && typeof parsedStats === 'object') {
          setConfusionStats(parsedStats);
        }
      }
    } catch {
      // Ignore storage errors cleanly
    }

    return () => {
      stopSpeech();
    };
  }, [highScoreKey, statsKey, stopSpeech]);

  const sortedConfusionList = useMemo(() => {
    return Object.values(confusionStats)
      .filter((entry) => entry.missCount > 0)
      .sort((a, b) => b.missCount - a.missCount)
      .map((entry) => ({
        ...entry,
        set: CONFUSABLE_WORD_SETS.find((s) => s.id === entry.setId),
      }))
      .filter((item): item is ConfusionStatEntry & { set: ConfusableWordSet } =>
        Boolean(item.set)
      );
  }, [confusionStats]);

  const filteredSets = useMemo(() => {
    const weakSetIds = new Set(sortedConfusionList.map((item) => item.setId));
    return CONFUSABLE_WORD_SETS.filter((item) => {
      if (categoryFilter === 'weak_only') {
        if (!weakSetIds.has(item.id)) return false;
      } else if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (levelFilter !== 'all' && item.level !== levelFilter) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, levelFilter, sortedConfusionList]);

  const launchRound = useCallback(
    (sourceSets: ConfusableWordSet[], targetCount: number) => {
      if (sourceSets.length === 0) return;

      const built: BuiltConfusableQuestion[] = [];
      const shuffledSets = shuffleItems(sourceSets);

      // Fill distinct sets first; if targetCount exceeds filtered pool, pull additional sentence variants
      for (let i = 0; i < shuffledSets.length && built.length < targetCount; i += 1) {
        const set = shuffledSets[i];
        const randomCtx =
          set.questions[Math.floor(Math.random() * set.questions.length)];
        built.push({
          id: `${set.id}-${i}-${Date.now()}`,
          set,
          context: randomCtx,
        });
      }

      if (built.length < targetCount) {
        const extraPool: BuiltConfusableQuestion[] = [];
        shuffledSets.forEach((set) => {
          set.questions.forEach((ctx, qIdx) => {
            const alreadyUsed = built.some(
              (b) => b.set.id === set.id && b.context.sentence === ctx.sentence
            );
            if (!alreadyUsed) {
              extraPool.push({
                id: `${set.id}-extra-${qIdx}-${Date.now()}`,
                set,
                context: ctx,
              });
            }
          });
        });
        const extras = shuffleItems(extraPool);
        for (let i = 0; i < extras.length && built.length < targetCount; i += 1) {
          built.push(extras[i]);
        }
      }

      setQuestions(built);
      setCurrentIdx(0);
      setChosenWord(null);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setCorrectCount(0);
      setRoundMissedSetIds([]);
      setIsNewBest(false);
      setStreakSavedMsg(null);
      setMistakesSavedCount(null);
      setIsSavingMistakes(false);
      sessionSavedRef.current = false;
      setStage('playing');
    },
    []
  );

  const currentQuestion = questions[currentIdx] ?? null;

  const persistConfusionMiss = useCallback(
    (setId: string) => {
      setConfusionStats((prev) => {
        const existing = prev[setId];
        const next: Record<string, ConfusionStatEntry> = {
          ...prev,
          [setId]: {
            setId,
            missCount: (existing?.missCount ?? 0) + 1,
            lastMissedAt: new Date().toISOString(),
          },
        };
        try {
          window.localStorage.setItem(statsKey, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [statsKey]
  );

  const handleSelectOption = useCallback(
    (word: string) => {
      if (!currentQuestion || chosenWord !== null) return;
      setChosenWord(word);

      const isCorrect =
        word.toLowerCase() === currentQuestion.context.correctWord.toLowerCase();

      if (isCorrect) {
        const nextStreak = streak + 1;
        const multiplier =
          nextStreak >= 7 ? 1.75 : nextStreak >= 5 ? 1.5 : nextStreak >= 3 ? 1.25 : 1;
        const earned = Math.round(100 * multiplier);
        setScore((prev) => prev + earned);
        setStreak(nextStreak);
        setMaxStreak((prev) => Math.max(prev, nextStreak));
        setCorrectCount((prev) => prev + 1);
      } else {
        setStreak(0);
        setRoundMissedSetIds((prev) => [...prev, currentQuestion.set.id]);
        persistConfusionMiss(currentQuestion.set.id);
      }
    },
    [currentQuestion, chosenWord, streak, persistConfusionMiss]
  );

  const finishRound = useCallback(
    async (finalScore: number, finalCorrect: number, total: number) => {
      stopSpeech();
      setStage('summary');

      if (finalScore > bestScore && finalScore > 0) {
        setBestScore(finalScore);
        setIsNewBest(true);
        try {
          window.localStorage.setItem(highScoreKey, String(finalScore));
        } catch {
          // Ignore storage errors
        }
      }

      if (!sessionSavedRef.current && total > 0) {
        sessionSavedRef.current = true;
        setIsSavingProgress(true);
        const accuracyPercent = Math.round((finalCorrect / total) * 100);
        const res = await recordTargetRangeSessionAction({
          correctCount: finalCorrect,
          totalCount: total,
          accuracyPercent,
          totalScore: finalScore,
        });
        setIsSavingProgress(false);
        if (res.ok && res.streakStats) {
          setStreakSavedMsg(
            `Đã đồng bộ chuỗi học: ${res.streakStats.currentStreak} ngày liên tiếp`
          );
        }
      }
    },
    [bestScore, highScoreKey, stopSpeech]
  );

  const handleNextQuestion = useCallback(() => {
    if (!currentQuestion || chosenWord === null) return;
    stopSpeech();
    if (currentIdx + 1 >= questions.length) {
      void finishRound(score, correctCount, questions.length);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setChosenWord(null);
    }
  }, [
    currentQuestion,
    chosenWord,
    currentIdx,
    questions.length,
    score,
    correctCount,
    finishRound,
    stopSpeech,
  ]);

  // Keyboard shortcuts (1-3 to choose, Enter/Space to go next), blocked inside inputs
  useEffect(() => {
    if (stage !== 'playing' || !currentQuestion) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      if (chosenWord === null) {
        if (event.key >= '1' && event.key <= '3') {
          const idx = Number.parseInt(event.key, 10) - 1;
          const entry = currentQuestion.set.entries[idx];
          if (entry) {
            event.preventDefault();
            handleSelectOption(entry.word);
          }
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, currentQuestion, chosenWord, handleSelectOption, handleNextQuestion]);

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: LOBBY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'lobby') {
    const effectiveMaxCount = Math.min(questionCount, filteredSets.length);

    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-600 p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                CONFUSABLE WORDS ARENA • {CONFUSABLE_WORD_SETS.length} CẶP KINH ĐIỂN
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                ⚔️ Đấu Trường Từ Dễ Nhầm
              </h1>
              <p className="max-w-2xl text-sm text-indigo-100 sm:text-base">
                Chào {userDisplayName} — Phân biệt chuẩn xác các cặp từ gây lú trong
                IELTS, TOEIC &amp; giao tiếp kèm phát âm trực tiếp và giải thích chi tiết.
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-1.5 rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 backdrop-blur-sm sm:items-end">
              <span className="text-xs font-medium text-indigo-100">
                Kỷ lục cá nhân
              </span>
              <div className="flex items-center gap-2 text-2xl font-black text-amber-300">
                <Trophy className="h-6 w-6" />
                {bestScore.toLocaleString('vi-VN')} điểm
              </div>
            </div>
          </div>
        </div>

        {/* Configurator Card */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          {/* Category Filter */}
          <div className="space-y-2.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Layers className="h-4 w-4 text-indigo-500" />
              1. Chọn nhóm từ dễ nhầm ({filteredSets.length} bộ khả dụng)
            </h2>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `Tất cả (${CONFUSABLE_WORD_SETS.length})` },
                  { id: 'IELTS / Học thuật', label: 'IELTS / Học thuật' },
                  { id: 'TOEIC / Công sở', label: 'TOEIC / Công sở' },
                  { id: 'Giao tiếp dễ nhầm', label: 'Giao tiếp dễ nhầm' },
                  {
                    id: 'weak_only',
                    label: `Hay nhầm của tôi (${sortedConfusionList.length})`,
                  },
                ] as const
              ).map((cat) => {
                const isDisabled =
                  cat.id === 'weak_only' && sortedConfusionList.length === 0;
                const isActive = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      isDisabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-white/10 dark:bg-slate-800/40 dark:text-slate-500'
                        : isActive
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/20'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level & Count */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2. Trình độ CEFR
              </h2>
              <div className="flex flex-wrap gap-2">
                {(['all', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      levelFilter === lvl
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    {lvl === 'all' ? 'Mọi trình độ' : lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                3. Số lượng câu hỏi
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {([10, 20, 30] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all ${
                      questionCount === cnt
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Most Confused Preview */}
          {sortedConfusionList.length > 0 && (
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-950/25">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-rose-800 dark:text-rose-200">
                  <BarChart3 className="h-4 w-4" />
                  Top cặp từ bạn từng hay nhầm nhất:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    launchRound(
                      sortedConfusionList.map((i) => i.set),
                      Math.min(10, sortedConfusionList.length)
                    )
                  }
                  className="text-xs font-bold text-rose-700 underline hover:text-rose-900 dark:text-rose-300"
                >
                  Luyện ngay {sortedConfusionList.length} cặp này →
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {sortedConfusionList.slice(0, 5).map((item) => (
                  <span
                    key={item.setId}
                    className="rounded-lg border border-rose-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-rose-900 dark:border-rose-500/30 dark:bg-slate-800/75 dark:text-rose-200"
                  >
                    {item.set.title}{' '}
                    <span className="opacity-70">({item.missCount} lần)</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button variant="outline" asChild className="rounded-xl">
              <Link href="/games">
                <ArrowLeft className="h-4 w-4" />
                Kho trò chơi
              </Link>
            </Button>

            <Button
              type="button"
              disabled={filteredSets.length === 0}
              onClick={() => launchRound(filteredSets, questionCount)}
              className="h-12 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-600 px-6 text-base font-extrabold text-white shadow-lg transition-all hover:scale-[1.02]"
            >
              <Gamepad2 className="h-5 w-5" />
              Vào đấu trường (
              {effectiveMaxCount > 0 ? `${questionCount} câu` : '0 câu'})
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: SUMMARY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'summary') {
    const total = questions.length;
    const accuracyPercent =
      total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const summaryMeme = getMemeForQuizScore(accuracyPercent);

    const roundMissCounts: Record<string, number> = {};
    roundMissedSetIds.forEach((id) => {
      roundMissCounts[id] = (roundMissCounts[id] ?? 0) + 1;
    });
    const roundMissedSets = Object.entries(roundMissCounts)
      .map(([id, count]) => ({
        count,
        set: CONFUSABLE_WORD_SETS.find((s) => s.id === id),
      }))
      .filter((item): item is { count: number; set: ConfusableWordSet } =>
        Boolean(item.set)
      );

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
          <div className="flex flex-col items-center text-center">
            {isNewBest && (
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-1 text-xs font-black text-slate-950 shadow">
                <Trophy className="h-3.5 w-3.5" />
                KỶ LỤC ĐẤU TRƯỜNG MỚI!
              </span>
            )}
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              Tổng Kết Đấu Trường Từ Dễ Nhầm
            </h1>

            <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-500/30 dark:bg-amber-950/30">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Tổng điểm
                </p>
                <p className="mt-1 text-2xl font-black text-amber-900 dark:text-amber-100">
                  {score.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 dark:border-sky-500/30 dark:bg-sky-950/30">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                  Kỷ lục cá nhân
                </p>
                <p className="mt-1 text-2xl font-black text-sky-900 dark:text-sky-100">
                  {bestScore.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-4 dark:border-orange-500/30 dark:bg-orange-950/30">
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                  Chuỗi dài nhất
                </p>
                <p className="mt-1 text-2xl font-black text-orange-900 dark:text-orange-100">
                  {maxStreak}x
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Độ chính xác
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  {accuracyPercent}% ({correctCount}/{total})
                </p>
              </div>
            </div>

            <div className="mt-4">
              {isSavingProgress ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang đồng bộ nhật ký học...
                </span>
              ) : streakSavedMsg ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {streakSavedMsg}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-6">
            <MemeCard
              meme={summaryMeme}
              heading="Mèo chấm điểm phân biệt từ dễ nhầm"
              compact
            />
          </div>

          {/* Round Mistakes + Cumulative Most Confused Stats */}
          {(roundMissedSets.length > 0 || sortedConfusionList.length > 0) && (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {roundMissedSets.length > 0 && (
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-500/30 dark:bg-rose-950/25">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-rose-800 dark:text-rose-200">
                      <XCircle className="h-4 w-4" />
                      Cặp từ vừa nhầm trong ván ({roundMissedSets.length})
                    </h3>
                    {mistakesSavedCount !== null ? (
                      <Link
                        href="/mistakes"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-200 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Đã lưu {mistakesSavedCount} cặp · Ôn lỗi sai →
                      </Link>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSavingMistakes}
                        onClick={async () => {
                          if (isSavingMistakes || mistakesSavedCount !== null) return;
                          setIsSavingMistakes(true);
                          let saved = 0;
                          for (let i = 0; i < roundMissedSets.length; i += 1) {
                            const { set } = roundMissedSets[i];
                            const summaryMeaning = set.entries
                              .map((e) => `${e.word}: ${e.meaningVi}`)
                              .join(' | ');
                            persistSavedMistakeCard({
                              frontText: set.title,
                              backText: summaryMeaning,
                              usageNote: set.explanationVi.replace(/\*\*/g, ''),
                              topic: 'Đấu Trường Từ Dễ Nhầm',
                            });
                            const res = await saveMistakeToFlashcardAction({
                              frontText: set.title,
                              backText: summaryMeaning,
                              usageNote: set.explanationVi.replace(/\*\*/g, ''),
                              topic: 'Đấu Trường Từ Dễ Nhầm',
                            });
                            if (res.ok) saved += 1;
                          }
                          setMistakesSavedCount(
                            saved > 0 ? saved : roundMissedSets.length
                          );
                          setIsSavingMistakes(false);
                        }}
                        className="h-7 rounded-lg border-amber-300 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
                      >
                        {isSavingMistakes ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <BookmarkPlus className="h-3 w-3" />
                        )}
                        Lưu vào Ôn lỗi sai / SM-2
                      </Button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {roundMissedSets.map(({ set }) => (
                      <div
                        key={set.id}
                        className="rounded-xl border border-rose-100 bg-white/90 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {set.title}
                          </span>
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                            {set.level}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          {set.entries
                            .map((e) => `${e.word}: ${e.meaningVi}`)
                            .join(' • ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {sortedConfusionList.length > 0 && (
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-950/25">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
                    <BarChart3 className="h-4 w-4" />
                    Bảng xếp hạng cặp bạn hay nhầm nhất
                  </h3>
                  <div className="space-y-2">
                    {sortedConfusionList.slice(0, 6).map((item, idx) => (
                      <div
                        key={item.setId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-white/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/75"
                      >
                        <div className="min-w-0">
                          <span className="mr-1.5 font-black text-amber-600 dark:text-amber-400">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {item.set.title}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                          Nhầm {item.missCount} lần
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStage('lobby')}
                className="rounded-xl"
              >
                <ArrowLeft className="h-4 w-4" />
                Đổi cấu hình
              </Button>
              <Button variant="outline" asChild className="rounded-xl">
                <Link href="/games">Kho trò chơi</Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {roundMissedSets.length > 0 && (
                <Button
                  type="button"
                  onClick={() =>
                    launchRound(
                      roundMissedSets.map((item) => item.set),
                      roundMissedSets.length
                    )
                  }
                  className="rounded-xl bg-rose-600 font-bold text-white hover:bg-rose-700"
                >
                  Luyện lại {roundMissedSets.length} cặp vừa nhầm
                </Button>
              )}
              <Button
                type="button"
                onClick={() => launchRound(filteredSets, questionCount)}
                className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
              >
                <RotateCcw className="h-4 w-4" />
                Đấu ván mới
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: ACTIVE ARENA
  // ───────────────────────────────────────────────────────────────────────────
  if (!currentQuestion) return null;

  const isAnswered = chosenWord !== null;
  const isChosenCorrect =
    chosenWord !== null &&
    chosenWord.toLowerCase() ===
      currentQuestion.context.correctWord.toLowerCase();
  const progressPercent = Math.round(
    ((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100
  );
  const completedSentence = currentQuestion.context.sentence.replace(
    '________',
    currentQuestion.context.correctWord
  );

  const sentenceParts = currentQuestion.context.sentence.split('________');

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setStage('lobby');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Thoát
          </button>

          <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Câu{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              {currentIdx + 1}
            </span>{' '}
            / {questions.length}
          </div>

          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200">
            {currentQuestion.set.level} · {currentQuestion.set.category}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              streak >= 3
                ? 'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-500/50 dark:bg-orange-500/20 dark:text-orange-200'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            Chuỗi: {streak}x
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-black text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            {score.toLocaleString('vi-VN')}đ
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Sentence Prompt Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Chọn từ đúng để điền vào ngữ cảnh sau:
        </p>

        <p className="mt-4 text-xl font-bold leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
          {sentenceParts[0]}
          <span
            className={`mx-1.5 inline-flex min-w-[110px] items-center justify-center rounded-xl border-2 px-3 py-0.5 text-center font-black transition-all ${
              !isAnswered
                ? 'border-dashed border-indigo-400 bg-indigo-50/70 text-indigo-600 dark:border-indigo-400/70 dark:bg-indigo-500/15 dark:text-indigo-200'
                : isChosenCorrect
                ? 'border-emerald-500 bg-emerald-100 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-rose-500 bg-rose-100 text-rose-800 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-200'
            }`}
          >
            {isAnswered ? currentQuestion.context.correctWord : '________'}
          </span>
          {sentenceParts[1] ?? ''}
        </p>

        {isAnswered && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span>{currentQuestion.context.translationVi}</span>
            {speechSupported && (
              <button
                type="button"
                onClick={() => speak(completedSentence)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-200"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe cả câu
              </button>
            )}
          </div>
        )}

        {/* Word Choices Grid */}
        <div
          className={`mt-6 grid grid-cols-1 gap-3 ${
            currentQuestion.set.entries.length >= 3
              ? 'sm:grid-cols-3'
              : 'sm:grid-cols-2'
          }`}
        >
          {currentQuestion.set.entries.map((entry, idx) => {
            const isCorrectOpt =
              entry.word.toLowerCase() ===
              currentQuestion.context.correctWord.toLowerCase();
            const isSelected = chosenWord === entry.word;

            let cardStyle =
              'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/70';

            if (isAnswered) {
              if (isCorrectOpt) {
                cardStyle =
                  'border-emerald-500 bg-emerald-50/90 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-500/20';
              } else if (isSelected) {
                cardStyle =
                  'border-rose-500 bg-rose-50/90 ring-2 ring-rose-500/30 dark:border-rose-400 dark:bg-rose-500/20';
              } else {
                cardStyle =
                  'opacity-50 border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-800/40';
              }
            }

            return (
              <div
                key={entry.word}
                role="button"
                tabIndex={isAnswered ? -1 : 0}
                onClick={() => handleSelectOption(entry.word)}
                onKeyDown={(e) => {
                  if (!isAnswered && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleSelectOption(entry.word);
                  }
                }}
                className={`relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                } ${cardStyle}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-xs font-black text-white dark:bg-slate-700">
                        {idx + 1}
                      </span>
                      <span className="text-lg font-black text-slate-900 dark:text-white">
                        {entry.word}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {POS_VI_MAP[entry.partOfSpeech] ?? entry.partOfSpeech}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {entry.ipa}
                    </p>
                  </div>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speak(entry.word);
                      }}
                      aria-label={`Nghe phát âm ${entry.word}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-700 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-sky-500/20"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {isAnswered && (
                  <p className="mt-3 border-t border-slate-200/70 pt-2 text-xs font-semibold text-slate-700 dark:border-white/10 dark:text-slate-200">
                    {entry.meaningVi}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Contrast Explanation Reveal */}
        {isAnswered && (
          <div
            className={`mt-6 space-y-3 rounded-2xl border p-4 ${
              isChosenCorrect
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black">
                {isChosenCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-200">
                      Chính xác tuyệt đối!
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-200">
                      Rất tiếc! Đáp án đúng là “
                      {currentQuestion.context.correctWord}”
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <p>{renderBoldText(currentQuestion.set.explanationVi)}</p>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                onClick={handleNextQuestion}
                className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
              >
                {currentIdx + 1 >= questions.length
                  ? 'Xem kết quả'
                  : 'Câu tiếp theo (Enter)'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

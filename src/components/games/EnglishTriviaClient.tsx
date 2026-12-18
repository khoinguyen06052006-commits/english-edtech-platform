'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  ENGLISH_TRIVIA_ITEMS,
  EnglishTriviaItem,
  TRIVIA_CATEGORY_META,
  TriviaCategory,
} from '@/shared/constants/english-trivia';

type TriviaMode = 'timed' | 'free' | 'collection';

interface EnglishTriviaClientProps {
  userId: string;
  userDisplayName: string;
}

const TIMED_SECONDS = 15;
const TIMED_ROUND_SIZE = 10;

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function EnglishTriviaClient({
  userId,
  userDisplayName,
}: EnglishTriviaClientProps) {
  const bestKey = `linguacore_trivia_best_${userId}`;
  const discoveredKey = `linguacore_trivia_discovered_${userId}`;

  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [mode, setMode] = useState<TriviaMode>('timed');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TriviaCategory>('ALL');

  // Persisted collection & high score
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [highScore, setHighScore] = useState(0);

  // Active timed sprint state
  const [timedStarted, setTimedStarted] = useState(false);
  const [timedFinished, setTimedFinished] = useState(false);
  const [timedQuestions, setTimedQuestions] = useState<EnglishTriviaItem[]>([]);
  const [timedIndex, setTimedIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIMED_SECONDS);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Free browse state
  const [freeIndex, setFreeIndex] = useState(0);
  const [freeSelectedOption, setFreeSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    try {
      const rawBest = window.localStorage.getItem(bestKey);
      if (rawBest) {
        const parsed = Number.parseInt(rawBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
      const rawDiscovered = window.localStorage.getItem(discoveredKey);
      if (rawDiscovered) {
        const parsed = JSON.parse(rawDiscovered) as unknown;
        if (Array.isArray(parsed)) {
          setDiscoveredIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [bestKey, discoveredKey, stop]);

  const markDiscovered = useCallback(
    (itemId: string) => {
      setDiscoveredIds((prev) => {
        if (prev.includes(itemId)) return prev;
        const next = [...prev, itemId];
        try {
          window.localStorage.setItem(discoveredKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [discoveredKey]
  );

  const updateHighScore = useCallback(
    (nextScore: number) => {
      setHighScore((prev) => {
        const best = Math.max(prev, nextScore);
        try {
          window.localStorage.setItem(bestKey, String(best));
        } catch {
          // Ignore storage quota errors
        }
        return best;
      });
    },
    [bestKey]
  );

  const startTimedRound = useCallback(
    (cat: 'ALL' | TriviaCategory = categoryFilter) => {
      const pool =
        cat === 'ALL'
          ? ENGLISH_TRIVIA_ITEMS
          : ENGLISH_TRIVIA_ITEMS.filter((item) => item.category === cat);
      const chosen = shuffleList(pool).slice(0, Math.min(TIMED_ROUND_SIZE, pool.length));
      setMode('timed');
      setTimedQuestions(chosen);
      setTimedIndex(0);
      setTimeLeft(TIMED_SECONDS);
      setSelectedOption(null);
      setTimedOut(false);
      setScore(0);
      setCorrectCount(0);
      setStreak(0);
      setTimedStarted(true);
      setTimedFinished(false);
      setSyncMessage(null);
    },
    [categoryFilter]
  );

  const currentTimedItem = timedQuestions[timedIndex] ?? null;

  // Countdown tick for Timed 15s mode
  useEffect(() => {
    if (
      mode !== 'timed' ||
      !timedStarted ||
      timedFinished ||
      selectedOption !== null ||
      timedOut ||
      !currentTimedItem
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimedOut(true);
          setStreak(0);
          markDiscovered(currentTimedItem.id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    mode,
    timedStarted,
    timedFinished,
    selectedOption,
    timedOut,
    currentTimedItem,
    markDiscovered,
  ]);

  const handleTimedAnswer = (optIdx: number) => {
    if (!currentTimedItem || selectedOption !== null || timedOut) return;
    setSelectedOption(optIdx);
    markDiscovered(currentTimedItem.id);

    const isRight = optIdx === currentTimedItem.correctIndex;
    if (isRight) {
      const nextStreak = streak + 1;
      const speedBonus = Math.round((timeLeft / TIMED_SECONDS) * 50);
      const streakBonus = nextStreak >= 3 ? 25 : 0;
      const nextScore = score + 100 + speedBonus + streakBonus;
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      setScore(nextScore);
      updateHighScore(nextScore);
    } else {
      setStreak(0);
    }
  };

  const handleTimedNext = async () => {
    if (timedIndex + 1 >= timedQuestions.length) {
      setTimedFinished(true);
      const acc =
        timedQuestions.length > 0
          ? Math.round((correctCount / timedQuestions.length) * 100)
          : 0;
      try {
        const res = await recordTargetRangeSessionAction({
          correctCount: Math.max(1, correctCount),
          totalCount: timedQuestions.length,
          accuracyPercent: acc,
          totalScore: score,
        });
        if (res.ok) {
          const streakSuffix =
            res.streakStats?.currentStreak && res.streakStats.currentStreak > 0
              ? ` · Chuỗi ${res.streakStats.currentStreak} ngày`
              : '';
          setSyncMessage(
            `Đã ghi nhận ván Đố Vui vào nhật ký học tập hôm nay${streakSuffix}!`
          );
        }
      } catch {
        // Non-blocking sync
      }
      return;
    }

    setTimedIndex((i) => i + 1);
    setTimeLeft(TIMED_SECONDS);
    setSelectedOption(null);
    setTimedOut(false);
  };

  const freePool = useMemo(() => {
    return categoryFilter === 'ALL'
      ? ENGLISH_TRIVIA_ITEMS
      : ENGLISH_TRIVIA_ITEMS.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  const safeFreeIdx = freePool.length > 0 ? freeIndex % freePool.length : 0;
  const currentFreeItem = freePool[safeFreeIdx] ?? ENGLISH_TRIVIA_ITEMS[0]!;

  const handleFreeAnswer = (optIdx: number) => {
    if (freeSelectedOption !== null) return;
    setFreeSelectedOption(optIdx);
    markDiscovered(currentFreeItem.id);
    if (optIdx === currentFreeItem.correctIndex) {
      void recordTargetRangeSessionAction({
        correctCount: 1,
        totalCount: 1,
        accuracyPercent: 100,
        totalScore: 50,
      }).catch(() => undefined);
    }
  };

  const discoveryPct = Math.round(
    (discoveredIds.length / ENGLISH_TRIVIA_ITEMS.length) * 100
  );
  const timedAccuracy =
    timedQuestions.length > 0
      ? Math.round((correctCount / timedQuestions.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-purple-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Sảnh Mini-Game
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-extrabold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200">
            <Lightbulb className="h-3.5 w-3.5" />
            Đã khám phá {discoveredIds.length} / {ENGLISH_TRIVIA_ITEMS.length} sự thật
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục: {highScore.toLocaleString('vi-VN')} đ
          </span>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-400/40 bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-700 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold tracking-wider uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              TODAY I LEARNED · 40 SỰ THẬT KỲ QUẶC CỦA TIẾNG ANH
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              🧠 Đố Vui “Hôm Nay Mới Biết”
            </h1>
            <p className="max-w-2xl text-sm text-purple-100">
              Chào {userDisplayName} — Từ nghịch lý <code className="rounded bg-white/15 px-1 py-0.5 font-mono text-xs">ghoti = fish</code>, nguồn gốc{' '}
              <strong>OK / sandwich / robot</strong> đến những quy tắc ẩn thú vị nhất của tiếng Anh!
            </p>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-white/20 bg-slate-950/30 p-3.5 sm:w-56">
            <div className="flex items-center justify-between text-[11px] font-bold text-purple-100">
              <span>Tiến độ bộ sưu tập</span>
              <span className="text-amber-300">{discoveryPct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-500"
                style={{ width: `${discoveryPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-purple-200">
              {discoveredIds.length}/{ENGLISH_TRIVIA_ITEMS.length} sự thật đã mở khóa
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switcher + Category Filter */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 gap-2 sm:inline-flex">
          <button
            type="button"
            onClick={() => setMode('timed')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
              mode === 'timed'
                ? 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200'
                : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            Nhịp nhanh 15s
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('free');
              setFreeSelectedOption(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
              mode === 'free'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Lướt tự do
          </button>
          <button
            type="button"
            onClick={() => setMode('collection')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
              mode === 'collection'
                ? 'border-purple-500 bg-purple-50 text-purple-800 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200'
                : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Kho 40 Sự Thật
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'spelling_pronunciation', 'rules_nuances', 'history_us_uk'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setFreeIndex(0);
                  setFreeSelectedOption(null);
                }}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                  categoryFilter === cat
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-white/75 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {cat === 'ALL'
                  ? 'Tất cả (40)'
                  : `${TRIVIA_CATEGORY_META[cat].emoji} ${TRIVIA_CATEGORY_META[cat].labelVi}`}
              </button>
            )
          )}
        </div>
      </div>

      {/* MODE 1: TIMED 15s SPRINT (10 QUESTIONS) */}
      {mode === 'timed' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {!timedStarted ? (
            <div className="mx-auto max-w-xl space-y-5 py-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-rose-500 to-purple-600 text-3xl text-white shadow-lg">
                ⚡
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Thử Thách Nhịp Nhanh · 10 Câu × 15 Giây
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Trả lời càng nhanh điểm thưởng càng cao (tối đa +50đ tốc độ + 25đ Combo x3). Mỗi câu trả lời sẽ mở khóa 1 sự thật “À há!” trong kho 40 sự thật của bạn.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startTimedRound(categoryFilter)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110"
              >
                <Play className="h-4 w-4" />
                Bắt đầu 10 câu ngay!
              </button>
            </div>
          ) : timedFinished ? (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Trophy className="h-3.5 w-3.5" />
                  Kết thúc lượt Nhịp nhanh!
                </span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  {score.toLocaleString('vi-VN')} điểm · Đúng {correctCount}/{timedQuestions.length} ({timedAccuracy}%)
                </h2>
                <p className="text-xs font-bold text-purple-600 dark:text-purple-300">
                  Bộ sưu tập hiện tại: Đã khám phá {discoveredIds.length} / {ENGLISH_TRIVIA_ITEMS.length} sự thật
                </p>
                {syncMessage && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncMessage}
                  </p>
                )}
              </div>

              <div className="mx-auto max-w-xl">
                <MemeCard
                  meme={getMemeForQuizScore(timedAccuracy)}
                  heading="Phản ứng của Giáo sư Mèo"
                  compact
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startTimedRound(categoryFilter)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-indigo-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Chơi lượt 10 câu mới
                </button>
                <button
                  type="button"
                  onClick={() => setMode('collection')}
                  className="inline-flex items-center gap-2 rounded-2xl border border-purple-300 bg-purple-50 px-5 py-3 text-sm font-extrabold text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200"
                >
                  Xem Kho 40 Sự Thật
                </button>
              </div>
            </div>
          ) : (
            currentTimedItem && (
              <div className="space-y-5">
                {/* Timer + Score Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-purple-200">
                      Câu {timedIndex + 1} / {timedQuestions.length}
                    </span>
                    <span
                      className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${TRIVIA_CATEGORY_META[currentTimedItem.category].badgeClass}`}
                    >
                      {TRIVIA_CATEGORY_META[currentTimedItem.category].emoji}{' '}
                      {TRIVIA_CATEGORY_META[currentTimedItem.category].labelVi}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-300">
                      <Flame className="h-4 w-4" />
                      Combo {streak}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-black ${
                        timeLeft <= 4
                          ? 'animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-200'
                          : timeLeft <= 8
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {timeLeft}s
                    </span>
                    <span className="rounded-xl bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                      {score} đ
                    </span>
                  </div>
                </div>

                {/* Timer Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      timeLeft <= 4
                        ? 'bg-rose-500'
                        : timeLeft <= 8
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${(timeLeft / TIMED_SECONDS) * 100}%` }}
                  />
                </div>

                {/* Question Card */}
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-5 dark:border-white/10 dark:bg-slate-900/80">
                  <h2 className="text-base font-extrabold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                    {currentTimedItem.questionVi}
                  </h2>
                </div>

                {/* 4 Options */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentTimedItem.options.map((opt, oIdx) => {
                    const revealed = selectedOption !== null || timedOut;
                    const isCorrect = oIdx === currentTimedItem.correctIndex;
                    const isSelected = selectedOption === oIdx;
                    let cls =
                      'border-slate-200 bg-white/85 text-slate-800 hover:border-purple-400 hover:bg-purple-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-purple-400/50';
                    if (revealed) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                      } else if (isSelected) {
                        cls =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                      } else {
                        cls =
                          'border-slate-200/60 bg-slate-50/60 text-slate-400 opacity-65 dark:border-white/5 dark:bg-slate-900/55 dark:text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleTimedAnswer(oIdx)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-4 text-left text-sm font-bold transition ${cls}`}
                      >
                        <span className="flex items-start gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/25 text-xs font-black">
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span>{opt}</span>
                        </span>
                        {revealed && isCorrect && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        )}
                        {revealed && isSelected && !isCorrect && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Aha! Fact Box */}
                {(selectedOption !== null || timedOut) && (
                  <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/85 p-4 dark:border-amber-400/40 dark:bg-slate-900/80">
                    <div className="flex items-start gap-2.5">
                      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                      <div className="space-y-1">
                        <p className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          {timedOut ? '⏰ Hết giờ! Sự thật “À há!”:' : '💡 À há! Hôm nay mới biết:'}
                        </p>
                        <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                          {currentTimedItem.ahaFactVi}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-800/75">
                      <p className="text-xs font-bold italic text-indigo-800 dark:text-indigo-200">
                        “{currentTimedItem.exampleEn}”
                      </p>
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={() => speak(currentTimedItem.exampleEn)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe ví dụ
                        </button>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleTimedNext()}
                        className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700"
                      >
                        {timedIndex + 1 >= timedQuestions.length
                          ? 'Xem bảng tổng kết'
                          : 'Câu tiếp theo'}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* MODE 2: FREE BROWSE (UNTIMED) */}
      {mode === 'free' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Thẻ {safeFreeIdx + 1} / {freePool.length} · Không đếm giờ
              </span>
              <span
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${TRIVIA_CATEGORY_META[currentFreeItem.category].badgeClass}`}
              >
                {TRIVIA_CATEGORY_META[currentFreeItem.category].emoji}{' '}
                {TRIVIA_CATEGORY_META[currentFreeItem.category].labelVi}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFreeIndex((i) => (i - 1 + freePool.length) % freePool.length);
                  setFreeSelectedOption(null);
                }}
                className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                ← Trước
              </button>
              <button
                type="button"
                onClick={() => {
                  setFreeIndex((i) => (i + 1) % freePool.length);
                  setFreeSelectedOption(null);
                }}
                className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                Sau →
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-purple-200/80 bg-purple-50/50 p-5 dark:border-white/10 dark:bg-slate-900/80">
            <h2 className="text-base font-extrabold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
              {currentFreeItem.questionVi}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentFreeItem.options.map((opt, oIdx) => {
              const revealed = freeSelectedOption !== null;
              const isCorrect = oIdx === currentFreeItem.correctIndex;
              const isSelected = freeSelectedOption === oIdx;
              let cls =
                'border-slate-200 bg-white/85 text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
              if (revealed) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                } else if (isSelected) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                } else {
                  cls =
                    'border-slate-200/60 bg-slate-50/60 text-slate-400 opacity-65 dark:border-white/5 dark:bg-slate-900/55 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={oIdx}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleFreeAnswer(oIdx)}
                  className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-4 text-left text-sm font-bold transition ${cls}`}
                >
                  <span>
                    <strong className="mr-2">{String.fromCharCode(65 + oIdx)}.</strong>
                    {opt}
                  </span>
                  {revealed && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>

          {freeSelectedOption !== null && (
            <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/85 p-4 dark:border-amber-400/40 dark:bg-slate-900/80">
              <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                <strong className="text-amber-700 dark:text-amber-300">💡 À há! </strong>
                {currentFreeItem.ahaFactVi}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-xs font-bold italic text-indigo-800 dark:text-indigo-200">
                  “{currentFreeItem.exampleEn}”
                </p>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speak(currentFreeItem.exampleEn)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe ví dụ
                  </button>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setFreeIndex((i) => (i + 1) % freePool.length);
                    setFreeSelectedOption(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Sự thật tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: 40-FACT DISCOVERY COLLECTION */}
      {mode === 'collection' && (
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              📚 Bộ sưu tập “Hôm Nay Mới Biết” ({discoveredIds.length} / {ENGLISH_TRIVIA_ITEMS.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Trả lời câu hỏi ở chế độ Nhịp nhanh hoặc Lướt tự do để mở khóa các thẻ đang bị ẩn!
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {freePool.map((item, idx) => {
              const unlocked = discoveredIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 transition ${
                    unlocked
                      ? 'border-emerald-200/90 bg-white/90 dark:border-emerald-400/35 dark:bg-slate-800/75'
                      : 'border-dashed border-slate-300/80 bg-slate-50/70 opacity-80 dark:border-white/10 dark:bg-slate-900/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${TRIVIA_CATEGORY_META[item.category].badgeClass}`}
                    >
                      {TRIVIA_CATEGORY_META[item.category].emoji}{' '}
                      {TRIVIA_CATEGORY_META[item.category].labelVi}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                  </div>

                  {unlocked ? (
                    <div className="mt-2.5 space-y-2">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.options[item.correctIndex]}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.ahaFactVi}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="truncate text-[11px] italic text-indigo-600 dark:text-indigo-300">
                          “{item.exampleEn}”
                        </span>
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() => speak(item.exampleEn)}
                            className="shrink-0 rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                            title="Nghe câu ví dụ"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <Lock className="h-3.5 w-3.5" />
                        Chưa khám phá — thử đoán câu đố này!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFreeIndex(idx);
                          setFreeSelectedOption(null);
                          setMode('free');
                        }}
                        className="rounded-lg bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-800 hover:bg-purple-200 dark:bg-purple-500/20 dark:text-purple-200"
                      >
                        Mở khóa
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

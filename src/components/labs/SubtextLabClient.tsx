'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  SUBTEXT_CATEGORY_META,
  SUBTEXT_SCENARIOS,
  SubtextCategory,
  SubtextScenario,
} from '@/shared/constants/subtext-scenarios';

type SubtextMode = 'explore' | 'quiz';

const SUBTEXT_BEST_PREFIX = 'linguacore_subtext_best_v1_';

function shuffleTenScenarios(): SubtextScenario[] {
  const copy = [...SUBTEXT_SCENARIOS];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, 10);
}

export function SubtextLabClient({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: 'en-GB',
    rate: 0.92,
  });

  const [labMode, setLabMode] = useState<SubtextMode>('explore');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SubtextCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(SUBTEXT_SCENARIOS[0]!.id);
  // 0 = Surface quote only, 100 = Full unfiltered meaning mask peeled away
  const [maskReveal, setMaskReveal] = useState<number>(0);

  // 10-Question Quiz State
  const [quizItems, setQuizItems] = useState<SubtextScenario[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${SUBTEXT_BEST_PREFIX}${userId}`);
      if (raw) {
        const val = Number.parseInt(raw, 10);
        if (Number.isFinite(val) && val > 0) setHighScore(val);
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      stop();
    };
  }, [stop, userId]);

  const filteredScenarios = useMemo(() => {
    if (categoryFilter === 'all') return SUBTEXT_SCENARIOS;
    return SUBTEXT_SCENARIOS.filter((s) => s.category === categoryFilter);
  }, [categoryFilter]);

  const activeScenario = useMemo(() => {
    return (
      filteredScenarios.find((s) => s.id === selectedId) ??
      filteredScenarios[0] ??
      SUBTEXT_SCENARIOS[0]!
    );
  }, [filteredScenarios, selectedId]);

  const activeIndex = useMemo(
    () => filteredScenarios.findIndex((s) => s.id === activeScenario.id),
    [filteredScenarios, activeScenario.id]
  );

  const handlePlayQuote = useCallback(
    (scenario: SubtextScenario) => {
      if (!speechSupported) return;
      speak(scenario.surfaceQuote, { lang: scenario.accent, rate: 0.92 });
    },
    [speak, speechSupported]
  );

  const handleStepScenario = (delta: number) => {
    if (filteredScenarios.length === 0) return;
    const nextIdx =
      (activeIndex + delta + filteredScenarios.length) % filteredScenarios.length;
    setSelectedId(filteredScenarios[nextIdx]!.id);
    setMaskReveal(0);
    stop();
  };

  const startQuiz = () => {
    stop();
    setQuizItems(shuffleTenScenarios());
    setQuizIdx(0);
    setPickedOption(null);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setQuizDone(false);
    setLabMode('quiz');
  };

  const currentQuizItem = quizItems[quizIdx] ?? null;

  const handleAnswerQuiz = (optionIdx: number) => {
    if (!currentQuizItem || pickedOption !== null) return;
    setPickedOption(optionIdx);
    const isCorrect = optionIdx === currentQuizItem.correctOptionIndex;

    let nextScore = score;
    let nextCorrect = correctCount;

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      nextScore = score + 100 + Math.min(50, (nextCombo - 1) * 15);
      nextCorrect = correctCount + 1;
      setScore(nextScore);
      setCorrectCount(nextCorrect);
    } else {
      setCombo(0);
    }

    if (quizIdx + 1 >= quizItems.length) {
      // Save high score & record study activity once quiz completes
      if (nextScore > highScore) {
        setHighScore(nextScore);
        try {
          window.localStorage.setItem(
            `${SUBTEXT_BEST_PREFIX}${userId}`,
            String(nextScore)
          );
        } catch {
          // Ignore
        }
      }
      const accuracy = Math.round((nextCorrect / Math.max(1, quizItems.length)) * 100);
      void recordTargetRangeSessionAction({
        correctCount: nextCorrect,
        totalCount: quizItems.length,
        accuracyPercent: accuracy,
        totalScore: nextScore,
      });
    }
  };

  const handleNextQuizQuestion = () => {
    stop();
    if (quizIdx + 1 >= quizItems.length) {
      setQuizDone(true);
    } else {
      setQuizIdx((i) => i + 1);
      setPickedOption(null);
    }
  };

  const renderHighlightedQuote = (quote: string, phrase: string) => {
    const idx = quote.toLowerCase().indexOf(phrase.toLowerCase());
    if (idx < 0) return quote;
    return (
      <>
        <span>{quote.slice(0, idx)}</span>
        <span className="rounded-lg bg-purple-500/20 px-1.5 py-0.5 text-purple-800 underline decoration-purple-400 decoration-2 underline-offset-4 dark:text-purple-200">
          {quote.slice(idx, idx + phrase.length)}
        </span>
        <span>{quote.slice(idx + phrase.length)}</span>
      </>
    );
  };

  const revealRatio = maskReveal / 100;
  const quizMeme = useMemo(
    () =>
      getMemeForQuizScore(
        Math.round((correctCount / Math.max(1, quizItems.length || 10)) * 100)
      ),
    [correctCount, quizItems.length]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-0.5 text-[11px] font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                🎭 Subtext &amp; Pragmatics Lab · {SUBTEXT_SCENARIOS.length} Tình Huống Anh–Anh &amp; Anh–Mỹ
              </span>
              {highScore > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Trophy className="h-3 w-3" />
                  Kỷ lục: {highScore}đ
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎭 Máy Đọc Vị Mỉa Mai &amp; Phép Lịch Sự Ngầm của {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Giải mã những gì người bản xứ <strong>thực sự nghĩ</strong> đằng sau câu hỏi đuôi cùng chiều, câu hỏi phủ định, <em>well / actually / mind you</em> và lối nói giảm cực khéo kiểu Anh!
            </p>
          </div>

          {/* Mode Toggle: Explore vs 10-Question Quiz */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setLabMode('explore')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  labMode === 'explore'
                    ? 'bg-white text-purple-700 shadow-xs dark:border dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🎭 Lật mặt nạ 2 tầng
              </button>
              <button
                type="button"
                onClick={startQuiz}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  labMode === 'quiz'
                    ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                ⚡ Thử thách 10 câu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODE 1: 2-LAYER MASK FLIP EXPLORER                                    */}
      {/* ===================================================================== */}
      {labMode === 'explore' && (
        <>
          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setMaskReveal(0);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                categoryFilter === 'all'
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              Tất cả ({SUBTEXT_SCENARIOS.length})
            </button>
            {(Object.keys(SUBTEXT_CATEGORY_META) as SubtextCategory[]).map((cat) => {
              const meta = SUBTEXT_CATEGORY_META[cat];
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setMaskReveal(0);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? meta.badgeClass
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {meta.emoji} {meta.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Stage: Dual-Layer Mask Flip */}
            <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900/55">
              {/* Context + Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${SUBTEXT_CATEGORY_META[activeScenario.category].badgeClass}`}
                  >
                    {SUBTEXT_CATEGORY_META[activeScenario.category].emoji}{' '}
                    {SUBTEXT_CATEGORY_META[activeScenario.category].shortLabel}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {activeScenario.accent === 'en-GB'
                      ? '🇬🇧 Giọng Anh–Anh'
                      : '🇺🇸 Giọng Anh–Mỹ'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepScenario(-1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Trước
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepScenario(1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                  >
                    Tiếp
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Situation Context */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                <strong className="text-indigo-600 dark:text-indigo-300">
                  🎬 Bối cảnh:{' '}
                </strong>
                {activeScenario.contextVi}
              </div>

              {/* Dual-Layer Interactive Mask Card */}
              <div className="relative overflow-hidden rounded-3xl border border-purple-300/70 bg-gradient-to-br from-slate-50 via-purple-50/50 to-indigo-50/60 p-6 shadow-inner dark:border-purple-400/35 dark:from-slate-900/90 dark:via-purple-950/40 dark:to-slate-900/90">
                {/* Layer 1: Surface Polite Quote */}
                <div
                  style={{
                    opacity: Math.max(0.28, 1 - revealRatio * 0.72),
                    transform: `translateY(${-revealRatio * 6}px)`,
                  }}
                  className="space-y-2 text-center transition-all duration-200"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-800 dark:bg-sky-500/20 dark:text-sky-200">
                    😇 Lời nói ngoài miệng (Surface)
                  </span>
                  <p className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    &ldquo;{renderHighlightedQuote(activeScenario.surfaceQuote, activeScenario.highlightPhrase)}&rdquo;
                  </p>
                </div>

                {/* Layer 2: Unfiltered Real Meaning (revealed smoothly via slider or flip button) */}
                <div
                  style={{
                    opacity: 0.15 + revealRatio * 0.85,
                    transform: `scale(${0.94 + revealRatio * 0.06})`,
                    filter: `blur(${Math.max(0, (1 - revealRatio) * 5)}px)`,
                  }}
                  className="mt-5 rounded-2xl border border-rose-300/80 bg-rose-50/90 p-4 text-center transition-all duration-200 dark:border-rose-400/50 dark:bg-rose-500/20"
                >
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                      😈 Nghĩa thật không lọc (Subtext)
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                      {activeScenario.nuanceTag}
                    </span>
                  </div>
                  <p className="mt-2 text-base font-extrabold text-rose-950 sm:text-lg dark:text-rose-100">
                    &ldquo;{activeScenario.unfilteredThoughtVi}&rdquo;
                  </p>
                </div>
              </div>

              {/* Mask Slider + Flip & Listen Controls */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/80">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-sky-700 dark:text-sky-300">
                    😇 Lời nói ngoài miệng
                  </span>
                  <span className="font-mono text-purple-700 dark:text-purple-300">
                    Lật mặt nạ: {maskReveal}%
                  </span>
                  <span className="text-rose-700 dark:text-rose-300">
                    😈 Nghĩa thật không lọc
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={maskReveal}
                  onChange={(e) => setMaskReveal(Number(e.target.value))}
                  aria-label="Thanh trượt lật mặt nạ sắc thái"
                  className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-sky-400 via-purple-500 to-rose-500 accent-purple-600"
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMaskReveal((v) => (v >= 50 ? 0 : 100))}
                    className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-purple-700 bg-purple-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-purple-700"
                  >
                    {maskReveal >= 50 ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Đeo lại mặt nạ lịch sự
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Lật mặt nạ xem nghĩa thật
                      </>
                    )}
                  </button>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => handlePlayQuote(activeScenario)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe ngữ điệu ({activeScenario.accent === 'en-GB' ? 'UK' : 'US'})
                    </button>
                  )}
                </div>
              </div>

              {/* Explanation Card */}
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/55 p-4 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                <p className="font-extrabold text-indigo-800 dark:text-indigo-200">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                  Giải mã ngữ dụng học (Pragmatics):
                </p>
                <p className="mt-1">{activeScenario.explanationVi}</p>
              </div>
            </section>

            {/* Right Sidebar: Scenario Picker */}
            <aside className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Kho tình huống ({filteredScenarios.length})
                </h2>
                <span className="text-[10px] font-bold text-slate-400">
                  Chọn để soi
                </span>
              </div>
              <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                {filteredScenarios.map((item) => {
                  const isSel = item.id === activeScenario.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        stop();
                        setSelectedId(item.id);
                        setMaskReveal(0);
                      }}
                      className={`w-full rounded-2xl border p-3 text-left transition ${
                        isSel
                          ? 'border-purple-400 bg-purple-50 text-purple-950 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-white'
                          : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-purple-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold text-purple-600 dark:text-purple-300">
                          {item.accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'} · {item.nuanceTag}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-extrabold">
                        &ldquo;{item.surfaceQuote}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: 10-QUESTION SUBTEXT NUANCE QUIZ                               */}
      {/* ===================================================================== */}
      {labMode === 'quiz' && !quizDone && currentQuizItem && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                Câu {quizIdx + 1} / {quizItems.length}
              </span>
              {combo >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Flame className="h-3.5 w-3.5" />
                  Combo x{combo}
                </span>
              )}
            </div>
            <span className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-300">
              Điểm: {score}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
            <strong>🎬 Bối cảnh: </strong>
            {currentQuizItem.contextVi}
          </div>

          <div className="flex flex-col items-center gap-3 rounded-3xl border border-purple-300/70 bg-purple-50/50 p-6 text-center dark:border-purple-400/35 dark:bg-slate-800/80">
            <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
              {currentQuizItem.accent === 'en-GB' ? '🇬🇧 Anh–Anh' : '🇺🇸 Anh–Mỹ'} · Người này đang có hàm ý gì?
            </span>
            <p className="text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
              &ldquo;{currentQuizItem.surfaceQuote}&rdquo;
            </p>
            {speechSupported && (
              <button
                type="button"
                onClick={() => handlePlayQuote(currentQuizItem)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe câu nói
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {currentQuizItem.quizOptions.map((opt, idx) => {
              const isCorrect = idx === currentQuizItem.correctOptionIndex;
              const isPicked = pickedOption === idx;
              let cls =
                'border-slate-200 bg-white text-slate-800 hover:border-purple-400 hover:bg-purple-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-purple-400/50';
              if (pickedOption !== null) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                } else if (isPicked) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                } else {
                  cls =
                    'border-slate-200/60 bg-slate-50/60 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => handleAnswerQuiz(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left text-sm font-bold transition ${cls}`}
                >
                  <span>{opt}</span>
                  {pickedOption !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  )}
                  {pickedOption !== null && isPicked && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs dark:border-white/10 dark:bg-slate-800/80">
              <p className="font-extrabold text-rose-700 dark:text-rose-300">
                😈 Nghĩa thật: &ldquo;{currentQuizItem.unfilteredThoughtVi}&rdquo;
              </p>
              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                {currentQuizItem.explanationVi}
              </p>
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                {quizIdx + 1 >= quizItems.length ? 'Xem tổng kết' : 'Câu tiếp theo'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Quiz Summary */}
      {labMode === 'quiz' && quizDone && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Trophy className="h-3.5 w-3.5" />
              Hoàn thành Thử thách Đọc vị 10 câu!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Đúng {correctCount}/{quizItems.length} câu · {score} điểm
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Combo tối đa: <strong>x{bestCombo}</strong> · Kỷ lục cá nhân:{' '}
              <strong>{highScore}đ</strong> · Đã cộng vào nhật ký học để giữ Streak!
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại 10 câu mới
              </button>
              <button
                type="button"
                onClick={() => setLabMode('explore')}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Quay lại Lật mặt nạ
              </button>
              <Link
                href="/punctuation-lab"
                className="inline-flex items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-extrabold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
              >
                Sang Dấu câu đổi mạng →
              </Link>
            </div>
          </section>
          <div className="lg:col-span-5">
            <MemeCard
              meme={quizMeme}
              heading="Phản ứng của Mèo Ngữ Dụng Học"
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  GitFork,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { WhatIfBranchSvg } from '@/components/labs/WhatIfBranchSvg';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CONDITIONAL_UNIVERSES,
  NEEDNT_VS_DIDNT_NEED,
  WHAT_IF_QUIZ,
  WISH_AND_SUBJUNCTIVE_CARDS,
} from '@/shared/constants/what-if-data';

type WhatIfTab = 'multiverse' | 'regrets' | 'quiz';
const HIGH_SCORE_KEY = 'linguacore_what_if_lab_highscore_v1';

export function WhatIfLabClient() {
  const { speak } = useSpeech();

  const [activeTab, setActiveTab] = useState<WhatIfTab>('multiverse');
  const [selectedCondId, setSelectedCondId] = useState<string>(
    CONDITIONAL_UNIVERSES[4]!.id // Mixed 3->2 highlights the multiverse nicely right away
  );
  const [isInverted, setIsInverted] = useState<boolean>(false);

  // Tab 2: needn't have vs didn't need to toggle
  const [needntMode, setNeedntMode] = useState<'neednt-have' | 'didnt-need'>(
    'neednt-have'
  );

  // Tab 3: 12-question sprint
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(HIGH_SCORE_KEY) ?? '0');
      if (Number.isFinite(saved) && saved > 0) setHighScore(saved);
    } catch {
      // Ignore
    }
  }, []);

  const activeCond = useMemo(
    () =>
      CONDITIONAL_UNIVERSES.find((c) => c.id === selectedCondId) ??
      CONDITIONAL_UNIVERSES[0]!,
    [selectedCondId]
  );

  const canInvert = Boolean(activeCond.invertedSentenceEn);
  const effectiveInverted = canInvert && isInverted;
  const activeSentence =
    effectiveInverted && activeCond.invertedSentenceEn
      ? activeCond.invertedSentenceEn
      : activeCond.standardSentenceEn;

  const activeNeednt =
    NEEDNT_VS_DIDNT_NEED.find((n) => n.mode === needntMode) ??
    NEEDNT_VS_DIDNT_NEED[0]!;

  const currentQuestion = WHAT_IF_QUIZ[quizIndex]!;

  const handleAnswerQuiz = (optId: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(optId);
    if (optId === currentQuestion.correctId) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 < WHAT_IF_QUIZ.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    const total = WHAT_IF_QUIZ.length;
    const accuracy = Math.round((score / total) * 100);
    setQuizFinished(true);
    if (score > highScore) {
      setHighScore(score);
      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
      } catch {
        // Ignore
      }
    }
    if (accuracy >= 80) {
      triggerSkyPulse('emerald');
    }
    void recordTargetRangeSessionAction({
      correctCount: score,
      totalCount: total,
      accuracyPercent: accuracy,
      totalScore: score * 100,
    }).catch(() => {});
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Ngữ Pháp Động · Conditionals 0–3, Mixed, Đảo Ngữ & Nuối Tiếc"
        badgeIcon={GitFork}
        title="Đa Vũ Trụ Điều Kiện & Nuối Tiếc (What-If Lab)"
        description="Nhìn trực quan 2 nhánh Thực tế vs 'Giá như', gạt công tắc Đảo ngữ C1–C2 (Should / Were / Had), phân biệt needn't have done vs didn't need to và trị dứt bẫy If I would have."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'Đa Vũ Trụ What-If' },
        ]}
        actions={
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
            {(
              [
                { id: 'multiverse', label: 'Đa Vũ Trụ If & Đảo Ngữ' },
                { id: 'regrets', label: 'Nuối Tiếc & Bẫy' },
                { id: 'quiz', label: 'Sprint 12 câu' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  activeTab === t.id
                    ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {activeTab === 'multiverse' && (
        <div className="space-y-4">
          {/* 6 Conditional Types Picker */}
          <section className="lc-surface-2 flex flex-wrap gap-2 p-4">
            {CONDITIONAL_UNIVERSES.map((c) => {
              const active = c.id === activeCond.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCondId(c.id);
                    if (!c.invertedSentenceEn) setIsInverted(false);
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-700 text-white shadow-sm dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {c.shortName}{' '}
                  <span className="ml-1 font-mono text-[10px] opacity-80">
                    {c.cefrLevel}
                  </span>
                </button>
              );
            })}
          </section>

          <article className="lc-surface-3 space-y-5 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                  {activeCond.titleVi}
                </h2>
                <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {effectiveInverted && activeCond.invertedFormula
                    ? activeCond.invertedFormula
                    : activeCond.formula}
                </p>
              </div>

              {/* Standard <-> C1-C2 Inversion Toggle */}
              <div className="inline-flex shrink-0 rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setIsInverted(false)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    !effectiveInverted
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Câu thường (If)
                </button>
                <button
                  type="button"
                  disabled={!canInvert}
                  onClick={() => setIsInverted(true)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    effectiveInverted
                      ? 'bg-violet-600 text-white shadow-sm dark:bg-violet-500'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Đảo ngữ C1–C2 ({activeCond.invertedLeadWord ?? 'N/A'})
                </button>
              </div>
            </div>

            {/* Dual-Timeline SVG Diagram */}
            <WhatIfBranchSvg item={activeCond} isInverted={effectiveInverted} />

            {/* Live Sentence Transformation Display */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-900/75">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {effectiveInverted && activeCond.invertedLeadWord ? (
                    <span className="rounded-md bg-violet-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-violet-900 dark:bg-violet-500/25 dark:text-violet-200">
                      Bỏ &ldquo;If&rdquo; → Đảo &ldquo;{activeCond.invertedLeadWord}&rdquo; lên đầu câu
                    </span>
                  ) : (
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200">
                      Cấu trúc chuẩn
                    </span>
                  )}
                </div>

                <p className="font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                  &ldquo;{activeSentence}&rdquo;
                </p>
                <p className="text-xs font-semibold text-emerald-700 sm:text-sm dark:text-emerald-300">
                  → {activeCond.meaningVi}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speak(activeSentence)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
              >
                <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Nghe câu</span>
              </button>
            </div>

            <div className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300"
                strokeWidth={1.75}
              />
              <span>{activeCond.avoidTrapVi}</span>
            </div>
          </article>
        </div>
      )}

      {activeTab === 'regrets' && (
        <div className="space-y-5">
          {/* Interactive Needn't have done <-> Didn't need to do Switcher */}
          <article className="lc-surface-3 space-y-4 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                  So sánh kinh điển: needn&apos;t have done ⇄ didn&apos;t need to do
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Gạt công tắc để thấy ngay khác biệt giữa &ldquo;Đã lỡ làm thừa&rdquo; và &ldquo;Biết không cần nên không làm&rdquo;.
                </p>
              </div>

              <div className="inline-flex shrink-0 rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setNeedntMode('neednt-have')}
                  className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-extrabold transition ${
                    needntMode === 'neednt-have'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  needn&apos;t have V3
                </button>
                <button
                  type="button"
                  onClick={() => setNeedntMode('didnt-need')}
                  className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-extrabold transition ${
                    needntMode === 'didnt-need'
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  didn&apos;t need to V0
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-900/75">
              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    activeNeednt.didActionHappen
                      ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                  }`}
                >
                  {activeNeednt.badgeVi}
                </span>
                <p className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  &ldquo;{activeNeednt.sentenceEn}&rdquo;
                </p>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  → {activeNeednt.meaningVi}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {activeNeednt.storyVi}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speak(activeNeednt.sentenceEn)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Nghe câu</span>
              </button>
            </div>
          </article>

          {/* Wish / If only / Would rather / Had better / It's high time / Unless */}
          <div className="grid gap-3.5 md:grid-cols-2">
            {WISH_AND_SUBJUNCTIVE_CARDS.map((card) => (
              <article key={card.id} className="lc-surface-3 space-y-2 p-5 text-xs">
                <p className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  {card.title}
                </p>
                <p className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {card.formula}
                </p>
                <p className="rounded-xl border border-slate-200/80 bg-slate-50/85 p-3 font-semibold text-slate-900 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-100">
                  ✓ {card.exampleEn}
                </p>
                {card.wrongEn && (
                  <p className="font-semibold text-rose-600 line-through dark:text-rose-300">
                    ✖ Tránh sai: {card.wrongEn}
                  </p>
                )}
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  → {card.meaningVi}
                </p>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {card.nuanceVi}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'quiz' && (
        <article className="lc-surface-3 mx-auto max-w-3xl space-y-5 p-6">
          {quizFinished ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Award className="h-7 w-7" strokeWidth={1.75} />
              </div>
              <h2 className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                Hoàn thành: {score}/{WHAT_IF_QUIZ.length} câu đúng (
                {Math.round((score / WHAT_IF_QUIZ.length) * 100)}%)
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Kỷ lục cá nhân:{' '}
                <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {highScore}/{WHAT_IF_QUIZ.length}
                </span>{' '}
                · Đã lưu vào nhật ký học tập!
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizIndex(0);
                  setSelectedOption(null);
                  setScore(0);
                  setQuizFinished(false);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                <span>Làm lại Sprint 12 câu</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                    Câu {quizIndex + 1}/{WHAT_IF_QUIZ.length}
                  </span>
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                    {currentQuestion.tag}
                  </span>
                </div>
                <span className="font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                  Điểm: {score} · Kỷ lục: {highScore}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="font-heading text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {currentQuestion.promptEn}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ngữ cảnh: {currentQuestion.contextVi}
                </p>
              </div>

              <div className="grid gap-2.5">
                {currentQuestion.options.map((opt) => {
                  const answered = selectedOption !== null;
                  const isCorrect = opt.id === currentQuestion.correctId;
                  const isPicked = opt.id === selectedOption;
                  let cls =
                    'border-slate-200/90 bg-white text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                  if (answered && isCorrect) {
                    cls =
                      'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100';
                  } else if (answered && isPicked && !isCorrect) {
                    cls =
                      'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-400/55 dark:bg-rose-500/20 dark:text-rose-100';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerQuiz(opt.id)}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${cls}`}
                    >
                      <span>{opt.label}</span>
                      {answered && isCorrect && (
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-600 dark:text-emerald-300"
                          strokeWidth={1.75}
                        />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle
                          className="h-4 w-4 text-rose-600 dark:text-rose-300"
                          strokeWidth={1.75}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/75 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                    <Sparkles
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                      strokeWidth={1.75}
                    />
                    <span>{currentQuestion.explanationVi}</span>
                  </p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextQuiz}
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                    >
                      {quizIndex + 1 < WHAT_IF_QUIZ.length
                        ? 'Câu tiếp theo →'
                        : 'Xem kết quả'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </article>
      )}
    </div>
  );
}

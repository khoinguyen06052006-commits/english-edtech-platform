'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  BACKSHIFT_SCENARIOS,
  BackshiftChangeType,
  REPORTED_SPEECH_QUIZ,
  REPORTING_PATTERN_META,
  REPORTING_VERBS_UPGRADE,
  ReportingVerbPatternId,
  UPGRADE_SAID_DEMOS,
} from '@/shared/constants/reported-speech-data';

type StudioTab = 'backshift' | 'upgrade-said' | 'quiz';
const HIGH_SCORE_KEY = 'linguacore_reported_studio_highscore_v1';

const CHANGE_BADGE_STYLE: Record<
  BackshiftChangeType,
  { labelVi: string; pillClass: string }
> = {
  tense: {
    labelVi: 'Lùi thì / Modal',
    pillClass:
      'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100',
  },
  pronoun: {
    labelVi: 'Đổi đại từ',
    pillClass:
      'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-100',
  },
  'time-place': {
    labelVi: 'Thời gian / Nơi chốn',
    pillClass:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-100',
  },
  order: {
    labelVi: 'Trật tự / Dấu câu',
    pillClass:
      'border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-400/50 dark:bg-violet-500/20 dark:text-violet-100',
  },
  unchanged: {
    labelVi: 'Giữ nguyên',
    pillClass:
      'border-slate-200/80 bg-white text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200',
  },
};

export function ReportedStudioClient() {
  const { speak } = useSpeech();

  const [activeTab, setActiveTab] = useState<StudioTab>('backshift');
  const [scenarioId, setScenarioId] = useState<string>(
    BACKSHIFT_SCENARIOS[0]!.id
  );
  const [isReportedView, setIsReportedView] = useState<boolean>(true);

  // Tab 2: Upgrade Said interactive demo + pattern filter
  const [demoId, setDemoId] = useState<string>(UPGRADE_SAID_DEMOS[0]!.id);
  const [variantIdx, setVariantIdx] = useState<number>(0);
  const [patternFilter, setPatternFilter] = useState<
    ReportingVerbPatternId | 'all'
  >('all');

  // Tab 3: 12-question quiz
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

  const activeScenario = useMemo(
    () =>
      BACKSHIFT_SCENARIOS.find((s) => s.id === scenarioId) ??
      BACKSHIFT_SCENARIOS[0]!,
    [scenarioId]
  );

  const activeDemo = useMemo(
    () =>
      UPGRADE_SAID_DEMOS.find((d) => d.id === demoId) ?? UPGRADE_SAID_DEMOS[0]!,
    [demoId]
  );
  const activeVariant =
    activeDemo.variants[variantIdx] ?? activeDemo.variants[0]!;

  const filteredVerbs = useMemo(
    () =>
      patternFilter === 'all'
        ? REPORTING_VERBS_UPGRADE
        : REPORTING_VERBS_UPGRADE.filter((v) => v.patternId === patternFilter),
    [patternFilter]
  );

  const currentQuestion = REPORTED_SPEECH_QUIZ[quizIndex]!;

  const handleAnswerQuiz = (optId: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(optId);
    if (optId === currentQuestion.correctId) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 < REPORTED_SPEECH_QUIZ.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    const total = REPORTED_SPEECH_QUIZ.length;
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
        badge="Ngữ Pháp Động · 18 Kịch Bản Lùi Thì & 20+ Động Từ Tường Thuật"
        badgeIcon={MessageSquareQuote}
        title="Trạm Bẻ Khóa Câu Gián Tiếp (Reported Studio)"
        description="Gạt công tắc nhìn từng mảnh câu tự lùi thì, đổi đại từ, đổi mốc thời gian/nơi chốn và nâng cấp chữ 'said' với 6 nhóm động từ tường thuật chuẩn."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'Câu Gián Tiếp' },
        ]}
        actions={
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
            {(
              [
                { id: 'backshift', label: 'Cỗ Máy Lùi Thì' },
                { id: 'upgrade-said', label: 'Nâng Cấp "Said"' },
                { id: 'quiz', label: '12 Câu Tin Tức' },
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

      {activeTab === 'backshift' && (
        <div className="space-y-4">
          {/* 18 Scenarios Picker */}
          <section className="lc-surface-2 space-y-2.5 p-4">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
              Chọn kịch bản chuyển đổi ({BACKSHIFT_SCENARIOS.length} quy tắc):
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {BACKSHIFT_SCENARIOS.map((sc, idx) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setScenarioId(sc.id)}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/85 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100'
                        : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    <p className="font-mono text-[10px] font-bold opacity-75">
                      #{idx + 1} · {sc.categoryLabel}
                    </p>
                    <p className="mt-0.5 font-bold">{sc.ruleLabel}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Morphing Backshift Stage */}
          <article className="lc-surface-3 space-y-5 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                    {activeScenario.ruleLabel}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    CEFR {activeScenario.cefrLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeScenario.explanationVi}
                </p>
              </div>

              {/* Direct <-> Reported Switch */}
              <div className="inline-flex shrink-0 rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setIsReportedView(false)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    !isReportedView
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Trực tiếp (Lúc đó)
                </button>
                <button
                  type="button"
                  onClick={() => setIsReportedView(true)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    isReportedView
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Gián tiếp (Hôm sau)
                </button>
              </div>
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              {(['tense', 'pronoun', 'time-place', 'order'] as const).map(
                (type) => (
                  <span
                    key={type}
                    className={`rounded-full border px-2.5 py-0.5 ${CHANGE_BADGE_STYLE[type].pillClass}`}
                  >
                    {CHANGE_BADGE_STYLE[type].labelVi}
                  </span>
                )
              )}
            </div>

            {/* Morphing Token Strip */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-5 dark:border-white/10 dark:bg-slate-900/75">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-sm font-bold text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300">
                  {isReportedView
                    ? activeScenario.reportedLead
                    : activeScenario.directLead}
                </span>

                {activeScenario.tokens.map((tok, idx) => {
                  const displayed = isReportedView
                    ? tok.reportedToken
                    : tok.directToken;
                  const hiddenInReported =
                    isReportedView && tok.reportedToken === '∅';
                  const hiddenInDirect =
                    !isReportedView && tok.directToken === '(be)';
                  const changed = tok.changeType !== 'unchanged';

                  return (
                    <div
                      key={`${tok.directToken}-${idx}`}
                      className={`flex flex-col items-center rounded-xl border px-3 py-1.5 transition-all duration-300 ${
                        hiddenInReported || hiddenInDirect
                          ? 'border-dashed border-slate-300 bg-slate-100/60 opacity-55 dark:border-slate-700 dark:bg-slate-800/40'
                          : CHANGE_BADGE_STYLE[tok.changeType].pillClass
                      }`}
                    >
                      <span className="font-heading text-sm font-extrabold sm:text-base">
                        {hiddenInReported
                          ? `✖ ${tok.directToken}`
                          : hiddenInDirect
                            ? '…'
                            : displayed}
                      </span>
                      {changed && isReportedView && !hiddenInReported && (
                        <span className="font-mono text-[10px] opacity-75">
                          ← {tok.directToken.replace(/^"|"$/g, '')}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Per-token Vietnamese notes */}
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {activeScenario.tokens
                  .filter((t) => t.noteVi)
                  .map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/75"
                    >
                      <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                        {t.directToken.replace(/^"|"$/g, '')} →{' '}
                        {t.reportedToken}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {t.noteVi}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Dual Audio Playback */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    Trực tiếp (Direct)
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                    {activeScenario.directFullEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speak(activeScenario.directFullEn)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-emerald-400 dark:border-white/15 dark:text-slate-200"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Nghe</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-400/35 dark:bg-emerald-500/10">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    Gián tiếp (Reported)
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                    {activeScenario.reportedFullEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speak(activeScenario.reportedFullEn)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Nghe</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === 'upgrade-said' && (
        <div className="space-y-5">
          {/* Interactive Quote Transformer */}
          <article className="lc-surface-3 space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Thử nâng cấp chữ &ldquo;said&rdquo; theo đúng sắc thái
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeDemo.contextVi}
                </p>
              </div>
              <div className="flex gap-1.5">
                {UPGRADE_SAID_DEMOS.map((d, idx) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDemoId(d.id);
                      setVariantIdx(0);
                    }}
                    className={`rounded-xl border px-3 py-1 text-xs font-bold transition ${
                      d.id === activeDemo.id
                        ? 'border-emerald-500 bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Câu mẫu #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm font-bold text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-100">
              Lời trực tiếp: {activeDemo.directQuote}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeDemo.variants.map((v, idx) => (
                <button
                  key={v.verbLabel}
                  type="button"
                  onClick={() => setVariantIdx(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    variantIdx === idx
                      ? 'border-emerald-500 bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{v.verbLabel}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 sm:flex-row sm:items-center dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <div className="space-y-1">
                <span className="font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                  Cấu trúc: {activeVariant.formula}
                </span>
                <p className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  {activeVariant.reportedEn}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {activeVariant.nuanceVi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speak(activeVariant.reportedEn)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Nghe câu</span>
              </button>
            </div>
          </article>

          {/* 6-Pattern Complete Library of 28 Reporting Verbs */}
          <section className="lc-surface-2 space-y-3.5 p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPatternFilter('all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  patternFilter === 'all'
                    ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                    : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Tất cả ({REPORTING_VERBS_UPGRADE.length})
              </button>
              {(
                Object.keys(REPORTING_PATTERN_META) as ReportingVerbPatternId[]
              ).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setPatternFilter(pid)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    patternFilter === pid
                      ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {REPORTING_PATTERN_META[pid].title}
                </button>
              ))}
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredVerbs.map((entry) => (
                <article
                  key={`${entry.patternId}-${entry.verb}`}
                  className="lc-surface-3 flex flex-col justify-between space-y-2 p-4 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        {entry.verb}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                        {entry.formula}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      {entry.meaningVi}
                    </p>
                    <p className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 font-medium text-slate-800 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200">
                      &ldquo;{entry.exampleEn}&rdquo;
                    </p>
                    {entry.trapNoteVi && (
                      <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        {entry.trapNoteVi}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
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
                Hoàn thành: {score}/{REPORTED_SPEECH_QUIZ.length} câu đúng (
                {Math.round((score / REPORTED_SPEECH_QUIZ.length) * 100)}%)
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Kỷ lục cá nhân:{' '}
                <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {highScore}/{REPORTED_SPEECH_QUIZ.length}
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
                <span>Làm lại 12 câu kể tin</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                    Câu {quizIndex + 1}/{REPORTED_SPEECH_QUIZ.length}
                  </span>
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                    {currentQuestion.tag}
                  </span>
                </div>
                <span className="font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                  Điểm: {score} · Kỷ lục: {highScore}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/75">
                <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Hãy chuyển sang Câu gián tiếp chuẩn xác:
                </p>
                <p className="mt-1 font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                  {currentQuestion.directPromptEn}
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
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-xs font-bold transition sm:text-sm ${cls}`}
                    >
                      <span>{opt.label}</span>
                      {answered && isCorrect && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300"
                          strokeWidth={1.75}
                        />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle
                          className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300"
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
                      {quizIndex + 1 < REPORTED_SPEECH_QUIZ.length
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

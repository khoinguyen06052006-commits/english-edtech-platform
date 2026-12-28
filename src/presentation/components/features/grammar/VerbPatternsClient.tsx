'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { VerbPatternSceneSvg } from '@/components/labs/VerbPatternSceneSvg';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CAUSATIVE_PAIRS,
  CAUSATIVE_SPECIAL_RULES,
  MEANING_SHIFT_VERBS,
  VERB_PATTERN_REFERENCE_GROUPS,
  VERB_PATTERNS_QUIZ,
  VerbPatternMode,
  VIETNAMESE_VERB_TRAPS,
} from '@/shared/constants/verb-patterns-data';

type LabTab = 'pairs' | 'causative' | 'quiz';
const HIGH_SCORE_KEY = 'linguacore_verb_patterns_highscore_v1';

export function VerbPatternsClient() {
  const { speak } = useSpeech();

  const [activeTab, setActiveTab] = useState<LabTab>('pairs');
  const [selectedVerbId, setSelectedVerbId] = useState<string>(
    MEANING_SHIFT_VERBS[0]!.id
  );
  const [mode, setMode] = useState<VerbPatternMode>('toV');

  // Tab 2: Causative DIY vs Hire switcher + lookup filter
  const [causativeView, setCausativeView] = useState<Record<string, 'diy' | 'causative'>>({});
  const [lookupQuery, setLookupQuery] = useState('');

  // Tab 3: 12-question Quiz state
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

  const activeVerb = useMemo(
    () =>
      MEANING_SHIFT_VERBS.find((v) => v.id === selectedVerbId) ??
      MEANING_SHIFT_VERBS[0]!,
    [selectedVerbId]
  );
  const activeSide = mode === 'toV' ? activeVerb.toV : activeVerb.vIng;

  const currentQuestion = VERB_PATTERNS_QUIZ[quizIndex]!;

  const handleAnswerQuiz = (optionId: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionId);
    if (optionId === currentQuestion.correctId) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < VERB_PATTERNS_QUIZ.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }

    const total = VERB_PATTERNS_QUIZ.length;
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

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizFinished(false);
  };

  const filteredRefGroups = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return VERB_PATTERN_REFERENCE_GROUPS;
    return VERB_PATTERN_REFERENCE_GROUPS.map((g) => ({
      ...g,
      verbs: g.verbs.filter((v) => v.toLowerCase().includes(q)),
    })).filter((g) => g.verbs.length > 0);
  }, [lookupQuery]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Ngữ Pháp Động · To-V vs V-ing & Causative"
        badgeIcon={GitBranch}
        title="Mê Cung To-V Hay V-ing Đổi Nghĩa"
        description="Nhìn rõ mũi tên dòng thời gian của 8 cặp động từ đổi nghĩa, phân biệt Tự làm vs Nhờ làm (have/get sth done) và trị dứt bẫy người Việt."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'To-V hay V-ing' },
        ]}
        actions={
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
            {(
              [
                { id: 'pairs', label: '8 Cặp Đổi Nghĩa' },
                { id: 'causative', label: 'Truyền Khiến & Bẫy' },
                { id: 'quiz', label: 'Thử thách 12 câu' },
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

      {activeTab === 'pairs' && (
        <div className="space-y-4">
          {/* 8 Verb Pills */}
          <section className="lc-surface-2 flex flex-wrap gap-2 p-4">
            {MEANING_SHIFT_VERBS.map((item) => {
              const active = item.id === activeVerb.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedVerbId(item.id);
                    setMode('toV');
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-700 text-white shadow-sm dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                      : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {item.verb}
                </button>
              );
            })}
          </section>

          {/* Interactive 2-Way Story Frame */}
          <article className="lc-surface-3 space-y-5 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                    {activeVerb.verb}
                  </span>
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                    CEFR {activeVerb.cefrLevel}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {activeVerb.shortTagVi}
                </p>
              </div>

              {/* Live Toggle to-V <-> V-ing */}
              <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setMode('toV')}
                  className={`rounded-xl px-4 py-2 font-mono text-xs font-extrabold transition ${
                    mode === 'toV'
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  + to-V
                </button>
                <ArrowLeftRight
                  className="mx-0.5 h-3.5 w-3.5 text-slate-400"
                  strokeWidth={1.75}
                />
                <button
                  type="button"
                  onClick={() => setMode('vIng')}
                  className={`rounded-xl px-4 py-2 font-mono text-xs font-extrabold transition ${
                    mode === 'vIng'
                      ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  + V-ing
                </button>
              </div>
            </div>

            {/* Layered SVG Timeline Scene */}
            <VerbPatternSceneSvg
              verb={activeVerb.verb}
              mode={mode}
              side={activeSide}
            />

            {/* Highlighted Sentence + Audio */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-900/75">
              <div className="space-y-1">
                <p className="font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                  &ldquo;{activeSide.sentenceEn}&rdquo;
                </p>
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  → {activeSide.meaningVi}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeSide.nuanceVi}
                </p>
              </div>

              <button
                type="button"
                onClick={() => speak(activeSide.sentenceEn)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Nghe câu mẫu</span>
              </button>
            </div>

            {/* Side-by-side quick contrast */}
            <div className="grid gap-3 md:grid-cols-2">
              <div
                onClick={() => setMode('toV')}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  mode === 'toV'
                    ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-400/55 dark:bg-emerald-500/15'
                    : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <p className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  {activeVerb.toV.formula}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                  {activeVerb.toV.sentenceEn}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  {activeVerb.toV.meaningVi}
                </p>
              </div>

              <div
                onClick={() => setMode('vIng')}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  mode === 'vIng'
                    ? 'border-indigo-400 bg-indigo-50/70 dark:border-indigo-400/55 dark:bg-indigo-500/15'
                    : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <p className="font-mono text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                  {activeVerb.vIng.formula}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                  {activeVerb.vIng.sentenceEn}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  {activeVerb.vIng.meaningVi}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === 'causative' && (
        <div className="space-y-5">
          {/* Causative DIY <-> Hire Comparisons */}
          <section className="lc-surface-2 space-y-3.5 p-5">
            <div className="flex items-center gap-2">
              <Wrench
                className="h-4 w-4 text-emerald-700 dark:text-emerald-300"
                strokeWidth={1.75}
              />
              <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                Thể Truyền Khiến: Tự làm ⇄ Nhờ / Thuê người làm (have / get sth done)
              </h2>
            </div>

            <div className="grid gap-3.5 md:grid-cols-3">
              {CAUSATIVE_PAIRS.map((pair) => {
                const view = causativeView[pair.id] ?? 'causative';
                const isCaus = view === 'causative';
                return (
                  <article
                    key={pair.id}
                    className="lc-surface-3 flex flex-col justify-between space-y-3 p-4"
                  >
                    <div className="space-y-2.5">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        {pair.labelVi}
                      </p>

                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                        <button
                          type="button"
                          onClick={() =>
                            setCausativeView((p) => ({ ...p, [pair.id]: 'diy' }))
                          }
                          className={`rounded-lg py-1 transition ${
                            !isCaus
                              ? 'bg-amber-600 text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Tự làm
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCausativeView((p) => ({
                              ...p,
                              [pair.id]: 'causative',
                            }))
                          }
                          className={`rounded-lg py-1 transition ${
                            isCaus
                              ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Nhờ/Thuê làm
                        </button>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 p-3 dark:border-white/10 dark:bg-slate-900/75">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                          &ldquo;
                          {isCaus
                            ? pair.causativeSentenceEn
                            : pair.diySentenceEn}
                          &rdquo;
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {isCaus ? pair.causativeMeaningVi : pair.diyMeaningVi}
                        </p>
                      </div>

                      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {pair.noteVi}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        speak(
                          isCaus ? pair.causativeSentenceEn : pair.diySentenceEn
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:border-emerald-400 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Nghe phát âm</span>
                    </button>
                  </article>
                );
              })}
            </div>

            {/* make/let/have + O + V0 & Perfect Infinitive/Gerund */}
            <div className="grid gap-3 md:grid-cols-3">
              {CAUSATIVE_SPECIAL_RULES.map((rule) => (
                <div key={rule.id} className="lc-surface-3 space-y-2 p-4 text-xs">
                  <p className="font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    {rule.formula}
                  </p>
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {rule.exampleEn}
                  </p>
                  {rule.wrongEn && (
                    <p className="text-[11px] font-semibold text-rose-600 line-through dark:text-rose-300">
                      ✖ {rule.wrongEn}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {rule.tipVi}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 7 Vietnamese Verb Traps */}
          <section className="lc-surface-2 space-y-3.5 p-5">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
              <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                7 Bẫy Động Từ Người Việt Hay Dính Nhất
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {VIETNAMESE_VERB_TRAPS.map((trap) => (
                <div key={trap.id} className="lc-surface-3 space-y-1.5 p-4 text-xs">
                  <span className="inline-block rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                    {trap.ruleGroup}
                  </span>
                  <p className="font-semibold text-rose-600 line-through dark:text-rose-300">
                    ✖ {trap.wrongEn}
                  </p>
                  <p className="font-bold text-emerald-700 dark:text-emerald-300">
                    ✓ {trap.rightEn}
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {trap.explanationVi}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Reference Lookup Table */}
          <section className="lc-surface-2 space-y-3.5 p-5">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                Bảng Tra Nhanh Động Từ (`V-ing / to-V / V0`)
              </h2>
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Tìm động từ: enjoy, suggest..."
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {filteredRefGroups.map((group) => (
                <div key={group.title} className="lc-surface-3 space-y-2 p-4">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {group.title}
                  </p>
                  <p className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {group.formula}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {group.verbs.map((v) => (
                      <span
                        key={v}
                        className="rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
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
                Hoàn thành: {score}/{VERB_PATTERNS_QUIZ.length} câu đúng (
                {Math.round((score / VERB_PATTERNS_QUIZ.length) * 100)}%)
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Kỷ lục cá nhân:{' '}
                <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {highScore}/{VERB_PATTERNS_QUIZ.length}
                </span>{' '}
                · Đã lưu tiến độ vào nhật ký học tập hôm nay!
              </p>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                <span>Làm lại 12 câu thử thách</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                    Câu {quizIndex + 1}/{VERB_PATTERNS_QUIZ.length}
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
                      onClick={handleNextQuestion}
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                    >
                      {quizIndex + 1 < VERB_PATTERNS_QUIZ.length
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

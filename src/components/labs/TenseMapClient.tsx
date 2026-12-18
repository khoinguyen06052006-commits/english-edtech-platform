'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  GitCompare,
  Play,
  RotateCcw,
  Sparkles,
  Telescope,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { TenseTimelineSvg } from '@/components/labs/TenseTimelineSvg';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  TENSE_TIMELINE_ENTRIES,
  TIME_MACHINE_STORIES,
  TIMELINE_VISUAL_QUIZ,
  TenseGroupId,
  TenseTimelineEntry,
} from '@/shared/constants/tense-timeline-data';

type TenseMapTab = 'telescope' | 'time-machine' | 'visual-quiz';
type TimeEra = 'past' | 'present' | 'future';

interface TenseMapClientProps {
  userId: string;
  userDisplayName: string;
}

const GROUP_LABELS: Record<'all' | TenseGroupId, string> = {
  all: 'Tất cả (19)',
  present: 'Hiện tại (4)',
  past: 'Quá khứ (4)',
  future: 'Tương lai (4)',
  special: 'Đặc biệt (2)',
  conditional: 'Điều kiện 0–3 & Mixed (5)',
};

const COMPARE_PRESETS: Array<{ label: string; a: string; b: string }> = [
  { label: 'Past Simple vs Present Perfect', a: 'past-simple', b: 'present-perfect' },
  { label: 'Past Continuous vs Past Simple', a: 'past-continuous', b: 'past-simple' },
  { label: 'Future Continuous vs Future Perfect', a: 'future-continuous', b: 'future-perfect' },
  { label: 'Conditional 2 vs Conditional 3', a: 'cond-2', b: 'cond-3' },
];

export function TenseMapClient({
  userId,
  userDisplayName,
}: TenseMapClientProps) {
  const bestKey = `linguacore_tense_map_best_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<TenseMapTab>('telescope');

  // Tab 1: Telescope & Dual Compare
  const [groupFilter, setGroupFilter] = useState<'all' | TenseGroupId>('all');
  const [primaryId, setPrimaryId] = useState<string>('present-perfect');
  const [compareMode, setCompareMode] = useState<boolean>(true);
  const [secondaryId, setSecondaryId] = useState<string>('past-simple');

  // Tab 2: Time Machine Stories
  const [storyIdx, setStoryIdx] = useState(0);
  const [eraIndex, setEraIndex] = useState<0 | 1 | 2>(1); // 0=past, 1=present, 2=future

  // Tab 3: Visual Timeline Quiz
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(bestKey);
      if (raw) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [bestKey, stop]);

  const filteredEntries = useMemo(() => {
    if (groupFilter === 'all') return TENSE_TIMELINE_ENTRIES;
    return TENSE_TIMELINE_ENTRIES.filter((t) => t.group === groupFilter);
  }, [groupFilter]);

  const primaryEntry: TenseTimelineEntry =
    TENSE_TIMELINE_ENTRIES.find((t) => t.id === primaryId) ??
    TENSE_TIMELINE_ENTRIES[0]!;
  const secondaryEntry: TenseTimelineEntry =
    TENSE_TIMELINE_ENTRIES.find((t) => t.id === secondaryId) ??
    TENSE_TIMELINE_ENTRIES[4]!;

  const activeStory =
    TIME_MACHINE_STORIES[storyIdx % TIME_MACHINE_STORIES.length]!;
  const eraKey: TimeEra =
    eraIndex === 0 ? 'past' : eraIndex === 1 ? 'present' : 'future';
  const activeTokens =
    eraKey === 'past'
      ? activeStory.pastTokens
      : eraKey === 'present'
        ? activeStory.presentTokens
        : activeStory.futureTokens;
  const activeStoryPlainText = useMemo(
    () => activeTokens.map((t) => t.text).join(''),
    [activeTokens]
  );

  const currentVisualQ = TIMELINE_VISUAL_QUIZ[quizIdx]!;
  const currentVisualEntry =
    TENSE_TIMELINE_ENTRIES.find((t) => t.id === currentVisualQ.tenseId) ??
    TENSE_TIMELINE_ENTRIES[0]!;

  const handleFinishVisualQuiz = async (finalCorrect: number) => {
    setQuizFinished(true);
    const totalScore = finalCorrect * 100;
    const accuracy = Math.round(
      (finalCorrect / TIMELINE_VISUAL_QUIZ.length) * 100
    );
    setHighScore((prev) => {
      const best = Math.max(prev, totalScore);
      try {
        window.localStorage.setItem(bestKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });
    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, finalCorrect),
        totalCount: TIMELINE_VISUAL_QUIZ.length,
        accuracyPercent: accuracy,
        totalScore,
      });
      if (res.ok) {
        setSyncNotice('Đã cộng phiên Mini-Quiz Trục Thời Gian vào nhật ký học!');
      }
    } catch {
      // Non-blocking sync
    }
  };

  const quizAccuracy = Math.round(
    (quizCorrect / TIMELINE_VISUAL_QUIZ.length) * 100
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
          <Trophy className="h-3.5 w-3.5" />
          Kỷ lục Nhìn Hình Đoán Thì: {highScore.toLocaleString('vi-VN')} đ
        </span>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/35 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-indigo-200 uppercase">
            <Telescope className="h-3.5 w-3.5" />
            TENSE TIMELINE TELESCOPE · 12 THÌ + GOING TO / USED TO + 5 ĐIỀU KIỆN
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            🔭 Kính Viễn Vọng Dòng Thời Gian (Tense Map)
          </h1>
          <p className="max-w-3xl text-sm text-indigo-100/90">
            Chào {userDisplayName} — Nhìn xuyên thấu bản đồ 19 cấu trúc thời gian trên trục{' '}
            <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">Past ← NOW → Future</code>, xếp chồng 2 thì để so sánh tức thì và kéo cần gạt <strong>Cỗ Máy Thời Gian</strong> xem cả đoạn truyện tự đổi thì!
          </p>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-3">
        {(
          [
            {
              id: 'telescope',
              label: '1. Trục Thời Gian & So Sánh Đôi',
              sub: '19 cấu trúc · Xếp chồng 2 trục SVG',
              icon: GitCompare,
              activeCls:
                'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200',
            },
            {
              id: 'time-machine',
              label: '2. Cỗ Máy Thời Gian (6 Truyện)',
              sub: 'Quá khứ ⇄ Hiện tại ⇄ Tương lai',
              icon: Clock,
              activeCls:
                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200',
            },
            {
              id: 'visual-quiz',
              label: '3. Nhìn Hình Đoán Thì (10 câu)',
              sub: 'Đọc đồ thị trục thời gian phát sáng',
              icon: Telescope,
              activeCls:
                'border-purple-500 bg-purple-50 text-purple-900 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200',
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? tab.activeCls
                  : 'border-transparent bg-slate-50/70 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">{tab.label}</p>
                <p className="truncate text-[11px] opacity-80">{tab.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TELESCOPE & DUAL COMPARE */}
      {activeTab === 'telescope' && (
        <div className="space-y-5">
          {/* Controls & Presets */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'present', 'past', 'future', 'special', 'conditional'] as const).map(
                  (grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setGroupFilter(grp)}
                      className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                        groupFilter === grp
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      {GROUP_LABELS[grp]}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  compareMode
                    ? 'border-purple-500 bg-purple-50 text-purple-900 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200'
                    : 'border-slate-200 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {compareMode ? 'Đang bật So sánh đôi (2 trục)' : 'Bật So sánh đôi'}
              </button>
            </div>

            {compareMode && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-white/10">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Cặp so sánh kinh điển:
                </span>
                {COMPARE_PRESETS.map((pre) => (
                  <button
                    key={pre.label}
                    type="button"
                    onClick={() => {
                      setPrimaryId(pre.a);
                      setSecondaryId(pre.b);
                    }}
                    className="rounded-lg border border-purple-200 bg-purple-50/75 px-2.5 py-1 text-[11px] font-bold text-purple-800 hover:bg-purple-100 dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-200"
                  >
                    {pre.label}
                  </button>
                ))}
              </div>
            )}

            {/* Selectors */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  Trục A
                </span>
                <select
                  value={primaryId}
                  onChange={(e) => setPrimaryId(e.target.value)}
                  aria-label="Chọn thì cho Trục A"
                  className="w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-white/10 dark:bg-slate-800/75 dark:text-white"
                >
                  {filteredEntries.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameEn} — {t.nameVi}
                    </option>
                  ))}
                </select>
              </div>

              {compareMode && (
                <div className="flex items-center gap-2">
                  <span className="shrink-0 rounded-lg bg-purple-100 px-2 py-1 text-[11px] font-black text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                    Trục B
                  </span>
                  <select
                    value={secondaryId}
                    onChange={(e) => setSecondaryId(e.target.value)}
                    aria-label="Chọn thì cho Trục B"
                    className="w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-white/10 dark:bg-slate-800/75 dark:text-white"
                  >
                    {TENSE_TIMELINE_ENTRIES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameEn} — {t.nameVi}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Stacked Glowing Timelines */}
          <div className="space-y-3">
            <TenseTimelineSvg entry={primaryEntry} accentTone="emerald" />
            {compareMode && (
              <TenseTimelineSvg entry={secondaryEntry} accentTone="purple" />
            )}
          </div>

          {/* Detailed Cards (1 or 2 Side-by-Side) */}
          <div
            className={`grid grid-cols-1 gap-4 ${
              compareMode ? 'lg:grid-cols-2' : ''
            }`}
          >
            {[
              { entry: primaryEntry, tone: 'emerald' as const },
              ...(compareMode
                ? [{ entry: secondaryEntry, tone: 'purple' as const }]
                : []),
            ].map(({ entry, tone }) => (
              <div
                key={`${entry.id}-${tone}`}
                className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {entry.nameEn}
                    </h3>
                    <p
                      className={`text-xs font-bold ${
                        tone === 'emerald'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-purple-700 dark:text-purple-300'
                      }`}
                    >
                      {entry.nameVi}
                    </p>
                  </div>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(entry.exampleEn)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-2 font-mono text-xs font-black text-indigo-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-indigo-200">
                  {entry.formula}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {entry.signalWords.map((sw) => (
                    <span
                      key={sw}
                      className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-200"
                    >
                      {sw}
                    </span>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/55 p-3 dark:border-emerald-400/30 dark:bg-slate-800/75">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    “{entry.exampleEn}”
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    → {entry.exampleVi}
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>⚖️ Thường so sánh với:</strong> {entry.contrastWith}
                </p>
                <p className="rounded-xl border border-rose-200/80 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
                  ⚠️ Bẫy hay gặp: {entry.commonTrapVi}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TIME MACHINE (6 MULTI-TENSE STORIES) */}
      {activeTab === 'time-machine' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* 6 Story Pills */}
          <div className="flex flex-wrap gap-2">
            {TIME_MACHINE_STORIES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStoryIdx(idx)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  storyIdx === idx
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-white/85 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {st.themeEmoji} {st.titleVi}
              </button>
            ))}
          </div>

          {/* Time Machine Lever Console */}
          <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-widest text-emerald-300">
                ⏳ CỖ MÁY THỜI GIAN · KÉO THANH TRƯỢT ĐỂ BIẾN HÌNH ĐỘNG TỪ
              </span>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => speak(activeStoryPlainText)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe bản {eraKey === 'past' ? 'Quá khứ' : eraKey === 'present' ? 'Hiện tại' : 'Tương lai'}
                </button>
              )}
            </div>

            {/* 3-Stop Lever */}
            <div className="mx-auto my-5 max-w-lg space-y-2">
              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={eraIndex}
                onChange={(e) =>
                  setEraIndex(Number.parseInt(e.target.value, 10) as 0 | 1 | 2)
                }
                aria-label="Chọn mốc thời gian Cỗ Máy Thời Gian"
                className="h-2.5 w-full cursor-pointer accent-emerald-400"
              />
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-extrabold">
                {(
                  [
                    { idx: 0 as const, label: `⏪ ${activeStory.pastLabel}` },
                    { idx: 1 as const, label: `⏺ ${activeStory.presentLabel}` },
                    { idx: 2 as const, label: `⏩ ${activeStory.futureLabel}` },
                  ]
                ).map((item) => (
                  <button
                    key={item.idx}
                    type="button"
                    onClick={() => setEraIndex(item.idx)}
                    className={`rounded-xl border py-1.5 transition ${
                      eraIndex === item.idx
                        ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Morphing Story Paragraph */}
            <div className="rounded-2xl border border-white/15 bg-slate-950/60 p-5 text-base leading-8 text-slate-100 sm:text-lg">
              {activeTokens.map((tok, idx) =>
                tok.changed ? (
                  <span
                    key={idx}
                    className="mx-0.5 inline-block rounded-lg border border-amber-400/50 bg-amber-400/20 px-1.5 py-0.5 font-black text-amber-200 transition-all"
                  >
                    {tok.text}
                  </span>
                ) : (
                  <React.Fragment key={idx}>{tok.text}</React.Fragment>
                )
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/75 p-4 text-xs font-semibold leading-relaxed text-emerald-950 dark:border-emerald-400/35 dark:bg-slate-900/80 dark:text-emerald-200">
            <Sparkles className="mr-1.5 inline h-4 w-4 text-emerald-500" />
            {activeStory.grammarNoteVi}
          </div>
        </div>
      )}

      {/* TAB 3: VISUAL TIMELINE QUIZ (10 QUESTIONS) */}
      {activeTab === 'visual-quiz' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {!quizStarted ? (
            <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 text-3xl text-white shadow-lg">
                🔭
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Mini-Quiz “Nhìn Hình Đoán Thì” (10 Câu)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Không nhìn công thức chữ — chỉ quan sát hình học phát sáng trên trục thời gian (điểm chấm, thanh liên tục, tia sét cắt ngang, đường nét đứt giả định) và gọi đúng tên thì!
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizStarted(true);
                  setQuizFinished(false);
                  setQuizIdx(0);
                  setQuizPicked(null);
                  setQuizCorrect(0);
                  setSyncNotice(null);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-110"
              >
                <Play className="h-4 w-4" />
                Bắt đầu 10 câu nhìn hình đoán thì
              </button>
            </div>
          ) : quizFinished ? (
            <div className="space-y-5">
              <div className="space-y-2 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                  <Trophy className="h-3.5 w-3.5" />
                  Hoàn thành Mini-Quiz Trục Thời Gian!
                </span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  Đúng {quizCorrect} / {TIMELINE_VISUAL_QUIZ.length} ({quizAccuracy}%)
                </h2>
                {syncNotice && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncNotice}
                  </p>
                )}
              </div>

              <div className="mx-auto max-w-xl">
                <MemeCard
                  meme={getMemeForQuizScore(quizAccuracy)}
                  heading="Phản ứng của Nhà Thiên Văn Mèo"
                  compact
                />
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setQuizFinished(false);
                    setQuizIdx(0);
                    setQuizPicked(null);
                    setQuizCorrect(0);
                    setSyncNotice(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-purple-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Chơi lại 10 câu
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-purple-200">
                  Câu {quizIdx + 1} / {TIMELINE_VISUAL_QUIZ.length}
                </span>
                <span className="rounded-xl bg-purple-100 px-3 py-1 text-xs font-black text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                  Đúng: {quizCorrect}
                </span>
              </div>

              <TenseTimelineSvg
                entry={currentVisualEntry}
                accentTone="purple"
                hideTitle={quizPicked === null}
              />

              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                🔎 Gợi ý hình học: {currentVisualQ.hintVi}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentVisualQ.options.map((opt) => {
                  const revealed = quizPicked !== null;
                  const isRight = opt === currentVisualQ.correctAnswer;
                  const isPicked = quizPicked === opt;
                  let cls =
                    'border-slate-200 bg-white/85 text-slate-800 hover:border-purple-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                  if (revealed) {
                    if (isRight) {
                      cls =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                    } else if (isPicked) {
                      cls =
                        'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={revealed}
                      onClick={() => {
                        setQuizPicked(opt);
                        if (isRight) setQuizCorrect((c) => c + 1);
                      }}
                      className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${cls}`}
                    >
                      <span>{opt}</span>
                      {revealed && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {revealed && isPicked && !isRight && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {quizPicked !== null && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/75 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      💡 {currentVisualQ.explanationVi}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                      Công thức: {currentVisualEntry.formula}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (quizIdx + 1 >= TIMELINE_VISUAL_QUIZ.length) {
                        void handleFinishVisualQuiz(quizCorrect);
                      } else {
                        setQuizIdx((i) => i + 1);
                        setQuizPicked(null);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-purple-700"
                  >
                    {quizIdx + 1 >= TIMELINE_VISUAL_QUIZ.length
                      ? 'Xem tổng kết'
                      : 'Câu tiếp theo'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

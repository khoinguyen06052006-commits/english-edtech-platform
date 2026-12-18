'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Disc3,
  Flame,
  RotateCcw,
  Sliders,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  REGISTER_DJ_SETS,
  REGISTER_LEVEL_META,
  RegisterDjSet,
  RegisterLevel,
} from '@/shared/constants/register-dj-sets';

type DjTab = 'mixer' | 'challenge';

const REGISTER_ORDER: RegisterLevel[] = ['casual', 'professional', 'formal'];
const DJ_BEST_PREFIX = 'linguacore_register_dj_best_v1_';

interface DjChallengeRound {
  set: RegisterDjSet;
  options: Array<{ level: RegisterLevel; text: string }>;
}

function buildTenChallengeRounds(): DjChallengeRound[] {
  const copy = [...REGISTER_DJ_SETS];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, 10).map((set) => {
    const opts: Array<{ level: RegisterLevel; text: string }> = [
      { level: 'casual', text: set.casual },
      { level: 'professional', text: set.professional },
      { level: 'formal', text: set.formal },
    ];
    for (let i = opts.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = opts[i]!;
      opts[i] = opts[j]!;
      opts[j] = tmp;
    }
    return { set, options: opts };
  });
}

function renderHighlightedRegisterText(
  sentence: string,
  highlights: string[],
  highlightClass: string
): React.ReactNode {
  const cleanTokens = highlights
    .map((h) => h.replace(/\.\.\./g, '').trim())
    .filter((h) => h.length >= 2);
  if (cleanTokens.length === 0) return sentence;

  // Find non-overlapping matches in order
  const ranges: Array<{ start: number; end: number }> = [];
  const lowerSentence = sentence.toLowerCase();
  for (const token of cleanTokens) {
    const idx = lowerSentence.indexOf(token.toLowerCase());
    if (idx < 0) continue;
    const end = idx + token.length;
    const overlaps = ranges.some((r) => !(end <= r.start || idx >= r.end));
    if (!overlaps) {
      ranges.push({ start: idx, end });
    }
  }
  if (ranges.length === 0) return sentence;
  ranges.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((r, i) => {
    if (r.start > cursor) {
      nodes.push(<span key={`t-${i}`}>{sentence.slice(cursor, r.start)}</span>);
    }
    nodes.push(
      <span key={`h-${i}`} className={highlightClass}>
        {sentence.slice(r.start, r.end)}
      </span>
    );
    cursor = r.end;
  });
  if (cursor < sentence.length) {
    nodes.push(<span key="tail">{sentence.slice(cursor)}</span>);
  }
  return nodes;
}

export function RegisterDjClient({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { accent, setAccent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.92,
  });

  const [activeTab, setActiveTab] = useState<DjTab>('mixer');
  const [selectedSetId, setSelectedSetId] = useState<string>(REGISTER_DJ_SETS[0]!.id);
  const [registerLevel, setRegisterLevel] = useState<RegisterLevel>('casual');

  // 10-Question "Đúng người, đúng giọng" Challenge State
  const [rounds, setRounds] = useState<DjChallengeRound[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [faderPick, setFaderPick] = useState<RegisterLevel>('professional');
  const [sentencePick, setSentencePick] = useState<RegisterLevel | null>(null);
  const [submittedRound, setSubmittedRound] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [challengeDone, setChallengeDone] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${DJ_BEST_PREFIX}${userId}`);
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

  const activeSet = useMemo(
    () =>
      REGISTER_DJ_SETS.find((s) => s.id === selectedSetId) ??
      REGISTER_DJ_SETS[0]!,
    [selectedSetId]
  );

  const activeSetIdx = useMemo(
    () => REGISTER_DJ_SETS.findIndex((s) => s.id === activeSet.id),
    [activeSet.id]
  );

  const currentMeta = REGISTER_LEVEL_META[registerLevel];
  const activeSentence = activeSet[registerLevel];
  const activeHighlights = useMemo(
    () => activeSet.swaps.map((sw) => sw[registerLevel]),
    [activeSet, registerLevel]
  );

  const handleStepSet = (delta: number) => {
    stop();
    const next =
      REGISTER_DJ_SETS[
        (activeSetIdx + delta + REGISTER_DJ_SETS.length) %
          REGISTER_DJ_SETS.length
      ]!;
    setSelectedSetId(next.id);
  };

  const startChallenge = () => {
    stop();
    setRounds(buildTenChallengeRounds());
    setRoundIdx(0);
    setFaderPick('professional');
    setSentencePick(null);
    setSubmittedRound(false);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setChallengeDone(false);
    setActiveTab('challenge');
  };

  const currentRound = rounds[roundIdx] ?? null;

  const handleSubmitChallengeRound = () => {
    if (!currentRound || !sentencePick || submittedRound) return;
    setSubmittedRound(true);

    const target = currentRound.set.quizTargetRegister;
    const faderCorrect = faderPick === target;
    const sentenceCorrect = sentencePick === target;
    const fullCorrect = faderCorrect && sentenceCorrect;

    let nextScore = score;
    let nextCorrect = correctCount;

    if (fullCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      nextScore = score + 120 + Math.min(60, (nextCombo - 1) * 15);
      nextCorrect = correctCount + 1;
      setScore(nextScore);
      setCorrectCount(nextCorrect);
    } else if (faderCorrect || sentenceCorrect) {
      setCombo(0);
      nextScore = score + 40;
      setScore(nextScore);
    } else {
      setCombo(0);
    }

    if (roundIdx + 1 >= rounds.length) {
      if (nextScore > highScore) {
        setHighScore(nextScore);
        try {
          window.localStorage.setItem(
            `${DJ_BEST_PREFIX}${userId}`,
            String(nextScore)
          );
        } catch {
          // Ignore
        }
      }
      const accuracy = Math.round(
        (nextCorrect / Math.max(1, rounds.length)) * 100
      );
      void recordTargetRangeSessionAction({
        correctCount: nextCorrect,
        totalCount: rounds.length,
        accuracyPercent: accuracy,
        totalScore: nextScore,
      });
    }
  };

  const handleNextRound = () => {
    stop();
    if (roundIdx + 1 >= rounds.length) {
      setChallengeDone(true);
    } else {
      setRoundIdx((i) => i + 1);
      setFaderPick('professional');
      setSentencePick(null);
      setSubmittedRound(false);
    }
  };

  const challengeMeme = useMemo(
    () =>
      getMemeForQuizScore(
        Math.round((correctCount / Math.max(1, rounds.length || 10)) * 100)
      ),
    [correctCount, rounds.length]
  );

  // LED VU Equalizer bar heights reactive to selected register tier
  const vuHeights =
    registerLevel === 'casual'
      ? [32, 60, 48, 80, 56, 38, 70, 44]
      : registerLevel === 'professional'
        ? [52, 68, 74, 62, 78, 66, 72, 58]
        : [70, 88, 94, 84, 96, 90, 82, 92];

  const vuBarColor =
    registerLevel === 'casual'
      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
      : registerLevel === 'professional'
        ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
        : 'bg-purple-400 shadow-[0_0_8px_#c084fc]';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Disc3 className="h-3.5 w-3.5" />
                Register DJ Mixer · {REGISTER_DJ_SETS.length} Bộ Biến Hình 3 Nấc
              </span>
              {highScore > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Trophy className="h-3 w-3" />
                  Kỷ lục DJ: {highScore}đ
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎛️ Bàn Trộn Văn Phong Register DJ cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Gạt cần DJ 3 nấc từ <strong>Nhắn tin bạn thân (Casual)</strong> → <strong>Email công sở (Professional)</strong> → <strong>Học thuật C2 (Formal)</strong> và nhìn từng cụm từ nâng cấp phát sáng!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/85 p-0.5 text-[11px] font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAccent('en-US')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  accent === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇺🇸 US
              </button>
              <button
                type="button"
                onClick={() => setAccent('en-GB')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  accent === 'en-GB'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇬🇧 UK
              </button>
            </div>

            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setActiveTab('mixer')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  activeTab === 'mixer'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🎛️ Bàn Trộn DJ
              </button>
              <button
                type="button"
                onClick={startChallenge}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  activeTab === 'challenge'
                    ? 'bg-white text-purple-700 shadow-xs dark:border dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🎯 Đúng người, đúng giọng (10 câu)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: INTERACTIVE 3-TIER REGISTER DJ MIXER CONSOLE                   */}
      {/* ===================================================================== */}
      {activeTab === 'mixer' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900/55">
            {/* Topic header + prev/next */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">{activeSet.emoji}</span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {activeSet.topicVi}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bộ #{activeSetIdx + 1} / {REGISTER_DJ_SETS.length}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepSet(-1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Trước
                </button>
                <button
                  type="button"
                  onClick={() => handleStepSet(1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  Tiếp
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* DARK AURORA DJ MIXER DECK WITH GLOWING LED FADER */}
            <div className="space-y-4 rounded-3xl border border-slate-700/80 bg-slate-950 p-5 text-slate-100 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-3.5 w-3.5 rounded-full transition-all duration-300 ${currentMeta.ledColorClass}`}
                  />
                  <div>
                    <p className="text-xs font-black tracking-wide text-white">
                      {currentMeta.labelVi}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {currentMeta.subtitleVi}
                    </p>
                  </div>
                </div>

                {/* Live LED Equalizer Bars */}
                <div className="flex h-8 items-end gap-1 rounded-xl border border-white/10 bg-slate-900/90 px-2.5 py-1.5">
                  {vuHeights.map((h, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${Math.round((h / 100) * 20)}px` }}
                      className={`w-1.5 rounded-full transition-all duration-300 ${vuBarColor}`}
                    />
                  ))}
                </div>
              </div>

              {/* 3-Step DJ Crossfader Slider */}
              <div className="space-y-2 pt-1">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  value={currentMeta.stepIndex}
                  onChange={(e) =>
                    setRegisterLevel(REGISTER_ORDER[Number(e.target.value)]!)
                  }
                  aria-label="Thanh gạt DJ 3 nấc văn phong"
                  className="h-3 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-emerald-500 via-sky-500 to-purple-500 accent-white"
                />

                {/* 3 Backlit DJ Pads */}
                <div className="grid grid-cols-3 gap-2">
                  {REGISTER_ORDER.map((lvl) => {
                    const meta = REGISTER_LEVEL_META[lvl];
                    const active = registerLevel === lvl;
                    const activeGlow =
                      lvl === 'casual'
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.3)]'
                        : lvl === 'professional'
                          ? 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.3)]'
                          : 'border-purple-400 bg-purple-500/25 text-purple-100 shadow-[0_0_16px_rgba(192,132,252,0.3)]';
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setRegisterLevel(lvl)}
                        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-extrabold transition ${
                          active
                            ? activeGlow
                            : 'border-white/10 bg-slate-900/80 text-slate-400 hover:border-white/25 hover:text-slate-200'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active ? meta.ledColorClass : 'bg-slate-600'
                          }`}
                        />
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Morphing Highlighted Output Stage */}
            <div className="space-y-3 rounded-3xl border border-slate-200/90 bg-slate-50/85 p-5 dark:border-white/10 dark:bg-slate-800/75">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${currentMeta.badgeClass}`}
                >
                  {currentMeta.labelVi}
                </span>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speak(activeSentence, { lang: accent, rate: 0.92 })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe câu này ({accent === 'en-GB' ? 'UK' : 'US'})
                  </button>
                )}
              </div>

              <p className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl dark:text-white">
                {renderHighlightedRegisterText(
                  activeSentence,
                  activeHighlights,
                  currentMeta.highlightClass
                )}
              </p>
            </div>

            {/* Phrase Swap Table */}
            <div className="space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sliders className="h-3.5 w-3.5 text-indigo-500" />
                Bảng hoán đổi từ vựng &amp; cấu trúc ({activeSet.swaps.length} điểm biến hình)
              </p>
              <div className="space-y-2">
                {activeSet.swaps.map((sw, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div
                        className={`rounded-xl px-2.5 py-1.5 ${
                          registerLevel === 'casual'
                            ? 'bg-emerald-500/20 font-extrabold text-emerald-800 dark:text-emerald-200'
                            : 'bg-white/60 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400'
                        }`}
                      >
                        <span className="block text-[9px] uppercase opacity-75">Casual</span>
                        {sw.casual}
                      </div>
                      <div
                        className={`rounded-xl px-2.5 py-1.5 ${
                          registerLevel === 'professional'
                            ? 'bg-sky-500/20 font-extrabold text-sky-800 dark:text-sky-200'
                            : 'bg-white/60 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400'
                        }`}
                      >
                        <span className="block text-[9px] uppercase opacity-75">Professional</span>
                        {sw.professional}
                      </div>
                      <div
                        className={`rounded-xl px-2.5 py-1.5 ${
                          registerLevel === 'formal'
                            ? 'bg-purple-500/20 font-extrabold text-purple-800 dark:text-purple-200'
                            : 'bg-white/60 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400'
                        }`}
                      >
                        <span className="block text-[9px] uppercase opacity-75">Formal C2</span>
                        {sw.formal}
                      </div>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="mr-1 inline h-3 w-3 text-amber-500" />
                      {sw.ruleVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right Sidebar: 22 DJ Sets */}
          <aside className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Kho tình huống ({REGISTER_DJ_SETS.length})
              </h2>
              <span className="text-[10px] font-bold text-slate-400">
                Chọn để mix
              </span>
            </div>
            <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
              {REGISTER_DJ_SETS.map((item) => {
                const isSel = item.id === activeSet.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      stop();
                      setSelectedSetId(item.id);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                      isSel
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-950 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-white'
                        : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-base">{item.emoji}</span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold">
                        {item.topicVi}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {item.swaps.length} cụm nâng cấp văn phong
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: 10-QUESTION "ĐÚNG NGƯỜI, ĐÚNG GIỌNG" CHALLENGE                 */}
      {/* ===================================================================== */}
      {activeTab === 'challenge' && !challengeDone && currentRound && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                Tình huống {roundIdx + 1} / {rounds.length}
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

          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 text-sm font-extrabold text-indigo-950 dark:border-white/10 dark:bg-slate-800/80 dark:text-white">
            🎭 Ngữ cảnh: {currentRound.set.quizContextVi}
          </div>

          {/* Step 1: Set DJ Fader to right Register */}
          <div className="space-y-2 rounded-2xl border border-slate-700/80 bg-slate-950 p-4 text-slate-100">
            <p className="text-xs font-extrabold text-slate-300">
              Bước 1: Gạt cần DJ về đúng nấc văn phong cho ngữ cảnh trên
            </p>
            <div className="grid grid-cols-3 gap-2">
              {REGISTER_ORDER.map((lvl) => {
                const meta = REGISTER_LEVEL_META[lvl];
                const active = faderPick === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={submittedRound}
                    onClick={() => setFaderPick(lvl)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/25 text-white'
                        : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? meta.ledColorClass : 'bg-slate-600'
                      }`}
                    />
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Pick matching sentence */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
              Bước 2: Chọn câu tiếng Anh khớp ngữ cảnh nhất
            </p>
            {currentRound.options.map((opt) => {
              const target = currentRound.set.quizTargetRegister;
              const isPicked = sentencePick === opt.level;
              const isTarget = opt.level === target;
              let cls =
                'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
              if (submittedRound) {
                if (isTarget) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                } else if (isPicked) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                } else {
                  cls =
                    'border-slate-200/60 bg-slate-50/50 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                }
              } else if (isPicked) {
                cls =
                  'border-indigo-500 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-400/30 dark:border-indigo-400 dark:bg-indigo-500/25 dark:text-white';
              }

              return (
                <button
                  key={opt.level}
                  type="button"
                  disabled={submittedRound}
                  onClick={() => setSentencePick(opt.level)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left text-xs font-bold leading-relaxed sm:text-sm transition ${cls}`}
                >
                  <span>&ldquo;{opt.text}&rdquo;</span>
                  {submittedRound && isTarget && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  )}
                  {submittedRound && isPicked && !isTarget && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                  )}
                </button>
              );
            })}
          </div>

          {!submittedRound ? (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!sentencePick}
                onClick={handleSubmitChallengeRound}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-45"
              >
                Chốt bản mix!
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs dark:border-white/10 dark:bg-slate-800/80">
              <div className="space-y-1">
                <p className="font-extrabold text-indigo-800 dark:text-indigo-200">
                  Nấc chuẩn:{' '}
                  {REGISTER_LEVEL_META[currentRound.set.quizTargetRegister].labelVi}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Điểm nhấn:{' '}
                  {currentRound.set.swaps.map((s) => s.ruleVi).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                {roundIdx + 1 >= rounds.length ? 'Xem tổng kết' : 'Tình huống tiếp'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Challenge Summary */}
      {activeTab === 'challenge' && challengeDone && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Trophy className="h-3.5 w-3.5" />
              Hoàn thành Thử thách &ldquo;Đúng người, đúng giọng&rdquo;!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Chuẩn cả 2 bước: {correctCount}/{rounds.length} câu · {score} điểm
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Combo tối đa: <strong>x{bestCombo}</strong> · Kỷ lục DJ:{' '}
              <strong>{highScore}đ</strong> · Đã cộng Streak hôm nay!
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={startChallenge}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Mix lại 10 tình huống mới
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mixer')}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Về Bàn Trộn DJ
              </button>
              <Link
                href="/subtext-lab"
                className="inline-flex items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-extrabold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
              >
                Sang Đọc vị Mỉa mai →
              </Link>
            </div>
          </section>
          <div className="lg:col-span-5">
            <MemeCard meme={challengeMeme} heading="DJ Mèo Chỉnh Văn Phong" compact />
          </div>
        </div>
      )}
    </div>
  );
}

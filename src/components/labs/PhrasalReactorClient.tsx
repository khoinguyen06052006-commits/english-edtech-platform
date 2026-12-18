'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Flame,
  Magnet,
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
import { saveRoleplayPhraseToFlashcardAction } from '@/presentation/actions/roleplay.actions';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  CORE_REACTOR_VERBS,
  CoreReactorVerb,
  PARTICLE_METAPHORS,
  PHRASAL_VERBS_DB,
  PRONOUN_MAGNET_CHALLENGES,
  PhrasalVerbEntry,
  ReactorParticle,
  SEPARABILITY_META,
} from '@/shared/constants/phrasal-reactor-data';

type ReactorTab = 'bench' | 'magnet' | 'sprint';

interface PhrasalReactorClientProps {
  userId: string;
  userDisplayName: string;
}

interface SprintQuestion {
  id: string;
  kind: 'particle' | 'formal';
  prompt: string;
  clueVi: string;
  options: string[];
  correctAnswer: string;
  explanationVi: string;
  speakText: string;
}

const PARTICLES_ORDER: ReactorParticle[] = [
  'up',
  'down',
  'in',
  'out',
  'off',
  'on',
  'over',
  'away',
  'back',
  'through',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = t;
  }
  return copy;
}

function buildSprintQuestions(): SprintQuestion[] {
  const formalPool = PHRASAL_VERBS_DB.filter((p) => Boolean(p.formalEquivalent));
  const allFormals = formalPool.map((p) => p.formalEquivalent!);
  const selected = shuffle(PHRASAL_VERBS_DB).slice(0, 10);

  return selected.map((item, idx) => {
    const makeFormal = idx % 2 === 1 && Boolean(item.formalEquivalent);
    if (makeFormal && item.formalEquivalent) {
      const distractors = shuffle(
        allFormals.filter((f) => f !== item.formalEquivalent)
      ).slice(0, 3);
      return {
        id: `sp-${item.id}-f`,
        kind: 'formal',
        prompt: `Từ trang trọng (Formal) tương đương với “${item.fullPhrase}” là gì?`,
        clueVi: `Nghĩa: ${item.meaningVi}`,
        options: shuffle([item.formalEquivalent, ...distractors]),
        correctAnswer: item.formalEquivalent,
        explanationVi: `“${item.fullPhrase}” ↔ “${item.formalEquivalent}”. ${item.spatialLogicVi}`,
        speakText: item.exampleEn,
      };
    }

    const distractors = shuffle(
      PARTICLES_ORDER.filter((p) => p !== item.particle)
    ).slice(0, 3);
    return {
      id: `sp-${item.id}-p`,
      kind: 'particle',
      prompt: `Chọn hạt giới từ khớp với “${item.verb} ___” để mang nghĩa: ${item.meaningVi}`,
      clueVi: `Ví dụ: ${item.exampleVi}`,
      options: shuffle([item.particle, ...distractors]),
      correctAnswer: item.particle,
      explanationVi: `${item.fullPhrase} — ${item.spatialLogicVi}`,
      speakText: item.exampleEn,
    };
  });
}

export function PhrasalReactorClient({
  userId,
  userDisplayName,
}: PhrasalReactorClientProps) {
  const bestScoreKey = `linguacore_phrasal_reactor_best_${userId}`;
  const { accent, setAccent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<ReactorTab>('bench');

  // Tab 1: Bench state
  const [selectedVerb, setSelectedVerb] = useState<CoreReactorVerb>('put');
  const [selectedParticle, setSelectedParticle] = useState<ReactorParticle>('off');
  const [customActiveEntry, setCustomActiveEntry] =
    useState<PhrasalVerbEntry | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedMap, setSavedMap] = useState<Record<string, string>>({});

  // Tab 2: Pronoun Magnet state
  const [magnetIdx, setMagnetIdx] = useState(0);
  const [magnetPicked, setMagnetPicked] = useState<'middle' | 'after' | null>(null);
  const [magnetRightCount, setMagnetRightCount] = useState(0);

  // Tab 3: Sprint state
  const [sprintStarted, setSprintStarted] = useState(false);
  const [sprintFinished, setSprintFinished] = useState(false);
  const [sprintQuestions, setSprintQuestions] = useState<SprintQuestion[]>([]);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sprintPicked, setSprintPicked] = useState<string | null>(null);
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintStreak, setSprintStreak] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(bestScoreKey);
      if (raw) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [bestScoreKey, stop]);

  const particlesForSelectedVerb = useMemo(() => {
    const matches = PHRASAL_VERBS_DB.filter((item) => item.verb === selectedVerb);
    return new Set(matches.map((m) => m.particle));
  }, [selectedVerb]);

  const activeReaction = useMemo<PhrasalVerbEntry | null>(() => {
    if (customActiveEntry) return customActiveEntry;
    return (
      PHRASAL_VERBS_DB.find(
        (item) =>
          item.verb === selectedVerb && item.particle === selectedParticle
      ) ?? null
    );
  }, [customActiveEntry, selectedVerb, selectedParticle]);

  const bonusEntries = useMemo(
    () => PHRASAL_VERBS_DB.filter((item) => !item.isCoreBench),
    []
  );

  const handleSelectCoreVerb = (v: CoreReactorVerb) => {
    setCustomActiveEntry(null);
    setSelectedVerb(v);
    const valid = PHRASAL_VERBS_DB.filter((item) => item.verb === v);
    if (
      valid.length > 0 &&
      !valid.some((item) => item.particle === selectedParticle)
    ) {
      setSelectedParticle(valid[0]!.particle);
    }
  };

  const handleSaveEntry = async (entry: PhrasalVerbEntry) => {
    if (savingId || savedMap[entry.id]) return;
    setSavingId(entry.id);
    try {
      const res = await saveRoleplayPhraseToFlashcardAction({
        phrase: entry.fullPhrase,
        meaningVi: entry.meaningVi,
        usageNote: `${SEPARABILITY_META[entry.separability].labelVi}${entry.formalEquivalent ? ` · Formal: ${entry.formalEquivalent}` : ''} · ${entry.spatialLogicVi}`,
        exampleSentence: entry.exampleEn,
      });
      if (res.ok) {
        setSavedMap((prev) => ({
          ...prev,
          [entry.id]: res.alreadyExists ? 'Đã có trong thẻ' : 'Đã lưu vào Flashcard!',
        }));
      }
    } finally {
      setSavingId(null);
    }
  };

  const currentMagnet =
    PRONOUN_MAGNET_CHALLENGES[magnetIdx % PRONOUN_MAGNET_CHALLENGES.length]!;

  const handleMagnetPick = (slot: 'middle' | 'after') => {
    if (magnetPicked !== null) return;
    setMagnetPicked(slot);
    if (slot === currentMagnet.correctSlot) {
      setMagnetRightCount((c) => c + 1);
    }
  };

  const startSprint = useCallback(() => {
    setSprintQuestions(buildSprintQuestions());
    setSprintIdx(0);
    setSprintPicked(null);
    setSprintScore(0);
    setSprintCorrect(0);
    setSprintStreak(0);
    setSprintStarted(true);
    setSprintFinished(false);
    setSyncNotice(null);
  }, []);

  const currentSprintQ = sprintQuestions[sprintIdx] ?? null;

  const handleSprintPick = (option: string) => {
    if (!currentSprintQ || sprintPicked !== null) return;
    setSprintPicked(option);
    const isRight = option === currentSprintQ.correctAnswer;
    if (isRight) {
      const nextStreak = sprintStreak + 1;
      const nextScore = sprintScore + 100 + Math.min(50, (nextStreak - 1) * 15);
      setSprintStreak(nextStreak);
      setSprintCorrect((c) => c + 1);
      setSprintScore(nextScore);
      setHighScore((prev) => {
        const best = Math.max(prev, nextScore);
        try {
          window.localStorage.setItem(bestScoreKey, String(best));
        } catch {
          // Ignore quota errors
        }
        return best;
      });
    } else {
      setSprintStreak(0);
    }
  };

  const handleSprintNext = async () => {
    if (sprintIdx + 1 >= sprintQuestions.length) {
      setSprintFinished(true);
      const acc =
        sprintQuestions.length > 0
          ? Math.round((sprintCorrect / sprintQuestions.length) * 100)
          : 0;
      try {
        const res = await recordTargetRangeSessionAction({
          correctCount: Math.max(1, sprintCorrect),
          totalCount: sprintQuestions.length,
          accuracyPercent: acc,
          totalScore: sprintScore,
        });
        if (res.ok) {
          const streakText =
            res.streakStats?.currentStreak && res.streakStats.currentStreak > 0
              ? ` · Chuỗi ${res.streakStats.currentStreak} ngày`
              : '';
          setSyncNotice(
            `Đã cộng phiên Sprint Phrasal Verbs vào nhật ký học hôm nay${streakText}!`
          );
        }
      } catch {
        // Non-blocking sync
      }
      return;
    }
    setSprintIdx((i) => i + 1);
    setSprintPicked(null);
  };

  const sprintAccuracy =
    sprintQuestions.length > 0
      ? Math.round((sprintCorrect / sprintQuestions.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white/85 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={() => setAccent('en-GB')}
              className={`rounded-lg px-2.5 py-1 transition ${
                accent === 'en-GB'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇬🇧 UK
            </button>
            <button
              type="button"
              onClick={() => setAccent('en-US')}
              className={`rounded-lg px-2.5 py-1 transition ${
                accent === 'en-US'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇺🇸 US
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục Sprint: {highScore.toLocaleString('vi-VN')} đ
          </span>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-slate-900 via-emerald-950 to-indigo-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-emerald-200 uppercase">
              <Atom className="h-3.5 w-3.5" />
              COGNITIVE PHRASAL VERB REACTOR · {PHRASAL_VERBS_DB.length} CỤM ĐỘNG TỪ
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              ⚛️ Lò Phản Ứng Phrasal Verbs
            </h1>
            <p className="max-w-2xl text-sm text-emerald-100/90">
              Chào {userDisplayName} — Thay vì học vẹt, hãy nhìn thấu <strong>ẩn dụ không gian</strong> của 10 hạt giới từ (<code className="rounded bg-white/10 px-1 py-0.5 text-xs">up / down / out / off / over...</code>), luyện Nam Châm Đại Từ để trị dứt điểm lỗi <em>“pick up me”</em>!
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1 rounded-2xl border border-white/15 bg-slate-950/45 px-4 py-3 sm:items-end">
            <span className="text-[11px] font-semibold text-emerald-200">
              Kho lò phản ứng
            </span>
            <p className="text-xl font-black text-amber-300">
              12 Gốc × 10 Hạt · {PHRASAL_VERBS_DB.length} Cụm
            </p>
          </div>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-3">
        {(
          [
            {
              id: 'bench',
              label: '1. Bàn Ghép Phản Ứng',
              sub: `${PHRASAL_VERBS_DB.length} cụm · Ẩn dụ không gian`,
              icon: Atom,
              activeCls:
                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200',
            },
            {
              id: 'magnet',
              label: '2. Nam Châm Đại Từ',
              sub: `${PRONOUN_MAGNET_CHALLENGES.length} câu trị lỗi “pick up me”`,
              icon: Magnet,
              activeCls:
                'border-purple-500 bg-purple-50 text-purple-900 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200',
            },
            {
              id: 'sprint',
              label: '3. Sprint Phản Xạ (10 câu)',
              sub: 'Đoán hạt & Formal tương đương',
              icon: Zap,
              activeCls:
                'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200',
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
                  : 'border-transparent bg-slate-50/70 text-slate-600 hover:border-slate-300 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20'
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

      {/* TAB 1: REACTION BENCH */}
      {activeTab === 'bench' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: 12 Core Verbs */}
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Bước 1 · Chọn 1 trong 12 Động từ gốc
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {CORE_REACTOR_VERBS.map((v) => {
                  const active = !customActiveEntry && selectedVerb === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleSelectCoreVerb(v)}
                      className={`rounded-2xl border-2 px-3 py-2.5 text-sm font-black transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm dark:border-emerald-400/70 dark:bg-emerald-500/25 dark:text-emerald-100'
                          : 'border-slate-200 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: 10 Spatial Particles */}
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Bước 2 · Chọn Hạt giới từ (hạt phát sáng = ghép được với “{selectedVerb}”)
                </h2>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {particlesForSelectedVerb.size} phản ứng sẵn có
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {PARTICLES_ORDER.map((pt) => {
                  const meta = PARTICLE_METAPHORS[pt];
                  const hasReaction = particlesForSelectedVerb.has(pt);
                  const active =
                    !customActiveEntry && selectedParticle === pt && hasReaction;
                  return (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => {
                        setCustomActiveEntry(null);
                        setSelectedParticle(pt);
                      }}
                      className={`flex flex-col items-start rounded-2xl border-2 p-2.5 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950 shadow-md ring-2 ring-indigo-500/20 dark:border-indigo-400/80 dark:bg-indigo-500/25 dark:text-white'
                          : hasReaction
                            ? 'border-emerald-300/80 bg-white/90 text-slate-800 hover:-translate-y-0.5 hover:border-emerald-500 dark:border-emerald-400/40 dark:bg-slate-800/75 dark:text-slate-100'
                            : 'border-slate-200/70 bg-slate-50/60 text-slate-400 opacity-65 dark:border-white/5 dark:bg-slate-900/55 dark:text-slate-500'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-sm font-black">{pt}</span>
                        <span className="text-xs font-black opacity-80">
                          {meta.arrow}
                        </span>
                      </div>
                      <span className="mt-1 line-clamp-2 text-[10px] font-semibold leading-tight opacity-85">
                        {meta.metaphorVi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Reaction Chamber Result */}
          {activeReaction ? (
            <div className="relative overflow-hidden rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-2xl sm:p-7">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                {/* Energy Fusion Visual */}
                <div className="flex flex-col items-center justify-center space-y-4 lg:col-span-5">
                  <div className="flex items-center gap-3">
                    <span className="rounded-2xl border-2 border-emerald-400/70 bg-emerald-500/20 px-4 py-2 text-lg font-black text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.3)]">
                      {activeReaction.verb}
                    </span>
                    <svg width="56" height="24" viewBox="0 0 56 24" aria-hidden="true">
                      <path
                        d="M2 12 L16 6 L24 17 L34 5 L42 16 L54 12"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="rounded-2xl border-2 border-purple-400/70 bg-purple-500/20 px-4 py-2 text-lg font-black text-purple-200 shadow-[0_0_24px_rgba(168,85,247,0.3)]">
                      {activeReaction.particle}
                    </span>
                  </div>

                  <div className="text-center">
                    <p className="text-[11px] font-extrabold tracking-widest text-amber-300 uppercase">
                      ⚡ HỢP CHẤT NGỮ NGHĨA
                    </p>
                    <h3 className="mt-1 text-3xl font-black tracking-tight text-white">
                      {activeReaction.fullPhrase}
                    </h3>
                    <p className="mt-1.5 text-sm font-bold text-emerald-200">
                      {activeReaction.meaningVi}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${SEPARABILITY_META[activeReaction.separability].badgeClass}`}
                    >
                      {SEPARABILITY_META[activeReaction.separability].labelVi}
                    </span>
                    {activeReaction.formalEquivalent && (
                      <span className="rounded-full border border-sky-400/50 bg-sky-500/20 px-3 py-1 text-[11px] font-extrabold text-sky-200">
                        Formal ↔ {activeReaction.formalEquivalent}
                      </span>
                    )}
                  </div>
                </div>

                {/* Spatial Logic + Example + Pronoun Rule */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                    <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                      🧭 Ẩn dụ không gian (Tại sao ghép ra nghĩa này?)
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-100">
                      {activeReaction.spatialLogicVi}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          “{activeReaction.exampleEn}”
                        </p>
                        <p className="mt-1 text-xs text-slate-300">
                          → {activeReaction.exampleVi}
                        </p>
                      </div>
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={() => speak(activeReaction.exampleEn)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-sky-200 hover:bg-white/20"
                          title="Nghe câu ví dụ"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/50 p-3.5 text-xs">
                    <p className="font-extrabold text-emerald-300">
                      🧲 Kiểm tra Nam Châm Đại Từ:
                    </p>
                    <p className="mt-1 font-bold text-white">
                      ✅ {activeReaction.pronounTest.correct}
                    </p>
                    {activeReaction.pronounTest.wrong && (
                      <p className="mt-0.5 font-semibold text-rose-300 line-through">
                        ❌ {activeReaction.pronounTest.wrong}
                      </p>
                    )}
                    <p className="mt-1 text-slate-300">
                      {activeReaction.pronounTest.noteVi}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(activeReaction.fullPhrase)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe phát âm cụm từ
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={
                        savingId === activeReaction.id ||
                        Boolean(savedMap[activeReaction.id])
                      }
                      onClick={() => void handleSaveEntry(activeReaction)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/25 px-3.5 py-2 text-xs font-extrabold text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-75"
                    >
                      {savedMap[activeReaction.id] ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {savedMap[activeReaction.id]}
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          + Lưu vào Flashcard
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-6 text-center text-sm text-slate-600 dark:border-white/15 dark:bg-slate-900/55 dark:text-slate-300">
              Cặp <strong>“{selectedVerb} + {selectedParticle}”</strong> chưa nằm trong bảng phản ứng cốt lõi. Hãy chọn một hạt đang phát sáng viền xanh ngọc ở Bước 2!
            </div>
          )}

          {/* 14 Bonus Essential Phrasal Verbs Strip */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <h3 className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-300">
              ✨ {bonusEntries.length} Cụm Động Từ Kinh Điển Bổ Sung (bấm để nạp thẳng vào Lò Phản Ứng)
            </h3>
            <div className="flex flex-wrap gap-2">
              {bonusEntries.map((entry) => {
                const isSelected = customActiveEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setCustomActiveEntry(entry)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50 text-purple-900 dark:border-purple-400/70 dark:bg-purple-500/25 dark:text-purple-100'
                        : 'border-slate-200 bg-white/85 text-slate-700 hover:border-purple-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    {entry.fullPhrase}
                    {entry.formalEquivalent && (
                      <span className="ml-1.5 text-[10px] font-semibold opacity-70">
                        ({entry.formalEquivalent})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRONOUN MAGNET TEST */}
      {activeTab === 'magnet' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
              <Magnet className="h-3.5 w-3.5" />
              Câu {magnetIdx + 1} / {PRONOUN_MAGNET_CHALLENGES.length} · Đã đúng {magnetRightCount}
            </span>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đặt đại từ vào đúng khe nam châm hút!
            </p>
          </div>

          <div className="rounded-3xl border border-purple-300/60 bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900 p-6 text-center text-white shadow-xl">
            <p className="text-xs font-semibold text-purple-200">
              Ngữ cảnh: {currentMagnet.contextVi}
            </p>

            {/* Floating Magnetized Pronoun Pill */}
            <div className="my-5 flex flex-col items-center justify-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                🧲 Viên đại từ cần đặt
              </span>
              <span className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-500/25 px-5 py-2 text-2xl font-black text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.35)]">
                {currentMagnet.pronoun}
              </span>
            </div>

            <p className="text-sm text-slate-300">
              {currentMagnet.sentenceBefore}{' '}
              <strong className="text-emerald-300">
                [{currentMagnet.verb} … {currentMagnet.particle}]
              </strong>{' '}
              {currentMagnet.sentenceAfter}
            </p>
          </div>

          {/* Two Magnetic Slots */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                {
                  slot: 'middle' as const,
                  title: 'Khe Giữa · verb [ĐẠI TỪ] particle',
                  preview: `${currentMagnet.verb} ${currentMagnet.pronoun} ${currentMagnet.particle}`,
                },
                {
                  slot: 'after' as const,
                  title: 'Khe Cuối · verb particle [ĐẠI TỪ]',
                  preview: `${currentMagnet.verb} ${currentMagnet.particle} ${currentMagnet.pronoun}`,
                },
              ]
            ).map((opt) => {
              const revealed = magnetPicked !== null;
              const isRightSlot = opt.slot === currentMagnet.correctSlot;
              const isSelected = magnetPicked === opt.slot;

              let cls =
                'border-slate-200 bg-white/85 text-slate-800 hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
              if (revealed) {
                if (isRightSlot) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.22)] dark:border-emerald-400/80 dark:bg-emerald-500/20 dark:text-emerald-100';
                } else if (isSelected) {
                  cls =
                    'translate-x-1 border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/80 dark:bg-rose-500/20 dark:text-rose-100';
                } else {
                  cls =
                    'border-slate-200/60 bg-slate-50/50 opacity-60 dark:border-white/5 dark:bg-slate-900/55';
                }
              }

              return (
                <button
                  key={opt.slot}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleMagnetPick(opt.slot)}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-5 text-center transition-all ${cls}`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                    {opt.title}
                  </span>
                  <span className="text-xl font-black">{opt.preview}</span>
                  {revealed && isRightSlot && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Nam châm HÚT chuẩn!
                    </span>
                  )}
                  {revealed && isSelected && !isRightSlot && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-600 dark:text-rose-300">
                      <XCircle className="h-4 w-4" />
                      Cùng cực ĐẨY ra — sai vị trí!
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {magnetPicked !== null && (
            <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80">
              <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                💡 {currentMagnet.explanationVi}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      const fullCorrect =
                        currentMagnet.correctSlot === 'middle'
                          ? `${currentMagnet.sentenceBefore} ${currentMagnet.verb} ${currentMagnet.pronoun} ${currentMagnet.particle} ${currentMagnet.sentenceAfter}`
                          : `${currentMagnet.sentenceBefore} ${currentMagnet.verb} ${currentMagnet.particle} ${currentMagnet.pronoun} ${currentMagnet.sentenceAfter}`;
                      speak(fullCorrect);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe câu chuẩn
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMagnetIdx((i) => (i + 1) % PRONOUN_MAGNET_CHALLENGES.length);
                    setMagnetPicked(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-purple-700"
                >
                  Thử thách tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 10-QUESTION REFLEX SPRINT */}
      {activeTab === 'sprint' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {!sprintStarted ? (
            <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-500 to-emerald-600 text-3xl text-white shadow-lg">
                ⚡
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Sprint Phản Xạ Phrasal Verbs (10 Câu)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Xen kẽ đoán đúng hạt giới từ theo ẩn dụ không gian và ghép động từ Formal tương đương (<code>put off ↔ postpone</code>, <code>call off ↔ cancel</code>). Điểm thưởng cộng theo chuỗi Combo và lưu vào nhật ký học!
              </p>
              <button
                type="button"
                onClick={startSprint}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-110"
              >
                <Play className="h-4 w-4" />
                Bắt đầu Sprint 10 câu
              </button>
            </div>
          ) : sprintFinished ? (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hoàn thành Sprint Phrasal Verbs!
                </span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  {sprintScore.toLocaleString('vi-VN')} điểm · Đúng {sprintCorrect}/10 ({sprintAccuracy}%)
                </h2>
                {syncNotice && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncNotice}
                  </p>
                )}
              </div>

              <div className="mx-auto max-w-xl">
                <MemeCard
                  meme={getMemeForQuizScore(sprintAccuracy)}
                  heading="Phản ứng từ Phòng Thí Nghiệm Mèo"
                  compact
                />
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={startSprint}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Chạy lượt Sprint mới
                </button>
              </div>
            </div>
          ) : (
            currentSprintQ && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-emerald-300">
                    Câu {sprintIdx + 1} / {sprintQuestions.length}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                      <Flame className="h-4 w-4" />
                      Combo {sprintStreak}
                    </span>
                    <span className="rounded-xl bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      {sprintScore} đ
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-5 dark:border-white/10 dark:bg-slate-900/80">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {currentSprintQ.kind === 'formal'
                      ? '🎓 Ghép từ Formal tương đương'
                      : '⚛️ Chọn hạt giới từ theo ẩn dụ không gian'}
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                    {currentSprintQ.prompt}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {currentSprintQ.clueVi}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentSprintQ.options.map((opt) => {
                    const revealed = sprintPicked !== null;
                    const isCorrect = opt === currentSprintQ.correctAnswer;
                    const isSelected = sprintPicked === opt;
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
                          'border-slate-200/60 bg-slate-50/50 opacity-60 dark:border-white/5 dark:bg-slate-900/55';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleSprintPick(opt)}
                        className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${cls}`}
                      >
                        <span>{opt}</span>
                        {revealed && isCorrect && (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        )}
                        {revealed && isSelected && !isCorrect && (
                          <XCircle className="h-5 w-5 text-rose-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {sprintPicked !== null && (
                  <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80">
                    <p className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                      💡 {currentSprintQ.explanationVi}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={() => speak(currentSprintQ.speakText)}
                          className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe ví dụ
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSprintNext()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                      >
                        {sprintIdx + 1 >= sprintQuestions.length
                          ? 'Xem kết quả Sprint'
                          : 'Câu tiếp theo'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

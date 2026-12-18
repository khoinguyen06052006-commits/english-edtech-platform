'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Globe2,
  Mail,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  REGISTER_UPGRADE_ITEMS,
  UK_US_PAIRS,
  UkUsPairItem,
} from '@/shared/constants/drills-bank';
import {
  IRREGULAR_VERBS_BANK,
  IrregularVerbEntry,
} from '@/shared/constants/irregular-verbs';
import { WORD_FAMILIES_BANK } from '@/shared/constants/word-families';

type DrillTab = 'irregular' | 'register' | 'word-family' | 'uk-us';

const DRILLS_STORAGE_KEY = 'linguacore_drills_stats_v1';

interface DrillsLocalStats {
  verbHighScore: number;
  verbMistakes: Record<string, number>;
  ukUsClearedCount: number;
}

function loadDrillsStats(): DrillsLocalStats {
  if (typeof window === 'undefined') {
    return { verbHighScore: 0, verbMistakes: {}, ukUsClearedCount: 0 };
  }
  try {
    const raw = window.localStorage.getItem(DRILLS_STORAGE_KEY);
    if (!raw) return { verbHighScore: 0, verbMistakes: {}, ukUsClearedCount: 0 };
    const parsed = JSON.parse(raw) as Partial<DrillsLocalStats>;
    return {
      verbHighScore: Math.max(0, Number(parsed.verbHighScore) || 0),
      verbMistakes: parsed.verbMistakes ?? {},
      ukUsClearedCount: Math.max(0, Number(parsed.ukUsClearedCount) || 0),
    };
  } catch {
    return { verbHighScore: 0, verbMistakes: {}, ukUsClearedCount: 0 };
  }
}

function saveDrillsStats(stats: DrillsLocalStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRILLS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

function shuffleArray<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ReflexDrillsClient({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const { accent, setAccent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech();

  const [activeTab, setActiveTab] = useState<DrillTab>('irregular');
  const [stats, setStats] = useState<DrillsLocalStats>({
    verbHighScore: 0,
    verbMistakes: {},
    ukUsClearedCount: 0,
  });

  // ── TAB 1: Irregular Verbs 60s Sprint ─────────────────────────────────────
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintFinished, setSprintFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [verbDeck, setVerbDeck] = useState<IrregularVerbEntry[]>(
    IRREGULAR_VERBS_BANK
  );
  const [verbIdx, setVerbIdx] = useState(0);
  const [v2Input, setV2Input] = useState('');
  const [v3Input, setV3Input] = useState('');
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCombo, setSprintCombo] = useState(0);
  const [verbFeedback, setVerbFeedback] = useState<{
    correct: boolean;
    verb: IrregularVerbEntry;
  } | null>(null);
  const v2InputRef = useRef<HTMLInputElement | null>(null);

  // ── TAB 2: Casual -> Formal Register Upgrade ──────────────────────────────
  const [regIndex, setRegIndex] = useState(0);
  const [regChoice, setRegChoice] = useState<string | null>(null);
  const [regScore, setRegScore] = useState(0);
  const [regTotal, setRegTotal] = useState(0);

  // ── TAB 3: Word Family & Nominalization ───────────────────────────────────
  const [wfIndex, setWfIndex] = useState(0);
  const [wfMode, setWfMode] = useState<'choice' | 'type'>('choice');
  const [wfTyped, setWfTyped] = useState('');
  const [wfSubmitted, setWfSubmitted] = useState<string | null>(null);
  const [wfScore, setWfScore] = useState(0);
  const [wfTotal, setWfTotal] = useState(0);

  // ── TAB 4: UK <-> US Speed Pair Match ─────────────────────────────────────
  const [ukUsFilter, setUkUsFilter] = useState<'all' | 'spelling' | 'vocabulary'>(
    'all'
  );
  const [roundPairs, setRoundPairs] = useState<UkUsPairItem[]>(() =>
    UK_US_PAIRS.slice(0, 6)
  );
  const [shuffledUsList, setShuffledUsList] = useState<UkUsPairItem[]>(() =>
    UK_US_PAIRS.slice(0, 6)
  );
  const [selectedUkId, setSelectedUkId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPairFlash, setWrongPairFlash] = useState<string | null>(null);
  const [ukUsCombo, setUkUsCombo] = useState(0);

  const buildUkUsRound = useCallback(
    (filter: 'all' | 'spelling' | 'vocabulary') => {
      const pool =
        filter === 'all'
          ? UK_US_PAIRS
          : UK_US_PAIRS.filter((p) => p.kind === filter);
      const picked = shuffleArray(pool).slice(0, 6);
      setRoundPairs(picked);
      setShuffledUsList(shuffleArray(picked));
      setSelectedUkId(null);
      setMatchedIds([]);
      setWrongPairFlash(null);
    },
    []
  );

  useEffect(() => {
    setStats(loadDrillsStats());
    setVerbDeck(shuffleArray(IRREGULAR_VERBS_BANK));
    buildUkUsRound('all');
    return () => {
      stop();
    };
  }, [buildUkUsRound, stop]);

  // 60s countdown for Irregular Verb Sprint
  useEffect(() => {
    if (!sprintActive) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setSprintActive(false);
          setSprintFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sprintActive]);

  const currentVerb = verbDeck[verbIdx % verbDeck.length]!;

  const handleStartSprint = () => {
    setVerbDeck(shuffleArray(IRREGULAR_VERBS_BANK));
    setVerbIdx(0);
    setV2Input('');
    setV3Input('');
    setSprintScore(0);
    setSprintCombo(0);
    setVerbFeedback(null);
    setSecondsLeft(60);
    setSprintFinished(false);
    setSprintActive(true);
    window.setTimeout(() => v2InputRef.current?.focus(), 30);
  };

  const handleSubmitVerb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sprintActive) return;
    const cleanV2 = v2Input.trim().toLowerCase();
    const cleanV3 = v3Input.trim().toLowerCase();
    if (!cleanV2 || !cleanV3) return;

    const validV2 = currentVerb.acceptedV2 ?? [currentVerb.v2];
    const validV3 = currentVerb.acceptedV3 ?? [currentVerb.v3];
    const isCorrect = validV2.includes(cleanV2) && validV3.includes(cleanV3);

    setVerbFeedback({ correct: isCorrect, verb: currentVerb });

    if (speechSupported) {
      speak(`${currentVerb.v1}, ${currentVerb.v2}, ${currentVerb.v3}`, {
        lang: accent,
        rate: 0.96,
      });
    }

    if (isCorrect) {
      const nextCombo = sprintCombo + 1;
      const gained = 100 + Math.min(nextCombo - 1, 5) * 20;
      const nextScore = sprintScore + gained;
      setSprintCombo(nextCombo);
      setSprintScore(nextScore);
      setStats((prev) => {
        const updated = {
          ...prev,
          verbHighScore: Math.max(prev.verbHighScore, nextScore),
        };
        saveDrillsStats(updated);
        return updated;
      });
    } else {
      setSprintCombo(0);
      setStats((prev) => {
        const key = `${currentVerb.v1}–${currentVerb.v2}–${currentVerb.v3}`;
        const updated = {
          ...prev,
          verbMistakes: {
            ...prev.verbMistakes,
            [key]: (prev.verbMistakes[key] ?? 0) + 1,
          },
        };
        saveDrillsStats(updated);
        return updated;
      });
    }

    setVerbIdx((idx) => idx + 1);
    setV2Input('');
    setV3Input('');
    window.setTimeout(() => v2InputRef.current?.focus(), 20);
  };

  const topMissedVerbs = useMemo(() => {
    return Object.entries(stats.verbMistakes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [stats.verbMistakes]);

  // Tab 2: Register Upgrade derived options (deterministic per index)
  const currentRegItem =
    REGISTER_UPGRADE_ITEMS[regIndex % REGISTER_UPGRADE_ITEMS.length]!;
  const regOptions = useMemo(() => {
    const raw = [currentRegItem.bestFormal, ...currentRegItem.distractors];
    const rot = regIndex % 3;
    return [raw[rot]!, raw[(rot + 1) % 3]!, raw[(rot + 2) % 3]!];
  }, [currentRegItem, regIndex]);

  // Tab 3: Word Family current group
  const currentWf = WORD_FAMILIES_BANK[wfIndex % WORD_FAMILIES_BANK.length]!;

  const handleAnswerWf = (ans: string) => {
    if (wfSubmitted !== null) return;
    const clean = ans.trim().toLowerCase();
    if (!clean) return;
    setWfSubmitted(clean);
    setWfTotal((n) => n + 1);
    if (clean === currentWf.blankAnswer.toLowerCase()) {
      setWfScore((s) => s + 1);
    }
    if (speechSupported) {
      speak(
        currentWf.drillSentence.replace('________', currentWf.blankAnswer),
        { lang: accent, rate: 0.94 }
      );
    }
  };

  // Tab 4: UK <-> US Matching handler
  const handleSelectUsCard = (usItem: UkUsPairItem) => {
    if (!selectedUkId || matchedIds.includes(usItem.id)) return;
    if (selectedUkId === usItem.id) {
      const nextMatched = [...matchedIds, usItem.id];
      setMatchedIds(nextMatched);
      setSelectedUkId(null);
      setWrongPairFlash(null);
      setUkUsCombo((c) => c + 1);
      setStats((prev) => {
        const updated = {
          ...prev,
          ukUsClearedCount: prev.ukUsClearedCount + 1,
        };
        saveDrillsStats(updated);
        return updated;
      });
      if (speechSupported) {
        speak(`${usItem.uk.replace(/\s*\(.*\)/, '')}. ${usItem.us}`, {
          lang: accent,
          rate: 0.9,
        });
      }
    } else {
      setUkUsCombo(0);
      setWrongPairFlash(usItem.id);
      window.setTimeout(() => setWrongPairFlash(null), 450);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Hero + Global UK/US Switch */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Zap className="h-3.5 w-3.5" />
                Reflex Drills Studio · 4 Khu Vực Phản Xạ Chuyên Sâu
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                {IRREGULAR_VERBS_BANK.length} V1-V2-V3 · {WORD_FAMILIES_BANK.length} Họ từ · {UK_US_PAIRS.length} cặp UK–US
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Sân Tập Phản Xạ Tiếng Anh của {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Luyện tốc độ chia động từ bất quy tắc 60 giây, nâng cấp văn phong email công sở, thành thạo họ từ / danh từ hóa và ghép cặp chính tả–từ vựng Anh–Anh ↔ Anh–Mỹ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global UK <-> US Accent Switcher */}
            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAccent('en-US')}
                className={`rounded-xl px-3 py-1.5 transition ${
                  accent === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇺🇸 US (en-US)
              </button>
              <button
                type="button"
                onClick={() => setAccent('en-GB')}
                className={`rounded-xl px-3 py-1.5 transition ${
                  accent === 'en-GB'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇬🇧 UK (en-GB)
              </button>
            </div>

            <Link
              href="/mock-exams"
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              Phòng Thi Thử
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Drill Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-4 sm:grid-cols-4 dark:border-white/10">
          {(
            [
              { id: 'irregular', label: '⚡ Sprint V1→V2→V3', sub: '60s · 68 động từ' },
              { id: 'register', label: '✉️ Casual → Formal', sub: '26 mẫu Email & Công sở' },
              { id: 'word-family', label: '🧬 Họ Từ & Tiền Tố', sub: '32 nhóm Word Family' },
              { id: 'uk-us', label: '🌍 Đấu Cặp UK ↔ US', sub: '38 cặp Chính tả & Từ' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                stop();
                setActiveTab(t.id);
              }}
              className={`rounded-2xl border p-3 text-left transition ${
                activeTab === t.id
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 shadow-xs dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100'
                  : 'border-slate-200/80 bg-slate-50/75 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              <p className="text-xs font-extrabold">{t.label}</p>
              <p className="text-[10px] opacity-75">{t.sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* ZONE 1: IRREGULAR VERBS 60-SECOND SPRINT                             */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'irregular' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md lg:col-span-8 dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-sm font-black ${
                    secondsLeft <= 10 && sprintActive
                      ? 'border-rose-400 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {secondsLeft}s
                </span>
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  Điểm: {sprintScore}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Flame className="h-3.5 w-3.5" />
                  Combo: {sprintCombo}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-300">
                <Trophy className="h-4 w-4" />
                Kỷ lục: {stats.verbHighScore}
              </span>
            </div>

            {!sprintActive ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/60 p-8 text-center dark:border-white/10 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-emerald-950/30">
                {sprintFinished ? (
                  <>
                    <p className="text-sm font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Hết giờ 60 giây!
                    </p>
                    <p className="mt-2 font-mono text-4xl font-black text-slate-900 dark:text-white">
                      {sprintScore} điểm
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Kỷ lục cá nhân hiện tại: {stats.verbHighScore} điểm
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-black text-slate-900 dark:text-white">
                      Thử thách 60 giây: V1 → V2 → V3
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300">
                      Gõ nhanh quá khứ đơn (V2) và quá khứ phân từ (V3) của 68 động từ bất quy tắc quan trọng gồm cả cặp bẫy <em>lead/led</em>, <em>lie/lay/lain</em>, <em>rise/rose/risen</em>.
                    </p>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleStartSprint}
                  className="mt-5 inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-7 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5"
                >
                  <Play className="h-4 w-4" />
                  {sprintFinished ? 'Chơi lại Sprint 60s' : 'Bắt đầu Sprint 60s'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitVerb} className="space-y-4">
                <div className="rounded-3xl border border-indigo-200/80 bg-indigo-50/60 p-6 text-center dark:border-indigo-400/30 dark:bg-slate-800/80">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Động từ nguyên mẫu (V1)
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-3">
                    <span className="font-mono text-4xl font-black text-slate-900 dark:text-white">
                      {currentVerb.v1}
                    </span>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() =>
                          speak(currentVerb.v1, { lang: accent, rate: 0.92 })
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-700 dark:border-indigo-400/40 dark:bg-slate-900/80 dark:text-indigo-200"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    ({currentVerb.meaningVi})
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      Quá khứ đơn (V2)
                    </label>
                    <input
                      ref={v2InputRef}
                      type="text"
                      value={v2Input}
                      onChange={(e) => setV2Input(e.target.value)}
                      placeholder="Nhập V2..."
                      autoComplete="off"
                      className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base font-bold text-slate-900 focus:border-emerald-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      Quá khứ phân từ (V3)
                    </label>
                    <input
                      type="text"
                      value={v3Input}
                      onChange={(e) => setV3Input(e.target.value)}
                      placeholder="Nhập V3..."
                      autoComplete="off"
                      className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base font-bold text-slate-900 focus:border-emerald-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!v2Input.trim() || !v3Input.trim()}
                    className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                  >
                    Xác nhận (Enter)
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {verbFeedback && (
              <div
                className={`rounded-2xl border p-3.5 text-xs ${
                  verbFeedback.correct
                    ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-rose-300 bg-rose-50/80 text-rose-900 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
                  <span>
                    {verbFeedback.correct ? '✓ Chính xác!' : '✗ Gõ nhầm!'} Đáp án:{' '}
                    <code className="font-mono">
                      {verbFeedback.verb.v1} – {verbFeedback.verb.v2} –{' '}
                      {verbFeedback.verb.v3}
                    </code>
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(
                          `${verbFeedback.verb.v1}, ${verbFeedback.verb.v2}, ${verbFeedback.verb.v3}`,
                          { lang: accent, rate: 0.9 }
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] dark:bg-slate-900/75"
                    >
                      <Volume2 className="h-3 w-3" />
                      Nghe 3 dạng
                    </button>
                  )}
                </div>
                {verbFeedback.verb.trapNoteVi && (
                  <p className="mt-1 opacity-90">
                    💡 {verbFeedback.verb.trapNoteVi}
                  </p>
                )}
              </div>
            )}
          </section>

          <aside className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                ⚠️ Động từ hay gõ nhầm nhất
              </h2>
              {topMissedVerbs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...stats, verbMistakes: {} };
                    setStats(updated);
                    saveDrillsStats(updated);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-500"
                >
                  <RotateCcw className="h-3 w-3" />
                  Xóa
                </button>
              )}
            </div>

            {topMissedVerbs.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-400">
                Chưa có lỗi sai nào! Chơi 1 lượt Sprint 60s để phát hiện các cặp bất quy tắc bạn hay nhầm lẫn.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {topMissedVerbs.map(([triple, count]) => (
                  <div
                    key={triple}
                    className="flex items-center justify-between rounded-2xl border border-rose-200/80 bg-rose-50/70 px-3 py-2 dark:border-rose-400/35 dark:bg-rose-500/15"
                  >
                    <span className="font-mono text-xs font-extrabold text-rose-900 dark:text-rose-200">
                      {triple}
                    </span>
                    <span className="rounded-full bg-rose-200/80 px-2 py-0.5 text-[10px] font-black text-rose-900 dark:bg-rose-500/30 dark:text-rose-100">
                      Sai {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* ZONE 2: CASUAL -> FORMAL REGISTER & EMAIL UPGRADE                    */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'register' && (
        <section className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Mail className="h-3.5 w-3.5" />
              Câu {(regIndex % REGISTER_UPGRADE_ITEMS.length) + 1}/
              {REGISTER_UPGRADE_ITEMS.length} · {currentRegItem.contextTag}
            </span>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              Đúng: {regScore}/{regTotal}
            </span>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 p-4 dark:border-amber-400/35 dark:bg-amber-500/15">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Câu đời thường (Casual — cần nâng cấp):
            </p>
            <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
              &ldquo;{currentRegItem.casual}&rdquo;
            </p>
          </div>

          <div className="space-y-2.5">
            {regOptions.map((opt) => {
              const isCorrect = opt === currentRegItem.bestFormal;
              const isPicked = regChoice === opt;
              let style =
                'border-slate-200/90 bg-slate-50/80 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50';
              if (regChoice !== null) {
                if (isCorrect) {
                  style =
                    'border-emerald-400 bg-emerald-50/90 dark:border-emerald-400/60 dark:bg-emerald-500/20';
                } else if (isPicked) {
                  style =
                    'border-rose-400 bg-rose-50/90 dark:border-rose-400/60 dark:bg-rose-500/20';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={regChoice !== null}
                  onClick={() => {
                    setRegChoice(opt);
                    setRegTotal((n) => n + 1);
                    if (isCorrect) setRegScore((s) => s + 1);
                    if (speechSupported) {
                      speak(currentRegItem.bestFormal, {
                        lang: accent,
                        rate: 0.94,
                      });
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left text-sm font-bold text-slate-900 transition dark:text-white ${style}`}
                >
                  <span>{opt}</span>
                  {regChoice !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                  )}
                  {regChoice !== null && isPicked && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" />
                  )}
                </button>
              );
            })}
          </div>

          {regChoice !== null && (
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                <Sparkles className="mr-1 inline h-4 w-4 text-amber-500" />
                <strong>Giải thích sắc thái:</strong> {currentRegItem.nuanceVi}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speak(currentRegItem.bestFormal, {
                        lang: accent,
                        rate: 0.92,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe bản chuẩn ({accent})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRegChoice(null);
                    setRegIndex((i) => (i + 1) % REGISTER_UPGRADE_ITEMS.length);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  Câu tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* ZONE 3: WORD FAMILY & NOMINALIZATION                                 */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'word-family' && (
        <section className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
              Họ từ {(wfIndex % WORD_FAMILIES_BANK.length) + 1}/
              {WORD_FAMILIES_BANK.length} · Gốc: {currentWf.root} (
              {currentWf.meaningVi})
            </span>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setWfMode('choice')}
                  className={`rounded-lg px-2.5 py-1 ${
                    wfMode === 'choice'
                      ? 'bg-white text-purple-700 dark:bg-purple-500/25 dark:text-purple-200'
                      : 'text-slate-500'
                  }`}
                >
                  Chọn nhanh
                </button>
                <button
                  type="button"
                  onClick={() => setWfMode('type')}
                  className={`rounded-lg px-2.5 py-1 ${
                    wfMode === 'type'
                      ? 'bg-white text-purple-700 dark:bg-purple-500/25 dark:text-purple-200'
                      : 'text-slate-500'
                  }`}
                >
                  Tự gõ
                </button>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                {wfScore}/{wfTotal}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-5 text-center dark:border-indigo-400/30 dark:bg-slate-800/80">
            <p className="text-base font-extrabold leading-relaxed text-slate-900 sm:text-lg dark:text-white">
              {currentWf.drillSentence}
            </p>
          </div>

          {wfMode === 'choice' ? (
            <div className="grid grid-cols-2 gap-3">
              {currentWf.choices.map((opt) => {
                const isCorrect =
                  opt.toLowerCase() === currentWf.blankAnswer.toLowerCase();
                const isPicked = wfSubmitted === opt.toLowerCase();
                let style =
                  'border-slate-200 bg-slate-50 text-slate-900 hover:border-purple-400 hover:bg-purple-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-white';
                if (wfSubmitted !== null) {
                  if (isCorrect) {
                    style =
                      'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-100';
                  } else if (isPicked) {
                    style =
                      'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/25 dark:text-rose-100';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={wfSubmitted !== null}
                    onClick={() => handleAnswerWf(opt)}
                    className={`rounded-2xl border-2 px-4 py-3.5 text-sm font-extrabold transition ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnswerWf(wfTyped);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={wfTyped}
                disabled={wfSubmitted !== null}
                onChange={(e) => setWfTyped(e.target.value)}
                placeholder={`Gõ dạng đúng của "${currentWf.root}"...`}
                className="flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base font-bold text-slate-900 focus:border-purple-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
              />
              <button
                type="submit"
                disabled={wfSubmitted !== null || !wfTyped.trim()}
                className="rounded-2xl border-b-4 border-purple-700 bg-purple-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-purple-700 disabled:opacity-50"
              >
                Kiểm tra
              </button>
            </form>
          )}

          {wfSubmitted !== null && (
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-800/75">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-sm font-extrabold ${
                    wfSubmitted === currentWf.blankAnswer.toLowerCase()
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {wfSubmitted === currentWf.blankAnswer.toLowerCase()
                    ? '✓ Chính xác!'
                    : `✗ Đáp án chuẩn: ${currentWf.blankAnswer}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWfSubmitted(null);
                    setWfTyped('');
                    setWfIndex((i) => (i + 1) % WORD_FAMILIES_BANK.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                >
                  Họ từ tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200">
                💡 {currentWf.explanationVi}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {currentWf.forms.map((f) => (
                  <span
                    key={f.word}
                    className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
                  >
                    {f.word} ({f.pos})
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* ZONE 4: UK <-> US SPELLING & VOCABULARY SPEED PAIR MATCH             */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'uk-us' && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất cả (${UK_US_PAIRS.length})` },
                  { id: 'spelling', label: 'Chính tả (-our/-or)' },
                  { id: 'vocabulary', label: 'Từ vựng (flat/apartment)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setUkUsFilter(f.id);
                    buildUkUsRound(f.id);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                    ukUsFilter === f.id
                      ? 'border-sky-400 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                <Flame className="h-3.5 w-3.5" />
                Combo: {ukUsCombo}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Globe2 className="h-3.5 w-3.5" />
                Tổng cặp đã ghép: {stats.ukUsClearedCount}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chọn 1 thẻ <strong>🇬🇧 Anh–Anh (UK)</strong> ở cột trái rồi bấm vào từ tương đương <strong>🇺🇸 Anh–Mỹ (US)</strong> ở cột phải!
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* UK Column */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                🇬🇧 Anh–Anh (British English)
              </p>
              {roundPairs.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isSelected = selectedUkId === item.id;
                return (
                  <button
                    key={`uk-${item.id}`}
                    type="button"
                    disabled={isMatched}
                    onClick={() => setSelectedUkId(item.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition ${
                      isMatched
                        ? 'border-emerald-300 bg-emerald-50/70 text-emerald-700 opacity-60 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : isSelected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950 shadow-sm dark:border-indigo-400 dark:bg-indigo-500/25 dark:text-white'
                          : 'border-slate-200 bg-slate-50/80 text-slate-900 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-white'
                    }`}
                  >
                    <span className="text-sm font-black">{item.uk}</span>
                    {isMatched ? (
                      <span className="text-[11px] font-bold">
                        ✓ {item.meaningVi}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-900/75 dark:text-slate-300">
                        {item.kind === 'spelling' ? 'Chính tả' : 'Từ vựng'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* US Column */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                🇺🇸 Anh–Mỹ (American English)
              </p>
              {shuffledUsList.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isWrong = wrongPairFlash === item.id;
                return (
                  <button
                    key={`us-${item.id}`}
                    type="button"
                    disabled={isMatched || !selectedUkId}
                    onClick={() => handleSelectUsCard(item)}
                    className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition ${
                      isMatched
                        ? 'border-emerald-300 bg-emerald-50/70 text-emerald-700 opacity-60 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : isWrong
                          ? 'border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100'
                          : 'border-slate-200 bg-slate-50/80 text-slate-900 hover:border-sky-400 disabled:cursor-default dark:border-white/10 dark:bg-slate-800/75 dark:text-white'
                    }`}
                  >
                    <span className="text-sm font-black">{item.us}</span>
                    {isMatched && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {matchedIds.length === roundPairs.length && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/85 p-4 dark:border-emerald-400/40 dark:bg-emerald-500/15">
              <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                🎉 Hoàn hảo! Bạn đã ghép sạch 6 cặp UK ↔ US!
              </p>
              <button
                type="button"
                onClick={() => buildUkUsRound(ukUsFilter)}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                Ván 6 cặp mới
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

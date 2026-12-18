'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Ear,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  Waves,
  XCircle,
  Zap,
} from 'lucide-react';
import { FinalConsonantRadar } from '@/components/speaking/FinalConsonantRadar';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  A_AN_SOUND_ITEMS,
  IPA_44_PHONEMES,
  IpaPhonemeGroup,
  IpaPhonemeItem,
  MINIMAL_PAIRS_BANK,
  MinimalPairItem,
  SILENT_LETTER_ITEMS,
} from '@/shared/constants/ipa-phonemes';

type LabTab = 'chart' | 'minimal-pairs' | 'traps' | 'radar';
type TrapSubMode = 'silent' | 'a-an';
type ChartFilter = 'all' | IpaPhonemeGroup | 'traps';

const MP_MISTAKES_STORAGE_KEY = 'linguacore_ipa_minimal_pair_mistakes_v1';

interface MinimalPairRound {
  pair: MinimalPairItem;
  targetSide: 'A' | 'B';
}

function loadPairMistakes(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MP_MISTAKES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePairMistakes(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MP_MISTAKES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function pickRandomMinimalPairRound(excludeId?: string): MinimalPairRound {
  const pool = MINIMAL_PAIRS_BANK.filter((p) => p.id !== excludeId);
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? MINIMAL_PAIRS_BANK[0];
  const targetSide: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
  return { pair: chosen, targetSide };
}

export function IpaSoundLabClient({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const [activeTab, setActiveTab] = useState<LabTab>('chart');
  const { accent, setAccent } = useAccentPreference();

  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.88,
  });

  // Tab 1: 44 IPA Chart
  const [chartFilter, setChartFilter] = useState<ChartFilter>('all');
  const [selectedPhoneme, setSelectedPhoneme] = useState<IpaPhonemeItem>(
    IPA_44_PHONEMES.find((p) => p.id === 'c-th') ?? IPA_44_PHONEMES[0]
  );

  // Tab 2: Minimal Pairs Trainer
  const [mpRound, setMpRound] = useState<MinimalPairRound>(() => ({
    pair: MINIMAL_PAIRS_BANK[0],
    targetSide: 'A',
  }));
  const [mpChoice, setMpChoice] = useState<'A' | 'B' | null>(null);
  const [mpScore, setMpScore] = useState(0);
  const [mpTotal, setMpTotal] = useState(0);
  const [mpCombo, setMpCombo] = useState(0);
  const [mpBestCombo, setMpBestCombo] = useState(0);
  const [pairMistakes, setPairMistakes] = useState<Record<string, number>>({});

  // Tab 3: Silent Letters & a/an Speed Drill
  const [trapSubMode, setTrapSubMode] = useState<TrapSubMode>('silent');

  // Silent Letters state
  const [silentIndex, setSilentIndex] = useState(0);
  const [tappedLetterIdx, setTappedLetterIdx] = useState<number | null>(null);
  const [silentScore, setSilentScore] = useState(0);
  const [silentTotal, setSilentTotal] = useState(0);

  // a/an Drill state
  const [articleIndex, setArticleIndex] = useState(0);
  const [articleChoice, setArticleChoice] = useState<'a' | 'an' | null>(null);
  const [articleScore, setArticleScore] = useState(0);
  const [articleTotal, setArticleTotal] = useState(0);
  const [articleCombo, setArticleCombo] = useState(0);

  useEffect(() => {
    setPairMistakes(loadPairMistakes());
    setMpRound(pickRandomMinimalPairRound());
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (
        tabParam === 'radar' ||
        tabParam === 'minimal-pairs' ||
        tabParam === 'traps' ||
        tabParam === 'chart'
      ) {
        setActiveTab(tabParam);
      }
    }
    return () => {
      stop();
    };
  }, [stop]);

  // Never pass raw IPA symbols to speechSynthesis — speak real English anchor words!
  const speakAnchorWords = useCallback(
    (phoneme: IpaPhonemeItem, langOverride?: 'en-GB' | 'en-US') => {
      if (!speechSupported) return;
      const targetLang = langOverride ?? accent;
      speak(phoneme.sampleWords.join(', '), {
        lang: targetLang,
        rate: 0.82,
      });
    },
    [accent, speak, speechSupported]
  );

  const handleSelectPhoneme = (phoneme: IpaPhonemeItem) => {
    setSelectedPhoneme(phoneme);
    speakAnchorWords(phoneme);
  };

  const filteredPhonemes = useMemo(() => {
    if (chartFilter === 'all') return IPA_44_PHONEMES;
    if (chartFilter === 'traps') {
      return IPA_44_PHONEMES.filter((p) => p.vietnameseTrap);
    }
    return IPA_44_PHONEMES.filter((p) => p.group === chartFilter);
  }, [chartFilter]);

  // Minimal Pairs actions
  const currentTargetWord =
    mpRound.targetSide === 'A' ? mpRound.pair.wordA : mpRound.pair.wordB;

  const handlePlayMinimalPair = useCallback(
    (langOverride?: 'en-GB' | 'en-US') => {
      if (!speechSupported) return;
      speak(currentTargetWord, { lang: langOverride ?? accent, rate: 0.85 });
    },
    [accent, currentTargetWord, speak, speechSupported]
  );

  const handleAnswerMinimalPair = (picked: 'A' | 'B') => {
    if (mpChoice !== null) return;
    setMpChoice(picked);
    setMpTotal((n) => n + 1);

    if (picked === mpRound.targetSide) {
      setMpScore((s) => s + 1);
      setMpCombo((c) => {
        const next = c + 1;
        setMpBestCombo((best) => Math.max(best, next));
        return next;
      });
    } else {
      setMpCombo(0);
      setPairMistakes((prev) => {
        const key = mpRound.pair.pairLabel;
        const next = { ...prev, [key]: (prev[key] ?? 0) + 1 };
        savePairMistakes(next);
        return next;
      });
    }
  };

  const handleNextMinimalPair = () => {
    const nextRound = pickRandomMinimalPairRound(mpRound.pair.id);
    setMpRound(nextRound);
    setMpChoice(null);
    if (speechSupported) {
      const nextWord =
        nextRound.targetSide === 'A'
          ? nextRound.pair.wordA
          : nextRound.pair.wordB;
      speak(nextWord, { lang: accent, rate: 0.85 });
    }
  };

  const topConfusedPairs = useMemo(() => {
    return Object.entries(pairMistakes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [pairMistakes]);

  // Silent Letters actions
  const currentSilentItem =
    SILENT_LETTER_ITEMS[silentIndex % SILENT_LETTER_ITEMS.length]!;

  const handleTapLetter = (letterIndex: number) => {
    if (tappedLetterIdx !== null) return;
    setTappedLetterIdx(letterIndex);
    setSilentTotal((n) => n + 1);
    if (currentSilentItem.silentIndices.includes(letterIndex)) {
      setSilentScore((s) => s + 1);
    }
    if (speechSupported) {
      speak(currentSilentItem.word, { lang: accent, rate: 0.85 });
    }
  };

  const handleNextSilentWord = () => {
    setTappedLetterIdx(null);
    setSilentIndex((prev) => (prev + 1) % SILENT_LETTER_ITEMS.length);
  };

  // a / an Speed Drill actions
  const currentArticleItem =
    A_AN_SOUND_ITEMS[articleIndex % A_AN_SOUND_ITEMS.length]!;

  const handleAnswerArticle = useCallback(
    (choice: 'a' | 'an') => {
      if (articleChoice !== null) return;
      setArticleChoice(choice);
      setArticleTotal((n) => n + 1);
      if (choice === currentArticleItem.correctArticle) {
        setArticleScore((s) => s + 1);
        setArticleCombo((c) => c + 1);
      } else {
        setArticleCombo(0);
      }
      if (speechSupported) {
        speak(`${currentArticleItem.correctArticle} ${currentArticleItem.phrase}`, {
          lang: accent,
          rate: 0.9,
        });
      }
    },
    [accent, articleChoice, currentArticleItem, speak, speechSupported]
  );

  const handleNextArticle = () => {
    setArticleChoice(null);
    setArticleIndex((prev) => (prev + 1) % A_AN_SOUND_ITEMS.length);
  };

  return (
    <div className="space-y-6">
      {/* Header Hero */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-[11px] font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                <Ear className="h-3.5 w-3.5" />
                IPA Sound Lab · 44 Âm Chuẩn Quốc Tế
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                {MINIMAL_PAIRS_BANK.length} Cặp Minimal Pairs · {SILENT_LETTER_ITEMS.length} Bẫy Chữ Câm
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Phòng Thí Nghiệm Phát Âm IPA cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Chạm từng âm IPA để nghe 3 từ neo thật kèm hướng dẫn đặt lưỡi–môi bằng tiếng Việt, luyện tai phân biệt cặp âm dễ nhầm và tránh bẫy chữ câm &amp; mạo từ <code className="font-mono font-bold">a / an</code>.
            </p>
          </div>

          {/* UK / US Accent Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAccent('en-GB')}
                className={`rounded-xl px-3 py-1.5 transition ${
                  accent === 'en-GB'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇬🇧 Anh–Anh (UK)
              </button>
              <button
                type="button"
                onClick={() => setAccent('en-US')}
                className={`rounded-xl px-3 py-1.5 transition ${
                  accent === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇺🇸 Anh–Mỹ (US)
              </button>
            </div>

            <Link
              href="/connected-speech"
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
            >
              <Waves className="h-3.5 w-3.5" />
              Nối âm Morph
            </Link>

            <Link
              href="/speaking"
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
            >
              Luyện nói
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Main Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
          {(
            [
              { id: 'chart', label: '🔤 Bảng 44 Âm IPA', sub: 'Nguyên âm & Phụ âm' },
              { id: 'minimal-pairs', label: '🎧 Luyện Tai Minimal Pairs', sub: `${MINIMAL_PAIRS_BANK.length} cặp dễ nhầm` },
              { id: 'traps', label: '⚡ Bẫy Chữ Câm & a / an', sub: `${SILENT_LETTER_ITEMS.length + A_AN_SOUND_ITEMS.length} bài tập` },
              { id: 'radar', label: '📡 Radar Âm Cuối FFT', sub: 'Phổ 0–10 kHz · 28 từ' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stop();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-left transition ${
                  active
                    ? 'border-purple-400 bg-purple-50 text-purple-900 shadow-xs dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-100'
                    : 'border-slate-200/80 bg-slate-50/75 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold">{tab.label}</p>
                  <p className="text-[10px] opacity-75">{tab.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: INTERACTIVE 44 IPA PHONEME CHART                              */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'chart' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Filter + 44 Tiles Grid */}
          <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả (44)' },
                  { id: 'monophthong', label: 'Nguyên âm đơn (12)' },
                  { id: 'diphthong', label: 'Nguyên âm đôi (8)' },
                  { id: 'consonant', label: 'Phụ âm (24)' },
                  { id: 'traps', label: '⚠️ Người Việt hay nhầm' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setChartFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    chartFilter === f.id
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {filteredPhonemes.map((ph) => {
                const isSelected = selectedPhoneme.id === ph.id;
                return (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => handleSelectPhoneme(ph)}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50 text-purple-950 shadow-sm ring-2 ring-purple-300/60 dark:border-purple-400/70 dark:bg-purple-500/25 dark:text-white dark:ring-purple-400/30'
                        : 'border-slate-200/80 bg-slate-50/80 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-indigo-400/40'
                    }`}
                  >
                    {ph.vietnameseTrap && (
                      <span
                        title="Người Việt hay nhầm"
                        className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500"
                      />
                    )}
                    <span className="font-mono text-lg font-black leading-tight">
                      {ph.symbol}
                    </span>
                    <span className="mt-0.5 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {ph.anchorWord}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Articulation Guide & Anchor Audio Inspector */}
          <aside className="lg:col-span-5">
            <div className="sticky top-20 space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                    {selectedPhoneme.group === 'monophthong'
                      ? 'Nguyên âm đơn'
                      : selectedPhoneme.group === 'diphthong'
                        ? 'Nguyên âm đôi'
                        : 'Phụ âm'}
                  </span>
                  <h2 className="mt-1 font-mono text-4xl font-black text-slate-900 dark:text-white">
                    {selectedPhoneme.symbol}
                  </h2>
                </div>

                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speakAnchorWords(selectedPhoneme)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-purple-700 bg-purple-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-purple-700 active:translate-y-0.5"
                  >
                    <Volume2 className="h-4 w-4" />
                    Nghe 3 từ neo
                  </button>
                )}
              </div>

              {/* 3 Real Anchor Words */}
              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  3 Từ neo mẫu (Bấm từng từ để nghe giọng {accent})
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {selectedPhoneme.sampleWords.map((word) => (
                    <button
                      key={word}
                      type="button"
                      onClick={() => speak(word, { lang: accent, rate: 0.82 })}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200/90 bg-indigo-50/70 px-2.5 py-2 text-xs font-extrabold text-indigo-900 transition hover:bg-indigo-100 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25"
                    >
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{word}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sample Sentence */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Câu luyện âm thực tế
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(selectedPhoneme.sampleSentence, {
                          lang: accent,
                          rate: 0.88,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 shadow-xs dark:bg-slate-900/80 dark:text-indigo-300"
                    >
                      <Volume2 className="h-3 w-3" />
                      Nghe câu
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  &ldquo;{selectedPhoneme.sampleSentence}&rdquo;
                </p>
              </div>

              {/* Mouth / Tongue / Lip Articulation Guide */}
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-400/30 dark:bg-emerald-500/15">
                <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                  👄 Cách đặt lưỡi, môi &amp; bật hơi:
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-950/90 dark:text-emerald-100">
                  {selectedPhoneme.articulationVi}
                </p>
              </div>

              {/* Vietnamese Trap Warning */}
              {selectedPhoneme.vietnameseTrap &&
                selectedPhoneme.vietnameseTrapNote && (
                  <div className="rounded-2xl border border-amber-300/90 bg-amber-50/85 p-4 dark:border-amber-400/40 dark:bg-amber-500/15">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Cảnh báo: Người Việt hay nhầm!
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100">
                      {selectedPhoneme.vietnameseTrapNote}
                    </p>
                  </div>
                )}
            </div>
          </aside>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: MINIMAL PAIRS EAR TRAINER                                     */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'minimal-pairs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md lg:col-span-8 dark:border-white/10 dark:bg-slate-900/80">
            {/* Live Score & Combo Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-extrabold text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                Cặp âm đang luyện: {mpRound.pair.pairLabel}
              </span>

              <div className="flex items-center gap-2 text-xs font-extrabold">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  Đúng: {mpScore}/{mpTotal}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Flame className="h-3.5 w-3.5" />
                  Combo: {mpCombo} (Max {mpBestCombo})
                </span>
              </div>
            </div>

            {/* Audio Prompt Box */}
            <div className="flex flex-col items-center justify-center rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/60 p-6 text-center dark:border-white/10 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-purple-950/35">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Bấm nút nghe bên dưới và chọn đúng từ bạn vừa nghe thấy ({accent})
              </p>

              <button
                type="button"
                onClick={() => handlePlayMinimalPair()}
                className="mt-4 inline-flex items-center gap-2.5 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-7 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 active:translate-y-0.5"
              >
                <Volume2 className="h-5 w-5" />
                Phát âm từ cần đoán
              </button>
            </div>

            {/* Two Choice Buttons */}
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  {
                    side: 'A' as const,
                    word: mpRound.pair.wordA,
                    ipa: mpRound.pair.ipaA,
                    meaning: mpRound.pair.meaningA,
                  },
                  {
                    side: 'B' as const,
                    word: mpRound.pair.wordB,
                    ipa: mpRound.pair.ipaB,
                    meaning: mpRound.pair.meaningB,
                  },
                ]
              ).map((opt) => {
                const isCorrectTarget = mpRound.targetSide === opt.side;
                const isPicked = mpChoice === opt.side;
                let style =
                  'border-slate-200/90 bg-slate-50/80 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50';
                if (mpChoice !== null) {
                  if (isCorrectTarget) {
                    style =
                      'border-emerald-400 bg-emerald-50/90 dark:border-emerald-400/60 dark:bg-emerald-500/20';
                  } else if (isPicked) {
                    style =
                      'border-rose-400 bg-rose-50/90 dark:border-rose-400/60 dark:bg-rose-500/20';
                  }
                }

                return (
                  <button
                    key={opt.side}
                    type="button"
                    disabled={mpChoice !== null}
                    onClick={() => handleAnswerMinimalPair(opt.side)}
                    className={`flex flex-col items-center justify-center rounded-3xl border p-6 text-center transition ${style}`}
                  >
                    <span className="text-2xl font-black text-slate-900 dark:text-white">
                      {opt.word}
                    </span>
                    <span className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {opt.meaning}
                    </span>
                    {mpChoice !== null && (
                      <span className="mt-2 font-mono text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                        {opt.ipa}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Side-by-side comparison */}
            {mpChoice !== null && (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                      mpChoice === mpRound.targetSide
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {mpChoice === mpRound.targetSide ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Chính xác! Đáp án là &ldquo;{currentTargetWord}&rdquo;.
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        Suýt trúng! Máy vừa đọc &ldquo;{currentTargetWord}&rdquo;.
                      </>
                    )}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speak(`${mpRound.pair.wordA}. ${mpRound.pair.wordB}`, {
                          lang: accent,
                          rate: 0.78,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-400/40 dark:bg-slate-900/80 dark:text-indigo-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe so sánh cả 2 từ
                    </button>

                    <button
                      type="button"
                      onClick={handleNextMinimalPair}
                      className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                    >
                      Cặp tiếp theo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  💡 <strong>Mẹo phân biệt:</strong> {mpRound.pair.tipVi}
                </p>
              </div>
            )}
          </section>

          {/* Right: Most Confused Phoneme Pairs Stats */}
          <aside className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                📊 Cặp âm nghe nhầm nhiều nhất
              </h2>
              {topConfusedPairs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPairMistakes({});
                    savePairMistakes({});
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-500"
                >
                  <RotateCcw className="h-3 w-3" />
                  Đặt lại
                </button>
              )}
            </div>

            {topConfusedPairs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-400">
                Chưa ghi nhận cặp âm nào nghe nhầm! Hãy nghe và chọn nhiều cặp để hệ thống tự thống kê điểm yếu thính giác của bạn.
              </div>
            ) : (
              <div className="space-y-2.5">
                {topConfusedPairs.map(([label, count]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-400/30 dark:bg-amber-500/15"
                  >
                    <span className="font-mono text-xs font-extrabold text-amber-900 dark:text-amber-200">
                      {label}
                    </span>
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-black text-amber-900 dark:bg-amber-500/30 dark:text-amber-100">
                      Nhầm {count} lần
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* TAB 3: SILENT LETTERS TAPPER & A/AN SPEED DRILL                      */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'traps' && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          {/* Sub-mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setTrapSubMode('silent')}
                className={`rounded-xl px-4 py-2 transition ${
                  trapSubMode === 'silent'
                    ? 'bg-white text-purple-700 shadow-xs dark:border dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🤫 Chạm tìm Chữ Câm ({SILENT_LETTER_ITEMS.length} từ)
              </button>
              <button
                type="button"
                onClick={() => setTrapSubMode('a-an')}
                className={`rounded-xl px-4 py-2 transition ${
                  trapSubMode === 'a-an'
                    ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                ⚡ Phản xạ a / an theo Âm ({A_AN_SOUND_ITEMS.length} cụm)
              </button>
            </div>

            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              {trapSubMode === 'silent'
                ? `Điểm chữ câm: ${silentScore}/${silentTotal}`
                : `Điểm a/an: ${articleScore}/${articleTotal} · Combo ${articleCombo}`}
            </span>
          </div>

          {trapSubMode === 'silent' ? (
            <div className="mx-auto max-w-2xl space-y-5 py-2 text-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  Từ {(silentIndex % SILENT_LETTER_ITEMS.length) + 1} /{' '}
                  {SILENT_LETTER_ITEMS.length} · Chạm vào chữ cái KHÔNG được phát âm!
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Nghĩa tiếng Việt: <strong>{currentSilentItem.meaningVi}</strong>
                </p>
              </div>

              {/* Tappable Letter Tiles */}
              <div className="flex flex-wrap items-center justify-center gap-2 py-3">
                {currentSilentItem.word.split('').map((letter, idx) => {
                  const isSilent = currentSilentItem.silentIndices.includes(idx);
                  const isTapped = tappedLetterIdx === idx;
                  let tileStyle =
                    'border-slate-300 bg-slate-50 text-slate-900 hover:-translate-y-1 hover:border-purple-400 hover:bg-purple-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-white dark:hover:border-purple-400/60';

                  if (tappedLetterIdx !== null) {
                    if (isSilent) {
                      tileStyle =
                        'border-emerald-400 bg-emerald-100 text-emerald-900 line-through decoration-2 dark:border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-200';
                    } else if (isTapped) {
                      tileStyle =
                        'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/25 dark:text-rose-200';
                    } else {
                      tileStyle =
                        'border-slate-200/70 bg-slate-50/60 text-slate-400 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={`${currentSilentItem.id}-${idx}`}
                      type="button"
                      disabled={tappedLetterIdx !== null}
                      onClick={() => handleTapLetter(idx)}
                      className={`flex h-14 w-12 items-center justify-center rounded-2xl border-2 font-mono text-2xl font-black transition sm:h-16 sm:w-14 ${tileStyle}`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    speak(currentSilentItem.word, { lang: accent, rate: 0.84 })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                >
                  <Volume2 className="h-4 w-4" />
                  Nghe phát âm thực tế ({accent})
                </button>
              </div>

              {tappedLetterIdx !== null && (
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-left dark:border-white/10 dark:bg-slate-800/75">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                        currentSilentItem.silentIndices.includes(tappedLetterIdx)
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {currentSilentItem.silentIndices.includes(tappedLetterIdx) ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Chuẩn xác! Phiên âm thật: {currentSilentItem.ipa}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          Chưa đúng! Chữ câm là{' '}
                          {currentSilentItem.silentIndices
                            .map((i) => `"${currentSilentItem.word[i]}"`)
                            .join(', ')}{' '}
                          ({currentSilentItem.ipa})
                        </>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={handleNextSilentWord}
                      className="inline-flex items-center gap-1 rounded-xl border-b-2 border-purple-700 bg-purple-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-purple-700"
                    >
                      Từ tiếp theo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    💡 {currentSilentItem.ruleTipVi}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5 py-2 text-center">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Zap className="h-3.5 w-3.5" />
                  Cụm {(articleIndex % A_AN_SOUND_ITEMS.length) + 1} /{' '}
                  {A_AN_SOUND_ITEMS.length} · Chọn a hoặc an dựa theo ÂM ĐẦU!
                </p>
                <p className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl dark:text-white">
                  <span className="mr-2 inline-block min-w-[3.5rem] rounded-xl border-2 border-dashed border-emerald-400 bg-emerald-50/70 px-3 py-1 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                    {articleChoice ? currentArticleItem.correctArticle : '___'}
                  </span>
                  {currentArticleItem.phrase}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  ({currentArticleItem.meaningVi})
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {(['a', 'an'] as const).map((art) => {
                  const isCorrect = currentArticleItem.correctArticle === art;
                  const isPicked = articleChoice === art;
                  let btnStyle =
                    'border-slate-200 bg-slate-50 text-slate-900 hover:border-emerald-400 hover:bg-emerald-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-white dark:hover:border-emerald-400/50';
                  if (articleChoice !== null) {
                    if (isCorrect) {
                      btnStyle =
                        'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-100';
                    } else if (isPicked) {
                      btnStyle =
                        'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/25 dark:text-rose-100';
                    }
                  }
                  return (
                    <button
                      key={art}
                      type="button"
                      disabled={articleChoice !== null}
                      onClick={() => handleAnswerArticle(art)}
                      className={`rounded-3xl border-2 py-5 text-2xl font-black transition ${btnStyle}`}
                    >
                      {art}
                    </button>
                  );
                })}
              </div>

              {articleChoice !== null && (
                <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-left dark:border-white/10 dark:bg-slate-800/75">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                        articleChoice === currentArticleItem.correctArticle
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {articleChoice === currentArticleItem.correctArticle ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      {currentArticleItem.correctArticle}{' '}
                      {currentArticleItem.phrase}{' '}
                      <span className="font-mono text-xs text-indigo-600 dark:text-indigo-300">
                        ({currentArticleItem.ipaStart})
                      </span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speak(
                            `${currentArticleItem.correctArticle} ${currentArticleItem.phrase}`,
                            { lang: accent, rate: 0.9 }
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe lại
                      </button>

                      <button
                        type="button"
                        onClick={handleNextArticle}
                        className="inline-flex items-center gap-1 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                      >
                        Câu tiếp
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                    {currentArticleItem.explanationVi}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* TAB 4: FFT BURST RADAR (ENDING CONSONANTS DSP)                       */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {activeTab === 'radar' && <FinalConsonantRadar />}
    </div>
  );
}

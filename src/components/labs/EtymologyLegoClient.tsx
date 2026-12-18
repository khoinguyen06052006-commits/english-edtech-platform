'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Blocks,
  BookOpen,
  CheckCircle2,
  Flame,
  Lightbulb,
  RotateCcw,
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
  ETYMOLOGY_BRICKS,
  ETYMOLOGY_COMBOS,
  EtymologyCombo,
  UNSEEN_WORD_QUIZ,
  UnseenWordQuizItem,
  WORD_HISTORY_STORIES,
} from '@/shared/constants/etymology-roots';

type RootsTab = 'lego' | 'quiz' | 'history';

const DISCOVERED_PREFIX = 'linguacore_etymology_discovered_v1_';
const ROOTS_BEST_PREFIX = 'linguacore_etymology_quiz_best_v1_';

function shuffleTenQuizItems(): UnseenWordQuizItem[] {
  const copy = [...UNSEEN_WORD_QUIZ];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, 10);
}

export function EtymologyLegoClient({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.9,
  });

  const [tab, setTab] = useState<RootsTab>('lego');

  // Tab 1: LEGO Workbench slots
  const [prefixId, setPrefixId] = useState<string | null>('pre-');
  const [rootId, setRootId] = useState<string>('dict');
  const [suffixId, setSuffixId] = useState<string | null>('-tion');
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);

  // Tab 2: 10-Question Unseen Academic Word Quiz
  const [quizItems, setQuizItems] = useState<UnseenWordQuizItem[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [showRootClue, setShowRootClue] = useState(true);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const prefixes = useMemo(
    () => ETYMOLOGY_BRICKS.filter((b) => b.slot === 'prefix'),
    []
  );
  const roots = useMemo(
    () => ETYMOLOGY_BRICKS.filter((b) => b.slot === 'root'),
    []
  );
  const suffixes = useMemo(
    () => ETYMOLOGY_BRICKS.filter((b) => b.slot === 'suffix'),
    []
  );

  const brickById = useMemo(
    () => new Map(ETYMOLOGY_BRICKS.map((b) => [b.id, b])),
    []
  );

  useEffect(() => {
    try {
      const rawDisc = window.localStorage.getItem(`${DISCOVERED_PREFIX}${userId}`);
      if (rawDisc) {
        const parsed = JSON.parse(rawDisc) as unknown;
        if (Array.isArray(parsed)) {
          setDiscoveredIds(parsed.filter((x): x is string => typeof x === 'string'));
        }
      }
      const rawBest = window.localStorage.getItem(`${ROOTS_BEST_PREFIX}${userId}`);
      if (rawBest) {
        const val = Number.parseInt(rawBest, 10);
        if (Number.isFinite(val) && val > 0) setHighScore(val);
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      stop();
    };
  }, [stop, userId]);

  // Exact combo match check
  const matchedCombo: EtymologyCombo | null = useMemo(() => {
    return (
      ETYMOLOGY_COMBOS.find(
        (c) =>
          c.prefixId === prefixId &&
          c.rootId === rootId &&
          c.suffixId === suffixId
      ) ?? null
    );
  }, [prefixId, rootId, suffixId]);

  // Smart nearby suggestions when current bricks don't form a known word yet
  const nearbySuggestions = useMemo(() => {
    if (matchedCombo) return [];
    const byRoot = ETYMOLOGY_COMBOS.filter((c) => c.rootId === rootId);
    if (byRoot.length > 0) return byRoot.slice(0, 4);
    if (prefixId) {
      return ETYMOLOGY_COMBOS.filter((c) => c.prefixId === prefixId).slice(0, 4);
    }
    return ETYMOLOGY_COMBOS.slice(0, 4);
  }, [matchedCombo, prefixId, rootId]);

  // Record discovery + auto-speak when user snaps a valid new word!
  useEffect(() => {
    if (!matchedCombo) return;
    setDiscoveredIds((prev) => {
      if (prev.includes(matchedCombo.id)) return prev;
      const next = [...prev, matchedCombo.id];
      try {
        window.localStorage.setItem(
          `${DISCOVERED_PREFIX}${userId}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
      return next;
    });
  }, [matchedCombo, userId]);

  const applyComboPreset = (comboItem: EtymologyCombo) => {
    setPrefixId(comboItem.prefixId);
    setRootId(comboItem.rootId);
    setSuffixId(comboItem.suffixId);
    if (speechSupported) {
      speak(comboItem.word, { lang: accent, rate: 0.88 });
    }
  };

  // Start Tab 2 Quiz
  const startQuiz = () => {
    stop();
    setQuizItems(shuffleTenQuizItems());
    setQIdx(0);
    setPickedOpt(null);
    setShowRootClue(true);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setQuizDone(false);
    setTab('quiz');
  };

  const currentQuizItem = quizItems[qIdx] ?? null;

  const handleAnswerQuiz = (optIdx: number) => {
    if (!currentQuizItem || pickedOpt !== null) return;
    setPickedOpt(optIdx);
    const isCorrect = optIdx === currentQuizItem.correctIndex;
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

    if (qIdx + 1 >= quizItems.length) {
      if (nextScore > highScore) {
        setHighScore(nextScore);
        try {
          window.localStorage.setItem(
            `${ROOTS_BEST_PREFIX}${userId}`,
            String(nextScore)
          );
        } catch {
          // Ignore
        }
      }
      const acc = Math.round((nextCorrect / Math.max(1, quizItems.length)) * 100);
      void recordTargetRangeSessionAction({
        correctCount: nextCorrect,
        totalCount: quizItems.length,
        accuracyPercent: acc,
        totalScore: nextScore,
      });
    }
  };

  const handleNextQuiz = () => {
    stop();
    if (qIdx + 1 >= quizItems.length) {
      setQuizDone(true);
    } else {
      setQIdx((i) => i + 1);
      setPickedOpt(null);
    }
  };

  const quizMeme = useMemo(
    () =>
      getMemeForQuizScore(
        Math.round((correctCount / Math.max(1, quizItems.length || 10)) * 100)
      ),
    [correctCount, quizItems.length]
  );

  const selectedPrefix = prefixId ? brickById.get(prefixId) : null;
  const selectedRoot = brickById.get(rootId);
  const selectedSuffix = suffixId ? brickById.get(suffixId) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Blocks className="h-3.5 w-3.5" />
                Etymology LEGO · {ETYMOLOGY_BRICKS.length} Mảnh Ghép · {ETYMOLOGY_COMBOS.length} Từ Hợp Lệ
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                Đã ghép khám phá: {discoveredIds.length}/{ETYMOLOGY_COMBOS.length} từ
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🧱 Cỗ Máy Thời Gian Gốc Từ Etymology LEGO cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Học 1 gốc Latin/Hy Lạp, bẻ khóa hàng chục từ C1–C2 chưa từng gặp! Lắp ghép <strong>[Tiền tố] + [Gốc từ] + [Hậu tố]</strong>, giải mã từ học thuật và đọc 12 chuyện vui lịch sử từ.
            </p>
          </div>

          {/* 3 Main Tabs */}
          <div className="inline-flex flex-wrap rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTab('lego')}
              className={`rounded-xl px-3 py-1.5 transition ${
                tab === 'lego'
                  ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🧱 Bàn lắp LEGO
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className={`rounded-xl px-3 py-1.5 transition ${
                tab === 'quiz'
                  ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              ⚡ Đoán từ mới (10 câu)
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`rounded-xl px-3 py-1.5 transition ${
                tab === 'history'
                  ? 'bg-white text-amber-700 shadow-xs dark:border dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              📜 Lịch sử từ ({WORD_HISTORY_STORIES.length})
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: INTERACTIVE 3-SLOT LEGO WORKBENCH                              */}
      {/* ===================================================================== */}
      {tab === 'lego' && (
        <div className="space-y-6">
          {/* Assembly Result Console */}
          <section
            className={`rounded-3xl border p-5 shadow-lg backdrop-blur-md transition-all sm:p-6 ${
              matchedCombo
                ? 'border-emerald-400/70 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/70 dark:border-emerald-400/50 dark:from-slate-900/90 dark:via-emerald-950/35 dark:to-slate-900/90'
                : 'border-slate-200/80 bg-white/95 dark:border-white/10 dark:bg-slate-900/75'
            }`}
          >
            {/* 3 Snapped LEGO Bricks Display */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {/* Slot 1: Prefix */}
              <div className="flex min-w-[120px] flex-col items-center rounded-2xl border-2 border-emerald-400/70 bg-emerald-500/15 px-4 py-3 text-center">
                <span className="text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                  Tiền tố (Prefix)
                </span>
                <span className="mt-0.5 font-mono text-lg font-black text-slate-900 dark:text-white">
                  {selectedPrefix ? selectedPrefix.label : '(Trống)'}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-200">
                  {selectedPrefix ? selectedPrefix.meaningVi : 'Tùy chọn'}
                </span>
              </div>

              <span className="text-xl font-black text-slate-400">+</span>

              {/* Slot 2: Root */}
              <div className="flex min-w-[130px] flex-col items-center rounded-2xl border-2 border-indigo-400/80 bg-indigo-500/15 px-4 py-3 text-center">
                <span className="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-300">
                  Gốc từ (Root)
                </span>
                <span className="mt-0.5 font-mono text-lg font-black text-slate-900 dark:text-white">
                  {selectedRoot?.label}
                </span>
                <span className="text-[10px] text-indigo-700 dark:text-indigo-200">
                  {selectedRoot?.meaningVi}
                </span>
              </div>

              <span className="text-xl font-black text-slate-400">+</span>

              {/* Slot 3: Suffix */}
              <div className="flex min-w-[120px] flex-col items-center rounded-2xl border-2 border-purple-400/70 bg-purple-500/15 px-4 py-3 text-center">
                <span className="text-[10px] font-extrabold uppercase text-purple-700 dark:text-purple-300">
                  Hậu tố (Suffix)
                </span>
                <span className="mt-0.5 font-mono text-lg font-black text-slate-900 dark:text-white">
                  {selectedSuffix ? selectedSuffix.label : '(Trống)'}
                </span>
                <span className="text-[10px] text-purple-700 dark:text-purple-200">
                  {selectedSuffix ? selectedSuffix.meaningVi : 'Tùy chọn'}
                </span>
              </div>
            </div>

            {/* Matched Real Word Celebration OR Smart Nearby Hints */}
            {matchedCombo ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-4 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-0.5 text-[11px] font-extrabold text-white">
                    <Sparkles className="h-3 w-3" />
                    KHỚP TỪ THẬT · {matchedCombo.cefrLevel}
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(matchedCombo.word, { lang: accent, rate: 0.88 })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400/60 bg-emerald-500/20 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-500/30 dark:text-emerald-200"
                    >
                      <Volume2 className="h-3 w-3" />
                      Nghe phát âm
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline justify-center gap-2.5">
                  <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                    {matchedCombo.word}
                  </h2>
                  <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {matchedCombo.ipa}
                  </span>
                </div>

                <p className="text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
                  🇻🇳 {matchedCombo.meaningVi}
                </p>
                <p className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  🧩 {matchedCombo.formulaVi}
                </p>
                <p className="text-xs italic text-slate-600 dark:text-slate-300">
                  &ldquo;{matchedCombo.exampleEn}&rdquo; — {matchedCombo.exampleVi}
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-2.5 rounded-2xl border border-amber-300/60 bg-amber-50/50 p-4 text-center dark:border-amber-400/30 dark:bg-amber-500/10">
                <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                  <Lightbulb className="mr-1 inline h-4 w-4 text-amber-500" />
                  Tổ hợp này chưa có trong kho từ thật — thử chạm 1 gợi ý gần gốc{' '}
                  <code className="font-mono font-black">{selectedRoot?.label}</code> bên dưới nhé:
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {nearbySuggestions.map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      onClick={() => applyComboPreset(sug)}
                      className="rounded-xl border border-indigo-300 bg-white/85 px-3 py-1.5 text-xs font-extrabold text-indigo-800 transition hover:-translate-y-0.5 hover:border-emerald-400 dark:border-indigo-400/40 dark:bg-slate-800/80 dark:text-indigo-200"
                    >
                      {sug.prefixId ?? '∅'} + {sug.rootId} + {sug.suffixId ?? '∅'} →{' '}
                      <span className="text-emerald-600 dark:text-emerald-300">
                        {sug.word}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 3-Column LEGO Brick Palette */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Prefixes */}
            <div className="space-y-2.5 rounded-3xl border border-emerald-200/80 bg-white/95 p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/55">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  1. Tiền tố ({prefixes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setPrefixId(null)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                    prefixId === null
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Không dùng
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {prefixes.map((b) => {
                  const active = prefixId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setPrefixId(active ? null : b.id)}
                      className={`rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400/30 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-white'
                          : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      <span className="block font-mono text-xs font-black">
                        {b.label}
                      </span>
                      <span className="block truncate text-[10px] opacity-75">
                        {b.meaningVi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Roots */}
            <div className="space-y-2.5 rounded-3xl border border-indigo-200/80 bg-white/95 p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/55">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                2. Gốc Latin / Hy Lạp ({roots.length})
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {roots.map((b) => {
                  const active = rootId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setRootId(b.id)}
                      className={`rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-400/30 dark:border-indigo-400 dark:bg-indigo-500/25 dark:text-white'
                          : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      <span className="block font-mono text-xs font-black">
                        {b.label}
                      </span>
                      <span className="block truncate text-[10px] opacity-75">
                        {b.meaningVi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Suffixes + Quick Discovered Gallery */}
            <div className="space-y-4 rounded-3xl border border-purple-200/80 bg-white/95 p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/55">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    3. Hậu tố ({suffixes.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSuffixId(null)}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                      suffixId === null
                        ? 'bg-purple-500 text-white'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Không dùng
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {suffixes.map((b) => {
                    const active = suffixId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSuffixId(active ? null : b.id)}
                        className={`rounded-xl border p-2 text-left transition ${
                          active
                            ? 'border-purple-500 bg-purple-50 text-purple-950 ring-2 ring-purple-400/30 dark:border-purple-400 dark:bg-purple-500/25 dark:text-white'
                            : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-purple-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                        }`}
                      >
                        <span className="block font-mono text-xs font-black">
                          {b.label}
                        </span>
                        <span className="block truncate text-[10px] opacity-75">
                          {b.meaningVi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-200/80 pt-3 dark:border-white/10">
                <p className="mb-2 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                  Mở nhanh kho {ETYMOLOGY_COMBOS.length} từ mẫu:
                </p>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {ETYMOLOGY_COMBOS.map((c) => {
                    const found = discoveredIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => applyComboPreset(c)}
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                          matchedCombo?.id === c.id
                            ? 'border-emerald-400 bg-emerald-500 text-white'
                            : found
                              ? 'border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                        }`}
                      >
                        {c.word}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: 10-QUESTION "GUESS THE UNSEEN ACADEMIC WORD" MINI-GAME         */}
      {/* ===================================================================== */}
      {tab === 'quiz' && !quizDone && currentQuizItem && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                Từ học thuật {qIdx + 1} / {quizItems.length}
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

          <div className="space-y-3 rounded-3xl border border-indigo-200/80 bg-indigo-50/55 p-6 text-center dark:border-white/10 dark:bg-slate-800/80">
            <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              Bẻ khóa nghĩa từ học thuật sau bằng mảnh ghép gốc từ:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                {currentQuizItem.word}
              </h2>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() =>
                    speak(currentQuizItem.word, { lang: accent, rate: 0.88 })
                  }
                  aria-label="Nghe phát âm từ"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/20 text-emerald-700 dark:text-emerald-200"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {currentQuizItem.ipa}
            </p>

            {/* Morpheme clue badges */}
            {showRootClue && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {currentQuizItem.morphemeHints.map((h) => (
                  <span
                    key={h.part}
                    className="rounded-full border border-emerald-400/45 bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-200"
                  >
                    🧩 {h.part} = {h.meaningVi}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {currentQuizItem.options.map((opt, idx) => {
              const isCorrect = idx === currentQuizItem.correctIndex;
              const isPicked = pickedOpt === idx;
              let cls =
                'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
              if (pickedOpt !== null) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                } else if (isPicked) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                } else {
                  cls =
                    'border-slate-200/60 bg-slate-50/50 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={pickedOpt !== null}
                  onClick={() => handleAnswerQuiz(idx)}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-4 text-left text-xs font-bold sm:text-sm transition ${cls}`}
                >
                  <span>{opt}</span>
                  {pickedOpt !== null && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  )}
                  {pickedOpt !== null && isPicked && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOpt !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs dark:border-white/10 dark:bg-slate-800/80">
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                💡 {currentQuizItem.explanationVi}
              </p>
              <button
                type="button"
                onClick={handleNextQuiz}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                {qIdx + 1 >= quizItems.length ? 'Xem tổng kết' : 'Từ tiếp theo'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {tab === 'quiz' && quizDone && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Trophy className="h-3.5 w-3.5" />
              Hoàn thành Giải Mã Từ Học Thuật!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Đúng {correctCount}/{quizItems.length} từ · {score} điểm
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Combo tối đa: <strong>x{bestCombo}</strong> · Kỷ lục:{' '}
              <strong>{highScore}đ</strong> · Đã cộng Streak học hôm nay!
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại 10 từ mới
              </button>
              <button
                type="button"
                onClick={() => setTab('lego')}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Về Bàn lắp LEGO
              </button>
            </div>
          </section>
          <div className="lg:col-span-5">
            <MemeCard meme={quizMeme} heading="Mèo Khảo Cổ Ngôn Ngữ" compact />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: 12 FASCINATING WORD HISTORY STORIES (TIMELINE CARDS)           */}
      {/* ===================================================================== */}
      {tab === 'history' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <BookOpen className="h-4 w-4 text-amber-500" />
              12 Câu Chuyện Lịch Sử Từ Khiến Bạn Nhớ Mãi Không Quên
            </h2>
            <Link
              href="/chat-stories"
              className="text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              Đọc Truyện Tin Nhắn →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORD_HISTORY_STORIES.map((st) => (
              <article
                key={st.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-900/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100/80 text-2xl dark:bg-amber-500/20">
                      {st.emoji}
                    </span>
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                      {st.eraTag}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        {st.word}
                      </h3>
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={() => speak(st.word, { lang: accent, rate: 0.88 })}
                          aria-label={`Nghe phát âm ${st.word}`}
                          className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {st.ipa} · <span className="font-sans font-bold text-emerald-700 dark:text-emerald-300">{st.modernMeaningVi}</span>
                    </p>
                  </div>

                  <p className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                    ⏳ Gốc: {st.originAnchorVi}
                  </p>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {st.storyVi}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

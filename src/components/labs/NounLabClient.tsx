'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Layers,
  ListOrdered,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  NOUN_PHRASE_UNPACKERS,
  OSASCOMP_PUZZLES,
  OSASCOMP_TAG_META,
  OsascompTag,
  OsascompTile,
  WORD_ORDER_TRAPS,
} from '@/shared/constants/noun-word-order-data';

type NounLabTab = 'osascomp' | 'word-order' | 'unpacker';

interface NounLabClientProps {
  userId: string;
  userDisplayName: string;
}

const ALL_TAGS: OsascompTag[] = [
  'Opinion',
  'Size',
  'Age',
  'Shape',
  'Color',
  'Origin',
  'Material',
  'Purpose',
];

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 17;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function NounLabClient({
  userId,
  userDisplayName,
}: NounLabClientProps) {
  const bestKey = `linguacore_noun_lab_best_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<NounLabTab>('osascomp');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  // Tab 1: OSASCOMP Builder
  const [osIdx, setOsIdx] = useState(0);
  const [placedTiles, setPlacedTiles] = useState<OsascompTile[]>([]);
  const [osChecked, setOsChecked] = useState<'correct' | 'wrong' | null>(null);

  // Tab 2: Word Order Traps
  const [woIdx, setWoIdx] = useState(0);
  const [woPicked, setWoPicked] = useState<string | null>(null);

  // Tab 3: Noun Phrase Unpacker
  const [npIdx, setNpIdx] = useState(0);
  const [unpackedMode, setUnpackedMode] = useState(false);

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

  const awardPoints = (pts: number) => {
    setScore((prev) => {
      const next = prev + pts;
      setHighScore((prevBest) => {
        const best = Math.max(prevBest, next);
        try {
          window.localStorage.setItem(bestKey, String(best));
        } catch {
          // Ignore quota errors
        }
        return best;
      });
      return next;
    });
    void recordTargetRangeSessionAction({
      correctCount: 1,
      totalCount: 1,
      accuracyPercent: 100,
      totalScore: pts,
    }).catch(() => undefined);
  };

  // Tab 1 active puzzle
  const currentOs = OSASCOMP_PUZZLES[osIdx % OSASCOMP_PUZZLES.length]!;
  const scrambledTiles = useMemo(
    () => deterministicShuffle(currentOs.tiles, osIdx + currentOs.tiles.length),
    [currentOs, osIdx]
  );
  const remainingTiles = useMemo(
    () =>
      scrambledTiles.filter(
        (t) => !placedTiles.some((p) => p.word === t.word && p.tag === t.tag)
      ),
    [scrambledTiles, placedTiles]
  );

  const canonicalOsSentence = useMemo(
    () =>
      `${currentOs.determiner} ${currentOs.tiles.map((t) => t.word).join(' ')} ${currentOs.noun}`,
    [currentOs]
  );

  const handleCheckOs = () => {
    if (placedTiles.length !== currentOs.tiles.length) return;
    const isExact = placedTiles.every(
      (t, idx) => t.word === currentOs.tiles[idx]?.word
    );
    setOsChecked(isExact ? 'correct' : 'wrong');
    if (isExact) {
      awardPoints(100);
    }
  };

  const goOs = (nextIdx: number) => {
    const len = OSASCOMP_PUZZLES.length;
    setOsIdx((nextIdx + len) % len);
    setPlacedTiles([]);
    setOsChecked(null);
  };

  // Tab 2 active word order trap
  const currentWo = WORD_ORDER_TRAPS[woIdx % WORD_ORDER_TRAPS.length]!;
  const woOptionsShuffled = useMemo(
    () => deterministicShuffle(currentWo.options, woIdx + 7),
    [currentWo, woIdx]
  );

  // Tab 3 active unpacker
  const currentNp = NOUN_PHRASE_UNPACKERS[npIdx % NOUN_PHRASE_UNPACKERS.length]!;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-purple-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
            Điểm phiên: {score}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục: {highScore.toLocaleString('vi-VN')} đ
          </span>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-400/35 bg-gradient-to-br from-slate-950 via-purple-950 to-indigo-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-purple-200 uppercase">
            <Layers className="h-3.5 w-3.5" />
            OSASCOMP · WORD ORDER · NOUN PHRASE UNPACKER
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            🧩 Máy Bung Cụm Danh Từ &amp; Trật Tự Từ
          </h1>
          <p className="max-w-3xl text-sm text-purple-100/90">
            Chào {userDisplayName} — Làm chủ thứ tự tính từ <strong>OSASCOMP</strong>, gỡ bẫy vị trí trạng từ (<code className="rounded bg-white/15 px-1 py-0.5 text-xs">M–P–T, enough, probably won’t</code>) và bung/nén các chuỗi danh từ dài chuẩn báo chí &amp; IELTS!
          </p>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-3">
        {(
          [
            {
              id: 'osascomp',
              label: '1. Xếp Hàng Tính Từ (OSASCOMP)',
              sub: `${OSASCOMP_PUZZLES.length} bộ tính từ gắn nhãn màu`,
              icon: Layers,
              activeCls:
                'border-purple-500 bg-purple-50 text-purple-900 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200',
            },
            {
              id: 'word-order',
              label: '2. Trật Tự Câu & Trạng Từ',
              sub: `${WORD_ORDER_TRAPS.length} bẫy V–O, M–P–T, enough, still/yet`,
              icon: ListOrdered,
              activeCls:
                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200',
            },
            {
              id: 'unpacker',
              label: '3. Bung & Nén Cụm Danh Từ',
              sub: `${NOUN_PHRASE_UNPACKERS.length} cụm dài · Tô sáng Head Noun`,
              icon: ArrowLeftRight,
              activeCls:
                'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-sky-200',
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

      {/* TAB 1: OSASCOMP ADJECTIVE ORDER BUILDER */}
      {activeTab === 'osascomp' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* 8-Step OSASCOMP Color Legend */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_TAGS.map((tag) => (
              <span
                key={tag}
                className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${OSASCOMP_TAG_META[tag].badgeClass}`}
              >
                {OSASCOMP_TAG_META[tag].labelVi}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-purple-200">
                Bộ {osIdx + 1} / {OSASCOMP_PUZZLES.length}
              </span>
              <p className="mt-2 text-sm font-extrabold text-slate-800 dark:text-white">
                Nghĩa tiếng Việt: “{currentOs.meaningVi}”
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goOs(osIdx - 1)}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                ← Trước
              </button>
              <button
                type="button"
                onClick={() => goOs(osIdx + 1)}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                Sau →
              </button>
            </div>
          </div>

          {/* Assembly Slot Stage */}
          <div className="rounded-3xl border border-purple-300/60 bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950/80 p-5 text-white shadow-xl">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
              CỤM TỪ CỦA BẠN (Bấm mảnh đã xếp để gỡ ra):
            </span>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-black text-slate-200">
                {currentOs.determiner}
              </span>

              {placedTiles.length === 0 ? (
                <span className="rounded-xl border border-dashed border-white/25 px-4 py-2 text-xs italic text-slate-400">
                  Bấm các mảnh tính từ bên dưới theo đúng thứ tự OSASCOMP...
                </span>
              ) : (
                placedTiles.map((tile) => (
                  <button
                    key={`${tile.word}-${tile.tag}`}
                    type="button"
                    onClick={() => {
                      setPlacedTiles((prev) =>
                        prev.filter((p) => p.word !== tile.word)
                      );
                      setOsChecked(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-sm font-black shadow-sm transition hover:opacity-80 ${OSASCOMP_TAG_META[tile.tag].badgeClass}`}
                  >
                    <span>{tile.word}</span>
                    <span className="text-[10px] opacity-75">
                      ({OSASCOMP_TAG_META[tile.tag].order})
                    </span>
                  </button>
                ))
              )}

              <span className="rounded-xl border-2 border-amber-400/70 bg-amber-500/20 px-3 py-2 text-sm font-black text-amber-200">
                {currentOs.noun}
              </span>
            </div>
          </div>

          {/* Available Tiles Pool */}
          <div className="flex flex-wrap gap-2">
            {remainingTiles.map((tile) => (
              <button
                key={`${tile.word}-${tile.tag}`}
                type="button"
                onClick={() => {
                  setPlacedTiles((prev) => [...prev, tile]);
                  setOsChecked(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition hover:-translate-y-0.5 hover:shadow-md ${OSASCOMP_TAG_META[tile.tag].badgeClass}`}
              >
                <span>{tile.word}</span>
                <span className="text-[10px] opacity-80">· {tile.tag}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setPlacedTiles([]);
                setOsChecked(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 underline dark:text-slate-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xếp lại
            </button>
            <button
              type="button"
              disabled={placedTiles.length !== currentOs.tiles.length}
              onClick={handleCheckOs}
              className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-purple-700 disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              Kiểm tra thứ tự OSASCOMP
            </button>
          </div>

          {osChecked && (
            <div
              className={`space-y-2 rounded-2xl border-2 p-4 ${
                osChecked === 'correct'
                  ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-400/60 dark:bg-emerald-500/15'
                  : 'border-rose-400 bg-rose-50/80 dark:border-rose-400/60 dark:bg-rose-500/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-sm font-black ${
                    osChecked === 'correct'
                      ? 'text-emerald-800 dark:text-emerald-200'
                      : 'text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {osChecked === 'correct'
                    ? '🎉 Chính xác 100%! Chuẩn trực giác bản xứ!'
                    : '⚠️ Lệch trật tự OSASCOMP rồi — xem đáp án chuẩn:'}
                </span>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speak(canonicalOsSentence)}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe phát âm
                  </button>
                )}
              </div>
              <p className="text-base font-black text-slate-900 dark:text-white">
                ✅ “{canonicalOsSentence}”
              </p>
              {currentOs.commaNoteVi && (
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  💡 {currentOs.commaNoteVi}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => goOs(osIdx + 1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white"
                >
                  Bộ tính từ tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Coordinate vs Cumulative Comma Golden Note */}
          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/75 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-400/40 dark:bg-slate-900/80 dark:text-amber-100">
            <strong>📌 Quy tắc dấu phẩy tính từ:</strong> Tính từ <strong>cùng loại</strong> (cùng Opinion/cảm giác, có thể chèn chữ <em>and</em>) dùng dấu phẩy →{' '}
            <em>a cold, wet, miserable day</em>. Tính từ <strong>khác nhóm OSASCOMP</strong> KHÔNG dùng dấu phẩy →{' '}
            <em>a small wooden box</em>!
          </div>
        </div>
      )}

      {/* TAB 2: SENTENCE & ADVERB WORD ORDER TRAPS */}
      {activeTab === 'word-order' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-emerald-300">
                Câu {woIdx + 1} / {WORD_ORDER_TRAPS.length}
              </span>
              <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                {currentWo.ruleCategory}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setWoIdx((i) => (i - 1 + WORD_ORDER_TRAPS.length) % WORD_ORDER_TRAPS.length);
                  setWoPicked(null);
                }}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                ← Trước
              </button>
              <button
                type="button"
                onClick={() => {
                  setWoIdx((i) => (i + 1) % WORD_ORDER_TRAPS.length);
                  setWoPicked(null);
                }}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                Sau →
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/55 p-4 dark:border-rose-400/35 dark:bg-slate-900/80">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Chọn phiên bản có TRẬT TỰ TỪ tự nhiên &amp; chuẩn ngữ pháp nhất:
            </span>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              (Tránh bẫy: <span className="italic">{currentWo.wrongSentence}</span>)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {woOptionsShuffled.map((opt) => {
              const revealed = woPicked !== null;
              const isRight = opt === currentWo.correctSentence;
              const isPicked = woPicked === opt;
              let cls =
                'border-slate-200 bg-white/85 text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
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
                    setWoPicked(opt);
                    if (isRight) awardPoints(100);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-extrabold transition ${cls}`}
                >
                  <span>“{opt}”</span>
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

          {woPicked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/75 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80">
              <p className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                💡 {currentWo.explanationVi}
              </p>
              <div className="flex items-center gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speak(currentWo.correctSentence)}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe câu chuẩn
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWoIdx((i) => (i + 1) % WORD_ORDER_TRAPS.length);
                    setWoPicked(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white"
                >
                  Câu tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOUN PHRASE UNPACKER (COMPACT ⇄ UNPACKED PROSE) */}
      {activeTab === 'unpacker' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* Phrase Selector Strip */}
          <div className="flex flex-wrap gap-1.5">
            {NOUN_PHRASE_UNPACKERS.map((np, idx) => (
              <button
                key={np.id}
                type="button"
                onClick={() => {
                  setNpIdx(idx);
                  setUnpackedMode(false);
                }}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                  npIdx === idx
                    ? 'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-sky-200'
                    : 'border-slate-200 bg-white/85 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                #{idx + 1} · {np.headNoun}
                {np.isNumericSingularTrap ? ' 🔢' : ''}
              </button>
            ))}
          </div>

          {/* Toggle Switch: Compact vs Unpacked */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-3.5 dark:border-white/10 dark:bg-slate-900/80">
            <span className="text-xs font-extrabold text-slate-800 dark:text-white">
              Gạt công tắc để Nén hoặc Bung cụm danh từ:
            </span>
            <button
              type="button"
              onClick={() => setUnpackedMode((v) => !v)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2 text-xs font-black text-white shadow-md transition hover:brightness-110"
            >
              <ArrowLeftRight className="h-4 w-4" />
              {unpackedMode
                ? 'Đang ở chế độ: 📖 Bung rõ nghĩa (Bấm để Nén gọn)'
                : 'Đang ở chế độ: 🗜️ Nén gọn (Bấm để Bung rõ nghĩa)'}
            </button>
          </div>

          {/* Interactive Morph Stage */}
          <div className="space-y-4 rounded-3xl border border-sky-400/35 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-6 text-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-sky-300">
                {unpackedMode
                  ? '📖 BẢN BUNG RÕ NGHĨA (VĂN XUÔI DỄ HIỂU)'
                  : '🗜️ BẢN NÉN GỌN (TIÊU ĐỀ BÁO / TÀI LIỆU KỸ THUẬT)'}
              </span>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      unpackedMode
                        ? currentNp.unpackedProse
                        : currentNp.compactPhrase
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe bản hiện tại
                </button>
              )}
            </div>

            {!unpackedMode ? (
              <div className="flex flex-wrap items-center gap-2 py-2">
                {currentNp.compactTokens.map((tok, i) => (
                  <span
                    key={i}
                    className={`rounded-2xl border-2 px-4 py-2 text-base font-black transition-all sm:text-xl ${
                      tok.isHead
                        ? 'border-amber-300 bg-amber-400/25 text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                        : 'border-white/15 bg-white/10 text-slate-100'
                    }`}
                  >
                    {tok.text}
                    {tok.isHead && (
                      <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-950">
                        ⭐ HEAD NOUN
                      </span>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4">
                <p className="text-lg font-black leading-relaxed text-emerald-100 sm:text-2xl">
                  “{currentNp.unpackedProse}”
                </p>
              </div>
            )}

            <p className="text-sm font-bold text-emerald-300">
              → Nghĩa tiếng Việt: {currentNp.meaningVi}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/75 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-400/40 dark:bg-slate-900/80 dark:text-amber-100">
            <Sparkles className="mr-1.5 inline h-4 w-4 text-amber-500" />
            <strong>Bí quyết đọc hiểu nhanh:</strong> {currentNp.grammarTipVi}
          </div>
        </div>
      )}
    </div>
  );
}

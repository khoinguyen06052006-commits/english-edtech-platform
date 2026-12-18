'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LampDesk,
  Laugh,
  Sparkles,
  Trophy,
  Volume2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ModifierOopsArtwork } from '@/components/labs/ModifierOopsArtwork';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  FOCUSING_ADVERB_SETS,
  MODIFIER_OOPS_ITEMS,
} from '@/shared/constants/modifier-oops-data';

type ModifierTab = 'rescue' | 'spotlight';

interface ModifierOopsClientProps {
  userId: string;
  userDisplayName: string;
}

export function ModifierOopsClient({
  userId,
  userDisplayName,
}: ModifierOopsClientProps) {
  const solvedKey = `linguacore_modifier_oops_solved_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<ModifierTab>('rescue');

  // Tab 1: Rescue misplaced/dangling modifiers
  const [itemIdx, setItemIdx] = useState(0);
  const [pickedSlotId, setPickedSlotId] = useState<string | null>(null);
  const [artworkPreviewMode, setArtworkPreviewMode] = useState<'wrong' | 'correct'>(
    'wrong'
  );
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  // Tab 2: Focusing Adverb Spotlight
  const [setIdx, setSetIdx] = useState(0);
  const [slotPos, setSlotPos] = useState(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(solvedKey);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [solvedKey, stop]);

  const currentItem =
    MODIFIER_OOPS_ITEMS[itemIdx % MODIFIER_OOPS_ITEMS.length]!;
  const currentSet =
    FOCUSING_ADVERB_SETS[setIdx % FOCUSING_ADVERB_SETS.length]!;
  const currentScopeSlot =
    currentSet.slots[slotPos % currentSet.slots.length] ?? currentSet.slots[0]!;

  const handleSelectSlot = (slotId: string, isCorrect: boolean) => {
    setPickedSlotId(slotId);
    if (isCorrect) {
      setArtworkPreviewMode('correct');
      setSolvedIds((prev) => {
        if (prev.includes(currentItem.id)) return prev;
        const next = [...prev, currentItem.id];
        try {
          window.localStorage.setItem(solvedKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      void recordTargetRangeSessionAction({
        correctCount: 1,
        totalCount: 1,
        accuracyPercent: 100,
        totalScore: 100,
      }).catch(() => undefined);
    } else {
      setArtworkPreviewMode('wrong');
    }
  };

  const goToRescueItem = (nextIdx: number) => {
    const normalized =
      (nextIdx + MODIFIER_OOPS_ITEMS.length) % MODIFIER_OOPS_ITEMS.length;
    setItemIdx(normalized);
    setPickedSlotId(null);
    setArtworkPreviewMode('wrong');
  };

  const selectedSlot = currentItem.slots.find((s) => s.id === pickedSlotId);
  const isSolvedNow = Boolean(selectedSlot?.isCorrect);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
          <Trophy className="h-3.5 w-3.5" />
          Đã giải cứu: {solvedIds.length} / {MODIFIER_OOPS_ITEMS.length} câu
        </span>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-400/35 bg-gradient-to-br from-slate-900 via-rose-950 to-purple-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-rose-200 uppercase">
              <Wrench className="h-3.5 w-3.5" />
              MISPLACED &amp; DANGLING MODIFIERS · ONLY SCOPE SHIFTER
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              🛠️ Xưởng “Hiểu Nhầm Tai Hại”
            </h1>
            <p className="max-w-2xl text-sm text-rose-100/90">
              Chào {userDisplayName} — Chỉ cần đặt lệch 1 cụm bổ nghĩa, lũ trẻ bỗng ngồi trên đĩa giấy và cơn mưa tự xỏ giày đi làm! Sửa {MODIFIER_OOPS_ITEMS.length} câu kinh điển &amp; thử đèn sân khấu di chuyển{' '}
              <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">only / even / just</code>.
            </p>
          </div>
        </div>
      </div>

      {/* 2-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveTab('rescue')}
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
            activeTab === 'rescue'
              ? 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200'
              : 'border-transparent bg-slate-50/70 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
          }`}
        >
          <Wrench className="h-4 w-4" />
          1. Cứu câu “Tai hại” ({MODIFIER_OOPS_ITEMS.length} câu + Tranh SVG)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('spotlight')}
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
            activeTab === 'spotlight'
              ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
              : 'border-transparent bg-slate-50/70 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
          }`}
        >
          <LampDesk className="h-4 w-4" />
          2. Đèn Sân Khấu `only` Scope Shifter ({FOCUSING_ADVERB_SETS.length} bộ)
        </button>
      </div>

      {/* TAB 1: RESCUE MISPLACED / DANGLING MODIFIER */}
      {activeTab === 'rescue' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* Header & Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-rose-200">
                Câu {itemIdx + 1} / {MODIFIER_OOPS_ITEMS.length}
              </span>
              <span className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                {currentItem.kind === 'misplaced'
                  ? 'Misplaced Modifier (Đặt lệch chỗ)'
                  : 'Dangling Modifier (Bổ ngữ treo)'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToRescueItem(itemIdx - 1)}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                ← Trước
              </button>
              <button
                type="button"
                onClick={() => goToRescueItem(itemIdx + 1)}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              >
                Sau →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Layered SVG Artwork */}
            <div className="space-y-3 lg:col-span-6">
              <ModifierOopsArtwork
                sceneKey={currentItem.sceneKey}
                mode={artworkPreviewMode}
              />

              {isSolvedNow && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setArtworkPreviewMode('wrong')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      artworkPreviewMode === 'wrong'
                        ? 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                        : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    😂 Xem lại cảnh hiểu nhầm
                  </button>
                  <button
                    type="button"
                    onClick={() => setArtworkPreviewMode('correct')}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      artworkPreviewMode === 'correct'
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    ✅ Xem cảnh chuẩn
                  </button>
                </div>
              )}

              {/* Literal Joke Banner */}
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/85 p-3.5 text-xs text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-100">
                <Laugh className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <p className="font-extrabold uppercase tracking-wider text-[10px] text-amber-700 dark:text-amber-300">
                    Nghĩa đen buồn cười của câu gốc:
                  </p>
                  <p className="mt-0.5 leading-relaxed font-medium">
                    {currentItem.literalJokeVi}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Sentence Rescue Controls */}
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-400/35 dark:bg-slate-900/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Câu gốc bị lệch cụm: “{currentItem.movableChunk}”
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(currentItem.wrongSentence)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white/80 px-2 py-1 text-[11px] font-bold text-rose-700 dark:border-rose-400/40 dark:bg-slate-800/75 dark:text-rose-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe câu sai
                    </button>
                  )}
                </div>
                <p className="mt-2 text-base font-black text-slate-900 dark:text-white sm:text-lg">
                  “{currentItem.wrongSentence}”
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  Chọn cách đặt lại cụm bổ nghĩa để cứu câu này:
                </p>
                {currentItem.slots.map((slot) => {
                  const isPicked = pickedSlotId === slot.id;
                  let cls =
                    'border-slate-200 bg-white/85 text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                  if (isPicked) {
                    cls = slot.isCorrect
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : 'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                  }

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => handleSelectSlot(slot.id, slot.isCorrect)}
                      className={`w-full rounded-2xl border-2 p-3.5 text-left transition ${cls}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold opacity-80">
                            {slot.labelVi}
                          </p>
                          <p className="mt-1 text-sm font-black">
                            “{slot.resultingSentence}”
                          </p>
                        </div>
                        {isPicked && slot.isCorrect && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        )}
                        {isPicked && !slot.isCorrect && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {isSolvedNow && (
                <div className="space-y-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/80 p-4 dark:border-emerald-400/40 dark:bg-emerald-500/15">
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    🎉 Cứu câu thành công!
                  </p>
                  <p className="text-sm font-black text-emerald-950 dark:text-white">
                    ✅ “{currentItem.correctSentence}”
                  </p>
                  <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-100">
                    {currentItem.fixedExplanationVi}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(currentItem.correctSentence)}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white/85 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-400/40 dark:bg-slate-800/75 dark:text-emerald-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe câu chuẩn
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => goToRescueItem(itemIdx + 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      Câu tiếp theo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ONLY / EVEN / JUST SPOTLIGHT SCOPE SHIFTER */}
      {activeTab === 'spotlight' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* Set Selector Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {FOCUSING_ADVERB_SETS.map((setItem, idx) => (
              <button
                key={setItem.id}
                type="button"
                onClick={() => {
                  setSetIdx(idx);
                  setSlotPos(0);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  setIdx === idx
                    ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-slate-200 bg-white/80 text-slate-600 hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                <span className="mr-1 uppercase text-amber-600 dark:text-amber-300">
                  {setItem.adverb}
                </span>
                · {setItem.baseWords.slice(0, 2).join(' ')}...
              </button>
            ))}
          </div>

          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {currentSet.contextVi}
          </p>

          {/* Theatrical Spotlight Stage */}
          <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-2xl">
            {/* Moving Spotlight Cone SVG */}
            <svg
              viewBox="0 0 400 90"
              className="mx-auto h-20 w-full max-w-2xl"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="spotlightBeam" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" stopOpacity="0.68" />
                  <stop offset="100%" stopColor="#fde047" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {(() => {
                const count = currentSet.slots.length;
                const targetX =
                  count > 1 ? 55 + (slotPos / (count - 1)) * 290 : 200;
                return (
                  <g className="transition-all duration-300">
                    <rect
                      x={targetX - 14}
                      y="2"
                      width="28"
                      height="10"
                      rx="4"
                      fill="#f59e0b"
                    />
                    <polygon
                      points={`${targetX - 8},12 ${targetX + 8},12 ${targetX + 58},90 ${targetX - 58},90`}
                      fill="url(#spotlightBeam)"
                    />
                  </g>
                );
              })()}
            </svg>

            {/* Live Word Row with Adverb Inserted */}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {currentSet.baseWords.map((word, wIdx) => {
                const isFocused = wIdx === slotPos;
                return (
                  <React.Fragment key={wIdx}>
                    {isFocused && (
                      <span className="rounded-xl border-2 border-amber-300 bg-amber-400/25 px-3 py-1.5 text-sm font-black text-amber-200 uppercase shadow-[0_0_20px_rgba(251,191,36,0.45)] sm:text-base">
                        {currentSet.adverb}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSlotPos(wIdx)}
                      className={`rounded-xl border px-3.5 py-1.5 text-base font-black transition sm:text-xl ${
                        isFocused
                          ? 'border-emerald-400 bg-emerald-500/25 text-white ring-2 ring-amber-300/60'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {wIdx === 0 && isFocused
                        ? word.toLowerCase()
                        : word}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Range Slider */}
            <div className="mx-auto mt-6 max-w-md space-y-2">
              <input
                type="range"
                min={0}
                max={currentSet.slots.length - 1}
                step={1}
                value={slotPos}
                onChange={(e) => setSlotPos(Number.parseInt(e.target.value, 10))}
                aria-label="Di chuyển đèn spotlight qua từng vị trí từ"
                className="h-2 w-full cursor-pointer accent-amber-400"
              />
              <div className="flex justify-between text-[11px] font-bold text-slate-400">
                {currentSet.slots.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlotPos(idx)}
                    className={
                      slotPos === idx
                        ? 'text-amber-300 underline'
                        : 'hover:text-slate-200'
                    }
                  >
                    Vị trí {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Meaning Output */}
          <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/75 p-5 dark:border-amber-400/40 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="h-4 w-4" />
                Đèn đang chiếu nổi bật vào: “{currentScopeSlot.highlightedTarget}”
              </span>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => speak(currentScopeSlot.sentenceWithAdverb)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe câu này
                </button>
              )}
            </div>

            <p className="text-lg font-black text-slate-900 dark:text-white">
              “{currentScopeSlot.sentenceWithAdverb}”
            </p>
            <p className="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
              → {currentScopeSlot.meaningVi}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              💡 Sắc thái đối lập: {currentScopeSlot.contrastHintVi}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

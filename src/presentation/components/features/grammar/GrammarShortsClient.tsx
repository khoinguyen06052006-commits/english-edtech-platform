'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { GrammarTopic } from '@/core/entities/grammar.entity';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';

export interface GrammarShortsClientProps {
  topics: GrammarTopic[];
}

type ShortsFilter = 'ALL' | CEFRLevel | 'ADV';

const FILTERS: Array<{ id: ShortsFilter; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'A1', label: 'A1' },
  { id: 'A2', label: 'A2' },
  { id: 'B1', label: 'B1' },
  { id: 'B2', label: 'B2' },
  { id: 'C1', label: 'C1' },
  { id: 'C2', label: 'C2' },
  { id: 'ADV', label: '✨ Chuyên sâu (GR-ADV)' },
];

function isEditableFocused(target: EventTarget | null): boolean {
  const candidates = [
    target as HTMLElement | null,
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null,
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el) continue;
    if (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    ) {
      return true;
    }
  }
  return false;
}

export function GrammarShortsClient({ topics }: GrammarShortsClientProps) {
  const [filter, setFilter] = useState<ShortsFilter>('ALL');
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [quickHits, setQuickHits] = useState(0);
  const [quickTotal, setQuickTotal] = useState(0);

  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.94,
  });

  const filteredTopics = useMemo(() => {
    if (filter === 'ALL') return topics;
    if (filter === 'ADV') return topics.filter((t) => t.code.startsWith('GR-ADV-'));
    return topics.filter((t) => t.cefrLevel === filter);
  }, [topics, filter]);

  const safeIdx =
    filteredTopics.length > 0
      ? Math.min(activeIdx, filteredTopics.length - 1)
      : 0;
  const currentTopic = filteredTopics[safeIdx] ?? null;

  useEffect(() => {
    setActiveIdx(0);
    setSelectedAnswer(null);
  }, [filter]);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  const goStep = useCallback(
    (delta: number) => {
      if (filteredTopics.length === 0) return;
      stopSpeech();
      setSelectedAnswer(null);
      setActiveIdx(
        (prev) => (prev + delta + filteredTopics.length) % filteredTopics.length
      );
    },
    [filteredTopics.length, stopSpeech]
  );

  const goRandom = useCallback(() => {
    if (filteredTopics.length <= 1) return;
    stopSpeech();
    setSelectedAnswer(null);
    let candidate = Math.floor(Math.random() * filteredTopics.length);
    if (candidate === safeIdx) {
      candidate = (safeIdx + 1) % filteredTopics.length;
    }
    setActiveIdx(candidate);
  }, [filteredTopics.length, safeIdx, stopSpeech]);

  // ArrowLeft / ArrowRight navigation blocked cleanly inside editable elements
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableFocused(event.target)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goStep(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goStep]);

  const quickExercise = useMemo(() => {
    if (!currentTopic?.exercises?.length) return null;
    const mc = currentTopic.exercises.find(
      (ex) => Array.isArray(ex.options) && ex.options.length >= 2
    );
    return mc ?? currentTopic.exercises[0] ?? null;
  }, [currentTopic]);

  const handlePickQuickAnswer = (option: string) => {
    if (!quickExercise || selectedAnswer !== null) return;
    setSelectedAnswer(option);
    setQuickTotal((t) => t + 1);
    if (option === quickExercise.correct_answer) {
      setQuickHits((h) => h + 1);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/grammar">
              <ArrowLeft className="h-3.5 w-3.5" />
              Kho Ngữ Pháp
            </Link>
          </Button>
          <span className="inline-flex items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white">
            <Zap className="h-4 w-4 text-amber-500" />
            Grammar Shorts 60s
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
            Thẻ {filteredTopics.length > 0 ? safeIdx + 1 : 0} /{' '}
            {filteredTopics.length}
          </span>
          {quickTotal > 0 && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              Phản xạ: {quickHits}/{quickTotal}
            </span>
          )}
        </div>
      </div>

      {/* Level & Advanced Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
              filter === f.id
                ? 'border-violet-500 bg-violet-50 text-violet-800 ring-2 ring-violet-500/20 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200'
                : 'border-slate-200 bg-white/90 text-slate-600 hover:border-violet-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Vertical 60-Second Focus Card (3 Crisp Blocks) */}
      {currentTopic ? (
        <article className="overflow-hidden rounded-3xl border border-violet-200/80 bg-white/95 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-600 p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-xs font-black backdrop-blur-sm">
                  {currentTopic.cefrLevel}
                </span>
                <span className="font-mono text-xs font-bold text-indigo-100">
                  {currentTopic.code}
                </span>
              </div>
              <span className="rounded-full bg-slate-950/30 px-2.5 py-0.5 text-[11px] font-bold">
                ⏱ Đọc nhanh 60 giây
              </span>
            </div>

            <h1 className="mt-2.5 text-xl font-black tracking-tight sm:text-2xl">
              {currentTopic.titleVi}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-indigo-100">
              {currentTopic.titleEn}
            </p>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* BLOCK 1: 1 Core Rule */}
            <div className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-800/75">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                1. Quy tắc cốt lõi
              </span>
              <p className="rounded-xl border border-indigo-200/80 bg-white/90 px-3.5 py-2.5 font-mono text-xs font-extrabold text-indigo-900 dark:border-white/10 dark:bg-slate-900/90 dark:text-indigo-200 sm:text-sm">
                {currentTopic.formula}
              </p>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {currentTopic.explanationVi}
              </p>

              {currentTopic.examples[0] && (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/85 px-3 py-2.5 text-xs dark:border-white/10 dark:bg-slate-900/70">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      “{currentTopic.examples[0].en}”
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {currentTopic.examples[0].vi}
                    </p>
                  </div>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(currentTopic.examples[0].en)}
                      aria-label="Nghe ví dụ"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-500/20 dark:text-sky-200"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* BLOCK 2: 1 Common Vietnamese Trap */}
            <div className="space-y-1.5 rounded-2xl border border-rose-200/80 bg-rose-50/75 p-4 dark:border-rose-500/35 dark:bg-rose-950/30">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                2. Bẫy sai người Việt hay gặp
              </span>
              <p className="text-sm leading-relaxed text-rose-950 dark:text-rose-100">
                {currentTopic.commonMistakes}
              </p>
            </div>

            {/* BLOCK 3: 1 Quick Reflex Question */}
            {quickExercise && (
              <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-500/35 dark:bg-slate-800/75">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  3. Câu thử phản xạ nhanh (10 giây)
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {quickExercise.prompt}
                </p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {quickExercise.options.map((opt, idx) => {
                    const isRight = opt === quickExercise.correct_answer;
                    const isPicked = selectedAnswer === opt;
                    const isAnswered = selectedAnswer !== null;

                    let style =
                      'border-slate-200 bg-white text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-100';
                    if (isAnswered) {
                      if (isRight) {
                        style =
                          'border-emerald-500 bg-emerald-100 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                      } else if (isPicked) {
                        style =
                          'border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                      } else {
                        style = 'opacity-50 border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-900/40';
                      }
                    }

                    return (
                      <button
                        key={`${opt}-${idx}`}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handlePickQuickAnswer(opt)}
                        className={`rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-extrabold transition ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedAnswer !== null && (
                  <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2.5 text-xs dark:border-white/10 dark:bg-slate-900/80">
                    {selectedAnswer === quickExercise.correct_answer ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    )}
                    <p className="text-slate-700 dark:text-slate-200">
                      {quickExercise.explanation_vi}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Navigation & Full Lesson Link */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => goStep(-1)}
                  className="rounded-xl"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trước (←)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={goRandom}
                  className="rounded-xl"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Ngẫu nhiên
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => goStep(1)}
                  className="rounded-xl bg-violet-600 font-bold text-white hover:bg-violet-700"
                >
                  Thẻ tiếp (→)
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <Link
                href={`/grammar/${currentTopic.slug}`}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
              >
                Học đầy đủ 5+ bài tập
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </article>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white/90 p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-400">
          Chưa có chủ điểm ngữ pháp nào khớp bộ lọc này.
        </div>
      )}
    </div>
  );
}

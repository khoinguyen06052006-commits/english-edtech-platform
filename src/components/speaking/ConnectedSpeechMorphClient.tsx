'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Ear,
  Play,
  Radio,
  Sparkles,
  Volume2,
  Waves,
  Zap,
} from 'lucide-react';
import { FinalConsonantRadar } from '@/components/speaking/FinalConsonantRadar';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CONNECTED_SPEECH_LESSONS,
  ConnectedSpeechLesson,
  ConnectedSpeechPhenomenon,
  PHENOMENON_META,
} from '@/shared/constants/connected-speech-lessons';

const PHENOMENA_ORDER: ConnectedSpeechPhenomenon[] = [
  'linking',
  'elision',
  'assimilation',
  'weak-form',
  'flap-t',
];

export function ConnectedSpeechMorphClient({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const { accent, setAccent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 1.0,
  });

  const [filter, setFilter] = useState<'all' | ConnectedSpeechPhenomenon>('all');
  const [selectedId, setSelectedId] = useState<string>(
    CONNECTED_SPEECH_LESSONS[0]!.id
  );
  // 0 = Textbook slow citation form -> 100 = Fast natural native connected speech
  const [morph, setMorph] = useState<number>(65);
  const [autoMorphing, setAutoMorphing] = useState(false);
  const [radarOpen, setRadarOpen] = useState(false);
  const radarSectionRef = useRef<HTMLDivElement | null>(null);

  const filteredLessons = useMemo(() => {
    if (filter === 'all') return CONNECTED_SPEECH_LESSONS;
    return CONNECTED_SPEECH_LESSONS.filter(
      (item) =>
        item.primaryPhenomenon === filter ||
        item.tokens.some((t) => t.phenomena.includes(filter))
    );
  }, [filter]);

  const activeLesson: ConnectedSpeechLesson = useMemo(() => {
    return (
      filteredLessons.find((l) => l.id === selectedId) ??
      filteredLessons[0] ??
      CONNECTED_SPEECH_LESSONS[0]!
    );
  }, [filteredLessons, selectedId]);

  const activeIndex = useMemo(
    () => filteredLessons.findIndex((l) => l.id === activeLesson.id),
    [filteredLessons, activeLesson.id]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  // Smooth automated sweep 0% -> 100% when user clicks demo button
  useEffect(() => {
    if (!autoMorphing) return;
    let rafId = 0;
    const start = performance.now();
    const duration = 2200;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Ease in-out cubic
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      setMorph(Math.round(eased * 100));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setAutoMorphing(false);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [autoMorphing]);

  const ratio = morph / 100; // 0..1

  const handlePlaySlow = useCallback(() => {
    if (!speechSupported) return;
    setMorph(0);
    // Insert slight pauses between words for crisp citation-form listening
    const spaced = activeLesson.tokens.map((t) => t.written).join(', ');
    speak(spaced, { lang: accent, rate: 0.65 });
  }, [accent, activeLesson.tokens, speak, speechSupported]);

  const handlePlayNatural = useCallback(() => {
    if (!speechSupported) return;
    setMorph(100);
    speak(activeLesson.writtenSentence, { lang: accent, rate: 1.05 });
  }, [accent, activeLesson.writtenSentence, speak, speechSupported]);

  const handleStepLesson = (delta: number) => {
    if (filteredLessons.length === 0) return;
    const nextIdx =
      (activeIndex + delta + filteredLessons.length) % filteredLessons.length;
    setSelectedId(filteredLessons[nextIdx]!.id);
    stop();
  };

  const handleOpenRadar = () => {
    setRadarOpen(true);
    window.setTimeout(() => {
      radarSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  const naturalSpelling =
    accent === 'en-GB'
      ? activeLesson.naturalSpellingUk
      : activeLesson.naturalSpellingUs;

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-[11px] font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                <Waves className="h-3.5 w-3.5" />
                Connected Speech Morph · {CONNECTED_SPEECH_LESSONS.length} Câu Bản Xứ US / UK
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                5 Hiện Tượng Nối Âm · Nuốt Âm · Biến Âm
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎛️ Thanh Trượt Biến Hình Nối Âm cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Kéo thanh trượt từ <strong>0% (Sách giáo khoa)</strong> sang <strong>100% (Người bản xứ nói nhanh)</strong> để nhìn tận mắt chữ bị nuốt, vòng cung nối âm <code className="font-mono font-bold text-emerald-600 dark:text-emerald-300">‿</code> và IPA biến hình theo thời gian thực.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* US / UK Accent Switcher */}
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
                🇺🇸 Anh–Mỹ (US)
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
                🇬🇧 Anh–Anh (UK)
              </button>
            </div>

            <Link
              href="/ipa-lab"
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
            >
              <Ear className="h-3.5 w-3.5" />
              Phòng 44 Âm IPA
            </Link>
          </div>
        </div>

        {/* 5 Phenomenon Filter Chips */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
              filter === 'all'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            Tất cả ({CONNECTED_SPEECH_LESSONS.length})
          </button>
          {PHENOMENA_ORDER.map((ph) => {
            const meta = PHENOMENON_META[ph];
            const active = filter === ph;
            return (
              <button
                key={ph}
                type="button"
                onClick={() => setFilter(ph)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? meta.pillClass
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {meta.labelVi}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Interactive 3-Layer Morph Stage */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900/55">
          {/* Sentence Meta + Prev/Next */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                {activeLesson.cefrLevel} · Câu {activeIndex + 1}/{filteredLessons.length}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${PHENOMENON_META[activeLesson.primaryPhenomenon].pillClass}`}
              >
                {PHENOMENON_META[activeLesson.primaryPhenomenon].labelVi}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepLesson(-1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Trước
              </button>
              <button
                type="button"
                onClick={() => handleStepLesson(1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Tiếp
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Morph Slider (0% -> 100%) */}
          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span className="text-sky-700 dark:text-sky-300">
                📘 Sách giáo khoa (Chậm rõ · 0%)
              </span>
              <span className="rounded-full bg-indigo-600 px-3 py-0.5 font-mono text-xs text-white dark:bg-indigo-500/35 dark:text-indigo-100">
                Biến hình: {morph}%
              </span>
              <span className="text-emerald-700 dark:text-emerald-300">
                ⚡ Người bản xứ nói nhanh (100%)
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={morph}
              onChange={(e) => {
                setAutoMorphing(false);
                setMorph(Number(e.target.value));
              }}
              aria-label="Thanh trượt biến hình nối âm từ 0% đến 100%"
              className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-sky-400 via-purple-500 to-emerald-400 accent-indigo-600"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[0, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAutoMorphing(false);
                      setMorph(preset);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      morph === preset
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/25 dark:text-indigo-200'
                        : 'border-slate-200 bg-white/80 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMorph(0);
                  setAutoMorphing(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-300 bg-purple-50 px-2.5 py-1 text-[11px] font-extrabold text-purple-800 hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
              >
                <Sparkles className="h-3 w-3" />
                Tự động biến hình 0→100%
              </button>
            </div>
          </div>

          {/* 3 SYNCHRONIZED LAYERS */}
          <div className="space-y-4 rounded-3xl border border-slate-200/90 bg-slate-50/75 p-5 dark:border-white/10 dark:bg-slate-800/75">
            {/* LAYER 1: Orthography with elision fade + linking arcs */}
            <div className="space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                Tầng 1 · Chính tả biến hình (Chữ bị nuốt mờ dần · Từ nối kéo sát)
              </p>
              <div className="flex flex-wrap items-end justify-center py-2">
                {activeLesson.tokens.map((tok, idx) => {
                  const isLast = idx === activeLesson.tokens.length - 1;
                  const gapPx = tok.linkToNext
                    ? Math.round(22 - ratio * 16)
                    : Math.round(18 - ratio * 5);

                  return (
                    <React.Fragment key={`${activeLesson.id}-w-${idx}`}>
                      <span className="inline-flex flex-col items-center">
                        <span className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                          {tok.written.split('').map((ch, charIdx) => {
                            const isElided = tok.elidedIndices?.includes(charIdx);
                            if (!isElided) {
                              return <span key={charIdx}>{ch}</span>;
                            }
                            const charOpacity = Math.max(0.2, 1 - ratio * 0.8);
                            return (
                              <span
                                key={charIdx}
                                style={{ opacity: charOpacity }}
                                className={`transition-all duration-150 ${
                                  ratio >= 0.45
                                    ? 'text-amber-500 line-through decoration-amber-400/80 decoration-2 dark:text-amber-300'
                                    : ''
                                }`}
                              >
                                {ch}
                              </span>
                            );
                          })}
                        </span>
                        {tok.casualHint && ratio > 0.4 && (
                          <span
                            style={{ opacity: Math.min(1, (ratio - 0.35) * 1.6) }}
                            className="mt-0.5 rounded-full bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-700 dark:text-purple-200"
                          >
                            → {tok.casualHint}
                          </span>
                        )}
                      </span>

                      {!isLast && (
                        <span
                          style={{ width: `${Math.max(6, gapPx)}px` }}
                          className="relative inline-flex items-end justify-center transition-all duration-150"
                        >
                          {tok.linkToNext && (
                            <span
                              style={{
                                opacity: Math.min(1, ratio * 1.25),
                                transform: `scale(${0.7 + ratio * 0.5})`,
                              }}
                              className="select-none text-lg font-black leading-none text-emerald-500 dark:text-emerald-300"
                              title="Nối âm (Linking)"
                            >
                              ‿
                            </span>
                          )}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Natural Casual Phonetic Spelling Preview */}
              <div
                style={{ opacity: 0.25 + ratio * 0.75 }}
                className="text-center transition-opacity"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/70 bg-emerald-50/80 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                  💬 Tai nghe thực tế ({accent === 'en-GB' ? 'UK' : 'US'}): &ldquo;{naturalSpelling}&rdquo;
                </span>
              </div>
            </div>

            {/* LAYER 2: Citation IPA (fades as morph increases) */}
            <div
              style={{ opacity: Math.max(0.26, 1 - ratio * 0.74) }}
              className="border-t border-slate-200/80 pt-3 text-center transition-opacity dark:border-white/10"
            >
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Tầng 2 · IPA tách rời (Đọc từng từ sách giáo khoa)
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-sm font-semibold text-slate-600 sm:text-base dark:text-slate-300">
                <span>/</span>
                {activeLesson.tokens.map((tok, idx) => (
                  <span
                    key={`${activeLesson.id}-cit-${idx}`}
                    className="rounded-lg bg-slate-200/65 px-2 py-0.5 dark:bg-slate-900/70"
                  >
                    {accent === 'en-GB' ? tok.citationIpaUk : tok.citationIpaUs}
                  </span>
                ))}
                <span>/</span>
              </div>
            </div>

            {/* LAYER 3: Connected Speech IPA (sharpens, scales up, color-coded by phenomenon) */}
            <div
              style={{
                opacity: 0.34 + ratio * 0.66,
                transform: `scale(${0.95 + ratio * 0.08})`,
              }}
              className="border-t border-slate-200/80 pt-3 text-center transition-all duration-150 dark:border-white/10"
            >
              <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                Tầng 3 · IPA nối âm thực tế ({accent === 'en-GB' ? 'Anh–Anh' : 'Anh–Mỹ'})
              </p>
              <div className="flex flex-wrap items-center justify-center gap-0.5 font-mono text-lg font-black sm:text-2xl">
                <span className="text-slate-400">/</span>
                {activeLesson.tokens.map((tok, idx) => {
                  const primaryPh = tok.phenomena[0];
                  const colorCls = primaryPh
                    ? PHENOMENON_META[primaryPh].ipaHighlightClass
                    : 'text-slate-800 dark:text-slate-100';
                  const ipaStr =
                    accent === 'en-GB' ? tok.connectedIpaUk : tok.connectedIpaUs;
                  const isLast = idx === activeLesson.tokens.length - 1;
                  return (
                    <React.Fragment key={`${activeLesson.id}-con-${idx}`}>
                      <span
                        title={
                          primaryPh
                            ? PHENOMENON_META[primaryPh].labelVi
                            : 'Giữ nguyên'
                        }
                        className={`rounded-md px-1 ${colorCls}`}
                      >
                        {ipaStr}
                      </span>
                      {!isLast && tok.linkToNext && (
                        <span className="text-base text-emerald-500 dark:text-emerald-300">
                          ‿
                        </span>
                      )}
                      {!isLast && !tok.linkToNext && (
                        <span className="inline-block w-2" />
                      )}
                    </React.Fragment>
                  );
                })}
                <span className="text-slate-400">/</span>
              </div>

              {/* Color Legend */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold">
                {PHENOMENA_ORDER.map((ph) => (
                  <span
                    key={ph}
                    className={`rounded-full border px-2 py-0.5 ${PHENOMENON_META[ph].pillClass}`}
                  >
                    {PHENOMENON_META[ph].shortLabel}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Audio Action Buttons + Open Radar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!speechSupported}
              onClick={handlePlaySlow}
              className="inline-flex items-center gap-2 rounded-2xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-xs font-extrabold text-sky-800 transition hover:bg-sky-100 disabled:opacity-50 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200"
            >
              <Play className="h-3.5 w-3.5" />
              ▶ Nghe rõ từng từ (0.65x)
            </button>

            <button
              type="button"
              disabled={!speechSupported}
              onClick={handlePlayNatural}
              className="inline-flex items-center gap-2 rounded-2xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5" />
              ⚡ Nghe tốc độ tự nhiên (1.05x)
            </button>

            <button
              type="button"
              onClick={handleOpenRadar}
              className="inline-flex items-center gap-2 rounded-2xl border border-purple-300 bg-purple-50 px-4 py-2.5 text-xs font-extrabold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200"
            >
              <Radio className="h-3.5 w-3.5" />
              Thử đọc &amp; mở Radar âm cuối
              {radarOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Detailed Vietnamese Explanation + UK vs US note */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-xs leading-relaxed dark:border-white/10 dark:bg-slate-800/75">
              <p className="font-extrabold text-slate-900 dark:text-white">
                🇻🇳 Nghĩa: {activeLesson.meaningVi}
              </p>
              <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                {activeLesson.explanationVi}
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/55 p-4 text-xs leading-relaxed dark:border-white/10 dark:bg-slate-900/80">
              <p className="font-extrabold text-indigo-800 dark:text-indigo-200">
                🇺🇸 US vs 🇬🇧 UK Khác Nhau Thế Nào?
              </p>
              <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                {activeLesson.ukVsUsNoteVi}
              </p>
            </div>
          </div>
        </section>

        {/* Right Sidebar: All 27 Sentences List */}
        <aside className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Danh sách câu ({filteredLessons.length})
            </h2>
            <span className="text-[10px] font-bold text-slate-400">
              Chọn để phân tích
            </span>
          </div>

          <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
            {filteredLessons.map((lesson) => {
              const isSelected = lesson.id === activeLesson.id;
              const phMeta = PHENOMENON_META[lesson.primaryPhenomenon];
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    stop();
                    setSelectedId(lesson.id);
                  }}
                  className={`flex w-full items-start justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-purple-400 bg-purple-50 text-purple-950 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-white'
                      : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold">
                      {lesson.writtenSentence}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-emerald-700 dark:text-emerald-300">
                      → {accent === 'en-GB' ? lesson.naturalSpellingUk : lesson.naturalSpellingUs}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {lesson.meaningVi}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                      {lesson.cefrLevel}
                    </span>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${phMeta.pillClass}`}
                    >
                      {phMeta.shortLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Embedded FFT Burst Radar Section (opened via "Thử đọc & mở Radar âm cuối") */}
      {radarOpen && (
        <div ref={radarSectionRef} className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              <Volume2 className="h-4 w-4" />
              Luyện bật âm cuối đi kèm câu &ldquo;{activeLesson.writtenSentence}&rdquo;
            </span>
            <button
              type="button"
              onClick={() => setRadarOpen(false)}
              className="rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300"
            >
              Thu gọn Radar
            </button>
          </div>
          <FinalConsonantRadar suggestedWords={activeLesson.radarWords} />
        </div>
      )}
    </div>
  );
}

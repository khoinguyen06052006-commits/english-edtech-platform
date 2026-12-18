'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Minimize2,
  Maximize2,
  Music2,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Card } from '@/core/entities/flashcard.entity';
import { ReadingParagraph } from '@/core/entities/reading.entity';
import {
  loadAudioPreferences,
  targetRangeAudio,
} from '@/infrastructure/audio/target-range-audio';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';

export interface ReadingSentenceItem {
  id: string;
  paragraphId: string;
  text: string;
  translationVi: string;
}

export type AudioCommutePlaylistSource =
  | {
      kind: 'flashcards';
      title: string;
      cards: Card[];
    }
  | {
      kind: 'reading';
      title: string;
      titleVi?: string;
      paragraphs: ReadingParagraph[];
    };

export interface AudioCommutePlayerProps {
  isOpen: boolean;
  onClose: () => void;
  source: AudioCommutePlaylistSource;
  onReadingSentenceChange?: (sentenceText: string | null, paragraphId: string | null) => void;
}

type CardPlaybackPhase = 'idle' | 'word' | 'pause' | 'meaning' | 'example';
type AccentOption = 'en-US' | 'en-GB';
type SpeedOption = 0.75 | 1.0 | 1.25;
type PauseOption = 1.5 | 2 | 3;
type SleepMinutesOption = 0 | 10 | 20 | 30;

function isEditableElementFocused(target: EventTarget | null): boolean {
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

function splitParagraphSentences(paragraphs: ReadingParagraph[]): ReadingSentenceItem[] {
  const items: ReadingSentenceItem[] = [];
  for (let p = 0; p < paragraphs.length; p += 1) {
    const para = paragraphs[p];
    const parts = para.text
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (let s = 0; s < parts.length; s += 1) {
      items.push({
        id: `${para.id}-s-${s}`,
        paragraphId: para.id,
        text: parts[s],
        translationVi: para.translation_vi,
      });
    }
  }
  return items;
}

function shuffleOrder(length: number): number[] {
  const arr = Array.from({ length }, (_, idx) => idx);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function formatSleepCountdown(secondsLeft: number): string {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AudioCommutePlayer({
  isOpen,
  onClose,
  source,
  onReadingSentenceChange,
}: AudioCommutePlayerProps) {
  const [accent, setAccent] = useState<AccentOption>('en-US');
  const [speed, setSpeed] = useState<SpeedOption>(1.0);
  const [pauseSeconds, setPauseSeconds] = useState<PauseOption>(2);
  const [isShuffled, setIsShuffled] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState<SleepMinutesOption>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [lofiEnabled, setLofiEnabled] = useState(true);
  const [lofiVolume, setLofiVolume] = useState(0.32);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [currentOrderIdx, setCurrentOrderIdx] = useState(0);
  const [cardPhase, setCardPhase] = useState<CardPlaybackPhase>('idle');
  const [pauseCountdownMs, setPauseCountdownMs] = useState(0);

  const {
    isSupported: speechSupported,
    isSpeaking,
    hasVietnameseVoice,
    speakAsync,
    stop: stopSpeech,
  } = useSpeech({ lang: accent, rate: speed });

  const runTokenRef = useRef(0);
  const isPlayingRef = useRef(false);
  const sentenceListRef = useRef<HTMLDivElement | null>(null);

  const readingSentences = useMemo(() => {
    if (source.kind !== 'reading') return [];
    return splitParagraphSentences(source.paragraphs);
  }, [source]);

  const totalItems =
    source.kind === 'flashcards' ? source.cards.length : readingSentences.length;

  const [orderIndices, setOrderIndices] = useState<number[]>(() =>
    Array.from({ length: totalItems }, (_, i) => i)
  );

  // Reset playlist cleanly if source count changes
  useEffect(() => {
    const ordered = Array.from({ length: totalItems }, (_, i) => i);
    setOrderIndices(isShuffled ? shuffleOrder(totalItems) : ordered);
    setCurrentOrderIdx(0);
  }, [totalItems, isShuffled]);

  const activeItemIndex = orderIndices[currentOrderIdx] ?? 0;
  const activeCard =
    source.kind === 'flashcards' ? source.cards[activeItemIndex] ?? null : null;
  const activeSentence =
    source.kind === 'reading'
      ? readingSentences[activeItemIndex] ?? null
      : null;

  // Notify parent Reader if highlighted reading sentence changes
  useEffect(() => {
    if (!onReadingSentenceChange) return;
    if (!isOpen || source.kind !== 'reading' || !activeSentence) {
      onReadingSentenceChange(null, null);
    } else {
      onReadingSentenceChange(activeSentence.text, activeSentence.paragraphId);
    }
  }, [isOpen, source.kind, activeSentence, onReadingSentenceChange]);

  // Keep Lo-Fi background audio engine synced during passive commute playback
  useEffect(() => {
    if (!isOpen) return;
    targetRangeAudio.setPreferences({
      bgmEnabled: lofiEnabled,
      bgmVolume: lofiVolume,
      sfxEnabled: false,
      sfxVolume: 0,
      theme: 'lofi',
    });

    if (isPlaying && lofiEnabled) {
      targetRangeAudio.unlock();
      targetRangeAudio.updateAdaptiveState({
        stage: 'lobby',
        timeLeft: 45,
        streak: 0,
        isFinalQuestion: false,
      });
      targetRangeAudio.setBgmPlaying(true);
    } else {
      targetRangeAudio.setBgmPlaying(false);
    }
  }, [isOpen, isPlaying, lofiEnabled, lofiVolume]);

  // Auto-duck Lo-Fi music smoothly whenever speech is active
  useEffect(() => {
    if (!isOpen) return;
    targetRangeAudio.setSpeechActive(isSpeaking);
    if (isSpeaking) {
      targetRangeAudio.duckForSpeech(2500);
    }
  }, [isOpen, isSpeaking]);

  // Clean up TTS & Lo-Fi audio when closed or unmounted (restoring saved game prefs)
  useEffect(() => {
    if (!isOpen) {
      runTokenRef.current += 1;
      isPlayingRef.current = false;
      setIsPlaying(false);
      setCardPhase('idle');
      setPauseCountdownMs(0);
      stopSpeech();
      targetRangeAudio.stopAll();
      targetRangeAudio.setPreferences(loadAudioPreferences());
      return;
    }

    return () => {
      runTokenRef.current += 1;
      isPlayingRef.current = false;
      stopSpeech();
      targetRangeAudio.stopAll();
      targetRangeAudio.setPreferences(loadAudioPreferences());
    };
  }, [isOpen, stopSpeech]);

  // Sleep Timer Countdown (10 / 20 / 30 min)
  useEffect(() => {
    if (!isOpen || !isPlaying || sleepSecondsLeft === null) return;

    const timer = setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Stop playback gently when sleep timer ends
          runTokenRef.current += 1;
          isPlayingRef.current = false;
          setIsPlaying(false);
          setCardPhase('idle');
          stopSpeech();
          targetRangeAudio.setBgmPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, isPlaying, sleepSecondsLeft, stopSpeech]);

  const handleSelectSleepMinutes = useCallback((mins: SleepMinutesOption) => {
    setSleepMinutes(mins);
    setSleepSecondsLeft(mins > 0 ? mins * 60 : null);
  }, []);

  const sleepWithPauseCountdown = useCallback(
    async (ms: number, token: number): Promise<boolean> => {
      const start = Date.now();
      setPauseCountdownMs(ms);
      while (Date.now() - start < ms) {
        if (runTokenRef.current !== token || !isPlayingRef.current) {
          setPauseCountdownMs(0);
          return false;
        }
        const remaining = Math.max(0, ms - (Date.now() - start));
        setPauseCountdownMs(remaining);
        await new Promise((res) => setTimeout(res, 100));
      }
      setPauseCountdownMs(0);
      return runTokenRef.current === token && isPlayingRef.current;
    },
    []
  );

  // Main Asynchronous Commute Playback Loop
  useEffect(() => {
    if (!isOpen || !isPlaying || totalItems === 0) {
      return;
    }

    const token = ++runTokenRef.current;
    isPlayingRef.current = true;

    const runStep = async () => {
      if (source.kind === 'flashcards') {
        const card = source.cards[activeItemIndex];
        if (!card) return;

        // Step 1: Word pronunciation (EN-US / EN-GB)
        setCardPhase('word');
        const wordStatus = await speakAsync(card.frontText, {
          lang: accent,
          rate: speed,
        });
        if (
          runTokenRef.current !== token ||
          !isPlayingRef.current ||
          wordStatus === 'cancelled'
        ) {
          return;
        }

        // Step 2: Configurable Recall Pause (1.5s / 2s / 3s)
        setCardPhase('pause');
        const stayedAfterPause = await sleepWithPauseCountdown(
          Math.round(pauseSeconds * 1000),
          token
        );
        if (!stayedAfterPause) return;

        // Step 3: Vietnamese meaning (speech if supported, visual display pause otherwise)
        setCardPhase('meaning');
        const viStatus = await speakAsync(card.backText, {
          lang: 'vi-VN',
          rate: Math.min(1.15, speed + 0.05),
        });
        if (
          runTokenRef.current !== token ||
          !isPlayingRef.current ||
          viStatus === 'cancelled'
        ) {
          return;
        }
        if (viStatus === 'no-voice') {
          const stayedVi = await sleepWithPauseCountdown(1800, token);
          if (!stayedVi) return;
        } else {
          const briefGap = await sleepWithPauseCountdown(400, token);
          if (!briefGap) return;
        }

        // Step 4: English example sentence
        if (card.exampleSentence && card.exampleSentence.trim()) {
          setCardPhase('example');
          const exStatus = await speakAsync(card.exampleSentence, {
            lang: accent,
            rate: speed,
          });
          if (
            runTokenRef.current !== token ||
            !isPlayingRef.current ||
            exStatus === 'cancelled'
          ) {
            return;
          }
          const endGap = await sleepWithPauseCountdown(750, token);
          if (!endGap) return;
        }

        // Advance smoothly to next card (loop playlist)
        setCardPhase('idle');
        setCurrentOrderIdx((prev) => (prev + 1) % totalItems);
      } else {
        // Reading Mode: sentence-by-sentence playback
        const item = readingSentences[activeItemIndex];
        if (!item) return;

        setCardPhase('word');
        const status = await speakAsync(item.text, {
          lang: accent,
          rate: speed,
        });
        if (
          runTokenRef.current !== token ||
          !isPlayingRef.current ||
          status === 'cancelled'
        ) {
          return;
        }

        const gapOk = await sleepWithPauseCountdown(650, token);
        if (!gapOk) return;

        if (currentOrderIdx + 1 >= totalItems) {
          // Completed reading article -> stop cleanly at end (or wait, wrap to start on play)
          setCurrentOrderIdx(0);
          isPlayingRef.current = false;
          setIsPlaying(false);
          setCardPhase('idle');
        } else {
          setCurrentOrderIdx((prev) => prev + 1);
        }
      }
    };

    void runStep();

    return () => {
      runTokenRef.current += 1;
    };
  }, [
    isOpen,
    isPlaying,
    totalItems,
    source,
    activeItemIndex,
    currentOrderIdx,
    readingSentences,
    accent,
    speed,
    pauseSeconds,
    speakAsync,
    sleepWithPauseCountdown,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (totalItems === 0) return;
    targetRangeAudio.unlock();
    if (isPlaying) {
      runTokenRef.current += 1;
      isPlayingRef.current = false;
      setIsPlaying(false);
      setCardPhase('idle');
      setPauseCountdownMs(0);
      stopSpeech();
    } else {
      if (sleepMinutes > 0 && (sleepSecondsLeft === null || sleepSecondsLeft <= 0)) {
        setSleepSecondsLeft(sleepMinutes * 60);
      }
      isPlayingRef.current = true;
      setIsPlaying(true);
    }
  }, [isPlaying, totalItems, stopSpeech, sleepMinutes, sleepSecondsLeft]);

  const handleStep = useCallback(
    (delta: number) => {
      if (totalItems === 0) return;
      runTokenRef.current += 1;
      stopSpeech();
      setPauseCountdownMs(0);
      setCardPhase('idle');
      setCurrentOrderIdx((prev) => (prev + delta + totalItems) % totalItems);
    },
    [totalItems, stopSpeech]
  );

  // Keyboard shortcuts (`Space` Play/Pause, `ArrowLeft`/`ArrowRight` step) blocked in editable inputs
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableElementFocused(event.target)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === ' ') {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleStep(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleStep(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, handleTogglePlay, handleStep]);

  if (!isOpen) return null;

  // Compact Floating Mini-Bar when minimized
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-[min(92vw,390px)] rounded-2xl border border-indigo-200/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/90">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow">
              <Headphones className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                {source.kind === 'flashcards'
                  ? activeCard?.frontText ?? source.title
                  : `Đọc câu ${currentOrderIdx + 1}/${totalItems}`}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {isPlaying
                  ? cardPhase === 'pause'
                    ? `Nhớ nghĩa (${(pauseCountdownMs / 1000).toFixed(1)}s)`
                    : 'Đang phát thụ động...'
                  : 'Đang tạm dừng (Space)'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Mục trước"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow hover:bg-indigo-700"
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Mục tiếp theo"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Phóng to trình nghe"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/20"
              aria-label="Đóng trình nghe"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Expanded Audio Commute Studio Modal
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Trình Nghe Thụ Động Audio Commute"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/90">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-sky-500 to-teal-500 text-white shadow">
              <Headphones className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  🎧 Chế độ Nghe Thụ Động (Audio Commute)
                </span>
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {source.title} · Mục {Math.min(currentOrderIdx + 1, totalItems)} /{' '}
                {totalItems}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Thu gọn thành mini-bar"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-slate-300 dark:hover:bg-rose-500/20"
              title="Đóng (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {!speechSupported && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200">
              Trình duyệt này chưa bật Web Speech API — hệ thống vẫn hiển thị
              chữ và hẹn giờ tự chạy tuần tự để bạn đọc theo.
            </div>
          )}

          {/* Now Playing Display */}
          {source.kind === 'flashcards' ? (
            activeCard ? (
              <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/80 p-6 text-center shadow-inner dark:border-white/10 dark:bg-gradient-to-br dark:from-slate-800/85 dark:via-slate-900/90 dark:to-indigo-950/60">
                {/* Active Step Pill Indicator */}
                <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
                  {(
                    [
                      { id: 'word', label: `1. Từ (${accent})` },
                      { id: 'pause', label: `2. Ngẫm ${pauseSeconds}s` },
                      { id: 'meaning', label: '3. Nghĩa Việt' },
                      { id: 'example', label: '4. Câu ví dụ' },
                    ] as const
                  ).map((step) => {
                    const active = cardPhase === step.id;
                    return (
                      <span
                        key={step.id}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-400/40'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {step.label}
                      </span>
                    );
                  })}
                </div>

                <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  {activeCard.frontText}
                </h2>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  {activeCard.ipa && (
                    <span className="rounded-full bg-slate-100 px-3 py-0.5 font-mono text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {activeCard.ipa}
                    </span>
                  )}
                  {activeCard.partOfSpeech && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                      {activeCard.partOfSpeech}
                    </span>
                  )}
                </div>

                {cardPhase === 'pause' && (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-4 py-1 text-xs font-black text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200">
                    <Clock className="h-3.5 w-3.5" />
                    Hãy nhớ lại nghĩa tiếng Việt:{' '}
                    {(pauseCountdownMs / 1000).toFixed(1)}s
                  </div>
                )}

                <div
                  className={`mt-5 rounded-2xl border p-4 transition-all ${
                    cardPhase === 'meaning'
                      ? 'border-emerald-400 bg-emerald-50/90 ring-2 ring-emerald-400/30 dark:border-emerald-500/60 dark:bg-emerald-950/35'
                      : 'border-slate-200/80 bg-white/80 dark:border-white/10 dark:bg-slate-900/65'
                  }`}
                >
                  <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 sm:text-xl">
                    {activeCard.backText}
                  </p>
                  {!hasVietnameseVoice && (
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                      (Hiển thị nghĩa lớn trực quan — trình duyệt chưa cài giọng đọc vi-VN)
                    </p>
                  )}
                </div>

                {activeCard.exampleSentence && (
                  <div
                    className={`mt-3 rounded-2xl border p-3.5 text-left transition-all ${
                      cardPhase === 'example'
                        ? 'border-sky-400 bg-sky-50/90 ring-2 ring-sky-400/30 dark:border-sky-500/60 dark:bg-sky-950/35'
                        : 'border-slate-200/80 bg-white/70 dark:border-white/10 dark:bg-slate-900/55'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      “{activeCard.exampleSentence}”
                    </p>
                    {activeCard.exampleTranslation && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {activeCard.exampleTranslation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                Bộ thẻ hiện chưa có từ vựng nào để phát.
              </div>
            )
          ) : (
            /* Reading Mode Live Sentence Highlighter */
            <div className="space-y-3">
              {activeSentence && (
                <div className="rounded-2xl border border-sky-300/80 bg-sky-50/80 p-4 dark:border-sky-500/40 dark:bg-sky-950/35">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    Đang đọc câu {currentOrderIdx + 1} / {totalItems} ({accent})
                  </p>
                  <p className="mt-1.5 text-base font-extrabold leading-relaxed text-slate-900 dark:text-white">
                    {activeSentence.text}
                  </p>
                  <p className="mt-2 border-t border-sky-200/70 pt-2 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                    {activeSentence.translationVi}
                  </p>
                </div>
              )}

              <div
                ref={sentenceListRef}
                className="max-h-48 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-slate-900/70"
              >
                {readingSentences.map((item, sIdx) => {
                  const isCurrent = item.id === activeSentence?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const orderPos = orderIndices.indexOf(sIdx);
                        if (orderPos >= 0) {
                          runTokenRef.current += 1;
                          stopSpeech();
                          setCurrentOrderIdx(orderPos);
                          if (!isPlaying) {
                            isPlayingRef.current = true;
                            setIsPlaying(true);
                          }
                        }
                      }}
                      className={`block w-full rounded-xl px-3 py-2 text-left text-xs transition-all ${
                        isCurrent
                          ? 'bg-sky-600 font-bold text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800/75'
                      }`}
                    >
                      <span className="mr-1.5 opacity-60">{sIdx + 1}.</span>
                      {item.text}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Transport Controls */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setIsShuffled((prev) => !prev)}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                isShuffled
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
              title="Trộn ngẫu nhiên (Shuffle)"
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              aria-label="Bài trước"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <Button
              type="button"
              disabled={totalItems === 0}
              onClick={handleTogglePlay}
              className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white shadow-lg transition-transform hover:scale-105"
              aria-label={isPlaying ? 'Tạm dừng (Space)' : 'Bắt đầu nghe (Space)'}
            >
              {isPlaying ? (
                <Pause className="h-6 w-6" />
              ) : (
                <Play className="h-6 w-6 ml-0.5" />
              )}
            </Button>

            <button
              type="button"
              onClick={() => handleStep(1)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              aria-label="Bài tiếp theo"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
              <span>Space</span>
            </div>
          </div>

          {/* Settings Grid: Speed, Accent, Pause, Sleep Timer & Lo-Fi BGM */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/55 sm:grid-cols-2">
            {/* Speed + Accent */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tốc độ đọc &amp; Giọng đọc
              </p>
              <div className="flex flex-wrap gap-1.5">
                {([0.75, 1.0, 1.25] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeed(spd)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                      speed === spd
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
                {(['en-US', 'en-GB'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setAccent(acc)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                      accent === acc
                        ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {acc === 'en-US' ? '🇺🇸 US' : '🇬🇧 UK'}
                  </button>
                ))}
              </div>
            </div>

            {/* Pause Duration (Flashcard) + Sleep Timer */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {source.kind === 'flashcards'
                  ? 'Khoảng nghỉ nhớ nghĩa · Hẹn giờ ngủ'
                  : 'Hẹn giờ tự tắt (Sleep Timer)'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {source.kind === 'flashcards' &&
                  ([1.5, 2, 3] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setPauseSeconds(sec)}
                      className={`rounded-lg border px-2 py-1 text-xs font-bold transition-all ${
                        pauseSeconds === sec
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}

                {([0, 10, 20, 30] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectSleepMinutes(mins)}
                    className={`rounded-lg border px-2 py-1 text-xs font-bold transition-all ${
                      sleepMinutes === mins
                        ? 'border-purple-500 bg-purple-50 text-purple-700 dark:border-purple-400/60 dark:bg-purple-500/20 dark:text-purple-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {mins === 0 ? 'Không hẹn' : `${mins}p`}
                  </button>
                ))}
              </div>
              {sleepSecondsLeft !== null && sleepSecondsLeft > 0 && (
                <p className="text-[11px] font-bold text-purple-600 dark:text-purple-300">
                  ⏰ Tự dừng sau: {formatSleepCountdown(sleepSecondsLeft)}
                </p>
              )}
            </div>

            {/* Lo-Fi BGM + Auto Ducking Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-white/10 sm:col-span-2">
              <button
                type="button"
                onClick={() => setLofiEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                  lofiEnabled
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {lofiEnabled ? (
                  <Music2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                Nhạc Lo-Fi nền (tự hạ nhỏ khi đọc): {lofiEnabled ? 'BẬT' : 'TẮT'}
              </button>

              {lofiEnabled && (
                <div className="flex items-center gap-2">
                  <Volume2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <input
                    type="range"
                    min={0.1}
                    max={0.8}
                    step={0.05}
                    value={lofiVolume}
                    onChange={(e) => setLofiVolume(Number.parseFloat(e.target.value))}
                    aria-label="Âm lượng nhạc Lo-Fi"
                    className="h-1.5 w-28 accent-indigo-600"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

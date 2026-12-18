'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  ExternalLink,
  FileText,
  Flame,
  Headphones,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Card } from '@/core/entities/flashcard.entity';
import type { StudyRoomServerData } from '@/infrastructure/queries/study-room.queries';
import {
  AMBIENT_CHANNELS,
  AMBIENT_PRESETS,
  AmbientChannelId,
  AmbientVolumes,
  StudyRoomAmbientMixer,
  ZERO_AMBIENT_VOLUMES,
} from '@/lib/audio/ambient-mixer';
import { fetchTargetRangeCardsAction } from '@/presentation/actions/game.actions';
import { recordPomodoroFocusSessionAction } from '@/presentation/actions/study-room.actions';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import { OfflineVaultStatusPill } from '@/presentation/components/features/offline/OfflineVaultPanel';
import { StudyCatCompanion } from '@/presentation/components/features/companion/StudyCatCompanion';
import {
  ComboboxDeckItem,
  DeckSearchCombobox,
} from '@/presentation/components/features/games/DeckSearchCombobox';
import { useSpeech } from '@/presentation/hooks/useSpeech';

type PomodoroPresetKey = '25_5' | '50_10' | 'custom';
type PomodoroPhase = 'focus' | 'break';

const STUDY_ROOM_FOCUS_LOG_KEY = 'linguacore_study_room_focus_log_v1';

interface LocalFocusDailyLog {
  date: string;
  sessionsCompleted: number;
  totalFocusMinutes: number;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadLocalFocusLog(): LocalFocusDailyLog {
  const today = getTodayIso();
  if (typeof window === 'undefined') {
    return { date: today, sessionsCompleted: 0, totalFocusMinutes: 0 };
  }
  try {
    const raw = window.localStorage.getItem(STUDY_ROOM_FOCUS_LOG_KEY);
    if (!raw) {
      return { date: today, sessionsCompleted: 0, totalFocusMinutes: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<LocalFocusDailyLog>;
    if (parsed.date !== today) {
      return { date: today, sessionsCompleted: 0, totalFocusMinutes: 0 };
    }
    return {
      date: today,
      sessionsCompleted: Math.max(0, Number(parsed.sessionsCompleted) || 0),
      totalFocusMinutes: Math.max(0, Number(parsed.totalFocusMinutes) || 0),
    };
  } catch {
    return { date: today, sessionsCompleted: 0, totalFocusMinutes: 0 };
  }
}

function saveLocalFocusLog(log: LocalFocusDailyLog): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDY_ROOM_FOCUS_LOG_KEY, JSON.stringify(log));
  } catch {
    // Ignore storage quota errors
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusStudyRoomClient({
  initialData,
}: {
  initialData: StudyRoomServerData;
}) {
  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech();

  // Ambient Mixer State (AudioContext strictly lazy via user click)
  const mixerRef = useRef<StudyRoomAmbientMixer | null>(null);
  const [volumes, setVolumes] = useState<AmbientVolumes>({
    ...ZERO_AMBIENT_VOLUMES,
  });
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  // Pomodoro State
  const [presetKey, setPresetKey] = useState<PomodoroPresetKey>('25_5');
  const [customFocusMin, setCustomFocusMin] = useState(30);
  const [customBreakMin, setCustomBreakMin] = useState(5);
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [focusLog, setFocusLog] = useState<LocalFocusDailyLog>({
    date: getTodayIso(),
    sessionsCompleted: 0,
    totalFocusMinutes: 0,
  });
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Pinned Quick Flashcard Widget State
  const [pinnedDeckId, setPinnedDeckId] = useState<string>(
    initialData.decks[0]?.id ?? ''
  );
  const [pinnedCards, setPinnedCards] = useState<Card[]>([]);
  const [isLoadingDeck, setIsLoadingDeck] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const getMixer = useCallback((): StudyRoomAmbientMixer => {
    if (!mixerRef.current) {
      mixerRef.current = new StudyRoomAmbientMixer();
    }
    return mixerRef.current;
  }, []);

  // Load daily focus log on mount & strictly dispose audio nodes on unmount
  useEffect(() => {
    setFocusLog(loadLocalFocusLog());
    return () => {
      stopSpeech();
      if (mixerRef.current) {
        mixerRef.current.dispose();
        mixerRef.current = null;
      }
    };
  }, [stopSpeech]);

  const activeFocusMinutes = useMemo(() => {
    if (presetKey === '25_5') return 25;
    if (presetKey === '50_10') return 50;
    return Math.max(5, Math.min(120, customFocusMin || 25));
  }, [presetKey, customFocusMin]);

  const activeBreakMinutes = useMemo(() => {
    if (presetKey === '25_5') return 5;
    if (presetKey === '50_10') return 10;
    return Math.max(1, Math.min(30, customBreakMin || 5));
  }, [presetKey, customBreakMin]);

  const phaseTotalSeconds =
    (phase === 'focus' ? activeFocusMinutes : activeBreakMinutes) * 60;

  // Handle phase completion cleanly (chime + sync focus log + auto switch phase)
  const handlePhaseComplete = useCallback(
    async (completedPhase: PomodoroPhase) => {
      const mixer = getMixer();
      mixer.playPomodoroChime(
        completedPhase === 'focus' ? 'focus_done' : 'break_done'
      );

      if (completedPhase === 'focus') {
        const nextLog: LocalFocusDailyLog = {
          date: getTodayIso(),
          sessionsCompleted: focusLog.sessionsCompleted + 1,
          totalFocusMinutes: focusLog.totalFocusMinutes + activeFocusMinutes,
        };
        setFocusLog(nextLog);
        saveLocalFocusLog(nextLog);
        setSyncNotice(
          `🎉 Tuyệt vời! Đã hoàn thành phiên tập trung ${activeFocusMinutes} phút — chuyển sang nghỉ giải lao ${activeBreakMinutes} phút.`
        );

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          void enqueueOfflineStudyLog(activeFocusMinutes).then(() => {
            setSyncNotice(
              `✈️ Đang ngoại tuyến: đã lưu ${activeFocusMinutes} phút tập trung vào Két sắt IndexedDB và sẽ tự đồng bộ khi có mạng.`
            );
          });
        } else {
          void recordPomodoroFocusSessionAction({
            focusMinutes: activeFocusMinutes,
          })
            .then((res) => {
              if (res.ok) {
                setSyncNotice(
                  `🎉 Đã cộng ${res.recordedMinutes} phút tập trung vào nhật ký học hôm nay${
                    res.currentStreak ? ` (Streak: ${res.currentStreak} ngày)` : ''
                  }!`
                );
              } else {
                void enqueueOfflineStudyLog(activeFocusMinutes);
              }
            })
            .catch(() => {
              void enqueueOfflineStudyLog(activeFocusMinutes).then(() => {
                setSyncNotice(
                  `✈️ Mất mạng tạm thời: đã lưu ${activeFocusMinutes} phút tập trung vào Két sắt ngoại tuyến.`
                );
              });
            });
        }

        setPhase('break');
        setSecondsLeft(activeBreakMinutes * 60);
        setIsRunning(false);
      } else {
        setSyncNotice('✨ Hết giờ nghỉ giải lao — sẵn sàng vào phiên tập trung mới!');
        setPhase('focus');
        setSecondsLeft(activeFocusMinutes * 60);
        setIsRunning(false);
      }
    },
    [activeBreakMinutes, activeFocusMinutes, focusLog, getMixer]
  );

  // Pomodoro countdown ticker
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handlePhaseComplete(phase);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, phase, handlePhaseComplete]);

  // Apply Pomodoro mode switch
  const handleSelectPomodoroPreset = (key: PomodoroPresetKey) => {
    setPresetKey(key);
    setIsRunning(false);
    setPhase('focus');
    const nextMins =
      key === '25_5'
        ? 25
        : key === '50_10'
          ? 50
          : Math.max(5, Math.min(120, customFocusMin || 25));
    setSecondsLeft(nextMins * 60);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(
      (phase === 'focus' ? activeFocusMinutes : activeBreakMinutes) * 60
    );
  };

  const handleTogglePhase = () => {
    const nextPhase: PomodoroPhase = phase === 'focus' ? 'break' : 'focus';
    setIsRunning(false);
    setPhase(nextPhase);
    setSecondsLeft(
      (nextPhase === 'focus' ? activeFocusMinutes : activeBreakMinutes) * 60
    );
  };

  // Ambient Mixer Controls (all user-gesture triggered)
  const handleChannelChange = (channelId: AmbientChannelId, val: number) => {
    const mixer = getMixer();
    setActivePresetId(null);
    setVolumes((prev) => ({ ...prev, [channelId]: val }));
    if (isMuted && val > 0) {
      setIsMuted(false);
      mixer.setMuted(false);
    }
    mixer.setChannelVolume(channelId, val);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = AMBIENT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const mixer = getMixer();
    setActivePresetId(preset.id);
    setVolumes({ ...preset.volumes });
    if (isMuted) {
      setIsMuted(false);
      mixer.setMuted(false);
    }
    mixer.applyVolumes(preset.volumes);
  };

  const handleSilenceAll = () => {
    const mixer = getMixer();
    setActivePresetId(null);
    setVolumes({ ...ZERO_AMBIENT_VOLUMES });
    mixer.applyVolumes(ZERO_AMBIENT_VOLUMES);
  };

  const handleToggleMasterMute = () => {
    const mixer = getMixer();
    const next = !isMuted;
    setIsMuted(next);
    mixer.setMuted(next);
  };

  // Load pinned deck cards on selection
  const loadPinnedDeck = useCallback(async (deckId: string) => {
    if (!deckId) {
      setPinnedCards([]);
      return;
    }
    setIsLoadingDeck(true);
    setCardIndex(0);
    setIsFlipped(false);
    const res = await fetchTargetRangeCardsAction({
      source: 'deck',
      deckId,
    });
    setIsLoadingDeck(false);
    if (res.ok) {
      setPinnedCards(res.cards);
    } else {
      setPinnedCards([]);
    }
  }, []);

  useEffect(() => {
    if (pinnedDeckId) {
      void loadPinnedDeck(pinnedDeckId);
    }
  }, [pinnedDeckId, loadPinnedDeck]);

  const handleSelectPinnedDeck = (deck: ComboboxDeckItem) => {
    setPinnedDeckId(deck.id);
  };

  const handleShufflePinnedCards = () => {
    setPinnedCards((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCardIndex(0);
    setIsFlipped(false);
  };

  const activeChannelsCount = useMemo(
    () =>
      Object.values(volumes).filter((v) => v > 0).length,
    [volumes]
  );

  const progressPercent =
    phaseTotalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((phaseTotalSeconds - secondsLeft) / phaseTotalSeconds) * 100)
          )
        )
      : 0;

  const currentCard = pinnedCards[cardIndex] ?? null;

  const catStudyMood: 'studying' | 'resting' | undefined =
    phase === 'break' ? 'resting' : isRunning ? 'studying' : undefined;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Headphones className="h-3.5 w-3.5" />
                Focus Study Room · 6 Kênh Âm Thanh Thuần Web Audio
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                Zero MP3 · Không giật lag · Tiết kiệm băng thông
              </span>
              <OfflineVaultStatusPill />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Phòng Tự Học Đa Âm Thanh của {initialData.userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Trộn âm thanh mưa rơi, lửa trại, sóng biển, gió đêm, tiếng quán cà phê và nhạc Lo-Fi kết hợp đồng hồ Pomodoro và ghim bộ Flashcard lật nhanh ngay tại chỗ.
            </p>
          </div>

          {/* Today's Focus Counters */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2 text-center dark:border-emerald-400/30 dark:bg-emerald-500/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Hôm nay
              </p>
              <p className="text-base font-black text-emerald-900 dark:text-emerald-100">
                {focusLog.totalFocusMinutes} phút
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-center dark:border-amber-400/30 dark:bg-amber-500/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Phiên xong
              </p>
              <p className="inline-flex items-center gap-1 text-base font-black text-amber-900 dark:text-amber-100">
                <Flame className="h-4 w-4 text-amber-500" />
                {focusLog.sessionsCompleted}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Focus Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Pomodoro Timer + 6-Layer Ambient Mixer */}
        <div className="space-y-6 lg:col-span-7">
          {/* Pomodoro Focus Timer Card */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${
                    phase === 'focus'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200'
                  }`}
                >
                  {phase === 'focus' ? (
                    <>
                      <Clock className="h-3.5 w-3.5" />
                      Phiên Tập Trung ({activeFocusMinutes}p)
                    </>
                  ) : (
                    <>
                      <Coffee className="h-3.5 w-3.5" />
                      Nghỉ Giải Lao ({activeBreakMinutes}p)
                    </>
                  )}
                </span>
              </div>

              {/* Preset Selector */}
              <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                {(
                  [
                    { key: '25_5', label: '25 / 5' },
                    { key: '50_10', label: '50 / 10' },
                    { key: 'custom', label: 'Tùy chỉnh' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectPomodoroPreset(opt.key)}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      presetKey === opt.key
                        ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {presetKey === 'custom' && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75">
                <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                  <span>Học (phút):</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={customFocusMin}
                    onChange={(e) => {
                      const val = Math.max(5, Math.min(120, Number(e.target.value) || 25));
                      setCustomFocusMin(val);
                      if (!isRunning && phase === 'focus') {
                        setSecondsLeft(val * 60);
                      }
                    }}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-mono font-bold text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                  />
                </label>
                <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                  <span>Nghỉ (phút):</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={customBreakMin}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(30, Number(e.target.value) || 5));
                      setCustomBreakMin(val);
                      if (!isRunning && phase === 'break') {
                        setSecondsLeft(val * 60);
                      }
                    }}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-mono font-bold text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                  />
                </label>
              </div>
            )}

            {/* Giant Countdown Display */}
            <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-emerald-50/50 px-4 py-7 text-center dark:border-white/10 dark:from-slate-800/75 dark:via-slate-900/70 dark:to-emerald-950/30">
              <p className="font-mono text-6xl font-black tracking-tight text-slate-900 sm:text-7xl dark:text-white">
                {formatClock(secondsLeft)}
              </p>

              {/* Progress Bar */}
              <div className="mt-5 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    phase === 'focus'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      : 'bg-gradient-to-r from-sky-500 to-indigo-400'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSyncNotice(null);
                    setIsRunning((v) => !v);
                  }}
                  className={`inline-flex items-center gap-2 rounded-2xl border-b-4 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:translate-y-0.5 ${
                    isRunning
                      ? 'border-amber-700 bg-amber-500 hover:bg-amber-600'
                      : 'border-emerald-700 bg-emerald-500 hover:bg-emerald-600'
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      {secondsLeft < phaseTotalSeconds ? 'Tiếp tục' : 'Bắt đầu'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại
                </button>

                <button
                  type="button"
                  onClick={handleTogglePhase}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                >
                  {phase === 'focus' ? 'Chuyển sang Nghỉ' : 'Quay lại Học'}
                </button>

                <button
                  type="button"
                  onClick={() => getMixer().playPomodoroChime('focus_done')}
                  title="Nghe thử chuông báo hết phiên"
                  className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
                >
                  🔔 Thử chuông
                </button>
              </div>

              {syncNotice && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{syncNotice}</span>
                </div>
              )}
            </div>
          </section>

          {/* 6-Layer Procedural Ambient Audio Mixer */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                  <Sliders className="h-4 w-4 text-emerald-500 dark:text-emerald-300" />
                  Bộ Trộn 6 Lớp Âm Thanh Tập Trung
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {activeChannelsCount > 0 && !isMuted
                    ? `Đang phát ${activeChannelsCount}/6 kênh nền thuần Web Audio API`
                    : 'Chọn 1 preset nhanh hoặc kéo thanh trượt bên dưới để bật âm thanh.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMasterMute}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                    isMuted
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                  }`}
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="h-4 w-4" />
                      Đang tắt tiếng
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4" />
                      Âm thanh tổng: Bật
                    </>
                  )}
                </button>

                {activeChannelsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleSilenceAll}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
                  >
                    Đưa về 0%
                  </button>
                )}
              </div>
            </div>

            {/* 3 Quick Soundscape Presets */}
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {AMBIENT_PRESETS.map((preset) => {
                const selected = activePresetId === preset.id && !isMuted;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 ${
                      selected
                        ? 'border-emerald-400 bg-emerald-50/90 shadow-xs dark:border-emerald-400/50 dark:bg-emerald-500/20'
                        : 'border-slate-200/80 bg-slate-50/80 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{preset.emoji}</span>
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {preset.label}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* 6 Independent Channel Sliders */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {AMBIENT_CHANNELS.map((ch) => {
                const val = volumes[ch.id];
                const isActive = val > 0 && !isMuted;
                return (
                  <div
                    key={ch.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      isActive
                        ? 'border-emerald-300/90 bg-emerald-50/60 dark:border-emerald-400/40 dark:bg-slate-800/90'
                        : 'border-slate-200/80 bg-slate-50/70 dark:border-white/10 dark:bg-slate-800/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="text-xl">{ch.emoji}</span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                            {ch.label}
                          </p>
                          <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                            {ch.subtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-extrabold ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                            : 'bg-slate-200/70 text-slate-500 dark:bg-slate-900/80 dark:text-slate-400'
                        }`}
                      >
                        {val}%
                      </span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      aria-label={`Âm lượng ${ch.label}`}
                      onChange={(e) =>
                        handleChannelChange(ch.id, Number(e.target.value))
                      }
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-500 dark:bg-slate-700"
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Study Cat Companion + Pinned Quick Flashcards + Reading Links */}
        <div className="space-y-6 lg:col-span-5">
          {/* Study Cat Companion reacting to Focus vs Break */}
          <StudyCatCompanion
            totalWords={initialData.totalLearnedWords}
            reviewedToday={initialData.reviewedToday}
            dailyWordGoal={initialData.dailyWordGoal}
            unlockedAccessories={initialData.unlockedAccessories}
            compact
            forceVisible
            studyMood={catStudyMood}
          />

          {/* Pinned Quick Flashcard Flipper */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Ghim Bộ Flashcard Lật Nhanh
                </h2>
              </div>
              {pinnedCards.length > 1 && (
                <button
                  type="button"
                  onClick={handleShufflePinnedCards}
                  title="Xáo trộn thẻ"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300"
                >
                  <Shuffle className="h-3 w-3" />
                  Xáo trộn
                </button>
              )}
            </div>

            {/* Searchable Deck Selector */}
            <div className="mt-3">
              <DeckSearchCombobox
                decks={initialData.decks}
                selectedDeckId={pinnedDeckId}
                onSelectDeck={handleSelectPinnedDeck}
              />
            </div>

            {/* Mini Interactive Flashcard */}
            <div className="mt-4">
              {isLoadingDeck ? (
                <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-500" />
                  Đang tải bộ thẻ ghim...
                </div>
              ) : !currentCard ? (
                <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-400">
                  Chọn một bộ thẻ ở trên để ôn lật thẻ nhẹ nhàng ngay cạnh đồng hồ Pomodoro.
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsFlipped((v) => !v)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsFlipped((v) => !v);
                      }
                    }}
                    className={`flex min-h-[196px] cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-all ${
                      isFlipped
                        ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/45 dark:bg-emerald-950/35'
                        : 'border-indigo-200/90 bg-gradient-to-br from-indigo-50/60 via-white to-sky-50/50 dark:border-white/15 dark:from-slate-800/85 dark:via-slate-800/75 dark:to-indigo-950/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-slate-600 dark:bg-slate-900/75 dark:text-slate-300">
                        Thẻ {cardIndex + 1} / {pinnedCards.length} ·{' '}
                        {isFlipped ? 'Nghĩa & Ví dụ' : 'Mặt từ vựng'}
                      </span>

                      {speechSupported && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speak(currentCard.frontText, {
                              lang: 'en-US',
                              rate: 0.92,
                            });
                          }}
                          aria-label="Nghe phát âm"
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-400/40 dark:bg-slate-900/80 dark:text-indigo-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe
                        </button>
                      )}
                    </div>

                    {!isFlipped ? (
                      <div className="my-4 text-center">
                        <p className="text-2xl font-black text-slate-900 dark:text-white">
                          {currentCard.frontText}
                        </p>
                        <div className="mt-1.5 flex items-center justify-center gap-2 text-xs">
                          {currentCard.ipa && (
                            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                              {currentCard.ipa}
                            </span>
                          )}
                          {currentCard.partOfSpeech && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
                              {currentCard.partOfSpeech}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="my-3 space-y-2 text-center">
                        <p className="text-lg font-extrabold text-emerald-900 dark:text-emerald-200">
                          {currentCard.backText}
                        </p>
                        {currentCard.exampleSentence && (
                          <p className="text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">
                            &ldquo;{currentCard.exampleSentence}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-center text-[11px] font-semibold text-slate-400 dark:text-slate-400">
                      Chạm vào thẻ để lật {isFlipped ? 'về mặt trước' : 'xem nghĩa'}
                    </p>
                  </div>

                  {/* Card Nav Controls */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setCardIndex(
                          (prev) =>
                            (prev - 1 + pinnedCards.length) % pinnedCards.length
                        );
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Thẻ trước
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setCardIndex((prev) => (prev + 1) % pinnedCards.length);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
                    >
                      Thẻ tiếp
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Uninterrupted Reading Shortcuts (open in new tab to keep Study Room audio running) */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-500 dark:text-emerald-300" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Mở học liệu song song (giữ nguyên âm thanh nền)
              </h2>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Mở ở tab mới để vừa đọc bài báo / bài đọc phân cấp vừa nghe mưa &amp; Lo-Fi từ phòng tự học này.
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <Link
                href="/my-reader"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-3 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Phòng My Reader
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </Link>

              <Link
                href="/reading"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  240 Bài Đọc A1–C2
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

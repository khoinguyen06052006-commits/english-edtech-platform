'use client';

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AMBIENT_PRESETS,
  AmbientChannelId,
  AmbientVolumes,
  StudyRoomAmbientMixer,
  ZERO_AMBIENT_VOLUMES,
} from '@/lib/audio/ambient-mixer';
import {
  SPEECH_DUCK_EVENT,
  SpeechDuckDetail,
} from '@/lib/audio/speech-ducking';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import { recordPomodoroFocusSessionAction } from '@/presentation/actions/study-room.actions';

export type PomodoroPresetKey = '25_5' | '50_10' | 'custom';
export type PomodoroPhase = 'focus' | 'break';
export type PomodoroStatus = 'idle' | 'focus' | 'break' | 'paused';
export type QuickAmbientPresetId = 'rain' | 'cafe' | 'campfire';

export interface LocalFocusDailyLog {
  date: string;
  sessionsCompleted: number;
  totalFocusMinutes: number;
}

const STUDY_ROOM_FOCUS_LOG_KEY = 'linguacore_study_room_focus_log_v1';

const QUICK_PRESET_VOLUMES: Record<QuickAmbientPresetId, AmbientVolumes> = {
  rain: {
    rain: 68,
    campfire: 0,
    ocean: 0,
    wind: 18,
    cafe: 0,
    lofi: 0,
  },
  cafe: {
    rain: 14,
    campfire: 0,
    ocean: 0,
    wind: 0,
    cafe: 66,
    lofi: 30,
  },
  campfire: {
    rain: 0,
    campfire: 72,
    ocean: 0,
    wind: 22,
    cafe: 0,
    lofi: 0,
  },
};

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

export interface GlobalStudyDockContextValue {
  // Ambient Audio
  volumes: AmbientVolumes;
  masterVolume: number;
  activePresetId: string | null;
  isMuted: boolean;
  isDucked: boolean;
  activeChannelsCount: number;
  isAudioActive: boolean;
  setChannelVolume: (channelId: AmbientChannelId, val: number) => void;
  setMasterVolume: (val: number) => void;
  applyPreset: (presetId: string) => void;
  applyQuickPreset: (preset: QuickAmbientPresetId) => void;
  silenceAllAudio: () => void;
  toggleMute: () => void;
  duckForSpeech: (ducked: boolean) => void;

  // Pomodoro Timer
  presetKey: PomodoroPresetKey;
  customFocusMin: number;
  customBreakMin: number;
  activeFocusMinutes: number;
  activeBreakMinutes: number;
  phase: PomodoroPhase;
  status: PomodoroStatus;
  secondsLeft: number;
  phaseTotalSeconds: number;
  isRunning: boolean;
  focusLog: LocalFocusDailyLog;
  syncNotice: string | null;
  selectPomodoroPreset: (key: PomodoroPresetKey) => void;
  setCustomFocusMin: (minutes: number) => void;
  setCustomBreakMin: (minutes: number) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: () => void;
  togglePomodoroPhase: () => void;
  playPomodoroChime: (phase?: 'focus_done' | 'break_done') => void;
  clearSyncNotice: () => void;

  // Mini-Dock Visibility & Lifecycle
  isDockManuallyOpen: boolean;
  isDockActive: boolean;
  openDock: () => void;
  closeDockUiOnly: () => void;
  stopAllAndCloseDock: () => void;
}

const GlobalStudyDockContext =
  createContext<GlobalStudyDockContextValue | null>(null);

export function GlobalStudyDockProvider({
  children,
}: {
  children: ReactNode;
}) {
  const mixerRef = useRef<StudyRoomAmbientMixer | null>(null);

  // Ambient audio state
  const [volumes, setVolumes] = useState<AmbientVolumes>({
    ...ZERO_AMBIENT_VOLUMES,
  });
  const [masterVolume, setMasterVolumeState] = useState(85);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isDucked, setIsDucked] = useState(false);

  // Pomodoro state
  const [presetKey, setPresetKey] = useState<PomodoroPresetKey>('25_5');
  const [customFocusMin, setCustomFocusMinState] = useState(30);
  const [customBreakMin, setCustomBreakMinState] = useState(5);
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [status, setStatus] = useState<PomodoroStatus>('idle');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [focusLog, setFocusLog] = useState<LocalFocusDailyLog>(() => ({
    date: '',
    sessionsCompleted: 0,
    totalFocusMinutes: 0,
  }));
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Mini-Dock UI state
  const [isDockManuallyOpen, setIsDockManuallyOpen] = useState(false);

  const getMixer = useCallback((): StudyRoomAmbientMixer => {
    if (!mixerRef.current) {
      mixerRef.current = new StudyRoomAmbientMixer();
    }
    return mixerRef.current;
  }, []);

  // Load daily focus log on client mount (hydration-safe)
  useEffect(() => {
    setFocusLog(loadLocalFocusLog());
  }, []);

  // Clean up Web Audio nodes only when entire app unmounts
  useEffect(() => {
    return () => {
      if (mixerRef.current) {
        mixerRef.current.dispose();
        mixerRef.current = null;
      }
    };
  }, []);

  const duckForSpeech = useCallback((ducked: boolean) => {
    setIsDucked(ducked);
    if (mixerRef.current) {
      mixerRef.current.setDucking(ducked);
    }
  }, []);

  // Listen to global Web Speech API events for automatic audio ducking
  useEffect(() => {
    const onSpeechDuck = (event: Event) => {
      const detail = (event as CustomEvent<SpeechDuckDetail>).detail;
      duckForSpeech(Boolean(detail?.ducked));
    };
    window.addEventListener(SPEECH_DUCK_EVENT, onSpeechDuck);
    return () => window.removeEventListener(SPEECH_DUCK_EVENT, onSpeechDuck);
  }, [duckForSpeech]);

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
  const isRunning = status === 'focus' || status === 'break';

  const focusLogRef = useRef(focusLog);
  focusLogRef.current = focusLog;

  const handlePhaseComplete = useCallback(
    async (completedPhase: PomodoroPhase) => {
      const mixer = getMixer();
      mixer.playPomodoroChime(
        completedPhase === 'focus' ? 'focus_done' : 'break_done'
      );

      if (completedPhase === 'focus') {
        triggerSkyPulse('emerald');
        const currentLog = focusLogRef.current;
        const today = getTodayIso();
        const baseSessions =
          currentLog.date === today ? currentLog.sessionsCompleted : 0;
        const baseMinutes =
          currentLog.date === today ? currentLog.totalFocusMinutes : 0;

        const nextLog: LocalFocusDailyLog = {
          date: today,
          sessionsCompleted: baseSessions + 1,
          totalFocusMinutes: baseMinutes + activeFocusMinutes,
        };
        setFocusLog(nextLog);
        saveLocalFocusLog(nextLog);
        setSyncNotice(
          `Đã hoàn thành phiên tập trung ${activeFocusMinutes} phút — chuyển sang nghỉ giải lao ${activeBreakMinutes} phút.`
        );

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          void enqueueOfflineStudyLog(activeFocusMinutes).then(() => {
            setSyncNotice(
              `Đang ngoại tuyến: đã lưu ${activeFocusMinutes} phút tập trung vào Két sắt IndexedDB và sẽ tự đồng bộ khi có mạng.`
            );
          });
        } else {
          void recordPomodoroFocusSessionAction({
            focusMinutes: activeFocusMinutes,
          })
            .then((res) => {
              if (res.ok) {
                setSyncNotice(
                  `Đã cộng ${res.recordedMinutes} phút tập trung vào nhật ký học hôm nay${
                    res.currentStreak
                      ? ` (Streak: ${res.currentStreak} ngày)`
                      : ''
                  }.`
                );
              } else {
                void enqueueOfflineStudyLog(activeFocusMinutes);
              }
            })
            .catch(() => {
              void enqueueOfflineStudyLog(activeFocusMinutes).then(() => {
                setSyncNotice(
                  `Mất mạng tạm thời: đã lưu ${activeFocusMinutes} phút tập trung vào Két sắt ngoại tuyến.`
                );
              });
            });
        }

        setPhase('break');
        setSecondsLeft(activeBreakMinutes * 60);
        setStatus('paused');
      } else {
        setSyncNotice(
          'Hết giờ nghỉ giải lao — sẵn sàng vào phiên tập trung mới.'
        );
        setPhase('focus');
        setSecondsLeft(activeFocusMinutes * 60);
        setStatus('idle');
      }
    },
    [activeBreakMinutes, activeFocusMinutes, getMixer]
  );

  // Persistent Pomodoro countdown ticker across all App Router pages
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

  // Ambient controls (all strictly user-gesture initiated)
  const setChannelVolume = useCallback(
    (channelId: AmbientChannelId, val: number) => {
      const mixer = getMixer();
      setActivePresetId(null);
      setVolumes((prev) => ({ ...prev, [channelId]: val }));
      if (isMuted && val > 0) {
        setIsMuted(false);
        mixer.setMuted(false);
      }
      mixer.setMasterVolume(masterVolume);
      mixer.setChannelVolume(channelId, val);
    },
    [getMixer, isMuted, masterVolume]
  );

  const setMasterVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      setMasterVolumeState(clamped);
      if (mixerRef.current) {
        if (clamped > 0 && isMuted) {
          setIsMuted(false);
          mixerRef.current.setMuted(false);
        }
        mixerRef.current.setMasterVolume(clamped);
      }
    },
    [isMuted]
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = AMBIENT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const mixer = getMixer();
      setActivePresetId(preset.id);
      setVolumes({ ...preset.volumes });
      if (isMuted) {
        setIsMuted(false);
        mixer.setMuted(false);
      }
      mixer.setMasterVolume(masterVolume);
      mixer.applyVolumes(preset.volumes);
    },
    [getMixer, isMuted, masterVolume]
  );

  const applyQuickPreset = useCallback(
    (preset: QuickAmbientPresetId) => {
      const nextVolumes = QUICK_PRESET_VOLUMES[preset];
      const mixer = getMixer();
      setActivePresetId(`quick:${preset}`);
      setVolumes({ ...nextVolumes });
      if (isMuted) {
        setIsMuted(false);
        mixer.setMuted(false);
      }
      mixer.setMasterVolume(masterVolume);
      mixer.applyVolumes(nextVolumes);
    },
    [getMixer, isMuted, masterVolume]
  );

  const silenceAllAudio = useCallback(() => {
    setActivePresetId(null);
    setVolumes({ ...ZERO_AMBIENT_VOLUMES });
    if (mixerRef.current) {
      mixerRef.current.stopAndRelease();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const mixer = getMixer();
    setIsMuted((prev) => {
      const next = !prev;
      mixer.setMuted(next);
      return next;
    });
  }, [getMixer]);

  // Pomodoro controls
  const selectPomodoroPreset = useCallback(
    (key: PomodoroPresetKey) => {
      setPresetKey(key);
      setStatus('idle');
      setPhase('focus');
      const nextMins =
        key === '25_5'
          ? 25
          : key === '50_10'
            ? 50
            : Math.max(5, Math.min(120, customFocusMin || 25));
      setSecondsLeft(nextMins * 60);
    },
    [customFocusMin]
  );

  const setCustomFocusMin = useCallback(
    (minutes: number) => {
      const clamped = Math.max(5, Math.min(120, Math.round(minutes) || 25));
      setCustomFocusMinState(clamped);
      if (!isRunning && phase === 'focus') {
        setSecondsLeft(clamped * 60);
      }
    },
    [isRunning, phase]
  );

  const setCustomBreakMin = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(30, Math.round(minutes) || 5));
      setCustomBreakMinState(clamped);
      if (!isRunning && phase === 'break') {
        setSecondsLeft(clamped * 60);
      }
    },
    [isRunning, phase]
  );

  const togglePomodoroRunning = useCallback(() => {
    setSyncNotice(null);
    setStatus((prev) => {
      if (prev === 'focus' || prev === 'break') {
        return 'paused';
      }
      return phase === 'focus' ? 'focus' : 'break';
    });
  }, [phase]);

  const resetPomodoro = useCallback(() => {
    setStatus('idle');
    setSecondsLeft(
      (phase === 'focus' ? activeFocusMinutes : activeBreakMinutes) * 60
    );
  }, [activeBreakMinutes, activeFocusMinutes, phase]);

  const togglePomodoroPhase = useCallback(() => {
    const nextPhase: PomodoroPhase = phase === 'focus' ? 'break' : 'focus';
    setPhase(nextPhase);
    setStatus('paused');
    setSecondsLeft(
      (nextPhase === 'focus' ? activeFocusMinutes : activeBreakMinutes) * 60
    );
  }, [activeBreakMinutes, activeFocusMinutes, phase]);

  const playPomodoroChime = useCallback(
    (chimePhase: 'focus_done' | 'break_done' = 'focus_done') => {
      getMixer().playPomodoroChime(chimePhase);
    },
    [getMixer]
  );

  const clearSyncNotice = useCallback(() => setSyncNotice(null), []);

  const activeChannelsCount = useMemo(
    () => Object.values(volumes).filter((v) => v > 0).length,
    [volumes]
  );

  const isAudioActive = activeChannelsCount > 0;
  const isDockActive =
    isDockManuallyOpen || isAudioActive || status !== 'idle';

  // Sync CSS variable --lc-dock-offset on documentElement for adaptive <main> spacing
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty(
      '--lc-dock-offset',
      isDockActive ? '5.5rem' : '0rem'
    );
    root.setAttribute('data-lc-dock-open', isDockActive ? 'true' : 'false');
    return () => {
      root.style.setProperty('--lc-dock-offset', '0rem');
      root.setAttribute('data-lc-dock-open', 'false');
    };
  }, [isDockActive]);

  const openDock = useCallback(() => setIsDockManuallyOpen(true), []);
  const closeDockUiOnly = useCallback(() => setIsDockManuallyOpen(false), []);

  const stopAllAndCloseDock = useCallback(() => {
    silenceAllAudio();
    setIsMuted(false);
    setStatus('idle');
    setPhase('focus');
    setSecondsLeft(activeFocusMinutes * 60);
    setIsDockManuallyOpen(false);
  }, [activeFocusMinutes, silenceAllAudio]);

  const value = useMemo<GlobalStudyDockContextValue>(
    () => ({
      volumes,
      masterVolume,
      activePresetId,
      isMuted,
      isDucked,
      activeChannelsCount,
      isAudioActive,
      setChannelVolume,
      setMasterVolume,
      applyPreset,
      applyQuickPreset,
      silenceAllAudio,
      toggleMute,
      duckForSpeech,
      presetKey,
      customFocusMin,
      customBreakMin,
      activeFocusMinutes,
      activeBreakMinutes,
      phase,
      status,
      secondsLeft,
      phaseTotalSeconds,
      isRunning,
      focusLog,
      syncNotice,
      selectPomodoroPreset,
      setCustomFocusMin,
      setCustomBreakMin,
      togglePomodoroRunning,
      resetPomodoro,
      togglePomodoroPhase,
      playPomodoroChime,
      clearSyncNotice,
      isDockManuallyOpen,
      isDockActive,
      openDock,
      closeDockUiOnly,
      stopAllAndCloseDock,
    }),
    [
      volumes,
      masterVolume,
      activePresetId,
      isMuted,
      isDucked,
      activeChannelsCount,
      isAudioActive,
      setChannelVolume,
      setMasterVolume,
      applyPreset,
      applyQuickPreset,
      silenceAllAudio,
      toggleMute,
      duckForSpeech,
      presetKey,
      customFocusMin,
      customBreakMin,
      activeFocusMinutes,
      activeBreakMinutes,
      phase,
      status,
      secondsLeft,
      phaseTotalSeconds,
      isRunning,
      focusLog,
      syncNotice,
      selectPomodoroPreset,
      setCustomFocusMin,
      setCustomBreakMin,
      togglePomodoroRunning,
      resetPomodoro,
      togglePomodoroPhase,
      playPomodoroChime,
      clearSyncNotice,
      isDockManuallyOpen,
      isDockActive,
      openDock,
      closeDockUiOnly,
      stopAllAndCloseDock,
    ]
  );

  return (
    <GlobalStudyDockContext.Provider value={value}>
      {children}
    </GlobalStudyDockContext.Provider>
  );
}

export function useGlobalStudyDock(): GlobalStudyDockContextValue {
  const ctx = useContext(GlobalStudyDockContext);
  if (!ctx) {
    return {
      volumes: ZERO_AMBIENT_VOLUMES,
      masterVolume: 85,
      activePresetId: null,
      isMuted: false,
      isDucked: false,
      activeChannelsCount: 0,
      isAudioActive: false,
      setChannelVolume: () => {},
      setMasterVolume: () => {},
      applyPreset: () => {},
      applyQuickPreset: () => {},
      silenceAllAudio: () => {},
      toggleMute: () => {},
      duckForSpeech: () => {},
      presetKey: '25_5',
      customFocusMin: 30,
      customBreakMin: 5,
      activeFocusMinutes: 25,
      activeBreakMinutes: 5,
      phase: 'focus',
      status: 'idle',
      secondsLeft: 25 * 60,
      phaseTotalSeconds: 25 * 60,
      isRunning: false,
      focusLog: { date: '', sessionsCompleted: 0, totalFocusMinutes: 0 },
      syncNotice: null,
      selectPomodoroPreset: () => {},
      setCustomFocusMin: () => {},
      setCustomBreakMin: () => {},
      togglePomodoroRunning: () => {},
      resetPomodoro: () => {},
      togglePomodoroPhase: () => {},
      playPomodoroChime: () => {},
      clearSyncNotice: () => {},
      isDockManuallyOpen: false,
      isDockActive: false,
      openDock: () => {},
      closeDockUiOnly: () => {},
      stopAllAndCloseDock: () => {},
    };
  }
  return ctx;
}

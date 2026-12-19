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
import { ExternalLink, EyeOff, Film } from 'lucide-react';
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
import {
  loadYouTubeIframeApi,
  YouTubePlayerInstance,
} from '@/lib/audio/youtube-iframe-loader';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import { recordPomodoroFocusSessionAction } from '@/presentation/actions/study-room.actions';
import {
  ALL_BUILTIN_STUDY_TRACKS,
  parseYoutubeInput,
  STUDY_YOUTUBE_PLAYLISTS,
  StudyTrack,
  StudyYoutubePlaylist,
} from '@/shared/constants/study-music-playlists';

export type PomodoroPresetKey = '25_5' | '50_10' | 'custom';
export type PomodoroPhase = 'focus' | 'break';
export type PomodoroStatus = 'idle' | 'focus' | 'break' | 'paused';
export type QuickAmbientPresetId = 'rain' | 'cafe' | 'campfire';
export type MusicRepeatMode = 'all' | 'one' | 'off';

export interface LocalFocusDailyLog {
  date: string;
  sessionsCompleted: number;
  totalFocusMinutes: number;
}

export interface MusicNoticeState {
  text: string;
  externalUrl?: string;
}

const STUDY_ROOM_FOCUS_LOG_KEY = 'linguacore_study_room_focus_log_v1';
const MUSIC_PREFS_STORAGE_KEY = 'linguacore_study_music_prefs_v1';
const MAX_CONSECUTIVE_YT_ERRORS = 5;

interface StoredMusicPrefs {
  musicVolume?: number;
  shuffle?: boolean;
  repeatMode?: MusicRepeatMode;
  favoriteTrackIds?: string[];
  customTracks?: StudyTrack[];
  customPlaylists?: StudyYoutubePlaylist[];
}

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

function loadStoredMusicPrefs(): StoredMusicPrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MUSIC_PREFS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredMusicPrefs;
  } catch {
    return {};
  }
}

function saveStoredMusicPrefs(prefs: StoredMusicPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUSIC_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export interface GlobalStudyDockContextValue {
  // Ambient Audio (Web Audio API)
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

  // YouTube Music Player (Lazy IFrame API, Cross-Route)
  currentTrack: StudyTrack | null;
  currentPlaylist: StudyYoutubePlaylist | null;
  currentPlaylistId: string | null;
  isMusicPlaying: boolean;
  isMusicBuffering: boolean;
  musicVolume: number;
  shuffle: boolean;
  repeatMode: MusicRepeatMode;
  queue: StudyTrack[];
  favoriteTrackIds: string[];
  customTracks: StudyTrack[];
  customPlaylists: StudyYoutubePlaylist[];
  blockedTrackIds: string[];
  musicNotice: MusicNoticeState | null;
  isVideoVisible: boolean;
  playTrack: (track: StudyTrack, customQueue?: StudyTrack[]) => void;
  playPlaylist: (playlistOrId: StudyYoutubePlaylist | string) => void;
  toggleMusicPlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setMusicVolume: (val: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  toggleFavoriteTrack: (trackId: string) => void;
  addCustomYoutubeUrl: (
    rawUrl: string,
    customTitle?: string
  ) => { ok: boolean; error?: string; kind?: 'video' | 'playlist' };
  removeCustomItem: (id: string) => void;
  toggleVideoVisible: () => void;
  clearMusicNotice: () => void;
  stopMusicOnly: () => void;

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

  // YouTube Music state
  const [currentTrack, setCurrentTrack] = useState<StudyTrack | null>(null);
  const [currentPlaylist, setCurrentPlaylist] =
    useState<StudyYoutubePlaylist | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMusicBuffering, setIsMusicBuffering] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(55);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<MusicRepeatMode>('all');
  const [queue, setQueue] = useState<StudyTrack[]>(() => [
    ...ALL_BUILTIN_STUDY_TRACKS,
  ]);
  const [favoriteTrackIds, setFavoriteTrackIds] = useState<string[]>([]);
  const [customTracks, setCustomTracks] = useState<StudyTrack[]>([]);
  const [customPlaylists, setCustomPlaylists] = useState<
    StudyYoutubePlaylist[]
  >([]);
  const [blockedTrackIds, setBlockedTrackIds] = useState<string[]>([]);
  const [musicNotice, setMusicNotice] = useState<MusicNoticeState | null>(null);
  const [isVideoVisible, setIsVideoVisible] = useState(false);

  // Mini-Dock UI state
  const [isDockManuallyOpen, setIsDockManuallyOpen] = useState(false);

  // YouTube Player Refs (lazy initialized ONLY when user clicks Play)
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerInstance | null>(null);
  const ytPlayerReadyRef = useRef(false);
  const ytInitPromiseRef = useRef<Promise<YouTubePlayerInstance | null> | null>(
    null
  );
  const consecutiveErrorsRef = useRef(0);

  // Live refs for YouTube event callbacks (avoids stale closures)
  const currentTrackRef = useRef<StudyTrack | null>(null);
  const currentPlaylistRef = useRef<StudyYoutubePlaylist | null>(null);
  const queueRef = useRef<StudyTrack[]>(queue);
  const shuffleRef = useRef(shuffle);
  const repeatModeRef = useRef<MusicRepeatMode>(repeatMode);
  const musicVolumeRef = useRef(musicVolume);
  const isMutedRef = useRef(isMuted);
  const isDuckedRef = useRef(isDucked);
  const blockedTrackIdsRef = useRef<string[]>(blockedTrackIds);

  currentTrackRef.current = currentTrack;
  currentPlaylistRef.current = currentPlaylist;
  queueRef.current = queue;
  shuffleRef.current = shuffle;
  repeatModeRef.current = repeatMode;
  musicVolumeRef.current = musicVolume;
  isMutedRef.current = isMuted;
  isDuckedRef.current = isDucked;
  blockedTrackIdsRef.current = blockedTrackIds;

  const getMixer = useCallback((): StudyRoomAmbientMixer => {
    if (!mixerRef.current) {
      mixerRef.current = new StudyRoomAmbientMixer();
    }
    return mixerRef.current;
  }, []);

  // Hydrate persisted focus log & music preferences cleanly on client mount
  useEffect(() => {
    setFocusLog(loadLocalFocusLog());
    const stored = loadStoredMusicPrefs();
    if (
      typeof stored.musicVolume === 'number' &&
      Number.isFinite(stored.musicVolume)
    ) {
      setMusicVolumeState(
        Math.max(0, Math.min(100, Math.round(stored.musicVolume)))
      );
    }
    if (typeof stored.shuffle === 'boolean') {
      setShuffle(stored.shuffle);
    }
    if (
      stored.repeatMode === 'all' ||
      stored.repeatMode === 'one' ||
      stored.repeatMode === 'off'
    ) {
      setRepeatMode(stored.repeatMode);
    }
    if (Array.isArray(stored.favoriteTrackIds)) {
      setFavoriteTrackIds(
        stored.favoriteTrackIds.filter((id): id is string => typeof id === 'string')
      );
    }
    if (Array.isArray(stored.customTracks)) {
      setCustomTracks(stored.customTracks);
    }
    if (Array.isArray(stored.customPlaylists)) {
      setCustomPlaylists(stored.customPlaylists);
    }
  }, []);

  // Persist music preferences when user changes them
  const persistMusicPrefs = useCallback((patch: Partial<StoredMusicPrefs>) => {
    const existing = loadStoredMusicPrefs();
    saveStoredMusicPrefs({ ...existing, ...patch });
  }, []);

  // Clean up Web Audio & YouTube Player only when entire app unmounts
  useEffect(() => {
    return () => {
      if (mixerRef.current) {
        mixerRef.current.dispose();
        mixerRef.current = null;
      }
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        ytPlayerRef.current = null;
        ytPlayerReadyRef.current = false;
      }
    };
  }, []);

  const syncYouTubeVolume = useCallback(
    (vol: number, muted: boolean, ducked: boolean) => {
      const player = ytPlayerRef.current;
      if (!player || !ytPlayerReadyRef.current) return;
      try {
        if (muted || vol <= 0) {
          player.setVolume(0);
          return;
        }
        const effective = ducked
          ? Math.max(4, Math.round(vol * 0.18))
          : Math.round(vol);
        player.setVolume(effective);
      } catch {
        // Ignore player state errors
      }
    },
    []
  );

  const duckForSpeech = useCallback(
    (ducked: boolean) => {
      setIsDucked(ducked);
      isDuckedRef.current = ducked;
      if (mixerRef.current) {
        mixerRef.current.setDucking(ducked);
      }
      syncYouTubeVolume(musicVolumeRef.current, isMutedRef.current, ducked);
    },
    [syncYouTubeVolume]
  );

  // Listen to global Web Speech API events for automatic audio + YouTube ducking
  useEffect(() => {
    const onSpeechDuck = (event: Event) => {
      const detail = (event as CustomEvent<SpeechDuckDetail>).detail;
      duckForSpeech(Boolean(detail?.ducked));
    };
    window.addEventListener(SPEECH_DUCK_EVENT, onSpeechDuck);
    return () => window.removeEventListener(SPEECH_DUCK_EVENT, onSpeechDuck);
  }, [duckForSpeech]);

  // Forward ref to nextTrack for YouTube onEnded / onError callbacks
  const nextTrackCallbackRef = useRef<() => void>(() => {});

  const ensureYouTubePlayer = useCallback(async (): Promise<YouTubePlayerInstance | null> => {
    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      return ytPlayerRef.current;
    }
    if (ytInitPromiseRef.current) {
      return ytInitPromiseRef.current;
    }

    ytInitPromiseRef.current = (async () => {
      try {
        const YT = await loadYouTubeIframeApi();
        const host = ytHostRef.current;
        if (!host) return null;

        // Mount an inner target div so React never loses ownership of ytHostRef
        host.innerHTML = '';
        const target = document.createElement('div');
        target.style.width = '100%';
        target.style.height = '100%';
        host.appendChild(target);

        return await new Promise<YouTubePlayerInstance>((resolve) => {
          const player = new YT.Player(target, {
            width: '100%',
            height: '100%',
            playerVars: {
              autoplay: 1,
              controls: 1,
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              origin:
                typeof window !== 'undefined' ? window.location.origin : '',
            },
            events: {
              onReady: (ev) => {
                ytPlayerRef.current = ev.target;
                ytPlayerReadyRef.current = true;
                syncYouTubeVolume(
                  musicVolumeRef.current,
                  isMutedRef.current,
                  isDuckedRef.current
                );
                resolve(ev.target);
              },
              onStateChange: (ev) => {
                const state = ev.data;
                if (state === YT.PlayerState.PLAYING) {
                  consecutiveErrorsRef.current = 0;
                  setIsMusicPlaying(true);
                  setIsMusicBuffering(false);
                  syncYouTubeVolume(
                    musicVolumeRef.current,
                    isMutedRef.current,
                    isDuckedRef.current
                  );
                } else if (state === YT.PlayerState.BUFFERING) {
                  setIsMusicBuffering(true);
                } else if (state === YT.PlayerState.PAUSED) {
                  setIsMusicPlaying(false);
                  setIsMusicBuffering(false);
                } else if (state === YT.PlayerState.ENDED) {
                  setIsMusicBuffering(false);
                  if (currentPlaylistRef.current) {
                    // YouTube native playlist handles advancing automatically
                    return;
                  }
                  if (repeatModeRef.current === 'one' && currentTrackRef.current) {
                    try {
                      ev.target.loadVideoById(currentTrackRef.current.youtubeId);
                    } catch {
                      // Ignore
                    }
                  } else if (repeatModeRef.current === 'off') {
                    setIsMusicPlaying(false);
                  } else {
                    nextTrackCallbackRef.current();
                  }
                }
              },
              onError: (ev) => {
                setIsMusicBuffering(false);
                const code = ev.data;
                // Embed disabled or unavailable (100, 101, 150, 153)
                if (
                  code === 100 ||
                  code === 101 ||
                  code === 150 ||
                  code === 153
                ) {
                  consecutiveErrorsRef.current += 1;
                  const failedTrack = currentTrackRef.current;
                  const failedPlaylist = currentPlaylistRef.current;

                  if (failedTrack) {
                    setBlockedTrackIds((prev) =>
                      prev.includes(failedTrack.id)
                        ? prev
                        : [...prev, failedTrack.id]
                    );
                    setMusicNotice({
                      text: `"${failedTrack.title}" bị chủ kênh tắt phát nhúng — tự chuyển bài tiếp theo.`,
                      externalUrl: `https://www.youtube.com/watch?v=${failedTrack.youtubeId}`,
                    });
                  } else if (failedPlaylist) {
                    setMusicNotice({
                      text: `Một bài trong playlist "${failedPlaylist.title}" tắt phát nhúng — đang chuyển bài kế tiếp.`,
                      externalUrl: `https://www.youtube.com/playlist?list=${failedPlaylist.playlistId}`,
                    });
                  }

                  if (consecutiveErrorsRef.current <= MAX_CONSECUTIVE_YT_ERRORS) {
                    if (failedPlaylist) {
                      try {
                        ev.target.nextVideo();
                      } catch {
                        setIsMusicPlaying(false);
                      }
                    } else {
                      window.setTimeout(() => {
                        nextTrackCallbackRef.current();
                      }, 350);
                    }
                  } else {
                    setIsMusicPlaying(false);
                    setMusicNotice({
                      text: 'Nhiều bài liên tiếp không hỗ trợ phát nhúng hoặc mất kết nối YouTube. Bạn có thể mở trực tiếp trên YouTube hoặc chọn kênh Lofi Radio.',
                      externalUrl: failedTrack
                        ? `https://www.youtube.com/watch?v=${failedTrack.youtubeId}`
                        : undefined,
                    });
                  }
                } else {
                  setIsMusicPlaying(false);
                }
              },
            },
          });
          ytPlayerRef.current = player;
        });
      } catch {
        setIsMusicBuffering(false);
        setIsMusicPlaying(false);
        setMusicNotice({
          text: 'Không thể tải trình phát YouTube lúc này. Bạn vẫn có thể dùng 6 kênh âm thanh nền Web Audio bình thường.',
        });
        return null;
      } finally {
        ytInitPromiseRef.current = null;
      }
    })();

    return ytInitPromiseRef.current;
  }, [syncYouTubeVolume]);

  const playTrack = useCallback(
    (track: StudyTrack, customQueue?: StudyTrack[]) => {
      consecutiveErrorsRef.current = 0;
      setMusicNotice(null);
      setCurrentPlaylist(null);
      setCurrentTrack(track);
      setIsMusicBuffering(true);
      if (customQueue && customQueue.length > 0) {
        setQueue(customQueue);
      }

      void ensureYouTubePlayer().then((player) => {
        if (!player) return;
        try {
          syncYouTubeVolume(
            musicVolumeRef.current,
            isMutedRef.current,
            isDuckedRef.current
          );
          player.loadVideoById(track.youtubeId);
          player.playVideo();
        } catch {
          setIsMusicBuffering(false);
        }
      });
    },
    [ensureYouTubePlayer, syncYouTubeVolume]
  );

  const playPlaylist = useCallback(
    (playlistOrId: StudyYoutubePlaylist | string) => {
      const playlistObj: StudyYoutubePlaylist =
        typeof playlistOrId === 'string'
          ? STUDY_YOUTUBE_PLAYLISTS.find((p) => p.playlistId === playlistOrId) ??
            customPlaylists.find((p) => p.playlistId === playlistOrId) ?? {
              id: `pl-dyn-${playlistOrId}`,
              playlistId: playlistOrId,
              title: 'YouTube Playlist',
              channel: 'YouTube',
              category: 'lofi-global',
            }
          : playlistOrId;

      consecutiveErrorsRef.current = 0;
      setMusicNotice(null);
      setCurrentTrack(null);
      setCurrentPlaylist(playlistObj);
      setIsMusicBuffering(true);

      void ensureYouTubePlayer().then((player) => {
        if (!player) return;
        try {
          syncYouTubeVolume(
            musicVolumeRef.current,
            isMutedRef.current,
            isDuckedRef.current
          );
          player.loadPlaylist({
            list: playlistObj.playlistId,
            listType: 'playlist',
            index: 0,
          });
          player.setShuffle(shuffleRef.current);
          player.setLoop(repeatModeRef.current === 'all');
          player.playVideo();
        } catch {
          setIsMusicBuffering(false);
        }
      });
    },
    [customPlaylists, ensureYouTubePlayer, syncYouTubeVolume]
  );

  const nextTrack = useCallback(() => {
    if (currentPlaylistRef.current && ytPlayerRef.current && ytPlayerReadyRef.current) {
      try {
        ytPlayerRef.current.nextVideo();
      } catch {
        // Ignore
      }
      return;
    }

    const activeQueue =
      queueRef.current.length > 0
        ? queueRef.current
        : [...ALL_BUILTIN_STUDY_TRACKS];
    const blocked = new Set(blockedTrackIdsRef.current);
    const eligible = activeQueue.filter((t) => !blocked.has(t.id));
    const pool = eligible.length > 0 ? eligible : activeQueue;
    if (pool.length === 0) return;

    const curr = currentTrackRef.current;
    if (!curr) {
      playTrack(pool[0]!);
      return;
    }

    if (shuffleRef.current && pool.length > 1) {
      const candidates = pool.filter((t) => t.id !== curr.id);
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) {
        playTrack(picked);
      }
      return;
    }

    const idx = pool.findIndex((t) => t.id === curr.id);
    const nextIdx = idx >= 0 ? (idx + 1) % pool.length : 0;
    const next = pool[nextIdx];
    if (next) {
      playTrack(next);
    }
  }, [playTrack]);

  nextTrackCallbackRef.current = nextTrack;

  const prevTrack = useCallback(() => {
    if (currentPlaylistRef.current && ytPlayerRef.current && ytPlayerReadyRef.current) {
      try {
        ytPlayerRef.current.previousVideo();
      } catch {
        // Ignore
      }
      return;
    }

    const activeQueue =
      queueRef.current.length > 0
        ? queueRef.current
        : [...ALL_BUILTIN_STUDY_TRACKS];
    if (activeQueue.length === 0) return;

    const curr = currentTrackRef.current;
    if (!curr) {
      playTrack(activeQueue[0]!);
      return;
    }
    const idx = activeQueue.findIndex((t) => t.id === curr.id);
    const prevIdx =
      idx >= 0
        ? (idx - 1 + activeQueue.length) % activeQueue.length
        : 0;
    const prev = activeQueue[prevIdx];
    if (prev) {
      playTrack(prev);
    }
  }, [playTrack]);

  const toggleMusicPlay = useCallback(() => {
    if (!currentTrackRef.current && !currentPlaylistRef.current) {
      // Quick start with Lofi Girl radio if nothing selected yet
      const firstLofi = ALL_BUILTIN_STUDY_TRACKS.find(
        (t) => t.youtubeId === 'rFZHOHl-L8A'
      );
      if (firstLofi) {
        playTrack(firstLofi);
      }
      return;
    }

    const player = ytPlayerRef.current;
    if (!player || !ytPlayerReadyRef.current) {
      if (currentTrackRef.current) {
        playTrack(currentTrackRef.current);
      } else if (currentPlaylistRef.current) {
        playPlaylist(currentPlaylistRef.current);
      }
      return;
    }

    try {
      if (isMusicPlaying) {
        player.pauseVideo();
        setIsMusicPlaying(false);
      } else {
        player.playVideo();
        setIsMusicPlaying(true);
      }
    } catch {
      // Ignore
    }
  }, [isMusicPlaying, playPlaylist, playTrack]);

  const setMusicVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      setMusicVolumeState(clamped);
      musicVolumeRef.current = clamped;
      persistMusicPrefs({ musicVolume: clamped });
      syncYouTubeVolume(clamped, isMutedRef.current, isDuckedRef.current);
    },
    [persistMusicPrefs, syncYouTubeVolume]
  );

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      shuffleRef.current = next;
      persistMusicPrefs({ shuffle: next });
      if (ytPlayerRef.current && ytPlayerReadyRef.current && currentPlaylistRef.current) {
        try {
          ytPlayerRef.current.setShuffle(next);
        } catch {
          // Ignore
        }
      }
      return next;
    });
  }, [persistMusicPrefs]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      const next: MusicRepeatMode =
        prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all';
      repeatModeRef.current = next;
      persistMusicPrefs({ repeatMode: next });
      return next;
    });
  }, [persistMusicPrefs]);

  const toggleFavoriteTrack = useCallback(
    (trackId: string) => {
      setFavoriteTrackIds((prev) => {
        const exists = prev.includes(trackId);
        const next = exists
          ? prev.filter((id) => id !== trackId)
          : [trackId, ...prev];
        persistMusicPrefs({ favoriteTrackIds: next });
        return next;
      });
    },
    [persistMusicPrefs]
  );

  const addCustomYoutubeUrl = useCallback(
    (
      rawUrl: string,
      customTitle?: string
    ): { ok: boolean; error?: string; kind?: 'video' | 'playlist' } => {
      const parsed = parseYoutubeInput(rawUrl);
      if (!parsed) {
        return {
          ok: false,
          error:
            'Link YouTube chưa hợp lệ. Hãy dán link dạng youtube.com/watch?v=..., youtu.be/... hoặc playlist?list=...',
        };
      }

      const trimmedTitle = customTitle?.trim();

      if (parsed.kind === 'video') {
        const duplicate = customTracks.find(
          (t) => t.youtubeId === parsed.youtubeId
        );
        if (duplicate) {
          playTrack(duplicate);
          return { ok: true, kind: 'video' };
        }
        const newTrack: StudyTrack = {
          id: `custom-yt-${Date.now()}`,
          youtubeId: parsed.youtubeId,
          title: trimmedTitle || `Video YouTube (${parsed.youtubeId})`,
          artist: 'Danh sách của tôi',
          category: 'vpop-lofi',
          moodTag: 'Tự thêm',
          isCustom: true,
        };
        setCustomTracks((prev) => {
          const next = [newTrack, ...prev];
          persistMusicPrefs({ customTracks: next });
          return next;
        });
        playTrack(newTrack, [newTrack, ...customTracks, ...ALL_BUILTIN_STUDY_TRACKS]);
        return { ok: true, kind: 'video' };
      }

      // Playlist URL
      const dupPl = customPlaylists.find(
        (p) => p.playlistId === parsed.playlistId
      );
      if (dupPl) {
        playPlaylist(dupPl);
        return { ok: true, kind: 'playlist' };
      }
      const newPlaylist: StudyYoutubePlaylist = {
        id: `custom-pl-${Date.now()}`,
        playlistId: parsed.playlistId,
        title: trimmedTitle || `Playlist YouTube cá nhân`,
        channel: 'Danh sách của tôi',
        category: 'vpop-lofi',
        isCustom: true,
      };
      setCustomPlaylists((prev) => {
        const next = [newPlaylist, ...prev];
        persistMusicPrefs({ customPlaylists: next });
        return next;
      });
      playPlaylist(newPlaylist);
      return { ok: true, kind: 'playlist' };
    },
    [customPlaylists, customTracks, persistMusicPrefs, playPlaylist, playTrack]
  );

  const removeCustomItem = useCallback(
    (id: string) => {
      setCustomTracks((prev) => {
        const next = prev.filter((t) => t.id !== id);
        persistMusicPrefs({ customTracks: next });
        return next;
      });
      setCustomPlaylists((prev) => {
        const next = prev.filter((p) => p.id !== id);
        persistMusicPrefs({ customPlaylists: next });
        return next;
      });
    },
    [persistMusicPrefs]
  );

  const toggleVideoVisible = useCallback(() => {
    setIsVideoVisible((prev) => !prev);
  }, []);

  const clearMusicNotice = useCallback(() => setMusicNotice(null), []);

  const stopMusicOnly = useCallback(() => {
    if (ytPlayerRef.current && ytPlayerReadyRef.current) {
      try {
        ytPlayerRef.current.stopVideo();
      } catch {
        // Ignore
      }
    }
    setIsMusicPlaying(false);
    setIsMusicBuffering(false);
    setCurrentTrack(null);
    setCurrentPlaylist(null);
    setIsVideoVisible(false);
  }, []);

  // ── Pomodoro Logic (unchanged) ──────────────────────────────────────────────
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

  // Ambient controls
  const setChannelVolume = useCallback(
    (channelId: AmbientChannelId, val: number) => {
      const mixer = getMixer();
      setActivePresetId(null);
      setVolumes((prev) => ({ ...prev, [channelId]: val }));
      if (isMuted && val > 0) {
        setIsMuted(false);
        mixer.setMuted(false);
        syncYouTubeVolume(musicVolumeRef.current, false, isDuckedRef.current);
      }
      mixer.setMasterVolume(masterVolume);
      mixer.setChannelVolume(channelId, val);
    },
    [getMixer, isMuted, masterVolume, syncYouTubeVolume]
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
      isMutedRef.current = next;
      mixer.setMuted(next);
      syncYouTubeVolume(musicVolumeRef.current, next, isDuckedRef.current);
      return next;
    });
  }, [getMixer, syncYouTubeVolume]);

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
  const hasMusicLoaded = Boolean(currentTrack || currentPlaylist);
  const isDockActive =
    isDockManuallyOpen ||
    isAudioActive ||
    status !== 'idle' ||
    isMusicPlaying ||
    hasMusicLoaded;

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
    stopMusicOnly();
    setIsMuted(false);
    isMutedRef.current = false;
    setStatus('idle');
    setPhase('focus');
    setSecondsLeft(activeFocusMinutes * 60);
    setIsDockManuallyOpen(false);
  }, [activeFocusMinutes, silenceAllAudio, stopMusicOnly]);

  const currentPlaylistId = currentPlaylist?.playlistId ?? null;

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
      currentTrack,
      currentPlaylist,
      currentPlaylistId,
      isMusicPlaying,
      isMusicBuffering,
      musicVolume,
      shuffle,
      repeatMode,
      queue,
      favoriteTrackIds,
      customTracks,
      customPlaylists,
      blockedTrackIds,
      musicNotice,
      isVideoVisible,
      playTrack,
      playPlaylist,
      toggleMusicPlay,
      nextTrack,
      prevTrack,
      setMusicVolume,
      toggleShuffle,
      cycleRepeatMode,
      toggleFavoriteTrack,
      addCustomYoutubeUrl,
      removeCustomItem,
      toggleVideoVisible,
      clearMusicNotice,
      stopMusicOnly,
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
      currentTrack,
      currentPlaylist,
      currentPlaylistId,
      isMusicPlaying,
      isMusicBuffering,
      musicVolume,
      shuffle,
      repeatMode,
      queue,
      favoriteTrackIds,
      customTracks,
      customPlaylists,
      blockedTrackIds,
      musicNotice,
      isVideoVisible,
      playTrack,
      playPlaylist,
      toggleMusicPlay,
      nextTrack,
      prevTrack,
      setMusicVolume,
      toggleShuffle,
      cycleRepeatMode,
      toggleFavoriteTrack,
      addCustomYoutubeUrl,
      removeCustomItem,
      toggleVideoVisible,
      clearMusicNotice,
      stopMusicOnly,
      isDockManuallyOpen,
      isDockActive,
      openDock,
      closeDockUiOnly,
      stopAllAndCloseDock,
    ]
  );

  const showFloatingMv = isVideoVisible && hasMusicLoaded;
  const activeExternalUrl = currentTrack
    ? `https://www.youtube.com/watch?v=${currentTrack.youtubeId}`
    : currentPlaylist
      ? `https://www.youtube.com/playlist?list=${currentPlaylist.playlistId}`
      : null;

  return (
    <GlobalStudyDockContext.Provider value={value}>
      {children}

      {/* Single persistent YouTube IFrame container — NEVER unmounts on App Router navigation */}
      <div
        data-no-print="true"
        className={
          showFloatingMv
            ? 'fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 z-30 w-72 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl backdrop-blur-xl sm:w-80 lg:bottom-4 lg:left-[244px] dark:border-white/15 dark:bg-slate-900/95'
            : 'pointer-events-none fixed bottom-0 left-0 h-px w-px overflow-hidden opacity-0'
        }
      >
        {showFloatingMv && (
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-3 py-2 text-xs dark:border-white/10">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
              <Film className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
              <span className="truncate">
                {currentTrack?.title ?? currentPlaylist?.title ?? 'YouTube MV'}
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {activeExternalUrl && (
                <a
                  href={activeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Mở trên YouTube"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              )}
              <button
                type="button"
                onClick={toggleVideoVisible}
                title="Thu ẩn khung MV (nhạc vẫn phát)"
                aria-label="Thu ẩn khung MV"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}

        <div
          ref={ytHostRef}
          className={showFloatingMv ? 'aspect-video w-full bg-slate-950' : 'h-px w-px'}
        />
      </div>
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
      currentTrack: null,
      currentPlaylist: null,
      currentPlaylistId: null,
      isMusicPlaying: false,
      isMusicBuffering: false,
      musicVolume: 55,
      shuffle: false,
      repeatMode: 'all',
      queue: [],
      favoriteTrackIds: [],
      customTracks: [],
      customPlaylists: [],
      blockedTrackIds: [],
      musicNotice: null,
      isVideoVisible: false,
      playTrack: () => {},
      playPlaylist: () => {},
      toggleMusicPlay: () => {},
      nextTrack: () => {},
      prevTrack: () => {},
      setMusicVolume: () => {},
      toggleShuffle: () => {},
      cycleRepeatMode: () => {},
      toggleFavoriteTrack: () => {},
      addCustomYoutubeUrl: () => ({ ok: false }),
      removeCustomItem: () => {},
      toggleVideoVisible: () => {},
      clearMusicNotice: () => {},
      stopMusicOnly: () => {},
      isDockManuallyOpen: false,
      isDockActive: false,
      openDock: () => {},
      closeDockUiOnly: () => {},
      stopAllAndCloseDock: () => {},
    };
  }
  return ctx;
}

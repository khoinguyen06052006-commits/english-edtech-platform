'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Coffee,
  ExternalLink,
  Flame,
  Headphones,
  ListMusic,
  Music,
  Pause,
  Play,
  Power,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFocusMode } from '@/presentation/components/providers/FocusModeProvider';
import {
  QuickAmbientPresetId,
  useGlobalStudyDock,
} from '@/presentation/components/providers/GlobalStudyDockProvider';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const QUICK_PRESETS: ReadonlyArray<{
  id: QuickAmbientPresetId;
  label: string;
  icon: typeof CloudRain;
}> = [
  { id: 'rain', label: 'Mưa', icon: CloudRain },
  { id: 'cafe', label: 'Quán cà phê', icon: Coffee },
  { id: 'campfire', label: 'Lửa trại', icon: Flame },
];

export function PersistentStudyMiniDock({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const pathname = usePathname();
  const { isFocusActive } = useFocusMode();
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const {
    masterVolume,
    activePresetId,
    isMuted,
    isDucked,
    activeChannelsCount,
    isAudioActive,
    setMasterVolume,
    applyQuickPreset,
    toggleMute,
    presetKey,
    phase,
    status,
    secondsLeft,
    isRunning,
    selectPomodoroPreset,
    togglePomodoroRunning,
    resetPomodoro,
    togglePomodoroPhase,
    currentTrack,
    currentPlaylist,
    isMusicPlaying,
    musicVolume,
    toggleMusicPlay,
    nextTrack,
    prevTrack,
    setMusicVolume,
    isDockActive,
    stopAllAndCloseDock,
  } = useGlobalStudyDock();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Strictly hidden for guests, on auth pages, or before hydration
  if (
    !mounted ||
    !isAuthenticated ||
    !pathname ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register')
  ) {
    return null;
  }

  // Only render when Ambient Audio, Pomodoro, or YouTube Music is active OR user opened the dock
  if (!isDockActive) {
    return null;
  }

  const hasMusic = Boolean(currentTrack || currentPlaylist);
  const activeMusicTitle = currentTrack?.title ?? currentPlaylist?.title ?? null;
  const activeMusicArtist =
    currentTrack?.artist ?? currentPlaylist?.channel ?? null;
  const anySoundAudible =
    (isAudioActive && !isMuted && masterVolume > 0) ||
    (isMusicPlaying && !isMuted && musicVolume > 0);

  return (
    <aside
      aria-label="Thanh điều khiển âm thanh, nhạc học tập và đồng hồ Pomodoro"
      data-no-print="true"
      className={`lc-mini-dock fixed left-3 right-3 z-30 sm:left-auto sm:right-4 sm:w-80 lg:bottom-4 lg:right-4 lg:w-auto ${
        isFocusActive
          ? 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)]'
      }`}
    >
      {expanded ? (
        /* ── Expanded Control Card (w-72 on desktop, responsive on mobile) ── */
        <div className="max-h-[78vh] w-full overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/90 p-3.5 shadow-xl backdrop-blur-xl sm:w-80 lg:w-72 dark:border-white/15 dark:bg-slate-900/90">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Headphones className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  Study Mini-Dock
                </p>
                <p className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {isDucked && anySoundAudible
                    ? 'Đang tự hạ nền khi phát âm'
                    : isMusicPlaying && activeMusicTitle
                      ? 'Đang phát nhạc xuyên trang'
                      : isAudioActive && !isMuted
                        ? `Đang phát ${activeChannelsCount} kênh nền`
                        : status !== 'idle'
                          ? phase === 'focus'
                            ? 'Pomodoro · Tập trung'
                            : 'Pomodoro · Nghỉ ngơi'
                          : 'Âm thanh nền, nhạc & Pomodoro'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Thu gọn Mini-Dock"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Now Playing YouTube Music Mini Block */}
          <div className="mb-2.5 rounded-xl border border-slate-200/80 bg-slate-50/90 p-2.5 dark:border-white/10 dark:bg-slate-800/75">
            {hasMusic ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Music
                      className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-slate-900 dark:text-slate-100">
                        {activeMusicTitle}
                      </p>
                      {activeMusicArtist && (
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {activeMusicArtist}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={prevTrack}
                      aria-label="Bài trước"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200"
                    >
                      <SkipBack className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={toggleMusicPlay}
                      aria-label={isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                    >
                      {isMusicPlaying ? (
                        <Pause className="h-3 w-3" strokeWidth={1.75} />
                      ) : (
                        <Play className="h-3 w-3" strokeWidth={1.75} />
                      )}
                      <span>{isMusicPlaying ? 'Dừng' : 'Phát'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={nextTrack}
                      aria-label="Bài tiếp theo"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200"
                    >
                      <SkipForward className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>

                  <span className="font-mono text-[10px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {isMuted ? '0%' : `${musicVolume}%`}
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={isMuted ? 0 : musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  aria-label="Âm lượng nhạc"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600 dark:bg-slate-700"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <ListMusic className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                  <span>Nhạc V-Pop &amp; Lofi</span>
                </span>
                <button
                  type="button"
                  onClick={toggleMusicPlay}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold text-white transition hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
                >
                  <Play className="h-3 w-3" strokeWidth={1.75} />
                  <span>Bật Lofi Radio</span>
                </button>
              </div>
            )}
          </div>

          {/* Pomodoro Compact Block */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-2.5 dark:border-white/10 dark:bg-slate-800/75">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Clock
                  className={`h-3.5 w-3.5 ${
                    phase === 'focus'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-sky-600 dark:text-sky-300'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="font-mono text-lg font-black tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {formatClock(secondsLeft)}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={togglePomodoroRunning}
                  aria-label={isRunning ? 'Tạm dừng Pomodoro' : 'Chạy Pomodoro'}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  {isRunning ? (
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>{isRunning ? 'Dừng' : 'Chạy'}</span>
                </button>

                <button
                  type="button"
                  onClick={resetPomodoro}
                  aria-label="Đặt lại đồng hồ"
                  title="Đặt lại đồng hồ"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-1.5">
              <div className="inline-flex rounded-lg border border-slate-200/80 bg-white p-0.5 text-[10px] font-bold dark:border-white/10 dark:bg-slate-900/80">
                <button
                  type="button"
                  onClick={() => selectPomodoroPreset('25_5')}
                  className={`rounded-md px-2 py-0.5 tabular-nums transition ${
                    presetKey === '25_5'
                      ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  25/5
                </button>
                <button
                  type="button"
                  onClick={() => selectPomodoroPreset('50_10')}
                  className={`rounded-md px-2 py-0.5 tabular-nums transition ${
                    presetKey === '50_10'
                      ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  50/10
                </button>
              </div>

              <button
                type="button"
                onClick={togglePomodoroPhase}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                {phase === 'focus' ? 'Chuyển Nghỉ' : 'Chuyển Tập trung'}
              </button>
            </div>
          </div>

          {/* Master Ambient Volume Slider */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Bật tiếng nền' : 'Tắt tiếng nền'}
                  className="inline-flex items-center text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300"
                >
                  {isMuted || masterVolume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
                <span>Âm lượng nền (Mưa/Lửa)</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {isMuted ? '0%' : `${masterVolume}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={2}
              value={isMuted ? 0 : masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              aria-label="Âm lượng tổng âm thanh nền"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600 dark:bg-slate-700"
            />
          </div>

          {/* 3 Quick Ambient Presets */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {QUICK_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isSelected =
                activePresetId === `quick:${preset.id}` && !isMuted;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyQuickPreset(preset.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition active:scale-[0.98] ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200/80 bg-slate-50/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Footer: Link to /study-room + Stop & Close */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-white/10">
            <Link
              href="/study-room"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
            >
              <span>Phòng Tự Học</span>
              <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
            </Link>

            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                stopAllAndCloseDock();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
            >
              <Power className="h-3 w-3" strokeWidth={1.75} />
              <span>Đóng &amp; Dừng</span>
            </button>
          </div>
        </div>
      ) : (
        /* ── Collapsed Compact Pill (shows active track title + Play/Pause + Next + Pomodoro clock) ── */
        <div className="flex items-center justify-between gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 shadow-lg backdrop-blur-xl sm:justify-start dark:border-white/15 dark:bg-slate-900/90">
          {/* Audio Wave + Active Track / Countdown */}
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                anySoundAudible
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title={
                anySoundAudible
                  ? 'Âm thanh học tập đang phát'
                  : 'Âm thanh đang tạm dừng'
              }
            >
              <AudioLines
                className={`h-3.5 w-3.5 ${anySoundAudible ? 'animate-pulse' : ''}`}
                strokeWidth={1.75}
              />
            </span>

            <div className="flex min-w-0 items-center gap-2">
              {activeMusicTitle ? (
                <span
                  title={activeMusicTitle}
                  className="max-w-[130px] truncate text-xs font-bold text-slate-900 sm:max-w-[160px] dark:text-slate-50"
                >
                  {activeMusicTitle}
                </span>
              ) : (
                <span className="font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatClock(secondsLeft)}
                </span>
              )}

              {activeMusicTitle && status !== 'idle' && (
                <span className="hidden rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-700 sm:inline-block dark:bg-slate-800 dark:text-slate-300">
                  {formatClock(secondsLeft)}
                </span>
              )}
            </div>
          </div>

          {/* Quick Action Controls */}
          <div className="flex shrink-0 items-center gap-1">
            {hasMusic ? (
              <>
                <button
                  type="button"
                  onClick={toggleMusicPlay}
                  aria-label={isMusicPlaying ? 'Tạm dừng nhạc' : 'Tiếp tục phát nhạc'}
                  title={isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  {isMusicPlaying ? (
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Chuyển bài tiếp theo"
                  title="Bài tiếp theo"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <SkipForward className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={togglePomodoroRunning}
                aria-label={isRunning ? 'Tạm dừng Pomodoro' : 'Tiếp tục Pomodoro'}
                title={isRunning ? 'Tạm dừng' : 'Bắt đầu / Tiếp tục'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                {isRunning ? (
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
              title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition active:scale-[0.98] ${
                isMuted
                  ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                  : 'border-slate-200/80 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {isMuted || !anySoundAudible ? (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Mở rộng Study Mini-Dock"
              title="Mở rộng điều khiển"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Music2,
  Pause,
  Play,
  Radio,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGlobalStudyDock } from '@/presentation/components/providers/GlobalStudyDockProvider';
import { HOMEPAGE_THEME_TRACK } from '@/shared/constants/study-music-playlists';

const YOUTUBE_WATCH_URL = `http://www.youtube.com/watch?v=${HOMEPAGE_THEME_TRACK.youtubeId}`;

interface HomeAmbientMusicBarProps {
  /**
   * 'floating': sleek pill anchored cleanly at bottom-right (used on GuestLanding).
   * 'inline': slim bar embedded inside DashboardOverview (never overlaps 5-tab mobile bar or Mini-Dock).
   */
  variant?: 'floating' | 'inline';
}

function EqualizerBars({ playing }: { playing: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3.5 items-end gap-[2px]"
    >
      <span
        className={`w-[2.5px] rounded-full bg-current transition-all ${
          playing ? 'lc-eq-bar-1 h-3' : 'h-1.5 opacity-60'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-current transition-all ${
          playing ? 'lc-eq-bar-2 h-2.5' : 'h-2.5 opacity-60'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-current transition-all ${
          playing ? 'lc-eq-bar-3 h-3.5' : 'h-1.5 opacity-60'
        }`}
      />
    </span>
  );
}

export function HomeAmbientMusicBar({
  variant = 'inline',
}: HomeAmbientMusicBarProps) {
  const {
    musicSource,
    currentTrack,
    currentPlaylist,
    isMusicPlaying,
    isMusicBuffering,
    isMuted,
    isDucked,
    homeBgmKeepAcrossPages,
    homeBgmVolume,
    homeBgmBlockedByBrowser,
    homeBgmEmbedError,
    setHomeBgmKeepAcrossPages,
    setHomeBgmVolume,
    toggleHomeBgmPlay,
    playHomeBgmTheme,
    playHomeBgmFallbackLofi,
    toggleMute,
    musicVolume,
    setMusicVolume,
  } = useGlobalStudyDock();

  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close settings popover on outside click or Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [settingsOpen]);

  if (!mounted) {
    return null;
  }

  const isStudyRoomPlaying =
    musicSource === 'study-room' && Boolean(currentTrack || currentPlaylist);
  const displayTitle = isStudyRoomPlaying
    ? currentTrack?.title ?? currentPlaylist?.title ?? HOMEPAGE_THEME_TRACK.title
    : HOMEPAGE_THEME_TRACK.title;
  const displayArtist = isStudyRoomPlaying
    ? currentTrack?.artist ?? currentPlaylist?.channel ?? 'Phòng tự học'
    : HOMEPAGE_THEME_TRACK.artist;

  const activeVolume = isStudyRoomPlaying ? musicVolume : homeBgmVolume;
  const handleVolumeChange = (val: number) => {
    if (isStudyRoomPlaying) {
      setMusicVolume(val);
    } else {
      setHomeBgmVolume(val);
    }
  };

  const activePlaying = isMusicPlaying && !homeBgmEmbedError;
  const inviteClickHint =
    !activePlaying &&
    !homeBgmEmbedError &&
    !isStudyRoomPlaying &&
    homeBgmBlockedByBrowser;

  const externalUrl = isStudyRoomPlaying
    ? currentTrack
      ? `https://www.youtube.com/watch?v=${currentTrack.youtubeId}`
      : currentPlaylist
        ? `https://www.youtube.com/playlist?list=${currentPlaylist.playlistId}`
        : YOUTUBE_WATCH_URL
    : YOUTUBE_WATCH_URL;

  const settingsPopover = settingsOpen && (
    <div
      data-home-bgm-ignore-gesture="true"
      className={`z-40 w-72 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95 ${
        variant === 'floating'
          ? 'absolute bottom-full right-0 mb-2'
          : 'absolute right-0 top-full mt-2'
      }`}
    >
      <div className="space-y-3">
        {/* Volume Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-700 dark:text-slate-200">
              Âm lượng nhạc nền
            </span>
            <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {isMuted ? 0 : activeVolume}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={isMuted ? 0 : activeVolume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Âm lượng nhạc nền trang chủ"
            className="h-1.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-400"
          />
          {isDucked && activePlaying && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Đang tự hạ êm xuống 18% khi phát âm tiếng Anh.
            </p>
          )}
        </div>

        {/* Keep Across Pages Toggle */}
        {!isStudyRoomPlaying && (
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/75">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Giữ nhạc khi chuyển trang
            </span>
            <input
              type="checkbox"
              checked={homeBgmKeepAcrossPages}
              onChange={(e) => setHomeBgmKeepAcrossPages(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600 dark:accent-emerald-400"
            />
          </label>
        )}

        {/* Quick actions: Switch back to Homepage Theme or Open YouTube */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-white/10">
          {isStudyRoomPlaying ? (
            <button
              type="button"
              onClick={() => {
                playHomeBgmTheme();
                setSettingsOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              <Music2 className="h-3 w-3" strokeWidth={1.75} />
              Về nhạc trang chủ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playHomeBgmFallbackLofi();
                setSettingsOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Radio className="h-3 w-3" strokeWidth={1.75} />
              Đổi sang Lofi Radio
            </button>
          )}

          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300"
          >
            <span>Mở YouTube</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
          </a>
        </div>
      </div>
    </div>
  );

  // ── Embed Error Fallback Banner ─────────────────────────────────────────────
  if (homeBgmEmbedError && !isStudyRoomPlaying) {
    const errorContent = (
      <div
        data-home-bgm-ignore-gesture="true"
        className="flex flex-wrap items-center justify-between gap-2.5 text-xs"
      >
        <div className="flex min-w-0 items-center gap-2">
          <AlertCircle
            className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900 dark:text-slate-100">
              Bản nhạc này đang hạn chế phát nhúng
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {HOMEPAGE_THEME_TRACK.title} — {HOMEPAGE_THEME_TRACK.artist}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={playHomeBgmFallbackLofi}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950"
          >
            <Radio className="h-3.5 w-3.5" strokeWidth={1.75} />
            Kênh Lofi dự phòng
          </button>
          <a
            href={YOUTUBE_WATCH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            YouTube
          </a>
        </div>
      </div>
    );

    if (variant === 'floating') {
      return (
        <aside
          ref={containerRef}
          data-no-print="true"
          aria-label="Nhạc nền trang chủ"
          className="fixed bottom-4 left-3 right-3 z-30 rounded-2xl border border-amber-200/90 bg-white/90 px-3.5 py-2.5 shadow-xl backdrop-blur-xl sm:left-auto sm:right-4 sm:max-w-md print:hidden dark:border-amber-400/30 dark:bg-slate-900/90"
        >
          {errorContent}
        </aside>
      );
    }

    return (
      <div
        ref={containerRef}
        data-no-print="true"
        className="lc-surface-2 border-amber-200/80 px-4 py-2.5 print:hidden dark:border-amber-400/30"
      >
        {errorContent}
      </div>
    );
  }

  // ── Shared Controls Content ─────────────────────────────────────────────────
  const barInner = (
    <div className="flex items-center justify-between gap-2.5">
      {/* Play / Pause Primary Button */}
      <button
        type="button"
        data-home-bgm-ignore-gesture="true"
        onClick={toggleHomeBgmPlay}
        aria-label={activePlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền trang chủ'}
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition active:scale-[0.96] ${
          activePlaying
            ? 'border border-emerald-200/90 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950'
        }`}
      >
        {activePlaying ? (
          <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
        ) : (
          <Play className="h-3.5 w-3.5 translate-x-[0.5px]" strokeWidth={1.75} />
        )}
      </button>

      {/* Track Info + Equalizer */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="shrink-0 text-emerald-700 dark:text-emerald-400">
            {activePlaying ? (
              <EqualizerBars playing />
            ) : (
              <Music2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </span>
          <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
            {displayTitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="truncate">{displayArtist}</span>
          {inviteClickHint && (
            <span className="shrink-0 font-semibold text-emerald-700 dark:text-emerald-300">
              · Chạm để bật nhạc nền
            </span>
          )}
          {isMusicBuffering && !activePlaying && !inviteClickHint && (
            <span className="shrink-0 text-slate-400">· Đang tải...</span>
          )}
        </div>
      </div>

      {/* Mute, Settings & YouTube Link */}
      <div
        data-home-bgm-ignore-gesture="true"
        className="flex shrink-0 items-center gap-1"
      >
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Bật tiếng nhạc nền' : 'Tắt tiếng nhạc nền'}
          title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {isMuted || activeVolume === 0 ? (
            <VolumeX className="h-3.5 w-3.5 text-rose-500" strokeWidth={1.75} />
          ) : (
            <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen((o) => !o)}
          aria-expanded={settingsOpen}
          aria-label="Cài đặt âm lượng và phát xuyên trang"
          title="Âm lượng & tùy chọn nhạc nền"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition ${
            settingsOpen
              ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-slate-200/80 bg-white/90 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>

        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Mở bài hát trên YouTube"
          title="Mở trên YouTube"
          className="hidden h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
        </a>
      </div>
    </div>
  );

  if (variant === 'floating') {
    return (
      <aside
        ref={containerRef}
        data-no-print="true"
        aria-label="Thanh điều khiển nhạc nền trang chủ"
        className="fixed bottom-4 left-3 right-3 z-30 sm:left-auto sm:right-4 sm:w-[348px] print:hidden"
      >
        <div className="relative rounded-2xl border border-slate-200/90 bg-white/90 px-3 py-2 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/90">
          {settingsPopover}
          {barInner}
        </div>
      </aside>
    );
  }

  return (
    <div
      ref={containerRef}
      data-no-print="true"
      aria-label="Thanh điều khiển nhạc nền trang chủ"
      className="lc-surface-2 relative px-3.5 py-2.5 print:hidden"
    >
      {settingsPopover}
      {barInner}
    </div>
  );
}

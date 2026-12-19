'use client';

import React, { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  EyeOff,
  Film,
  Heart,
  ListMusic,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  RotateCcw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGlobalStudyDock } from '@/presentation/components/providers/GlobalStudyDockProvider';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { normalizeVietnameseSearch } from '@/shared/constants/hub-catalog';
import {
  ALL_BUILTIN_STUDY_TRACKS,
  STUDY_YOUTUBE_PLAYLISTS,
  StudyTrack,
  StudyYoutubePlaylist,
} from '@/shared/constants/study-music-playlists';

type MusicTabId =
  | 'all'
  | 'vpop-hot'
  | 'vpop-chill'
  | 'lofi-global'
  | 'piano-ghibli'
  | 'vpop-lofi'
  | 'favorites'
  | 'custom';

export function StudyMusicLibraryPanel() {
  const {
    currentTrack,
    currentPlaylist,
    isMusicPlaying,
    isMusicBuffering,
    musicVolume,
    isMuted,
    isDucked,
    shuffle,
    repeatMode,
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
  } = useGlobalStudyDock();

  const [activeTab, setActiveTab] = useState<MusicTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const allTracks = useMemo<StudyTrack[]>(
    () => [...customTracks, ...ALL_BUILTIN_STUDY_TRACKS],
    [customTracks]
  );

  const allPlaylists = useMemo<StudyYoutubePlaylist[]>(
    () => [...customPlaylists, ...STUDY_YOUTUBE_PLAYLISTS],
    [customPlaylists]
  );

  const favoriteSet = useMemo(
    () => new Set(favoriteTrackIds),
    [favoriteTrackIds]
  );
  const blockedSet = useMemo(
    () => new Set(blockedTrackIds),
    [blockedTrackIds]
  );

  const filteredTracks = useMemo(() => {
    const norm = normalizeVietnameseSearch(searchQuery);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];

    return allTracks.filter((track) => {
      if (activeTab === 'favorites' && !favoriteSet.has(track.id)) return false;
      if (activeTab === 'custom' && !track.isCustom) return false;
      if (
        activeTab !== 'all' &&
        activeTab !== 'favorites' &&
        activeTab !== 'custom' &&
        track.category !== activeTab
      ) {
        return false;
      }
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(
        `${track.title} ${track.artist} ${track.moodTag}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allTracks, favoriteSet, searchQuery]);

  const filteredPlaylists = useMemo(() => {
    const showPlaylistsForTab =
      activeTab === 'all' ||
      activeTab === 'vpop-lofi' ||
      activeTab === 'lofi-global' ||
      activeTab === 'custom';
    if (!showPlaylistsForTab) return [];

    const norm = normalizeVietnameseSearch(searchQuery);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];

    return allPlaylists.filter((pl) => {
      if (activeTab === 'custom' && !pl.isCustom) return false;
      if (activeTab === 'lofi-global' && pl.category !== 'lofi-global') {
        return false;
      }
      if (activeTab === 'vpop-lofi' && pl.category !== 'vpop-lofi') {
        return false;
      }
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(`${pl.title} ${pl.channel}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allPlaylists, searchQuery]);

  const handleAddCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const res = addCustomYoutubeUrl(customUrl, customTitle);
    if (!res.ok) {
      setAddError(res.error ?? 'Không thể thêm link YouTube này.');
      return;
    }
    setCustomUrl('');
    setCustomTitle('');
    setShowAddForm(false);
    setActiveTab('custom');
  };

  const tabs: ReadonlyArray<{ id: MusicTabId; label: string; count?: number }> = [
    { id: 'all', label: 'Tất cả', count: allTracks.length },
    { id: 'vpop-hot', label: 'Nhạc Việt Hot' },
    { id: 'vpop-chill', label: 'V-Pop Chill' },
    { id: 'lofi-global', label: 'Lofi Quốc Tế' },
    { id: 'piano-ghibli', label: 'Piano & Ghibli' },
    { id: 'vpop-lofi', label: 'V-Lofi & Playlist' },
    { id: 'favorites', label: 'Yêu thích', count: favoriteTrackIds.length },
    {
      id: 'custom',
      label: 'Của tôi',
      count: customTracks.length + customPlaylists.length,
    },
  ];

  const activeTitle =
    currentTrack?.title ??
    currentPlaylist?.title ??
    'Chọn 1 bài nhạc Việt hoặc kênh Lofi để phát xuyên trang';
  const activeSubtitle = currentTrack
    ? `${currentTrack.artist} · ${currentTrack.moodTag}`
    : currentPlaylist
      ? `YouTube Playlist · ${currentPlaylist.channel}`
      : 'Hòa trộn mượt cùng tiếng Mưa, Lửa trại & tự hạ nền khi nghe phát âm';
  const externalYoutubeUrl = currentTrack
    ? `https://www.youtube.com/watch?v=${currentTrack.youtubeId}`
    : currentPlaylist
      ? `https://www.youtube.com/playlist?list=${currentPlaylist.playlistId}`
      : null;

  return (
    <section
      aria-label="Thư Viện Nhạc Học Tập V-Pop và Lofi"
      className="lc-surface-1 space-y-4 p-5 sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="flex items-center gap-2 font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
            <ListMusic
              className="h-5 w-5 text-emerald-700 dark:text-emerald-300"
              strokeWidth={1.75}
            />
            <span>Thư Viện Nhạc Học Tập (V-Pop &amp; Lofi)</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            68 bài Nhạc Việt · 27 Mix/Radio Lofi &amp; Piano Ghibli · 7 Playlist YouTube · Chạy xuyên trang khi chuyển sang Flashcard hay Bài Đọc.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddError(null);
            setShowAddForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Thêm link YouTube của bạn</span>
        </button>
      </div>

      {/* Add Custom YouTube URL Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomSubmit}
          className="lc-surface-2 space-y-3 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Dán link video hoặc playlist YouTube để lưu vào mục &ldquo;Của tôi&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label="Đóng biểu mẫu"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              required
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... hoặc .../playlist?list=..."
              className="h-9 rounded-xl border border-slate-200/90 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:col-span-6 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
            />
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Tên gợi nhớ (tùy chọn)"
              className="h-9 rounded-xl border border-slate-200/90 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:col-span-4 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] sm:col-span-2 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
            >
              <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Lưu &amp; Phát</span>
            </button>
          </div>
          {addError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
              {addError}
            </p>
          )}
        </form>
      )}

      {/* Now Playing Controller Bar */}
      <div className="lc-surface-2 space-y-3 p-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          {/* Active Track Info */}
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                isMusicPlaying
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'border-slate-200/90 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300'
              }`}
            >
              {isMusicBuffering ? (
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
              ) : currentTrack?.isLiveRadio ? (
                <Radio
                  className={`h-5 w-5 ${isMusicPlaying ? 'animate-pulse' : ''}`}
                  strokeWidth={1.75}
                />
              ) : (
                <Music className="h-5 w-5" strokeWidth={1.75} />
              )}
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-heading text-sm font-bold text-slate-900 dark:text-slate-50">
                  {activeTitle}
                </p>
                {currentTrack?.isLiveRadio && (
                  <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                    LIVE
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                {isDucked && isMusicPlaying
                  ? 'Đang tự hạ nhỏ nhạc để bạn nghe phát âm tiếng Anh rõ hơn'
                  : activeSubtitle}
              </p>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-pressed={shuffle}
              title={shuffle ? 'Tắt phát ngẫu nhiên' : 'Bật phát ngẫu nhiên'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-[0.96] ${
                shuffle
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Bài trước"
              title="Bài trước"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <SkipBack className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={toggleMusicPlay}
              aria-label={isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              {isMusicPlaying ? (
                <Pause className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Play className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{isMusicPlaying ? 'Tạm dừng' : 'Phát'}</span>
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Bài tiếp theo"
              title="Bài tiếp theo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <SkipForward className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={
                repeatMode === 'all'
                  ? 'Lặp cả danh sách'
                  : repeatMode === 'one'
                    ? 'Lặp lại 1 bài'
                    : 'Không lặp lại'
              }
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-[0.96] ${
                repeatMode !== 'off'
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-200/90 bg-white text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Repeat className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>

            {currentTrack && (
              <button
                type="button"
                onClick={() => toggleFavoriteTrack(currentTrack.id)}
                aria-pressed={favoriteSet.has(currentTrack.id)}
                title="Lưu bài yêu thích"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-[0.96] ${
                  favoriteSet.has(currentTrack.id)
                    ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-400/45 dark:bg-rose-500/20 dark:text-rose-300'
                    : 'border-slate-200/90 bg-white text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300'
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    favoriteSet.has(currentTrack.id) ? 'fill-current' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
            )}

            {(currentTrack || currentPlaylist) && (
              <button
                type="button"
                onClick={toggleVideoVisible}
                title={isVideoVisible ? 'Ẩn màn hình MV' : 'Hiện màn hình MV nhỏ'}
                className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition active:scale-[0.98] ${
                  isVideoVisible
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200'
                }`}
              >
                {isVideoVisible ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Film className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span className="hidden sm:inline">
                  {isVideoVisible ? 'Ẩn MV' : 'Hiện MV'}
                </span>
              </button>
            )}

            {externalYoutubeUrl && (
              <a
                href={externalYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Mở trực tiếp trên YouTube"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:text-emerald-300"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </a>
            )}
          </div>
        </div>

        {/* Independent Music Volume Slider (separate from Web Audio ambient mixer) */}
        <div className="flex items-center gap-3 border-t border-slate-200/80 pt-2.5 dark:border-white/10">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            {isMuted || musicVolume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
            )}
            <span>Âm lượng nhạc</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={2}
            value={isMuted ? 0 : musicVolume}
            onChange={(e) => setMusicVolume(Number(e.target.value))}
            aria-label="Âm lượng nhạc YouTube"
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600 dark:bg-slate-700"
          />
          <span className="w-10 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {isMuted ? '0%' : `${musicVolume}%`}
          </span>
        </div>

        {/* Non-blocking Embed Error / Auto-skip Notice */}
        {musicNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{musicNotice.text}</span>
            </span>
            <div className="flex items-center gap-2">
              {musicNotice.externalUrl && (
                <a
                  href={musicNotice.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline"
                >
                  <span>Mở YouTube</span>
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                </a>
              )}
              <button
                type="button"
                onClick={clearMusicNotice}
                aria-label="Đóng thông báo"
                className="rounded p-0.5 hover:bg-amber-200/50 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Filter Tabs + Search Input */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="Lọc danh sách nhạc"
          className="flex flex-wrap items-center gap-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.id === 'favorites' && (
                  <Heart className="h-3 w-3" strokeWidth={1.75} />
                )}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums leading-none ${
                      active
                        ? 'bg-white/20 text-white dark:bg-emerald-950/20 dark:text-emerald-950'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-900/80 dark:text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài hát, ca sĩ, Ghibli, Lofi..."
            aria-label="Tìm bài hát hoặc ca sĩ"
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Track List & Playlists */}
      {filteredTracks.length === 0 && filteredPlaylists.length === 0 ? (
        <StudyEmptyState
          icon={Music}
          tone="emerald"
          compact
          title={
            activeTab === 'favorites'
              ? 'Chưa có bài hát yêu thích nào'
              : activeTab === 'custom'
                ? 'Danh sách cá nhân đang trống'
                : 'Không tìm thấy bài hát phù hợp'
          }
          description={
            activeTab === 'favorites'
              ? 'Bấm biểu tượng trái tim trên bất kỳ bài nhạc nào để lưu nhanh vào danh sách yêu thích.'
              : activeTab === 'custom'
                ? 'Bấm "+ Thêm link YouTube của bạn" để dán video hoặc playlist bạn hay nghe khi học.'
                : 'Thử xóa bộ lọc hoặc nhập tên bài hát/ca sĩ không dấu (vd: "son tung", "ghibli", "den").'
          }
          action={
            activeTab === 'custom'
              ? {
                  label: 'Thêm link YouTube',
                  icon: Plus,
                  onClick: () => setShowAddForm(true),
                }
              : {
                  label: 'Xem tất cả nhạc',
                  icon: RotateCcw,
                  onClick: () => {
                    setActiveTab('all');
                    setSearchQuery('');
                  },
                }
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Curated YouTube Playlists Strip */}
          {filteredPlaylists.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Playlist YouTube Tổng Hợp ({filteredPlaylists.length})
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPlaylists.map((pl) => {
                  const isCurrent = currentPlaylist?.playlistId === pl.playlistId;
                  return (
                    <div
                      key={pl.id}
                      className={`lc-surface-3 flex items-center justify-between gap-2 p-3 ${
                        isCurrent
                          ? 'border-emerald-500 dark:border-emerald-400/70'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => playPlaylist(pl)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isCurrent
                              ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                              : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                          }`}
                        >
                          {isCurrent && isMusicPlaying ? (
                            <Pause className="h-4 w-4" strokeWidth={1.75} />
                          ) : (
                            <ListMusic className="h-4 w-4" strokeWidth={1.75} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                            {pl.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {pl.channel}
                          </p>
                        </div>
                      </button>

                      {pl.isCustom && (
                        <button
                          type="button"
                          onClick={() => removeCustomItem(pl.id)}
                          aria-label={`Xóa playlist ${pl.title}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Track List (Scrollable) */}
          {filteredTracks.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Danh sách bài hát &amp; Mix ({filteredTracks.length})
              </p>
              <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                {filteredTracks.map((track, idx) => {
                  const isCurrent = currentTrack?.id === track.id;
                  const isFav = favoriteSet.has(track.id);
                  const isBlocked = blockedSet.has(track.id);

                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition ${
                        isCurrent
                          ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-400/50 dark:bg-emerald-500/15'
                          : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (isCurrent) {
                            toggleMusicPlay();
                          } else {
                            playTrack(track, filteredTracks);
                          }
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="w-6 shrink-0 text-center font-mono text-[11px] font-semibold tabular-nums text-slate-400 dark:text-slate-500">
                          {isCurrent && isMusicPlaying ? (
                            <Pause
                              className="mx-auto h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300"
                              strokeWidth={1.75}
                            />
                          ) : (
                            idx + 1
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={`truncate text-xs font-bold ${
                                isCurrent
                                  ? 'text-emerald-800 dark:text-emerald-200'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {track.title}
                            </p>
                            {track.isLiveRadio && (
                              <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                                LIVE
                              </span>
                            )}
                            {isBlocked && (
                              <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
                                Tắt nhúng
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {track.artist}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="hidden rounded-full border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-block dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300">
                          {track.moodTag}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleFavoriteTrack(track.id)}
                          aria-pressed={isFav}
                          aria-label={`Yêu thích ${track.title}`}
                          className={`rounded-lg p-1.5 transition ${
                            isFav
                              ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-white/10 dark:hover:text-rose-300'
                          }`}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                            strokeWidth={1.75}
                          />
                        </button>

                        <a
                          href={`https://www.youtube.com/watch?v=${track.youtubeId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Mở trên YouTube"
                          aria-label={`Mở ${track.title} trên YouTube`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </a>

                        {track.isCustom && (
                          <button
                            type="button"
                            onClick={() => removeCustomItem(track.id)}
                            aria-label={`Xóa ${track.title}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

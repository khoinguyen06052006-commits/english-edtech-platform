'use client';

import React from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import {
  AdaptiveBgmResolution,
  MUSIC_THEME_OPTIONS,
  MusicThemeId,
  TargetRangeAudioPreferences,
} from '@/infrastructure/audio/target-range-audio';

interface TargetRangeAudioBarProps {
  prefs: TargetRangeAudioPreferences;
  adaptiveStatus: AdaptiveBgmResolution;
  onToggleBgm: () => void;
  onChangeTheme: (theme: MusicThemeId) => void;
  onChangeBgmVolume: (volume: number) => void;
  onToggleSfx: () => void;
  onChangeSfxVolume?: (volume: number) => void;
  compact?: boolean;
}

export function TargetRangeAudioBar({
  prefs,
  adaptiveStatus,
  onToggleBgm,
  onChangeTheme,
  onChangeBgmVolume,
  onToggleSfx,
  onChangeSfxVolume,
  compact = false,
}: TargetRangeAudioBarProps) {
  const levelPillStyle =
    !prefs.bgmEnabled || !adaptiveStatus.shouldPlay
      ? 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
      : adaptiveStatus.level === 4
      ? 'border-rose-300 bg-rose-100 text-rose-800 animate-pulse dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
      : adaptiveStatus.level === 3
      ? 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200'
      : adaptiveStatus.level === 2
      ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
      : 'border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-200';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/85 ${
        compact ? 'text-xs' : 'text-xs sm:text-sm'
      }`}
    >
      {/* Left: Adaptive BGM Status + Theme Picker */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleBgm}
          title="Bật/tắt nhạc nền (Phím M)"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
            prefs.bgmEnabled
              ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
              : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
          <span>{prefs.bgmEnabled ? '🎵 Nhạc nền: Bật' : '🎵 Nhạc nền: Tắt'}</span>
          <kbd className="hidden rounded bg-white/80 px-1 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm sm:inline-block dark:bg-slate-900 dark:text-slate-300">
            M
          </kbd>
        </button>

        <select
          aria-label="Chọn kênh nhạc nền"
          value={prefs.theme}
          onChange={(e) => onChangeTheme(e.target.value as MusicThemeId)}
          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {MUSIC_THEME_OPTIONS.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.label}
            </option>
          ))}
        </select>

        {/* Adaptive BPM status badge */}
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${levelPillStyle}`}
        >
          {prefs.bgmEnabled ? adaptiveStatus.statusText : '🔇 Đã tắt nhạc nền'}
        </span>
      </div>

      {/* Right: Volume Slider + SFX Toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="whitespace-nowrap">Âm lượng nhạc</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(prefs.bgmVolume * 100)}
            disabled={!prefs.bgmEnabled}
            onChange={(e) =>
              onChangeBgmVolume(Number.parseInt(e.target.value, 10) / 100)
            }
            aria-label="Thanh chỉnh âm lượng nhạc nền"
            className="h-1.5 w-20 cursor-pointer accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 sm:w-24"
          />
          <span className="w-8 text-right tabular-nums text-[11px] font-bold text-slate-700 dark:text-slate-200">
            {prefs.bgmEnabled ? `${Math.round(prefs.bgmVolume * 100)}%` : '0%'}
          </span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSfx}
            title="Bật/tắt hiệu ứng âm thanh (SFX)"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              prefs.sfxEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
            }`}
          >
            {prefs.sfxEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>🔊 Hiệu ứng: Bật</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>🔇 Hiệu ứng: Tắt</span>
              </>
            )}
          </button>

          {onChangeSfxVolume && (
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(prefs.sfxVolume * 100)}
                disabled={!prefs.sfxEnabled}
                onChange={(e) =>
                  onChangeSfxVolume(Number.parseInt(e.target.value, 10) / 100)
                }
                aria-label="Thanh chỉnh âm lượng hiệu ứng"
                className="h-1.5 w-16 cursor-pointer accent-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 sm:w-20"
              />
              <span className="w-8 text-right tabular-nums text-[11px] font-bold text-slate-700 dark:text-slate-200">
                {prefs.sfxEnabled
                  ? `${Math.round(prefs.sfxVolume * 100)}%`
                  : '0%'}
              </span>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

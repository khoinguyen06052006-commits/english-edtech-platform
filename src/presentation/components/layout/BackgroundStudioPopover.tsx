'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Focus,
  Headphones,
  ImagePlus,
  Loader2,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { triggerSkyPulse, SkyPulseTone } from '@/lib/events/sky-pulse';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { useGlobalStudyDock } from '@/presentation/components/providers/GlobalStudyDockProvider';
import { BACKGROUND_ASSETS } from '@/shared/constants/background-assets';
import {
  BACKGROUND_WORLD_LIST,
  CIRCADIAN_PALETTES,
  GlassOpacityLevel,
  ParticleDensity,
  getMonthlyParticleProfile,
} from '@/shared/constants/background-worlds';
import {
  getCurrentSystemMonth,
  MONTHLY_THEMES,
  ThemePreferenceMode,
} from '@/shared/constants/monthly-themes';

const DENSITY_OPTIONS: Array<{ id: ParticleDensity; label: string }> = [
  { id: 'low', label: 'Ít' },
  { id: 'medium', label: 'Vừa' },
  { id: 'high', label: 'Dày' },
];

const GLASS_OPTIONS: Array<{ id: GlassOpacityLevel; label: string }> = [
  { id: 'sheer', label: 'Trong suốt' },
  { id: 'balanced', label: 'Cân bằng' },
  { id: 'solid', label: 'Dễ đọc' },
];

const PULSE_CYCLE: SkyPulseTone[] = ['emerald', 'gold', 'violet'];

export function BackgroundStudioPopover() {
  const {
    themeMode,
    activeTheme,
    setThemeMode,
    isAuroraDark,
  } = useExperiencePreferences();
  const {
    mounted,
    world,
    setWorld,
    autoCircadian,
    setAutoCircadian,
    circadianSlot,
    particlesEnabled,
    setParticlesEnabled,
    vibrance,
    setVibrance,
    density,
    setDensity,
    glassOpacity,
    setGlassOpacity,
    keepNightSceneInLight,
    setKeepNightSceneInLight,
    customBgUrl,
    customBgThumbUrl,
    customBgName,
    customBgBusy,
    customBgError,
    uploadCustomBackground,
    removeCustomBackground,
    isFocusCalmActive,
    resetToDefaults,
  } = useBackgroundStudio();
  const { isDockActive, openDock, stopAllAndCloseDock } = useGlobalStudyDock();

  const [open, setOpen] = useState(false);
  const [pulseStep, setPulseStep] = useState(0);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, true>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const currentMonth = getCurrentSystemMonth();
  const circadianInfo = CIRCADIAN_PALETTES[circadianSlot];
  const particleProfile = getMonthlyParticleProfile(activeTheme.month);
  const previewDark = isAuroraDark || keepNightSceneInLight;

  const handleTestPulse = () => {
    const tone = PULSE_CYCLE[pulseStep % PULSE_CYCLE.length] ?? 'emerald';
    setPulseStep((prev) => prev + 1);
    triggerSkyPulse(tone);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await uploadCustomBackground(file);
  };

  return (
    <div ref={containerRef} className="lc-bg-studio-popover relative shrink-0">
      {/* Compact 32px Icon Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Mở Background Studio & Chủ đề tháng"
        title={`Background Studio · ${activeTheme.shortLabel}`}
        className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
          open
            ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
            : 'border-slate-200/90 bg-white/85 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-200'
        }`}
      >
        <Palette className="h-3.5 w-3.5" strokeWidth={1.75} />
        {mounted && (
          <span
            className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-slate-900 dark:bg-emerald-400"
            aria-hidden="true"
          />
        )}
      </button>

      {/* Glassmorphic Studio Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="LinguaCore Background Studio"
          className="absolute right-0 top-full z-50 mt-2 max-h-[84vh] w-[356px] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                <Sparkles
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300"
                  strokeWidth={1.75}
                />
                Background Studio
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                6 không gian thực tế · Hạt 12 tháng
              </p>
            </div>
            {isFocusCalmActive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Focus className="h-3 w-3" strokeWidth={1.75} />
                Auto-Calm
              </span>
            )}
          </div>

          {/* 1. 6 Real Photography Worlds Preview Grid */}
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_WORLD_LIST.map((item) => {
              const selected = world === item.id;
              const assetPair = BACKGROUND_ASSETS[item.id];
              const variant = previewDark ? assetPair?.dark : assetPair?.light;
              const thumbSrc = variant?.thumb ?? null;
              const thumbOk = Boolean(thumbSrc) && !failedThumbs[thumbSrc ?? ''];

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWorld(item.id)}
                  className={`group relative overflow-hidden rounded-xl border p-1.5 text-left transition ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/40 dark:border-emerald-400/70 dark:bg-emerald-500/15'
                      : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-white/20'
                  }`}
                >
                  {/* Real Photo Thumbnail Preview Tile with CSS Gradient Fallback */}
                  <div
                    className="relative mb-1.5 h-14 w-full overflow-hidden rounded-lg border border-black/5 dark:border-white/10"
                    style={{
                      background: previewDark
                        ? item.previewDarkGradient
                        : item.previewLightGradient,
                    }}
                  >
                    {thumbOk && thumbSrc && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbSrc}
                        alt={item.nameVi}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedThumbs((prev) => ({ ...prev, [thumbSrc]: true }))
                        }
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    {/* Subtle bottom contrast scrim */}
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent"
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none absolute bottom-1 left-1.5 right-6 truncate text-[10px] font-bold text-white drop-shadow-sm">
                      {item.nameVi}
                    </span>
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                        <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-1 text-[10px] text-slate-600 dark:text-slate-300">
                    {item.shortDescVi}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 2. Custom Local Background Upload (IndexedDB, 100% offline/private) */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 p-2.5 dark:border-white/10 dark:bg-slate-800/70">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                  Ảnh nền riêng của bạn
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {customBgUrl
                    ? customBgName || 'Đang dùng ảnh riêng trên thiết bị'
                    : 'JPG, PNG, WebP (tối đa 12 MB · lưu cục bộ)'}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={customBgBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
              >
                {customBgBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>Tải ảnh từ máy</span>
              </button>
            </div>

            {customBgUrl && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-white/80 p-1.5 dark:border-emerald-400/25 dark:bg-slate-900/70">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={customBgThumbUrl || customBgUrl}
                  alt="Ảnh nền riêng đang dùng"
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-16 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    {customBgName || 'Ảnh nền cá nhân'}
                  </p>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                    Đang hiển thị kèm hiệu ứng hạt
                  </p>
                </div>
                <button
                  type="button"
                  disabled={customBgBusy}
                  onClick={() => void removeCustomBackground()}
                  title="Gỡ ảnh riêng"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                  <span>Gỡ ảnh riêng</span>
                </button>
              </div>
            )}

            {customBgError && (
              <p className="mt-1.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                {customBgError}
              </p>
            )}
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 3. Quick Toggles: Auto-Circadian, Particles, Keep Night Scene in Light */}
          <div className="space-y-2">
            <button
              type="button"
              role="switch"
              aria-checked={autoCircadian}
              onClick={() => setAutoCircadian(!autoCircadian)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-white/20"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Clock
                    className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-300"
                    strokeWidth={1.75}
                  />
                  Tự động theo giờ trong ngày
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Hiện tại: {circadianInfo.labelVi} ({circadianInfo.rangeVi})
                </p>
              </div>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  autoCircadian
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                    autoCircadian ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={particlesEnabled}
              onClick={() => setParticlesEnabled(!particlesEnabled)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-white/20"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Hạt chuyển động 3 lớp
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {particleProfile.labelVi}
                </p>
              </div>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  particlesEnabled
                    ? 'bg-sky-600 dark:bg-sky-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                    particlesEnabled ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={keepNightSceneInLight}
              onClick={() => setKeepNightSceneInLight(!keepNightSceneInLight)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-left transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-white/20"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Moon
                    className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-300"
                    strokeWidth={1.75}
                  />
                  Giữ cảnh đêm khi bật nền Sáng
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Hiển thị ảnh đêm cùng lớp phủ sáng dễ đọc
                </p>
              </div>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  keepNightSceneInLight
                    ? 'bg-indigo-600 dark:bg-indigo-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                    keepNightSceneInLight ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 4. Direct Fine-Tune Controls: Scene Clarity, Particle Density, Card Glass Opacity */}
          <div className="space-y-3">
            {/* Scene Clarity Slider */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span>Độ rõ cảnh nền</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-300">
                  {vibrance}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={vibrance}
                onChange={(e) => setVibrance(Number(e.target.value))}
                aria-label="Độ rõ cảnh nền"
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-600 dark:bg-slate-700 dark:accent-emerald-400"
              />
            </div>

            {/* Particle Density Segmented Control */}
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                Mật độ hạt
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-slate-800/80">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = density === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDensity(opt.id)}
                      className={`rounded-lg py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card Glass Opacity Segmented Control */}
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                Độ đục kính thẻ
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-slate-800/80">
                {GLASS_OPTIONS.map((opt) => {
                  const active = glassOpacity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGlassOpacity(opt.id)}
                      className={`rounded-lg py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 5. Compact 12-Month Theme Selector */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <Calendar
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300"
                  strokeWidth={1.75}
                />
                Chủ đề 12 tháng
              </p>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {activeTheme.shortLabel}
              </span>
            </div>

            <div className="mb-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setThemeMode('auto')}
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                  themeMode === 'auto'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Tự động (T{currentMonth})
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('minimal')}
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                  themeMode === 'minimal'
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Tối giản
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((month) => {
                const cfg = MONTHLY_THEMES[month]!;
                const isSelected = themeMode === month;
                return (
                  <button
                    key={month}
                    type="button"
                    title={`${cfg.shortLabel} — ${cfg.seasonName}`}
                    onClick={() => setThemeMode(month as ThemePreferenceMode)}
                    className={`flex flex-col items-center justify-center rounded-lg border py-1.5 text-[10px] font-bold transition ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200/70 bg-slate-50/60 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span className="leading-none">T{month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 6. Footer Actions: Study Mini-Dock + Test Sky Pulse + Reset Defaults */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                if (isDockActive) {
                  stopAllAndCloseDock();
                } else {
                  openDock();
                  setOpen(false);
                }
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <Headphones className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {isDockActive
                  ? 'Tắt Mini-Dock Âm thanh & Pomodoro'
                  : 'Mở Mini-Dock Âm thanh & Pomodoro'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTestPulse}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
              >
                <Wand2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Thử Sky Pulse
              </button>
              <button
                type="button"
                onClick={resetToDefaults}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                Mặc định
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

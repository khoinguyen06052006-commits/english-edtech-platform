'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Focus,
  Headphones,
  Palette,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { triggerSkyPulse, SkyPulseTone } from '@/lib/events/sky-pulse';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { useGlobalStudyDock } from '@/presentation/components/providers/GlobalStudyDockProvider';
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
    isFocusCalmActive,
    resetToDefaults,
  } = useBackgroundStudio();
  const { isDockActive, openDock, stopAllAndCloseDock } = useGlobalStudyDock();

  const [open, setOpen] = useState(false);
  const [pulseStep, setPulseStep] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const handleTestPulse = () => {
    const tone = PULSE_CYCLE[pulseStep % PULSE_CYCLE.length] ?? 'emerald';
    setPulseStep((prev) => prev + 1);
    triggerSkyPulse(tone);
  };

  return (
    <div ref={containerRef} className="lc-bg-studio-popover relative shrink-0">
      {/* Compact ~32px Icon Trigger Button (saves width so Header stays 1 row & Hồ sơ never clips) */}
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
        <Palette className="h-3.5 w-3.5" />
        {mounted && (
          <span
            className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-slate-900 text-[8px] leading-none dark:border-slate-900"
            aria-hidden="true"
          >
            {activeTheme.emoji}
          </span>
        )}
      </button>

      {/* Glassmorphic Studio Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="LinguaCore Background Studio"
          className="absolute right-0 top-full z-50 mt-2 max-h-[82vh] w-[348px] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                <Sparkles className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-300" />
                Background Studio
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                6 thế giới nền · Hạt 12 tháng · Không tốn API
              </p>
            </div>
            {isFocusCalmActive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Focus className="h-3 w-3" />
                Auto-Calm
              </span>
            )}
          </div>

          {/* 1. 6 Background Worlds Preview Grid */}
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_WORLD_LIST.map((item) => {
              const selected = world === item.id;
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
                  {/* Mini CSS/SVG Preview Tile */}
                  <div
                    className="relative mb-1.5 h-11 w-full overflow-hidden rounded-lg border border-black/5 dark:border-white/10"
                    style={{
                      background: isAuroraDark
                        ? item.previewDarkGradient
                        : item.previewLightGradient,
                    }}
                  >
                    {/* World-specific micro vector signature */}
                    <svg
                      viewBox="0 0 120 44"
                      className="h-full w-full"
                      aria-hidden="true"
                    >
                      {item.id === 'aurora-ribbons' && (
                        <path
                          d="M0,26 Q32,8 64,22 T120,16 L120,44 L0,44 Z"
                          fill="rgba(52,211,153,0.34)"
                        />
                      )}
                      {item.id === 'starfield-parallax' && (
                        <>
                          <circle cx="20" cy="14" r="1.4" fill="#fff" />
                          <circle cx="48" cy="10" r="1.1" fill="#bae6fd" />
                          <circle cx="78" cy="18" r="1.6" fill="#fff" />
                          <circle cx="102" cy="12" r="1.2" fill="#c7d2fe" />
                          <line
                            x1="56"
                            y1="14"
                            x2="86"
                            y2="24"
                            stroke="#e0f2fe"
                            strokeWidth="1.2"
                            strokeOpacity="0.8"
                          />
                        </>
                      )}
                      {item.id === 'rainy-window' && (
                        <>
                          <circle cx="24" cy="30" r="7" fill="rgba(251,191,36,0.35)" />
                          <circle cx="88" cy="20" r="6" fill="rgba(56,189,248,0.35)" />
                          <line x1="42" y1="6" x2="40" y2="26" stroke="#bae6fd" strokeWidth="1.2" strokeOpacity="0.7" />
                          <line x1="70" y1="10" x2="68" y2="34" stroke="#bae6fd" strokeWidth="1.2" strokeOpacity="0.7" />
                        </>
                      )}
                      {item.id === 'floating-glow' && (
                        <>
                          <circle cx="30" cy="24" r="8" fill="rgba(251,191,36,0.35)" />
                          <circle cx="72" cy="16" r="10" fill="rgba(52,211,153,0.35)" />
                          <circle cx="96" cy="30" r="6" fill="rgba(167,139,250,0.35)" />
                        </>
                      )}
                      {item.id === 'constellation-mesh' && (
                        <>
                          <line x1="20" y1="28" x2="54" y2="14" stroke="#7dd3fc" strokeWidth="0.9" strokeOpacity="0.65" />
                          <line x1="54" y1="14" x2="92" y2="24" stroke="#34d399" strokeWidth="0.9" strokeOpacity="0.65" />
                          <line x1="54" y1="14" x2="72" y2="34" stroke="#818cf8" strokeWidth="0.9" strokeOpacity="0.65" />
                          <circle cx="20" cy="28" r="2.2" fill="#38bdf8" />
                          <circle cx="54" cy="14" r="2.5" fill="#34d399" />
                          <circle cx="92" cy="24" r="2.2" fill="#818cf8" />
                          <circle cx="72" cy="34" r="1.8" fill="#e2e8f0" />
                        </>
                      )}
                      {item.id === 'zen-matte' && (
                        <path
                          d="M0,34 Q60,26 120,34 L120,44 L0,44 Z"
                          fill="rgba(148,163,184,0.22)"
                        />
                      )}
                    </svg>
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] font-bold text-slate-900 dark:text-slate-100">
                    {item.nameVi}
                  </p>
                  <p className="line-clamp-1 text-[10px] text-slate-500 dark:text-slate-400">
                    {item.shortDescVi}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 2. Quick Toggles: Auto-Circadian & Particles */}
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
                  <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-300" />
                  Tự động theo giờ trong ngày
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Hiện tại: {circadianInfo.labelVi} ({circadianInfo.rangeVi})
                </p>
              </div>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  autoCircadian
                    ? 'bg-emerald-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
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
                    ? 'bg-sky-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    particlesEnabled ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 3. Direct Fine-Tune Controls: Vibrance, Particle Density, Card Glass Opacity */}
          <div className="space-y-3">
            {/* Vibrance Slider */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span>Độ rực màu nền</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-300">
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
                aria-label="Độ rực màu nền"
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-emerald-500 dark:bg-slate-700"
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
                          ? 'bg-emerald-500 text-white shadow-sm'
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
                          ? 'bg-indigo-500 text-white shadow-sm'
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

          {/* 4. Compact 12-Month Theme Selector (synced with ExperiencePreferencesProvider) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-300" />
                Chủ đề 12 tháng
              </p>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {activeTheme.emoji} {activeTheme.shortLabel}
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
                ✨ Tối giản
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
                    className={`flex flex-col items-center justify-center rounded-lg border py-1 text-[10px] font-bold transition ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200/70 bg-slate-50/60 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span className="text-xs leading-none">{cfg.emoji}</span>
                    <span className="mt-0.5 leading-none">T{month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-3 border-t border-slate-200/80 dark:border-white/10" />

          {/* 5. Footer Actions: Study Mini-Dock + Test Sky Pulse + Reset Defaults */}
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

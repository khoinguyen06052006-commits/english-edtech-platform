'use client';

import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, Sparkles } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import {
  getCurrentSystemMonth,
  MONTHLY_THEMES,
  ThemePreferenceMode,
} from '@/shared/constants/monthly-themes';

export function MonthlyThemeSelector() {
  const { themeMode, activeTheme, setThemeMode } = useExperiencePreferences();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const currentMonth = getCurrentSystemMonth();

  const handleSelect = (mode: ThemePreferenceMode) => {
    setThemeMode(mode);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Chọn giao diện theo chủ đề tháng"
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-xs font-bold transition dark:border-white/15 dark:bg-slate-800/85 dark:text-slate-100 dark:hover:bg-slate-800 ${activeTheme.pillClass}`}
      >
        <span>{activeTheme.emoji}</span>
        <span className="hidden sm:inline">
          {themeMode === 'minimal'
            ? 'Tối giản'
            : themeMode === 'auto'
              ? `Tháng ${currentMonth}`
              : `Tháng ${themeMode}`}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95">
          <div className="px-2.5 py-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Chủ đề giao diện
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleSelect('auto')}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
              themeMode === 'auto'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Tự động theo tháng (Tháng {currentMonth})</span>
            </span>
            {themeMode === 'auto' && <Check className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => handleSelect('minimal')}
            className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
              themeMode === 'minimal'
                ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>Tối giản mặc định (tắt trang trí)</span>
            </span>
            {themeMode === 'minimal' && <Check className="h-3.5 w-3.5" />}
          </button>

          <div className="my-2 border-t border-slate-100 dark:border-white/10" />
          <p className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400">
            Xem thử chủ đề 12 tháng:
          </p>

          <div className="grid max-h-60 grid-cols-1 gap-0.5 overflow-y-auto pr-1">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((month) => {
              const cfg = MONTHLY_THEMES[month]!;
              const isSelected = themeMode === month;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => handleSelect(month as ThemePreferenceMode)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium transition ${
                    isSelected
                      ? 'bg-indigo-50 font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>{cfg.emoji}</span>
                    <span>{cfg.shortLabel}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

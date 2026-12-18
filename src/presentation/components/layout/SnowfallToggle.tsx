'use client';

import { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

export function SnowfallToggle() {
  const { snowfallEnabled, toggleSnowfall } = useExperiencePreferences();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isActive = mounted ? snowfallEnabled : false;

  return (
    <button
      type="button"
      onClick={toggleSnowfall}
      aria-pressed={isActive}
      title={
        isActive
          ? 'Tắt hiệu ứng hạt nền & tuyết rơi'
          : 'Bật hiệu ứng hạt nền & tuyết rơi'
      }
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 text-xs font-bold transition ${
        isActive
          ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30'
          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
    >
      <Snowflake
        className={`h-3.5 w-3.5 shrink-0 ${
          isActive ? 'text-sky-500 dark:text-sky-300' : 'text-slate-400'
        }`}
      />
      <span className="hidden sm:inline">Tuyết</span>
    </button>
  );
}

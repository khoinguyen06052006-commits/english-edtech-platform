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
          ? 'Tắt hiệu ứng tuyết rơi'
          : 'Bật hiệu ứng tuyết rơi'
      }
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold transition ${
        isActive
          ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
      }`}
    >
      <Snowflake
        className={`h-3.5 w-3.5 ${isActive ? 'text-sky-500' : 'text-slate-400'}`}
      />
      <span className="hidden lg:inline">
        {isActive ? 'Tuyết: Bật' : 'Tuyết'}
      </span>
    </button>
  );
}

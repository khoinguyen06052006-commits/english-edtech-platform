'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

export function SurfaceModeToggle() {
  const { isAuroraDark, toggleSurfaceMode } = useExperiencePreferences();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dark = mounted ? isAuroraDark : false;

  return (
    <button
      type="button"
      onClick={toggleSurfaceMode}
      aria-pressed={dark}
      title={
        dark
          ? 'Chuyển sang giao diện Sáng theo mùa'
          : 'Chuyển sang giao diện Đêm Cực Quang'
      }
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-bold transition ${
        dark
          ? 'border-emerald-400/35 bg-slate-800/90 text-emerald-300 hover:bg-slate-800'
          : 'border-amber-200 bg-amber-50/90 text-amber-800 hover:bg-amber-100'
      }`}
    >
      {dark ? (
        <>
          <Moon className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="hidden sm:inline">Cực quang</span>
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span className="hidden sm:inline">Sáng</span>
        </>
      )}
    </button>
  );
}

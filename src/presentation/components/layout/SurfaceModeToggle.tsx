'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

export function SurfaceModeToggle({ iconOnly = false }: { iconOnly?: boolean }) {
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
      aria-label={
        dark
          ? 'Chuyển sang giao diện Sáng theo mùa'
          : 'Chuyển sang giao diện Đêm Cực Quang'
      }
      title={
        dark
          ? 'Chuyển sang giao diện Sáng theo mùa'
          : 'Chuyển sang giao diện Đêm Cực Quang'
      }
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border text-xs font-bold transition active:scale-[0.98] ${
        iconOnly ? 'h-8 w-8 rounded-xl px-0' : 'rounded-full px-2 py-1.5'
      } ${
        dark
          ? 'border-emerald-400/40 bg-slate-800/85 text-emerald-200 hover:bg-slate-800'
          : 'border-amber-200 bg-amber-50/90 text-amber-800 hover:bg-amber-100'
      }`}
    >
      {dark ? (
        <>
          <Moon className="h-3.5 w-3.5 shrink-0 text-emerald-300" strokeWidth={1.75} />
          {!iconOnly && <span className="hidden sm:inline">Tối</span>}
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 shrink-0 text-amber-600" strokeWidth={1.75} />
          {!iconOnly && <span className="hidden sm:inline">Sáng</span>}
        </>
      )}
    </button>
  );
}

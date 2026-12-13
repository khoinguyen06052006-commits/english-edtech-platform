'use client';

import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

interface SnowflakeSpec {
  id: number;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  swayPx: number;
  rotateDeg: number;
  opacity: number;
  color: string;
  variant: 'dot' | 'flake-a' | 'flake-b';
}

const SNOW_COLORS = ['#7dd3fc', '#bae6fd', '#ffffff', '#e0f2fe'] as const;

// Deterministic PRNG to keep snowflake layout stable without SSR mismatch
function seededValue(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateSnowflakes(count = 40): SnowflakeSpec[] {
  const list: SnowflakeSpec[] = [];
  for (let i = 0; i < count; i++) {
    const r1 = seededValue(i + 1);
    const r2 = seededValue(i + 101);
    const r3 = seededValue(i + 201);
    const r4 = seededValue(i + 301);
    const r5 = seededValue(i + 401);

    const variant: SnowflakeSpec['variant'] =
      i % 3 === 0 ? 'flake-a' : i % 5 === 0 ? 'flake-b' : 'dot';

    list.push({
      id: i,
      leftPercent: 1 + r1 * 97,
      sizePx:
        variant === 'dot'
          ? Math.round(6 + r2 * 6) // 6px - 12px soft dots
          : Math.round(10 + r2 * 6), // 10px - 16px delicate flakes
      durationSec: Number((8 + r3 * 10).toFixed(2)), // 8s - 18s
      delaySec: Number((-r4 * 16).toFixed(2)), // negative delay for immediate flow
      swayPx: Math.round((r5 - 0.5) * 46), // -23px .. +23px gentle drift
      rotateDeg: Math.round((r1 - 0.5) * 320),
      opacity: Number((0.62 + r2 * 0.33).toFixed(2)),
      color: SNOW_COLORS[i % SNOW_COLORS.length]!,
      variant,
    });
  }
  return list;
}

export function SnowfallEffect() {
  const { snowfallEnabled } = useExperiencePreferences();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const allFlakes = useMemo(() => generateSnowflakes(40), []);

  if (!mounted || !snowfallEnabled || prefersReducedMotion) {
    return null;
  }

  // Dim and reduce density during active Quiz or Flashcard study/dictation sessions
  const isFocusStudyRoute =
    Boolean(pathname?.includes('/quiz')) ||
    Boolean(pathname?.includes('/study'));

  const visibleFlakes = isFocusStudyRoute
    ? allFlakes.filter((_, idx) => idx % 2 === 0)
    : allFlakes;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-40 overflow-hidden transition-opacity duration-500 ${
        isFocusStudyRoute ? 'opacity-30' : 'opacity-100'
      }`}
    >
      {visibleFlakes.map((flake) => {
        const style: CSSProperties & {
          '--snow-sway': string;
          '--snow-rot': string;
        } = {
          left: `${flake.leftPercent}%`,
          top: '-6vh',
          animationDuration: `${flake.durationSec}s`,
          animationDelay: `${flake.delaySec}s`,
          opacity: flake.opacity,
          color: flake.color,
          '--snow-sway': `${flake.swayPx}px`,
          '--snow-rot': `${flake.rotateDeg}deg`,
        };

        if (flake.variant === 'dot') {
          return (
            <span
              key={flake.id}
              className="linguacore-snowflake absolute block rounded-full shadow-[0_1px_4px_rgba(14,116,144,0.28)]"
              style={{
                ...style,
                width: `${flake.sizePx}px`,
                height: `${flake.sizePx}px`,
                background: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${flake.color} 70%, #7dd3fc 100%)`,
              }}
            />
          );
        }

        return (
          <span
            key={flake.id}
            className="linguacore-snowflake absolute select-none leading-none drop-shadow-[0_1px_2px_rgba(14,116,144,0.28)]"
            style={{
              ...style,
              fontSize: `${flake.sizePx}px`,
            }}
          >
            {flake.variant === 'flake-a' ? '❄' : '❅'}
          </span>
        );
      })}
    </div>
  );
}

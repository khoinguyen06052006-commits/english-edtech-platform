'use client';

import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

type SnowDepthTier = 'far' | 'mid' | 'near';

interface SnowflakeSpec {
  id: number;
  tier: SnowDepthTier;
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

const LIGHT_SNOW_COLORS = ['#7dd3fc', '#bae6fd', '#ffffff', '#e0f2fe'] as const;
const AURORA_SNOW_COLORS = ['#ffffff', '#e0f2fe', '#a7f3d0', '#bae6fd'] as const;

// Deterministic PRNG to keep snowflake layout stable without SSR mismatch
function seededValue(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateMultiTierSnowflakes(count = 45): SnowflakeSpec[] {
  const list: SnowflakeSpec[] = [];
  for (let i = 0; i < count; i++) {
    const r1 = seededValue(i + 1);
    const r2 = seededValue(i + 101);
    const r3 = seededValue(i + 201);
    const r4 = seededValue(i + 301);
    const r5 = seededValue(i + 401);

    // 3 depth tiers for natural 3D parallax
    const tier: SnowDepthTier =
      i % 3 === 0 ? 'far' : i % 3 === 1 ? 'mid' : 'near';

    const variant: SnowflakeSpec['variant'] =
      tier === 'far'
        ? 'dot'
        : i % 4 === 0
          ? 'flake-a'
          : i % 5 === 0
            ? 'flake-b'
            : 'dot';

    const sizePx =
      tier === 'far'
        ? Math.round(4 + r2 * 3) // 4px - 7px distant micro snow
        : tier === 'mid'
          ? Math.round(7 + r2 * 5) // 7px - 12px mid ground
          : variant === 'dot'
            ? Math.round(9 + r2 * 4)
            : Math.round(13 + r2 * 5); // 13px - 18px crisp foreground flakes

    const durationSec =
      tier === 'far'
        ? Number((16 + r3 * 6).toFixed(2)) // slow drift 16-22s
        : tier === 'mid'
          ? Number((11 + r3 * 5).toFixed(2)) // 11-16s
          : Number((8 + r3 * 4).toFixed(2)); // crisp foreground 8-12s

    const opacity =
      tier === 'far'
        ? Number((0.42 + r2 * 0.14).toFixed(2))
        : tier === 'mid'
          ? Number((0.62 + r2 * 0.18).toFixed(2))
          : Number((0.84 + r2 * 0.15).toFixed(2));

    list.push({
      id: i,
      tier,
      leftPercent: 1 + r1 * 97,
      sizePx,
      durationSec,
      delaySec: Number((-r4 * 18).toFixed(2)),
      swayPx: Math.round(
        (r5 - 0.5) * (tier === 'far' ? 24 : tier === 'mid' ? 42 : 62)
      ),
      rotateDeg: Math.round((r1 - 0.5) * 320),
      opacity,
      color: LIGHT_SNOW_COLORS[i % LIGHT_SNOW_COLORS.length]!,
      variant,
    });
  }
  return list;
}

export function SnowfallEffect() {
  const { snowfallEnabled, isAuroraDark } = useExperiencePreferences();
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

  const allFlakes = useMemo(() => generateMultiTierSnowflakes(45), []);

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
        const activeColor = isAuroraDark
          ? AURORA_SNOW_COLORS[flake.id % AURORA_SNOW_COLORS.length]!
          : flake.color;

        const style: CSSProperties & {
          '--snow-sway': string;
          '--snow-rot': string;
        } = {
          left: `${flake.leftPercent}%`,
          top: '-6vh',
          animationDuration: `${flake.durationSec}s`,
          animationDelay: `${flake.delaySec}s`,
          opacity: flake.opacity,
          color: activeColor,
          filter: flake.tier === 'far' ? 'blur(0.6px)' : undefined,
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
                background: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${activeColor} 72%, #7dd3fc 100%)`,
              }}
            />
          );
        }

        return (
          <span
            key={flake.id}
            className="linguacore-snowflake absolute select-none leading-none drop-shadow-[0_1px_3px_rgba(14,116,144,0.32)]"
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

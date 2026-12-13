'use client';

import { MonthlyMotif } from '@/shared/constants/monthly-themes';

interface SeasonalBannerArtProps {
  motif: MonthlyMotif;
}

/**
 * Crisp, layered seasonal badge artwork placed at the top-right corner of the Welcome Banner.
 * Replaces washed-out translucent emojis with purposeful contrast and depth.
 */
export function SeasonalBannerArt({ motif }: SeasonalBannerArtProps) {
  if (motif === 'minimal') return null;

  if (motif === 'winter') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden select-none items-end gap-1.5 sm:flex"
      >
        <svg
          width="88"
          height="66"
          viewBox="0 0 88 66"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-sm"
        >
          {/* Ambient glow halo */}
          <circle cx="52" cy="30" r="26" fill="#34D399" fillOpacity="0.18" />
          {/* Secondary pine tree (left, deeper emerald) */}
          <polygon points="24,18 10,42 38,42" fill="#059669" />
          <polygon points="24,28 8,52 40,52" fill="#047857" />
          <rect x="21" y="52" width="6" height="8" rx="1.5" fill="#78350F" />
          {/* Snow cap */}
          <polygon points="24,18 18,28 30,28" fill="#ECFDF5" fillOpacity="0.9" />

          {/* Main foreground pine tree (crisp emerald + snow + ornaments) */}
          <polygon points="56,8 37,33 75,33" fill="#10B981" />
          <polygon points="56,20 33,46 79,46" fill="#059669" />
          <polygon points="56,31 30,56 82,56" fill="#047857" />
          <rect x="52" y="56" width="8" height="8" rx="2" fill="#78350F" />
          {/* Top star */}
          <circle cx="56" cy="7" r="4" fill="#FBBF24" />
          {/* Crisp ornaments */}
          <circle cx="49" cy="30" r="2.6" fill="#F43F5E" />
          <circle cx="62" cy="39" r="2.6" fill="#FBBF24" />
          <circle cx="46" cy="48" r="2.6" fill="#38BDF8" />
          <circle cx="66" cy="50" r="2.6" fill="#FB7185" />
          {/* Delicate snowflakes */}
          <circle cx="14" cy="14" r="2" fill="#7DD3FC" />
          <circle cx="78" cy="16" r="2.4" fill="#BAE6FD" />
        </svg>
      </div>
    );
  }

  if (motif === 'fireworks') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden select-none items-center sm:flex"
      >
        <svg width="82" height="62" viewBox="0 0 82 62" fill="none">
          <circle cx="44" cy="30" r="24" fill="#FB7185" fillOpacity="0.16" />
          {/* Red envelope */}
          <rect x="28" y="16" width="28" height="38" rx="5" fill="#E11D48" />
          <path d="M28 24C36 32 48 32 56 24" fill="#F43F5E" />
          <circle cx="42" cy="29" r="6" fill="#FBBF24" />
          {/* Gold sparkles */}
          <circle cx="16" cy="18" r="3" fill="#F59E0B" />
          <circle cx="68" cy="14" r="3.5" fill="#FBBF24" />
          <circle cx="66" cy="44" r="2.5" fill="#FB7185" />
        </svg>
      </div>
    );
  }

  if (motif === 'sakura') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden select-none items-center sm:flex"
      >
        <svg width="84" height="60" viewBox="0 0 84 60" fill="none">
          <circle cx="44" cy="28" r="24" fill="#F472B6" fillOpacity="0.16" />
          <path
            d="M12 48C28 40 44 26 70 18"
            stroke="#78350F"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="38" cy="27" r="7" fill="#F472B6" />
          <circle cx="38" cy="27" r="2.5" fill="#FEF08A" />
          <circle cx="58" cy="20" r="6" fill="#FB7185" />
          <circle cx="58" cy="20" r="2" fill="#FEF08A" />
          <circle cx="24" cy="36" r="4.5" fill="#34D399" />
        </svg>
      </div>
    );
  }

  if (motif === 'summer') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden select-none items-center sm:flex"
      >
        <svg width="84" height="60" viewBox="0 0 84 60" fill="none">
          <circle cx="54" cy="22" r="14" fill="#FBBF24" />
          <circle cx="54" cy="22" r="20" fill="#FDE68A" fillOpacity="0.35" />
          <path
            d="M8 46C18 39 28 39 38 46C48 53 58 53 76 44"
            stroke="#0284C7"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M14 54C24 48 34 48 44 54C54 60 64 59 76 53"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (motif === 'halloween') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden select-none items-center sm:flex"
      >
        <svg width="82" height="60" viewBox="0 0 82 60" fill="none">
          <circle cx="56" cy="18" r="12" fill="#FDE68A" />
          <circle cx="61" cy="16" r="10" fill="#7C3AED" fillOpacity="0.25" />
          <ellipse cx="38" cy="40" rx="18" ry="14" fill="#F97316" />
          <rect x="35" y="21" width="6" height="7" rx="2" fill="#15803D" />
          <polygon points="31,36 35,36 33,40" fill="#FEF08A" />
          <polygon points="41,36 45,36 43,40" fill="#FEF08A" />
        </svg>
      </div>
    );
  }

  // Autumn / Harvest crisp leaves art
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden select-none items-center sm:flex"
    >
      <svg width="84" height="60" viewBox="0 0 84 60" fill="none">
        <circle cx="48" cy="30" r="24" fill="#F59E0B" fillOpacity="0.16" />
        <ellipse
          cx="40"
          cy="30"
          rx="14"
          ry="8"
          transform="rotate(-28 40 30)"
          fill="#EA580C"
        />
        <ellipse
          cx="58"
          cy="34"
          rx="13"
          ry="7.5"
          transform="rotate(24 58 34)"
          fill="#F59E0B"
        />
        <circle cx="24" cy="20" r="3" fill="#FBBF24" />
      </svg>
    </div>
  );
}

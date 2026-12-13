'use client';

import React from 'react';
import { TargetObjectKind } from '@/domain/games/target-range-engine';

export type TargetVisualState =
  | 'idle'
  | 'hit'
  | 'missed'
  | 'revealed-correct'
  | 'dimmed';

interface TargetObjectIllustrationProps {
  kind: TargetObjectKind;
  visualState?: TargetVisualState;
  bobDelaySec?: number;
  bobDurationSec?: number;
  className?: string;
}

function renderObjectSvg(kind: TargetObjectKind) {
  switch (kind) {
    case 'water-bottle':
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wb-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          {/* Cap */}
          <rect x="44" y="10" width="32" height="12" rx="4" fill="#0f172a" />
          <rect x="47" y="21" width="26" height="7" rx="2" fill="#e2e8f0" />
          {/* Bottle Neck & Body */}
          <path
            d="M42 28 L78 28 L84 44 L84 102 C84 108 79 112 72 112 L48 112 C41 112 36 108 36 102 L36 44 Z"
            fill="url(#wb-body)"
            stroke="#0369a1"
            strokeWidth="2.5"
          />
          {/* Water wave & band */}
          <rect x="37" y="54" width="46" height="26" fill="#e0f2fe" opacity="0.9" />
          <path
            d="M37 64 Q49 58 60 64 T83 64 L83 80 L37 80 Z"
            fill="#0ea5e9"
            opacity="0.5"
          />
          {/* Highlight */}
          <rect x="44" y="38" width="6" height="58" rx="3" fill="#ffffff" opacity="0.45" />
          <circle cx="88" cy="24" r="3" fill="#bae6fd" />
          <circle cx="28" cy="36" r="2.5" fill="#7dd3fc" />
        </svg>
      );

    case 'teddy-bear':
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md"
          aria-hidden="true"
        >
          {/* Ears */}
          <circle cx="34" cy="30" r="14" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <circle cx="34" cy="30" r="7" fill="#fde68a" />
          <circle cx="86" cy="30" r="14" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <circle cx="86" cy="30" r="7" fill="#fde68a" />
          {/* Body */}
          <ellipse cx="60" cy="88" rx="28" ry="23" fill="#d97706" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="60" cy="89" rx="16" ry="15" fill="#fef3c7" />
          {/* Arms & Feet */}
          <ellipse cx="32" cy="78" rx="10" ry="13" transform="rotate(-20 32 78)" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="88" cy="78" rx="10" ry="13" transform="rotate(20 88 78)" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <circle cx="40" cy="105" r="10" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <circle cx="40" cy="105" r="5" fill="#fde68a" />
          <circle cx="80" cy="105" r="10" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <circle cx="80" cy="105" r="5" fill="#fde68a" />
          {/* Head */}
          <circle cx="60" cy="48" r="25" fill="#d97706" stroke="#78350f" strokeWidth="2" />
          {/* Muzzle */}
          <ellipse cx="60" cy="54" rx="12" ry="9" fill="#fef3c7" />
          <ellipse cx="60" cy="51" rx="4.5" ry="3.2" fill="#451a03" />
          <path d="M60 54 L60 58 M55 58 Q60 61 65 58" stroke="#451a03" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="50" cy="43" r="3.4" fill="#1e293b" />
          <circle cx="49" cy="42" r="1.2" fill="#ffffff" />
          <circle cx="70" cy="43" r="3.4" fill="#1e293b" />
          <circle cx="69" cy="42" r="1.2" fill="#ffffff" />
          {/* Bowtie */}
          <polygon points="60,72 48,66 48,78" fill="#ef4444" />
          <polygon points="60,72 72,66 72,78" fill="#ef4444" />
          <circle cx="60" cy="72" r="3.2" fill="#b91c1c" />
        </svg>
      );

    case 'money-bag':
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mb-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          {/* Floating coins */}
          <circle cx="28" cy="42" r="8" fill="url(#mb-gold)" stroke="#854d0e" strokeWidth="1.8" />
          <circle cx="94" cy="46" r="7" fill="url(#mb-gold)" stroke="#854d0e" strokeWidth="1.8" />
          {/* Pouch top frills */}
          <path
            d="M44 20 Q52 12 60 20 Q68 12 76 20 L70 36 L50 36 Z"
            fill="#10b981"
            stroke="#047857"
            strokeWidth="2.2"
          />
          {/* Bag body */}
          <path
            d="M48 36 C28 50 24 88 34 102 C43 111 77 111 86 102 C96 88 92 50 72 36 Z"
            fill="#059669"
            stroke="#065f46"
            strokeWidth="2.5"
          />
          {/* Ribbon tie */}
          <rect x="46" y="34" width="28" height="6" rx="3" fill="#ef4444" />
          <circle cx="60" cy="37" r="4" fill="#fbbf24" />
          {/* Coin emblem */}
          <circle cx="60" cy="72" r="18" fill="url(#mb-gold)" stroke="#854d0e" strokeWidth="2" />
          <text
            x="60"
            y="79"
            textAnchor="middle"
            fill="#713f12"
            fontSize="22"
            fontWeight="900"
          >
            $
          </text>
        </svg>
      );

    case 'mystery-box':
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md"
          aria-hidden="true"
        >
          {/* Bow */}
          <path d="M60 28 C44 12 34 22 44 31 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <path d="M60 28 C76 12 86 22 76 31 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          {/* Lid */}
          <rect x="22" y="30" width="76" height="18" rx="5" fill="#7c3aed" stroke="#5b21b6" strokeWidth="2.5" />
          {/* Box Base */}
          <rect x="26" y="48" width="68" height="58" rx="7" fill="#6366f1" stroke="#4338ca" strokeWidth="2.5" />
          {/* Ribbons */}
          <rect x="53" y="30" width="14" height="76" fill="#fbbf24" />
          <rect x="26" y="68" width="68" height="12" fill="#fbbf24" opacity="0.9" />
          {/* Center badge */}
          <circle cx="60" cy="74" r="16" fill="#ffffff" stroke="#4338ca" strokeWidth="2.5" />
          <text
            x="60"
            y="81"
            textAnchor="middle"
            fill="#4f46e5"
            fontSize="22"
            fontWeight="900"
          >
            ?
          </text>
        </svg>
      );

    case 'bullseye':
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-md"
          aria-hidden="true"
        >
          {/* Wood Rim */}
          <circle cx="60" cy="60" r="46" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
          <circle cx="60" cy="60" r="40" fill="#ef4444" />
          <circle cx="60" cy="60" r="30" fill="#ffffff" />
          <circle cx="60" cy="60" r="20" fill="#ef4444" />
          <circle cx="60" cy="60" r="10" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
          {/* Dart arrow */}
          <line x1="60" y1="60" x2="94" y2="26" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
          <polygon points="88,20 100,20 96,32 88,30" fill="#0ea5e9" />
          <circle cx="60" cy="60" r="3" fill="#0f172a" />
        </svg>
      );

    case 'golden-chest':
    default:
      return (
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-[0_0_16px_rgba(251,191,36,0.75)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gc-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Halo rays */}
          <circle cx="60" cy="62" r="50" fill="#fef08a" opacity="0.24" />
          {/* Lid */}
          <path
            d="M22 52 C22 28 98 28 98 52 Z"
            fill="#d97706"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          <path d="M38 34 L46 32 L46 52 L38 52 Z" fill="url(#gc-gold)" />
          <path d="M74 32 L82 34 L82 52 L74 52 Z" fill="url(#gc-gold)" />
          {/* Base */}
          <rect
            x="20"
            y="52"
            width="80"
            height="48"
            rx="8"
            fill="#b45309"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          {/* Gold straps & trim */}
          <rect x="20" y="50" width="80" height="8" rx="3" fill="url(#gc-gold)" stroke="#92400e" strokeWidth="1.5" />
          <rect x="38" y="54" width="8" height="45" fill="url(#gc-gold)" />
          <rect x="74" y="54" width="8" height="45" fill="url(#gc-gold)" />
          {/* Ruby lock */}
          <rect x="51" y="48" width="18" height="22" rx="4" fill="#fef08a" stroke="#92400e" strokeWidth="2" />
          <polygon points="60,53 65,59 60,65 55,59" fill="#e11d48" />
          {/* Sparkles */}
          <path d="M20 28 L23 21 L26 28 L33 31 L26 34 L23 41 L20 34 L13 31 Z" fill="#fde047" />
          <path d="M98 24 L100 19 L102 24 L107 26 L102 28 L100 33 L98 28 L93 26 Z" fill="#fde047" />
        </svg>
      );
  }
}

export function TargetObjectIllustration({
  kind,
  visualState = 'idle',
  bobDelaySec = 0,
  bobDurationSec = 3.2,
  className = '',
}: TargetObjectIllustrationProps) {
  const isFinalChest = kind === 'golden-chest';

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center select-none ${
        visualState === 'missed'
          ? 'linguacore-target-shake opacity-80'
          : visualState === 'idle'
          ? 'linguacore-target-bob'
          : ''
      } ${visualState === 'hit' ? 'scale-110 transition-transform duration-200' : ''} ${
        visualState === 'dimmed' ? 'opacity-50' : ''
      } ${className}`}
      style={
        visualState === 'idle'
          ? ({
              '--bob-delay': `${bobDelaySec}s`,
              '--bob-duration': `${bobDurationSec}s`,
            } as React.CSSProperties)
          : undefined
      }
    >
      {isFinalChest && (
        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 shadow-md ring-2 ring-amber-200">
          2X ĐIỂM CÂU CUỐI
        </span>
      )}

      <div className="relative">
        {renderObjectSvg(kind)}

        {/* Hit burst ring */}
        {visualState === 'hit' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-24 w-24 rounded-full border-4 border-emerald-400 bg-emerald-400/20 animate-ping" />
            <div className="absolute flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-lg font-black text-white shadow-lg">
              ✓
            </div>
          </div>
        )}

        {/* Miss gray smoke puff */}
        {visualState === 'missed' && (
          <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle cx="42" cy="52" r="18" fill="#94a3b8" opacity="0.6" />
            <circle cx="64" cy="44" r="22" fill="#cbd5e1" opacity="0.65" />
            <circle cx="78" cy="60" r="17" fill="#94a3b8" opacity="0.55" />
            <circle cx="54" cy="68" r="16" fill="#cbd5e1" opacity="0.5" />
          </svg>
        )}

        {/* Correct answer reveal glow */}
        {visualState === 'revealed-correct' && (
          <div className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-emerald-400 bg-emerald-400/15 animate-pulse" />
        )}
      </div>
    </div>
  );
}

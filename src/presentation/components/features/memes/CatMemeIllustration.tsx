'use client';

import { CatArchetype } from '@/shared/constants/english-memes';

interface CoatPalette {
  fur: string;
  earInner: string;
  stripe: string;
  patch?: string;
}

const COAT_PALETTES: Record<CatArchetype, CoatPalette> = {
  'confused-math-cat': { fur: '#fed7aa', earInner: '#fda4af', stripe: '#ea580c' },
  'smudge-salad-cat': { fur: '#f8fafc', earInner: '#fda4af', stripe: '#cbd5e1' },
  'loading-cat': { fur: '#fef3c7', earInner: '#fda4af', stripe: '#d97706', patch: '#fde68a' },
  'polite-cat': { fur: '#f1f5f9', earInner: '#f9a8d4', stripe: '#94a3b8' },
  'vibing-cat': { fur: '#ffffff', earInner: '#fda4af', stripe: '#94a3b8', patch: '#334155' },
  'crying-cat': { fur: '#ffedd5', earInner: '#fda4af', stripe: '#c2410c' },
  'business-cat': { fur: '#1e293b', earInner: '#fda4af', stripe: '#0f172a', patch: '#ffffff' },
  'side-eye-cat': { fur: '#fff7ed', earInner: '#fda4af', stripe: '#f97316', patch: '#334155' },
  'typing-cat': { fur: '#fdba74', earInner: '#fda4af', stripe: '#c2410c' },
  'pop-cat': { fur: '#f8fafc', earInner: '#fda4af', stripe: '#cbd5e1' },
  'grumpy-cat': { fur: '#e7e5e4', earInner: '#fda4af', stripe: '#78716c', patch: '#57534e' },
  'sleepy-cat': { fur: '#fef08a', earInner: '#fda4af', stripe: '#ca8a04' },
  'sunglasses-cool-cat': { fur: '#fdba74', earInner: '#fda4af', stripe: '#c2410c' },
  'shocked-kitten': { fur: '#e2e8f0', earInner: '#f9a8d4', stripe: '#64748b' },
  'coffee-cat': { fur: '#fde68a', earInner: '#fda4af', stripe: '#b45309' },
  'detective-cat': { fur: '#fed7aa', earInner: '#fda4af', stripe: '#9a3412' },
};

export function CatMemeIllustration({
  archetype,
  size = 132,
}: {
  archetype: CatArchetype;
  size?: number;
}) {
  const palette = COAT_PALETTES[archetype];
  const isDarkFur = archetype === 'business-cat';
  const strokeColor = isDarkFur ? '#0f172a' : '#334155';
  const whiskerColor = isDarkFur ? '#94a3b8' : '#64748b';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={archetype}
      className="select-none"
    >
      {/* Soft background aura */}
      <circle cx="70" cy="72" r="58" fill="#ffffff" fillOpacity="0.85" />
      <circle cx="70" cy="72" r="58" stroke="#e2e8f0" strokeWidth="2" />

      {/* Left & Right Cat Ears */}
      <path
        d="M34 52 L28 20 L54 38 Z"
        fill={palette.fur}
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M36 46 L33 27 L49 38 Z" fill={palette.earInner} />

      <path
        d="M106 52 L112 20 L86 38 Z"
        fill={palette.fur}
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M104 46 L107 27 L91 38 Z" fill={palette.earInner} />

      {/* Detective Cap */}
      {archetype === 'detective-cat' && (
        <g>
          <path
            d="M44 36 C48 22, 92 22, 96 36 Z"
            fill="#92400e"
            stroke="#451a03"
            strokeWidth="2"
          />
          <ellipse cx="70" cy="36" rx="30" ry="5" fill="#78350f" />
        </g>
      )}

      {/* Cat Head */}
      <ellipse
        cx="70"
        cy="70"
        rx="40"
        ry="35"
        fill={palette.fur}
        stroke={strokeColor}
        strokeWidth="2.5"
      />

      {/* Calico / Tuxedo patches */}
      {archetype === 'side-eye-cat' && (
        <path
          d="M36 56 C44 46, 56 48, 54 62 C52 70, 36 68, 36 56 Z"
          fill="#fb923c"
          opacity="0.7"
        />
      )}
      {archetype === 'grumpy-cat' && (
        <>
          <ellipse cx="52" cy="64" rx="11" ry="9" fill="#a8a29e" opacity="0.55" />
          <ellipse cx="88" cy="64" rx="11" ry="9" fill="#a8a29e" opacity="0.55" />
        </>
      )}

      {/* Forehead Tabby Stripes */}
      {!isDarkFur && archetype !== 'smudge-salad-cat' && archetype !== 'pop-cat' && (
        <g stroke={palette.stripe} strokeWidth="2.5" strokeLinecap="round" opacity="0.75">
          <line x1="70" y1="39" x2="70" y2="47" />
          <line x1="62" y1="41" x2="64" y2="48" />
          <line x1="78" y1="41" x2="76" y2="48" />
        </g>
      )}

      {/* Business Cat Shirt & Red Tie */}
      {archetype === 'business-cat' && (
        <g>
          <path
            d="M42 102 L70 114 L98 102 L94 128 L46 128 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="2"
          />
          <polygon points="66,105 74,105 76,124 70,130 64,124" fill="#ef4444" />
          <polygon points="64,102 76,102 73,108 67,108" fill="#dc2626" />
        </g>
      )}

      {/* EYES BY ARCHETYPE */}
      {archetype === 'vibing-cat' || archetype === 'sunglasses-cool-cat' ? (
        <g>
          <rect x="40" y="56" width="24" height="14" rx="4" fill="#0f172a" />
          <rect x="76" y="56" width="24" height="14" rx="4" fill="#0f172a" />
          <line x1="64" y1="62" x2="76" y2="62" stroke="#0f172a" strokeWidth="3" />
          <line x1="44" y1="60" x2="50" y2="66" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <line x1="80" y1="60" x2="86" y2="66" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </g>
      ) : archetype === 'sleepy-cat' ? (
        <g stroke={strokeColor} strokeWidth="2.8" strokeLinecap="round">
          <path d="M46 64 Q53 69 60 64" />
          <path d="M80 64 Q87 69 94 64" />
        </g>
      ) : archetype === 'side-eye-cat' ? (
        <g>
          <ellipse cx="53" cy="64" rx="7" ry="6" fill="#ffffff" stroke={strokeColor} strokeWidth="2" />
          <ellipse cx="87" cy="64" rx="7" ry="6" fill="#ffffff" stroke={strokeColor} strokeWidth="2" />
          <circle cx="57" cy="64" r="3.2" fill="#0f172a" />
          <circle cx="91" cy="64" r="3.2" fill="#0f172a" />
          <line x1="45" y1="55" x2="60" y2="57" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="80" y1="57" x2="95" y2="55" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : archetype === 'grumpy-cat' ? (
        <g>
          <circle cx="53" cy="65" r="5.5" fill="#bae6fd" stroke={strokeColor} strokeWidth="2" />
          <circle cx="87" cy="65" r="5.5" fill="#bae6fd" stroke={strokeColor} strokeWidth="2" />
          <circle cx="53" cy="65" r="2.5" fill="#0f172a" />
          <circle cx="87" cy="65" r="2.5" fill="#0f172a" />
          <line x1="45" y1="55" x2="61" y2="61" stroke={strokeColor} strokeWidth="3" strokeLinecap="round" />
          <line x1="95" y1="55" x2="79" y2="61" stroke={strokeColor} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : archetype === 'crying-cat' ? (
        <g>
          <circle cx="53" cy="63" r="8" fill="#0f172a" />
          <circle cx="87" cy="63" r="8" fill="#0f172a" />
          <circle cx="50" cy="60" r="3" fill="#ffffff" />
          <circle cx="84" cy="60" r="3" fill="#ffffff" />
          <circle cx="56" cy="66" r="1.5" fill="#ffffff" />
          <circle cx="90" cy="66" r="1.5" fill="#ffffff" />
          {/* Cartoon Tears */}
          <path d="M46 71 C43 79, 43 85, 48 86 C52 85, 52 79, 49 71 Z" fill="#38bdf8" opacity="0.85" />
          <path d="M91 71 C88 79, 88 85, 93 86 C97 85, 97 79, 94 71 Z" fill="#38bdf8" opacity="0.85" />
        </g>
      ) : (
        <g>
          <circle cx="53" cy="64" r={archetype === 'shocked-kitten' ? 8 : 6} fill="#0f172a" />
          <circle cx="87" cy="64" r={archetype === 'shocked-kitten' ? 8 : 6} fill="#0f172a" />
          <circle cx="51" cy="61.5" r="2.3" fill="#ffffff" />
          <circle cx="85" cy="61.5" r="2.3" fill="#ffffff" />
        </g>
      )}

      {/* Confused Math Cat Glasses */}
      {archetype === 'confused-math-cat' && (
        <g stroke="#1e293b" strokeWidth="2.2" fill="none">
          <circle cx="53" cy="64" r="11" />
          <circle cx="87" cy="64" r="11" />
          <line x1="64" y1="64" x2="76" y2="64" />
        </g>
      )}

      {/* Cute Pink Nose */}
      <polygon points="67,74 73,74 70,78" fill="#fb7185" />

      {/* MOUTH BY ARCHETYPE */}
      {archetype === 'pop-cat' ? (
        <ellipse
          cx="70"
          cy="88"
          rx="9"
          ry="11"
          fill="#fb7185"
          stroke={strokeColor}
          strokeWidth="2.2"
        />
      ) : archetype === 'polite-cat' ? (
        <path
          d="M57 84 Q70 86 83 84"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ) : archetype === 'grumpy-cat' || archetype === 'crying-cat' ? (
        <path
          d="M61 87 Q70 80 79 87"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M62 82 Q66 86 70 82 Q74 86 78 82"
          stroke={strokeColor}
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Whiskers */}
      <g stroke={whiskerColor} strokeWidth="1.8" strokeLinecap="round">
        <line x1="25" y1="69" x2="43" y2="72" />
        <line x1="23" y1="76" x2="43" y2="76" />
        <line x1="26" y1="83" x2="44" y2="80" />
        <line x1="115" y1="69" x2="97" y2="72" />
        <line x1="117" y1="76" x2="97" y2="76" />
        <line x1="114" y1="83" x2="96" y2="80" />
      </g>

      {/* SPECIAL PROPS & FLOATING DETAILS */}
      {archetype === 'confused-math-cat' && (
        <g fill="#4f46e5" fontWeight="bold" fontSize="13">
          <text x="14" y="34">?</text>
          <text x="116" y="36">∑</text>
          <text x="108" y="114">C2</text>
        </g>
      )}

      {archetype === 'loading-cat' && (
        <g>
          <circle
            cx="70"
            cy="46"
            r="7"
            stroke="#0284c7"
            strokeWidth="2.5"
            strokeDasharray="28 14"
            fill="none"
          />
        </g>
      )}

      {(archetype === 'vibing-cat' || archetype === 'sunglasses-cool-cat') && (
        <g fill="#10b981" fontWeight="bold" fontSize="16">
          <text x="14" y="38">♪</text>
          <text x="114" y="38">♫</text>
        </g>
      )}

      {archetype === 'sleepy-cat' && (
        <g fill="#6366f1" fontWeight="bold" fontSize="12">
          <text x="106" y="34">Z</text>
          <text x="115" y="25" fontSize="10">z</text>
        </g>
      )}

      {archetype === 'shocked-kitten' && (
        <text x="114" y="38" fill="#ef4444" fontWeight="bold" fontSize="20">
          !
        </text>
      )}

      {archetype === 'coffee-cat' && (
        <g>
          <rect
            x="92"
            y="96"
            width="22"
            height="20"
            rx="4"
            fill="#ffffff"
            stroke="#78350f"
            strokeWidth="2"
          />
          <path d="M114 101 C120 101, 120 111, 114 111" stroke="#78350f" strokeWidth="2" fill="none" />
          <path d="M98 92 Q100 87 98 84" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M105 92 Q107 87 105 84" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {archetype === 'typing-cat' && (
        <g>
          <rect
            x="38"
            y="108"
            width="64"
            height="16"
            rx="4"
            fill="#334155"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <line x1="45" y1="114" x2="95" y2="114" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="48" y1="119" x2="92" y2="119" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 3" />
        </g>
      )}

      {archetype === 'smudge-salad-cat' && (
        <g>
          <ellipse cx="106" cy="112" rx="16" ry="7" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="102" cy="109" r="5" fill="#4ade80" />
          <circle cx="110" cy="109" r="4" fill="#22c55e" />
        </g>
      )}

      {archetype === 'detective-cat' && (
        <g>
          <circle cx="106" cy="102" r="10" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
          <line x1="113" y1="109" x2="122" y2="118" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

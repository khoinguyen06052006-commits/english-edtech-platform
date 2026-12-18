'use client';

import React from 'react';

interface IdiomPunArtworkProps {
  sceneKey: string;
  locked?: boolean;
  compact?: boolean;
}

/**
 * Multi-layered bespoke Dark Aurora SVG literal pun illustrations for ALL 35 idioms.
 * Every scene combines layered backdrops, custom vector geometry, props & speech bubbles (never a bare emoji).
 */
export function IdiomPunArtwork({
  sceneKey,
  locked = false,
  compact = false,
}: IdiomPunArtworkProps) {
  const renderScene = () => {
    switch (sceneKey) {
      case 'elephant-room':
        return (
          <g>
            {/* Room wall, sofa & floor */}
            <rect x="16" y="138" width="248" height="40" rx="8" fill="#1e293b" />
            <rect x="26" y="114" width="60" height="30" rx="6" fill="#334155" />
            {/* Giant elephant squeezed in middle of room */}
            <ellipse cx="146" cy="108" rx="60" ry="42" fill="#94a3b8" />
            <circle cx="98" cy="96" r="24" fill="#cbd5e1" />
            <ellipse cx="116" cy="96" rx="14" ry="22" fill="#94a3b8" />
            <path d="M76 102 Q62 122 78 134" stroke="#cbd5e1" strokeWidth="10" fill="none" strokeLinecap="round" />
            <circle cx="90" cy="90" r="3" fill="#0f172a" />
            {/* Speech bubble pretending nothing is there */}
            <rect x="172" y="26" width="92" height="28" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="218" y="44" fontSize="11" fontWeight="800" fill="#bae6fd" textAnchor="middle">&quot;Nice weather!&quot;</text>
          </g>
        );

      case 'bite-bullet':
        return (
          <g>
            {/* Determined face + shiny brass bullet clamped in teeth */}
            <circle cx="130" cy="104" r="46" fill="#fde68a" />
            <path d="M106 86 L122 92 M154 86 L138 92" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
            <circle cx="114" cy="96" r="4" fill="#1e293b" />
            <circle cx="146" cy="96" r="4" fill="#1e293b" />
            {/* Brass bullet */}
            <rect x="108" y="116" width="56" height="18" rx="4" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
            <path d="M164 116 Q186 125 164 134 Z" fill="#fbbf24" />
            <path d="M116 116 L116 134 M128 116 L128 134 M140 116 L140 134" stroke="#ffffff" strokeWidth="3" />
            <text x="214" y="54" fontSize="13" fontWeight="900" fill="#fb7185" textAnchor="middle">GRRR!</text>
          </g>
        );

      case 'spill-beans':
        return (
          <g>
            {/* Tipped glass jar */}
            <g transform="rotate(-32 95 96)">
              <rect x="64" y="56" width="54" height="72" rx="12" fill="rgba(148,163,184,0.28)" stroke="#94a3b8" strokeWidth="3" />
              <rect x="74" y="46" width="34" height="12" rx="4" fill="#64748b" />
            </g>
            {/* Colorful spilled beans bouncing out */}
            {[
              [142, 114, '#34d399'], [162, 126, '#fbbf24'], [182, 136, '#fb7185'],
              [154, 144, '#38bdf8'], [196, 148, '#a78bfa'], [216, 140, '#34d399'],
              [172, 156, '#f97316'], [134, 152, '#facc15'], [208, 160, '#fb7185'],
            ].map(([cx, cy, col], i) => (
              <ellipse key={i} cx={cx as number} cy={cy as number} rx="9" ry="6" fill={col as string} transform={`rotate(${i * 25} ${cx} ${cy})`} />
            ))}
            <rect x="150" y="28" width="106" height="26" rx="10" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
            <text x="203" y="45" fontSize="10" fontWeight="900" fill="#fde047" textAnchor="middle">TOP SECRET! 🤫</text>
          </g>
        );

      case 'raining-cats-dogs':
        return (
          <g>
            {/* Storm cloud */}
            <circle cx="96" cy="48" r="24" fill="#475569" />
            <circle cx="136" cy="44" r="30" fill="#64748b" />
            <circle cx="178" cy="50" r="24" fill="#475569" />
            {/* Rain streaks */}
            <line x1="76" y1="82" x2="66" y2="164" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 6" />
            <line x1="140" y1="84" x2="130" y2="164" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 6" />
            <line x1="204" y1="82" x2="194" y2="164" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 6" />
            {/* Falling Cat & Dog with tiny umbrellas */}
            <circle cx="98" cy="116" r="16" fill="#fdba74" />
            <polygon points="85,105 90,92 98,103" fill="#fdba74" />
            <polygon points="111,105 106,92 98,103" fill="#fdba74" />
            <circle cx="176" cy="128" r="16" fill="#cbd5e1" />
            <ellipse cx="160" cy="128" rx="6" ry="12" fill="#64748b" />
            <ellipse cx="192" cy="128" rx="6" ry="12" fill="#64748b" />
            {/* Tiny umbrella at bottom */}
            <path d="M116 172 Q140 148 164 172 Z" fill="#ec4899" />
          </g>
        );

      case 'piece-of-cake':
        return (
          <g>
            {/* Plate */}
            <ellipse cx="140" cy="152" rx="86" ry="18" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
            {/* Layered cake wedge */}
            <polygon points="84,136 196,136 196,88 84,104" fill="#fef3c7" />
            <rect x="84" y="114" width="112" height="10" fill="#fb7185" />
            <polygon points="84,104 196,88 156,64" fill="#f472b6" />
            {/* Strawberry on top */}
            <circle cx="148" cy="68" r="11" fill="#e11d48" />
            <polygon points="142,58 148,52 154,58" fill="#10b981" />
            <text x="64" y="56" fontSize="14" fontWeight="900" fill="#34d399">EASY! ✨</text>
          </g>
        );

      case 'break-a-leg':
        return (
          <g>
            {/* Theater curtains & spotlight cone */}
            <polygon points="140,14 64,174 216,174" fill="rgba(253,224,71,0.16)" />
            <rect x="16" y="16" width="32" height="160" rx="8" fill="#9f1239" />
            <rect x="232" y="16" width="32" height="160" rx="8" fill="#9f1239" />
            {/* Stage floor & actor silhouette with cast leg */}
            <ellipse cx="140" cy="164" rx="68" ry="12" fill="#334155" />
            <circle cx="140" cy="74" r="16" fill="#fde68a" />
            <rect x="128" y="92" width="24" height="36" rx="8" fill="#6366f1" />
            <line x1="133" y1="128" x2="128" y2="160" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
            <line x1="147" y1="128" x2="162" y2="154" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" />
            <text x="140" y="42" fontSize="13" fontWeight="900" fill="#fde047" textAnchor="middle">★ GOOD LUCK! ★</text>
          </g>
        );

      case 'under-weather':
        return (
          <g>
            {/* Personal gray cloud hovering right over a shivering character */}
            <circle cx="116" cy="54" r="22" fill="#64748b" />
            <circle cx="144" cy="48" r="26" fill="#94a3b8" />
            <circle cx="170" cy="56" r="20" fill="#64748b" />
            <line x1="120" y1="78" x2="116" y2="102" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <line x1="142" y1="80" x2="138" y2="104" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <line x1="164" y1="78" x2="160" y2="102" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            {/* Sniffling character with thermometer */}
            <circle cx="140" cy="134" r="24" fill="#fed7aa" />
            <path d="M128 130 Q133 126 138 130 M142 130 Q147 126 152 130" stroke="#1e293b" strokeWidth="2.5" fill="none" />
            <line x1="144" y1="144" x2="178" y2="136" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
            <circle cx="178" cy="136" r="4" fill="#ef4444" />
          </g>
        );

      case 'hit-the-sack':
        return (
          <g>
            {/* Burlap straw sack pillow */}
            <rect x="62" y="114" width="156" height="48" rx="22" fill="#b45309" stroke="#f59e0b" strokeWidth="3" />
            <path d="M84 128 L194 128 M84 144 L194 144" stroke="#78350f" strokeWidth="2" strokeDasharray="8 6" />
            {/* Sleeping head & Zzz */}
            <circle cx="112" cy="108" r="20" fill="#fde68a" />
            <path d="M104 108 L112 108 M116 108 L124 108" stroke="#1e293b" strokeWidth="2.5" />
            <text x="162" y="88" fontSize="18" fontWeight="900" fill="#38bdf8">Z</text>
            <text x="182" y="70" fontSize="22" fontWeight="900" fill="#818cf8">Z</text>
            <text x="206" y="52" fontSize="26" fontWeight="900" fill="#c084fc">Z</text>
          </g>
        );

      case 'cat-out-bag':
        return (
          <g>
            {/* Open cloth sack */}
            <path d="M86 164 L96 98 L184 98 L194 164 Z" fill="#b45309" stroke="#fbbf24" strokeWidth="2.5" />
            <ellipse cx="140" cy="98" rx="44" ry="12" fill="#78350f" />
            {/* Mischievous cat popping right out */}
            <circle cx="140" cy="72" r="24" fill="#fdba74" />
            <polygon points="118,58 122,36 134,54" fill="#fdba74" />
            <polygon points="162,58 158,36 146,54" fill="#fdba74" />
            <circle cx="132" cy="70" r="3.5" fill="#0f172a" />
            <circle cx="148" cy="70" r="3.5" fill="#0f172a" />
            <path d="M134 80 Q140 86 146 80" stroke="#0f172a" strokeWidth="2.5" fill="none" />
            <text x="218" y="64" fontSize="13" fontWeight="900" fill="#34d399" textAnchor="middle">MEOW! 🤫</text>
          </g>
        );

      case 'cold-feet':
        return (
          <g>
            {/* Ice block encasing two blue feet */}
            <rect x="74" y="84" width="132" height="78" rx="16" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="3" />
            <ellipse cx="114" cy="136" rx="22" ry="13" fill="#38bdf8" />
            <ellipse cx="166" cy="136" rx="22" ry="13" fill="#38bdf8" />
            <rect x="104" y="96" width="16" height="36" rx="6" fill="#0284c7" />
            <rect x="156" y="96" width="16" height="36" rx="6" fill="#0284c7" />
            <text x="64" y="64" fontSize="22" fill="#bae6fd">❄️</text>
            <text x="206" y="60" fontSize="22" fill="#bae6fd">❄️</text>
            <text x="140" y="48" fontSize="13" fontWeight="900" fill="#7dd3fc" textAnchor="middle">BRRR... NERVOUS!</text>
          </g>
        );

      case 'midnight-oil':
        return (
          <g>
            {/* Moon & clock at 12:00 */}
            <circle cx="222" cy="48" r="18" fill="#fde047" />
            <circle cx="230" cy="44" r="16" fill="#0f172a" />
            <circle cx="58" cy="54" r="22" fill="#1e293b" stroke="#94a3b8" strokeWidth="2.5" />
            <line x1="58" y1="54" x2="58" y2="38" stroke="#f8fafc" strokeWidth="2.5" />
            <line x1="58" y1="54" x2="60" y2="40" stroke="#fbbf24" strokeWidth="2" />
            {/* Glowing oil lamp + open book */}
            <ellipse cx="140" cy="156" rx="64" ry="12" fill="#334155" />
            <path d="M118 148 L128 112 L152 112 L162 148 Z" fill="#d97706" />
            <path d="M140 66 Q156 90 140 110 Q124 90 140 66 Z" fill="#fde047" />
            <path d="M140 80 Q148 94 140 106 Q132 94 140 80 Z" fill="#f97316" />
          </g>
        );

      case 'arm-and-leg':
        return (
          <g>
            {/* Giant luxury price tag */}
            <polygon points="62,54 204,54 234,98 204,142 62,142" fill="#1e293b" stroke="#f59e0b" strokeWidth="3" />
            <circle cx="206" cy="98" r="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
            <text x="132" y="88" fontSize="14" fontWeight="900" fill="#fde047" textAnchor="middle">PRICE TAG $$$</text>
            <text x="132" y="122" fontSize="22" fontWeight="900" fill="#fb7185" textAnchor="middle">💪 + 🦵 !!</text>
          </g>
        );

      case 'blue-moon':
        return (
          <g>
            {/* Starry night sky + radiant cerulean blue moon */}
            <circle cx="48" cy="48" r="2.5" fill="#fde047" />
            <circle cx="228" cy="52" r="3" fill="#e2e8f0" />
            <circle cx="64" cy="144" r="2" fill="#38bdf8" />
            <circle cx="222" cy="148" r="2.5" fill="#fde047" />
            <circle cx="140" cy="98" r="52" fill="rgba(56,189,248,0.22)" />
            <circle cx="140" cy="98" r="40" fill="#0284c7" stroke="#7dd3fc" strokeWidth="3" />
            <circle cx="126" cy="84" r="8" fill="#0369a1" />
            <circle cx="156" cy="108" r="11" fill="#0369a1" />
            <text x="140" y="170" fontSize="11" fontWeight="800" fill="#7dd3fc" textAnchor="middle">1x / 2.7 YEARS</text>
          </g>
        );

      case 'blessing-disguise':
        return (
          <g>
            {/* Glowing gift box wearing fake Groucho glasses & mustache */}
            <rect x="92" y="76" width="96" height="82" rx="14" fill="#10b981" stroke="#6ee7b7" strokeWidth="3" />
            <rect x="132" y="76" width="16" height="82" fill="#fde047" />
            <rect x="92" y="110" width="96" height="14" fill="#fde047" />
            {/* Disguise glasses & mustache */}
            <circle cx="122" cy="100" r="12" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
            <circle cx="158" cy="100" r="12" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
            <line x1="134" y1="100" x2="146" y2="100" stroke="#f8fafc" strokeWidth="3" />
            <path d="M114 130 Q140 118 166 130 Q140 138 114 130 Z" fill="#1e293b" />
            <text x="140" y="54" fontSize="13" fontWeight="900" fill="#fde047" textAnchor="middle">✨ GIFT INCOGNITO ✨</text>
          </g>
        );

      case 'pull-leg':
        return (
          <g>
            {/* Leg being playfully tugged with motion arrows & HAHA bubble */}
            <rect x="86" y="40" width="28" height="114" rx="12" fill="#6366f1" />
            <ellipse cx="106" cy="154" rx="22" ry="10" fill="#1e293b" />
            <path d="M126 112 L196 112" stroke="#34d399" strokeWidth="6" strokeLinecap="round" />
            <polygon points="204,112 188,102 188,122" fill="#34d399" />
            <rect x="150" y="42" width="94" height="32" rx="12" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
            <text x="197" y="62" fontSize="12" fontWeight="900" fill="#fde047" textAnchor="middle">JUST KIDDING!</text>
          </g>
        );

      case 'cloud-nine':
        return (
          <g>
            {/* Fluffy radiant cloud with giant golden 9 */}
            <circle cx="96" cy="118" r="32" fill="#e0f2fe" />
            <circle cx="140" cy="106" r="40" fill="#f8fafc" />
            <circle cx="186" cy="118" r="30" fill="#e0f2fe" />
            <rect x="96" y="114" width="90" height="36" fill="#e0f2fe" />
            <text x="140" y="132" fontSize="42" fontWeight="900" fill="#6366f1" textAnchor="middle">9</text>
            <text x="64" y="64" fontSize="18" fill="#fde047">✨</text>
            <text x="212" y="64" fontSize="18" fill="#fde047">✨</text>
            <text x="140" y="48" fontSize="13" fontWeight="900" fill="#6ee7b7" textAnchor="middle">PURE BLISS!</text>
          </g>
        );

      case 'drawing-board':
        return (
          <g>
            {/* Blueprint drafting board + rewind arrow */}
            <rect x="74" y="54" width="132" height="92" rx="10" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="3" />
            <line x1="90" y1="84" x2="190" y2="84" stroke="#93c5fd" strokeWidth="2" strokeDasharray="6 4" />
            <line x1="90" y1="114" x2="164" y2="114" stroke="#93c5fd" strokeWidth="2" strokeDasharray="6 4" />
            <path d="M226 116 A40 40 0 1 1 180 34" stroke="#fbbf24" strokeWidth="5" fill="none" strokeLinecap="round" />
            <polygon points="172,34 188,24 186,44" fill="#fbbf24" />
            <text x="140" y="168" fontSize="11" fontWeight="800" fill="#93c5fd" textAnchor="middle">PLAN V2.0</text>
          </g>
        );

      case 'two-birds-stone':
        return (
          <g>
            {/* Parabolic stone arc hitting 2 glowing bird targets */}
            <path d="M36 154 Q140 24 234 94" stroke="#fbbf24" strokeWidth="3" strokeDasharray="6 4" fill="none" />
            <circle cx="122" cy="76" r="22" fill="rgba(52,211,153,0.22)" stroke="#34d399" strokeWidth="2.5" />
            <text x="122" y="82" fontSize="18" textAnchor="middle">🎯</text>
            <circle cx="212" cy="96" r="22" fill="rgba(52,211,153,0.22)" stroke="#34d399" strokeWidth="2.5" />
            <text x="212" y="102" fontSize="18" textAnchor="middle">🎯</text>
            <circle cx="52" cy="144" r="12" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="2" />
            <text x="140" y="168" fontSize="12" fontWeight="900" fill="#fde047" textAnchor="middle">1 STONE → 2 GOALS!</text>
          </g>
        );

      case 'beat-bush':
        return (
          <g>
            {/* Dense green bush in center with circular arrow going AROUND it */}
            <circle cx="118" cy="108" r="26" fill="#059669" />
            <circle cx="162" cy="108" r="26" fill="#059669" />
            <circle cx="140" cy="88" r="30" fill="#10b981" />
            <ellipse cx="140" cy="104" rx="76" ry="48" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="10 6" />
            <polygon points="214,96 222,114 204,110" fill="#fbbf24" />
            <text x="140" y="42" fontSize="11" fontWeight="900" fill="#fde047" textAnchor="middle">CIRCLING AROUND...</text>
          </g>
        );

      case 'cut-corners':
        return (
          <g>
            {/* Square path with scissors snipping diagonally across the corner */}
            <rect x="66" y="48" width="148" height="106" rx="6" fill="none" stroke="#64748b" strokeWidth="4" />
            <line x1="144" y1="48" x2="214" y2="112" stroke="#fb7185" strokeWidth="5" strokeDasharray="7 5" />
            <polygon points="144,48 214,48 214,112" fill="rgba(244,63,94,0.22)" />
            <text x="186" y="80" fontSize="24" textAnchor="middle">✂️</text>
            <text x="140" y="172" fontSize="11" fontWeight="900" fill="#fda4af" textAnchor="middle">RISKY SHORTCUT!</text>
          </g>
        );

      case 'miss-the-boat':
        return (
          <g>
            {/* Pier on left, ferry sailing away to right */}
            <rect x="18" y="122" width="76" height="14" rx="4" fill="#92400e" />
            <circle cx="64" cy="94" r="12" fill="#fde68a" />
            <line x1="64" y1="106" x2="64" y2="122" stroke="#38bdf8" strokeWidth="6" />
            {/* Departing boat */}
            <polygon points="154,136 250,136 238,154 166,154" fill="#f8fafc" />
            <rect x="176" y="114" width="48" height="22" rx="4" fill="#38bdf8" />
            <path d="M18 162 Q68 152 118 162 T218 162 T266 162" stroke="#0ea5e9" strokeWidth="4" fill="none" />
            <text x="136" y="64" fontSize="13" fontWeight="900" fill="#fb7185" textAnchor="middle">WAIT FOR ME!! 🚢</text>
          </g>
        );

      case 'out-of-hand':
        return (
          <g>
            {/* Open reaching hand & flying chaotic spheres escaping */}
            <rect x="52" y="116" width="48" height="36" rx="12" fill="#fed7aa" />
            <path d="M98 118 Q138 72 214 54" stroke="#fb7185" strokeWidth="4" strokeDasharray="6 4" fill="none" />
            <circle cx="164" cy="72" r="14" fill="#f43f5e" />
            <circle cx="204" cy="54" r="18" fill="#f59e0b" />
            <circle cx="226" cy="96" r="12" fill="#a855f7" />
            <text x="140" y="170" fontSize="12" fontWeight="900" fill="#fda4af" textAnchor="middle">OUT OF CONTROL!</text>
          </g>
        );

      case 'insult-injury':
        return (
          <g>
            {/* Bandage cross + stinging sarcastic speech bubble */}
            <rect x="66" y="96" width="96" height="32" rx="14" fill="#fcd34d" transform="rotate(-18 114 112)" />
            <rect x="102" y="100" width="24" height="24" rx="4" fill="#fef3c7" transform="rotate(-18 114 112)" />
            <rect x="150" y="36" width="110" height="40" rx="12" fill="#9f1239" stroke="#fb7185" strokeWidth="2" />
            <text x="205" y="60" fontSize="12" fontWeight="900" fill="#ffe4e6" textAnchor="middle">&quot;AND YOU LOST!&quot;</text>
            <text x="92" y="164" fontSize="12" fontWeight="900" fill="#fbbf24" textAnchor="middle">+ EXTRA PAIN</text>
          </g>
        );

      case 'spilled-milk':
        return (
          <g>
            {/* Tipped glass & big white milk puddle + blue tear */}
            <g transform="rotate(64 104 106)">
              <rect x="84" y="72" width="38" height="58" rx="6" fill="rgba(226,232,240,0.3)" stroke="#cbd5e1" strokeWidth="3" />
            </g>
            <ellipse cx="174" cy="142" rx="68" ry="18" fill="#f8fafc" />
            <path d="M196 58 Q212 86 196 102 Q180 86 196 58 Z" fill="#38bdf8" />
            <text x="140" y="42" fontSize="12" fontWeight="800" fill="#bae6fd" textAnchor="middle">NO USE CRYING!</text>
          </g>
        );

      case 'chin-up':
        return (
          <g>
            {/* Smiling confident face with glowing upward lift arrows */}
            <circle cx="140" cy="96" r="42" fill="#fde68a" />
            <circle cx="126" cy="88" r="4" fill="#0f172a" />
            <circle cx="154" cy="88" r="4" fill="#0f172a" />
            <path d="M122 108 Q140 124 158 108" stroke="#0f172a" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M140 172 L140 144" stroke="#34d399" strokeWidth="6" strokeLinecap="round" />
            <polygon points="140,136 128,150 152,150" fill="#34d399" />
            <text x="140" y="40" fontSize="13" fontWeight="900" fill="#6ee7b7" textAnchor="middle">STAY STRONG! ✨</text>
          </g>
        );

      case 'eggshells':
        return (
          <g>
            {/* Row of fragile cracked eggshells beneath tiptoe shoes */}
            {[64, 114, 164, 214].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="144" rx="20" ry="14" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
                <polyline points={`${x - 10},138 ${x - 2},144 ${x + 6},137 ${x + 12},143`} stroke="#b45309" strokeWidth="2" fill="none" />
              </g>
            ))}
            <ellipse cx="114" cy="112" rx="18" ry="8" fill="#818cf8" transform="rotate(-14 114 112)" />
            <ellipse cx="168" cy="104" rx="18" ry="8" fill="#818cf8" transform="rotate(12 168 104)" />
            <text x="140" y="54" fontSize="12" fontWeight="900" fill="#fde68a" textAnchor="middle">TIPTOE CAREFULLY...</text>
          </g>
        );

      case 'time-flies':
        return (
          <g>
            {/* Winged alarm clock zooming across clouds */}
            <path d="M104 96 Q54 60 40 94 Q68 112 104 108 Z" fill="#e0f2fe" />
            <path d="M176 96 Q226 60 240 94 Q212 112 176 108 Z" fill="#e0f2fe" />
            <circle cx="140" cy="100" r="36" fill="#1e293b" stroke="#fbbf24" strokeWidth="4" />
            <line x1="140" y1="100" x2="140" y2="76" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="140" y1="100" x2="160" y2="108" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
            <text x="140" y="166" fontSize="12" fontWeight="900" fill="#fde047" textAnchor="middle">WHOOSH!! ⏱️</text>
          </g>
        );

      case 'devils-advocate':
        return (
          <g>
            {/* Cute devil horns + lawyer wig + debate badge */}
            <circle cx="140" cy="108" r="36" fill="#fda4af" />
            <polygon points="108,82 96,54 124,72" fill="#e11d48" />
            <polygon points="172,82 184,54 156,72" fill="#e11d48" />
            <circle cx="128" cy="104" r="4" fill="#0f172a" />
            <circle cx="152" cy="104" r="4" fill="#0f172a" />
            <path d="M128 122 Q140 130 152 122" stroke="#0f172a" strokeWidth="3" fill="none" />
            <rect x="176" y="24" width="90" height="28" rx="10" fill="#0f172a" stroke="#c084fc" strokeWidth="2" />
            <text x="221" y="42" fontSize="11" fontWeight="900" fill="#e9d5ff" textAnchor="middle">&quot;WHAT IF...?&quot;</text>
          </g>
        );

      case 'tip-iceberg':
        return (
          <g>
            {/* Water surface line */}
            <rect x="14" y="76" width="252" height="104" rx="12" fill="rgba(14,165,233,0.2)" />
            <line x1="14" y1="76" x2="266" y2="76" stroke="#38bdf8" strokeWidth="3" />
            {/* Tiny 10% tip above water */}
            <polygon points="140,26 112,76 168,76" fill="#f0f9ff" />
            {/* Massive 90% submerged iceberg below water */}
            <polygon points="112,76 168,76 218,136 164,174 88,164 62,120" fill="#0284c7" opacity="0.85" />
            <text x="140" y="132" fontSize="13" fontWeight="900" fill="#e0f2fe" textAnchor="middle">90% HIDDEN BELOW!</text>
          </g>
        );

      case 'double-sword':
        return (
          <g>
            {/* Vertical glowing double-edged blade: green left edge, crimson right edge */}
            <polygon points="140,24 122,52 122,134 140,134" fill="#34d399" />
            <polygon points="140,24 158,52 158,134 140,134" fill="#fb7185" />
            <rect x="104" y="132" width="72" height="12" rx="5" fill="#fbbf24" />
            <rect x="132" y="144" width="16" height="28" rx="5" fill="#64748b" />
            <text x="74" y="96" fontSize="15" fontWeight="900" fill="#6ee7b7" textAnchor="middle">PRO +</text>
            <text x="206" y="96" fontSize="15" fontWeight="900" fill="#fda4af" textAnchor="middle">CON −</text>
          </g>
        );

      case 'between-lines':
        return (
          <g>
            {/* Horizontal text lines with glowing secret hidden line revealed inside magnifier */}
            <rect x="34" y="50" width="212" height="10" rx="5" fill="#475569" />
            <rect x="34" y="124" width="212" height="10" rx="5" fill="#475569" />
            <circle cx="140" cy="92" r="36" fill="rgba(16,185,129,0.22)" stroke="#34d399" strokeWidth="4" />
            <line x1="166" y1="118" x2="198" y2="152" stroke="#34d399" strokeWidth="8" strokeLinecap="round" />
            <text x="140" y="96" fontSize="11" fontWeight="900" fill="#fde047" textAnchor="middle">HIDDEN MEANING</text>
          </g>
        );

      case 'wrong-tree':
        return (
          <g>
            {/* Left tree (empty, dog barking) vs Right tree (squirrel laughing!) */}
            <rect x="64" y="96" width="16" height="66" fill="#92400e" />
            <circle cx="72" cy="78" r="30" fill="#059669" />
            <rect x="196" y="96" width="16" height="66" fill="#92400e" />
            <circle cx="204" cy="78" r="30" fill="#10b981" />
            {/* Barking dog at left tree */}
            <ellipse cx="108" cy="148" rx="18" ry="11" fill="#fbbf24" />
            <circle cx="96" cy="136" r="10" fill="#fbbf24" />
            <text x="118" y="122" fontSize="11" fontWeight="900" fill="#fb7185">WOOF!</text>
            {/* Squirrel smiling on right tree */}
            <circle cx="204" cy="74" r="12" fill="#f97316" />
            <text x="204" y="42" fontSize="11" fontWeight="900" fill="#6ee7b7" textAnchor="middle">&quot;Over here! 😂&quot;</text>
          </g>
        );

      case 'burn-bridges':
        return (
          <g>
            {/* Bridge arches over river with dramatic flames */}
            <rect x="24" y="114" width="232" height="14" rx="4" fill="#92400e" />
            <path d="M54 128 Q94 156 134 128 M146 128 Q186 156 226 128" stroke="#78350f" strokeWidth="6" fill="none" />
            <path d="M112 114 Q124 66 138 114 Q152 54 168 114 Z" fill="#f97316" />
            <path d="M126 114 Q138 78 152 114 Z" fill="#fde047" />
            <path d="M20 162 Q90 152 150 162 T262 162" stroke="#38bdf8" strokeWidth="4" fill="none" />
          </g>
        );

      case 'memory-sieve':
        return (
          <g>
            {/* Mesh colander/sieve with letters & numbers falling right through */}
            <path d="M68 78 Q140 132 212 78 Z" fill="rgba(148,163,184,0.35)" stroke="#cbd5e1" strokeWidth="3" />
            <line x1="60" y1="78" x2="220" y2="78" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
            <text x="112" y="138" fontSize="14" fontWeight="900" fill="#fbbf24">A</text>
            <text x="140" y="156" fontSize="14" fontWeight="900" fill="#38bdf8">7</text>
            <text x="166" y="142" fontSize="14" fontWeight="900" fill="#fb7185">?</text>
            <text x="140" y="54" fontSize="12" fontWeight="900" fill="#94a3b8" textAnchor="middle">SLIPS RIGHT THROUGH!</text>
          </g>
        );

      case 'hold-horses':
      default:
        return (
          <g>
            {/* Reins pulling back two energetic horses + STOP/WAIT sign */}
            <ellipse cx="102" cy="112" rx="28" ry="20" fill="#b45309" />
            <circle cx="84" cy="90" r="14" fill="#d97706" />
            <ellipse cx="176" cy="112" rx="28" ry="20" fill="#78350f" />
            <circle cx="158" cy="90" r="14" fill="#92400e" />
            <line x1="84" y1="98" x2="140" y2="152" stroke="#fde047" strokeWidth="3.5" />
            <line x1="158" y1="98" x2="140" y2="152" stroke="#fde047" strokeWidth="3.5" />
            <rect x="96" y="28" width="88" height="28" rx="10" fill="#9f1239" stroke="#fb7185" strokeWidth="2" />
            <text x="140" y="46" fontSize="12" fontWeight="900" fill="#ffffff" textAnchor="middle">WHOA! WAIT!</text>
          </g>
        );
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br from-slate-950 via-indigo-950/55 to-slate-900 shadow-inner ${
        locked
          ? 'border-white/10 grayscale opacity-55'
          : 'border-indigo-400/40'
      }`}
    >
      <svg
        viewBox="0 0 280 184"
        className={`w-full ${compact ? 'h-[118px]' : 'h-[196px]'}`}
        role="img"
        aria-label={`Minh họa thành ngữ ${sceneKey}`}
      >
        {/* Subtle Aurora Backdrop Orbs */}
        <circle cx="42" cy="36" r="28" fill="rgba(56,189,248,0.08)" />
        <circle cx="242" cy="154" r="34" fill="rgba(168,85,247,0.08)" />
        {renderScene()}
      </svg>
      {locked && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55">
          <span className="rounded-full border border-white/15 bg-slate-900/90 px-3 py-1 text-xs font-extrabold text-slate-300">
            🔒 Chưa mở khóa
          </span>
        </div>
      )}
    </div>
  );
}

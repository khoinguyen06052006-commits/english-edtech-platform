'use client';

import React from 'react';
import { PunctuationArtScene } from '@/shared/constants/punctuation-traps';

interface PunctuationArtworkProps {
  scene: PunctuationArtScene;
  isToggledOn: boolean;
  isSafeOrCorrect: boolean;
}

/**
 * Custom Dark Aurora SVG comedy scenes that dynamically morph when punctuation is toggled!
 * 100% inline SVG — zero external assets.
 */
export function PunctuationArtwork({
  scene,
  isToggledOn,
  isSafeOrCorrect,
}: PunctuationArtworkProps) {
  const frameGlow = isSafeOrCorrect
    ? 'border-emerald-400/50 from-slate-900 via-emerald-950/50 to-slate-900'
    : 'border-rose-400/50 from-slate-900 via-rose-950/50 to-slate-900';

  const renderSceneContent = () => {
    switch (scene) {
      case 'fresh-fish':
        return isToggledOn ? (
          // Suspicious 'fresh' fish with question marks & green fumes
          <g>
            <ellipse cx="140" cy="112" rx="64" ry="30" fill="#84cc16" opacity="0.85" />
            <polygon points="200,112 232,84 226,140" fill="#65a30d" />
            <circle cx="104" cy="104" r="9" fill="#fef08a" />
            <text x="99" y="109" fontSize="14" fontWeight="900" fill="#1e293b">X</text>
            <path d="M84 126 Q98 118 112 126" stroke="#1e293b" strokeWidth="3" fill="none" />
            <path d="M120 74 Q112 58 124 44" stroke="#a3e635" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M148 70 Q140 54 152 40" stroke="#a3e635" strokeWidth="3" fill="none" strokeLinecap="round" />
            <text x="172" y="54" fontSize="26" fontWeight="900" fill="#fbbf24">?</text>
            <text x="48" y="64" fontSize="20" fontWeight="900" fill="#fb7185">&apos;fresh&apos;?!</text>
          </g>
        ) : (
          // Sparkling genuinely fresh fish
          <g>
            <ellipse cx="140" cy="112" rx="64" ry="30" fill="#38bdf8" />
            <polygon points="200,112 234,84 234,140" fill="#0284c7" />
            <circle cx="104" cy="105" r="7" fill="#ffffff" />
            <circle cx="102" cy="105" r="3.5" fill="#0f172a" />
            <path d="M88 122 Q98 130 110 122" stroke="#0f172a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <text x="64" y="66" fontSize="20" fill="#fde047">✨</text>
            <text x="184" y="62" fontSize="22" fill="#34d399">✨</text>
            <text x="138" y="58" fontSize="15" fontWeight="800" fill="#6ee7b7" textAnchor="middle">100% FRESH!</text>
          </g>
        );

      case 'eat-grandma':
      case 'eat-kids':
        return isToggledOn ? (
          // Happy safe dinner table with smiling Grandma/Kids!
          <g>
            <rect x="44" y="132" width="192" height="14" rx="7" fill="#92400e" />
            <circle cx="102" cy="88" r="24" fill="#fde68a" />
            <circle cx="102" cy="60" r="12" fill="#e2e8f0" />
            <circle cx="94" cy="86" r="3" fill="#1e293b" />
            <circle cx="110" cy="86" r="3" fill="#1e293b" />
            <path d="M93 97 Q102 106 111 97" stroke="#1e293b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <ellipse cx="176" cy="126" rx="28" ry="12" fill="#34d399" />
            <path d="M166 108 Q162 94 170 86" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M184 108 Q180 94 188 86" stroke="#f8fafc" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <text x="140" y="42" fontSize="14" fontWeight="800" fill="#6ee7b7" textAnchor="middle">Dấu phẩy cứu mạng! 🍲</text>
          </g>
        ) : (
          // Panicked Grandma running away from giant fork & knife!
          <g>
            <circle cx="88" cy="86" r="22" fill="#fde68a" />
            <circle cx="88" cy="60" r="11" fill="#cbd5e1" />
            <circle cx="80" cy="82" r="4" fill="#1e293b" />
            <circle cx="96" cy="82" r="4" fill="#1e293b" />
            <ellipse cx="88" cy="98" rx="6" ry="8" fill="#e11d48" />
            <line x1="88" y1="108" x2="72" y2="144" stroke="#f472b6" strokeWidth="6" strokeLinecap="round" />
            <line x1="72" y1="144" x2="54" y2="164" stroke="#f472b6" strokeWidth="5" strokeLinecap="round" />
            <line x1="72" y1="144" x2="94" y2="164" stroke="#f472b6" strokeWidth="5" strokeLinecap="round" />
            {/* Giant chasing fork */}
            <line x1="158" y1="112" x2="236" y2="112" stroke="#94a3b8" strokeWidth="7" strokeLinecap="round" />
            <line x1="142" y1="96" x2="166" y2="96" stroke="#cbd5e1" strokeWidth="4" />
            <line x1="142" y1="112" x2="166" y2="112" stroke="#cbd5e1" strokeWidth="4" />
            <line x1="142" y1="128" x2="166" y2="128" stroke="#cbd5e1" strokeWidth="4" />
            <text x="140" y="40" fontSize="15" fontWeight="900" fill="#fb7185" textAnchor="middle">CHẠY NGAY ĐI!! 😱</text>
          </g>
        );

      case 'cooking-family':
        return isToggledOn ? (
          // 3 joyful separate badges: Pot + Family + Dog
          <g>
            <rect x="26" y="72" width="68" height="68" rx="16" fill="#065f46" stroke="#34d399" strokeWidth="2" />
            <text x="60" y="114" fontSize="30" textAnchor="middle">🍲</text>
            <rect x="106" y="72" width="68" height="68" rx="16" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
            <text x="140" y="114" fontSize="30" textAnchor="middle">👨‍👩‍👧</text>
            <rect x="186" y="72" width="68" height="68" rx="16" fill="#581c87" stroke="#c084fc" strokeWidth="2" />
            <text x="220" y="114" fontSize="30" textAnchor="middle">🐶</text>
            <text x="140" y="46" fontSize="13" fontWeight="800" fill="#6ee7b7" textAnchor="middle">3 sở thích riêng biệt! 💖</text>
          </g>
        ) : (
          // Giant cauldron cooking family & dog!
          <g>
            <ellipse cx="140" cy="136" rx="76" ry="38" fill="#334155" stroke="#fb7185" strokeWidth="3" />
            <rect x="64" y="108" width="152" height="22" rx="8" fill="#475569" />
            <text x="115" y="104" fontSize="26" textAnchor="middle">😱</text>
            <text x="165" y="104" fontSize="26" textAnchor="middle">🐶</text>
            <path d="M98 176 L112 158 L126 176 L142 156 L158 176 L176 160 L188 176" stroke="#f97316" strokeWidth="5" fill="none" />
            <text x="140" y="42" fontSize="14" fontWeight="900" fill="#fb7185" textAnchor="middle">SOS! ĐỪNG NẤU GIA ĐÌNH!</text>
          </g>
        );

      case 'luxury-hotel':
        return isToggledOn ? (
          // Shivering cold shower under 'luxury' hotel sign
          <g>
            <rect x="68" y="34" width="144" height="32" rx="8" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
            <text x="140" y="55" fontSize="13" fontWeight="900" fill="#fbbf24" textAnchor="middle">&apos;LUXURY&apos; HOTEL</text>
            <path d="M108 92 L172 92 L160 76 L120 76 Z" fill="#94a3b8" />
            <line x1="118" y1="100" x2="112" y2="146" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 5" />
            <line x1="140" y1="100" x2="140" y2="148" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 5" />
            <line x1="162" y1="100" x2="168" y2="146" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 5" />
            <text x="140" y="176" fontSize="24" textAnchor="middle">🥶 ❄️</text>
          </g>
        ) : (
          <g>
            <rect x="74" y="44" width="132" height="114" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="140" y="76" fontSize="16" textAnchor="middle">⭐⭐⭐⭐⭐</text>
            <text x="140" y="114" fontSize="26" textAnchor="middle">🏨</text>
            <text x="140" y="144" fontSize="12" fontWeight="700" fill="#cbd5e1" textAnchor="middle">Luxury Hotel (Trung tính)</text>
          </g>
        );

      case 'panda-leaves':
        return isToggledOn ? (
          // Action-movie Panda with sunglasses!
          <g>
            <circle cx="140" cy="108" r="42" fill="#f8fafc" />
            <circle cx="104" cy="74" r="14" fill="#0f172a" />
            <circle cx="176" cy="74" r="14" fill="#0f172a" />
            {/* Cool sunglasses */}
            <rect x="108" y="92" width="28" height="16" rx="4" fill="#0f172a" stroke="#fb7185" strokeWidth="2" />
            <rect x="144" y="92" width="28" height="16" rx="4" fill="#0f172a" stroke="#fb7185" strokeWidth="2" />
            <line x1="136" y1="98" x2="144" y2="98" stroke="#fb7185" strokeWidth="2" />
            <text x="218" y="88" fontSize="26">💥</text>
            <text x="140" y="42" fontSize="14" fontWeight="900" fill="#fb7185" textAnchor="middle">GẤU TRÚC PHIM HÀNH ĐỘNG!</text>
          </g>
        ) : (
          // Peaceful Panda eating bamboo shoots
          <g>
            <circle cx="128" cy="112" r="38" fill="#f8fafc" />
            <circle cx="96" cy="80" r="13" fill="#0f172a" />
            <circle cx="160" cy="80" r="13" fill="#0f172a" />
            <ellipse cx="114" cy="108" rx="9" ry="11" fill="#0f172a" />
            <ellipse cx="142" cy="108" rx="9" ry="11" fill="#0f172a" />
            <circle cx="114" cy="106" r="3" fill="#ffffff" />
            <circle cx="142" cy="106" r="3" fill="#ffffff" />
            <path d="M122 126 Q128 132 134 126" stroke="#0f172a" strokeWidth="2.5" fill="none" />
            {/* Bamboo stalk */}
            <rect x="188" y="64" width="12" height="96" rx="5" fill="#10b981" />
            <ellipse cx="212" cy="84" rx="16" ry="7" fill="#34d399" transform="rotate(-20 212 84)" />
            <text x="140" y="42" fontSize="14" fontWeight="800" fill="#6ee7b7" textAnchor="middle">Ăn chồi măng &amp; lá cây 🎋</text>
          </g>
        );

      case 'comma-splice':
        return isToggledOn ? (
          // Sturdy glowing Semicolon bridge
          <g>
            <rect x="24" y="114" width="84" height="40" rx="10" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
            <text x="66" y="139" fontSize="12" fontWeight="800" fill="#e2e8f0" textAnchor="middle">Mệnh đề 1</text>
            <rect x="172" y="114" width="84" height="40" rx="10" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
            <text x="214" y="139" fontSize="12" fontWeight="800" fill="#e2e8f0" textAnchor="middle">Mệnh đề 2</text>
            <path d="M108 132 Q140 86 172 132" stroke="#34d399" strokeWidth="5" fill="none" />
            <text x="140" y="96" fontSize="42" fontWeight="900" fill="#fde047" textAnchor="middle">;</text>
            <text x="140" y="42" fontSize="13" fontWeight="800" fill="#6ee7b7" textAnchor="middle">Cầu nối chấm phẩy vững chắc!</text>
          </g>
        ) : (
          // Cracked collapsing comma bridge
          <g>
            <rect x="24" y="118" width="84" height="40" rx="10" fill="#1e293b" stroke="#fb7185" strokeWidth="2" />
            <text x="66" y="143" fontSize="12" fontWeight="800" fill="#e2e8f0" textAnchor="middle">Mệnh đề 1</text>
            <rect x="172" y="118" width="84" height="40" rx="10" fill="#1e293b" stroke="#fb7185" strokeWidth="2" />
            <text x="214" y="143" fontSize="12" fontWeight="800" fill="#e2e8f0" textAnchor="middle">Mệnh đề 2</text>
            <path d="M108 134 L132 146 M148 146 L172 134" stroke="#fb7185" strokeWidth="4" strokeDasharray="4 4" />
            <text x="140" y="106" fontSize="42" fontWeight="900" fill="#fb7185" textAnchor="middle">,</text>
            <text x="140" y="42" fontSize="13" fontWeight="900" fill="#fb7185" textAnchor="middle">GÃY CẦU (Comma Splice)!</text>
          </g>
        );

      case 'its-cat':
        return isToggledOn ? (
          <g>
            <circle cx="140" cy="108" r="36" fill="#fdba74" />
            <polygon points="108,82 116,58 130,78" fill="#fdba74" />
            <polygon points="172,82 164,58 150,78" fill="#fdba74" />
            <circle cx="128" cy="104" r="4" fill="#1e293b" />
            <circle cx="152" cy="104" r="4" fill="#1e293b" />
            <path d="M132 116 Q140 124 148 116" stroke="#1e293b" strokeWidth="2.5" fill="none" />
            <text x="140" y="42" fontSize="15" fontWeight="900" fill="#6ee7b7" textAnchor="middle">its = của nó (Chuẩn 100%!)</text>
          </g>
        ) : (
          <g>
            <rect x="70" y="64" width="140" height="84" rx="18" fill="#1e293b" stroke="#fb7185" strokeWidth="3" />
            <text x="140" y="104" fontSize="22" fontWeight="900" fill="#fb7185" textAnchor="middle">it&apos;s = IT IS ?!</text>
            <text x="140" y="132" fontSize="12" fontWeight="700" fill="#fca5a5" textAnchor="middle">&quot;chased IT IS own tail&quot; 🤯</text>
          </g>
        );

      default:
        // Rich adaptive thematic illustration for remaining traps
        return (
          <g>
            <circle
              cx="140"
              cy="104"
              r="52"
              fill={isSafeOrCorrect ? 'rgba(16, 185, 129, 0.16)' : 'rgba(244, 63, 94, 0.16)'}
              stroke={isSafeOrCorrect ? '#34d399' : '#fb7185'}
              strokeWidth="3"
            />
            <text x="140" y="114" fontSize="40" textAnchor="middle">
              {scene === 'sister-hue'
                ? isToggledOn
                  ? '👩🩺'
                  : '👩‍👩‍👧'
                : scene === 'oxford-dancers'
                  ? isToggledOn
                    ? '💃 · 🎩 · ⭐'
                    : '🕺💃'
                  : scene === 'baby-seals'
                    ? isToggledOn
                      ? '🦭🪩'
                      : '🦭💙'
                    : scene === 'twenty-dollar'
                      ? isToggledOn
                        ? '🦈⚠️'
                        : '🧔🍽️'
                      : isSafeOrCorrect
                        ? '✅✨'
                        : '🤯⚠️'}
            </text>
            <text
              x="140"
              y="176"
              fontSize="12"
              fontWeight="800"
              fill={isSafeOrCorrect ? '#6ee7b7' : '#fda4af'}
              textAnchor="middle"
            >
              {isSafeOrCorrect ? 'Đúng ý đồ & Sắc nét!' : 'Hiểu nhầm / Lệch nghĩa!'}
            </text>
          </g>
        );
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-3 shadow-inner transition-colors duration-300 ${frameGlow}`}
    >
      <svg
        viewBox="0 0 280 192"
        className="h-[192px] w-full"
        role="img"
        aria-label={`Minh họa dấu câu cho cảnh ${scene}`}
      >
        {/* Subtle Aurora Grid Dots */}
        <circle cx="24" cy="24" r="2" fill="rgba(148,163,184,0.25)" />
        <circle cx="256" cy="24" r="2" fill="rgba(148,163,184,0.25)" />
        <circle cx="24" cy="172" r="2" fill="rgba(148,163,184,0.25)" />
        <circle cx="256" cy="172" r="2" fill="rgba(148,163,184,0.25)" />
        {renderSceneContent()}
      </svg>
    </div>
  );
}

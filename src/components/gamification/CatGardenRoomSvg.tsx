'use client';

import React, { useCallback, useState } from 'react';
import {
  CAT_ENCOURAGEMENT_QUOTES,
  CatGardenStage,
  GardenSlotId,
} from '@/domain/gamification/cat-garden-state';

interface CatGardenRoomSvgProps {
  stage: CatGardenStage;
  equipped: Partial<Record<GardenSlotId, string | null>>;
  soundMuted?: boolean;
}

function playSoftMeowChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.28);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore blocked audio context
  }
}

export function CatGardenRoomSvg({
  stage,
  equipped,
  soundMuted = false,
}: CatGardenRoomSvgProps) {
  const [quoteIdx, setQuoteIdx] = useState<number>(0);
  const [showBubble, setShowBubble] = useState(false);

  const windowId = equipped.window ?? 'win-sunny-sky';
  const furnitureId = equipped.furniture ?? null;
  const plantLampId = equipped['plant-lamp'] ?? null;
  const accessoryId = equipped['cat-accessory'] ?? null;

  const handlePetCat = useCallback(() => {
    if (!soundMuted) {
      playSoftMeowChime();
    }
    setQuoteIdx((prev) => (prev + 1) % CAT_ENCOURAGEMENT_QUOTES.length);
    setShowBubble(true);
  }, [soundMuted]);

  const activeQuote = CAT_ENCOURAGEMENT_QUOTES[quoteIdx]!;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-gradient-to-b from-amber-50/80 via-slate-50 to-emerald-50/60 p-3 sm:p-4 dark:border-white/10 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/90">
      <style>{`
        @keyframes lcCatTail {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(9deg); }
        }
        @keyframes lcCatBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          96% { transform: scaleY(0.12); }
        }
        @keyframes lcSteamFloat {
          0%, 100% { transform: translateY(0px); opacity: 0.7; }
          50% { transform: translateY(-5px); opacity: 0.25; }
        }
        .lc-cat-tail {
          transform-origin: 405px 312px;
          animation: lcCatTail 3.2s ease-in-out infinite;
        }
        .lc-cat-eyes {
          transform-origin: 360px 258px;
          animation: lcCatBlink 4.6s ease-in-out infinite;
        }
        .lc-steam {
          animation: lcSteamFloat 2.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lc-cat-tail, .lc-cat-eyes, .lc-steam {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="0 0 720 420"
        className="h-auto w-full select-none rounded-2xl"
        role="img"
        aria-label={`Phòng học của ${stage.titleVi} (${stage.cefr})`}
      >
        <defs>
          <linearGradient id="lc-wall-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fefce8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f1f5f9" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="lc-wall-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <radialGradient id="lc-lamp-glow" cx="50%" cy="20%" r="70%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <clipPath id="lc-window-clip">
            <rect x="255" y="42" width="210" height="144" rx="12" />
          </clipPath>
        </defs>

        {/* Room Wall (Light / Dark) */}
        <rect
          x="0"
          y="0"
          width="720"
          height="292"
          className="fill-[url(#lc-wall-light)] dark:fill-[url(#lc-wall-dark)]"
        />

        {/* Room Wooden Floor */}
        <rect
          x="0"
          y="292"
          width="720"
          height="128"
          className="fill-amber-100/90 dark:fill-slate-900"
        />
        <line
          x1="0"
          y1="292"
          x2="720"
          y2="292"
          className="stroke-amber-300/80 dark:stroke-slate-700"
          strokeWidth="3"
        />
        {[324, 358, 392].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="720"
            y2={y}
            className="stroke-amber-200/70 dark:stroke-slate-800/80"
            strokeWidth="1.2"
          />
        ))}

        {/* SLOT 1: WINDOW BACKDROP */}
        <g clipPath="url(#lc-window-clip)">
          {windowId === 'win-sunny-sky' && (
            <>
              <rect x="255" y="42" width="210" height="144" fill="#bae6fd" />
              <circle cx="422" cy="78" r="20" fill="#fde047" />
              <ellipse cx="315" cy="86" rx="28" ry="12" fill="#ffffff" opacity="0.9" />
              <ellipse cx="336" cy="82" rx="22" ry="10" fill="#ffffff" opacity="0.9" />
              <path d="M255,164 Q330,136 465,162 L465,186 L255,186 Z" fill="#86efac" />
            </>
          )}

          {windowId === 'win-rainy-glass' && (
            <>
              <rect x="255" y="42" width="210" height="144" fill="#334155" />
              <ellipse cx="330" cy="72" rx="48" ry="18" fill="#475569" />
              <ellipse cx="408" cy="78" rx="42" ry="16" fill="#475569" />
              {[278, 302, 328, 355, 384, 412, 440].map((x, idx) => (
                <line
                  key={x}
                  x1={x}
                  y1={96 + (idx % 3) * 14}
                  x2={x - 6}
                  y2={116 + (idx % 3) * 14}
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              ))}
              <rect x="255" y="156" width="210" height="30" fill="#1e293b" />
            </>
          )}

          {windowId === 'win-winter-snow' && (
            <>
              <rect x="255" y="42" width="210" height="144" fill="#1e3a5f" />
              <polygon points="290,174 316,120 342,174" fill="#0f766e" />
              <polygon points="376,174 408,112 440,174" fill="#115e59" />
              <rect x="255" y="166" width="210" height="22" fill="#e0f2fe" />
              {[
                [282, 72], [312, 92], [344, 66], [372, 98], [410, 74], [442, 108], [358, 128],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="3" fill="#ffffff" opacity="0.9" />
              ))}
            </>
          )}

          {windowId === 'win-sakura-breeze' && (
            <>
              <rect x="255" y="42" width="210" height="144" fill="#fce7f3" />
              <circle cx="426" cy="76" r="18" fill="#fef08a" />
              <path d="M255,96 Q315,72 360,104" stroke="#9d174d" strokeWidth="4" fill="none" />
              {[
                [288, 86], [316, 78], [340, 96], [380, 124], [412, 138], [308, 134],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="7" fill="#f9a8d4" opacity="0.9" />
              ))}
              <path d="M255,168 Q360,148 465,168 L465,186 L255,186 Z" fill="#fbcfe8" />
            </>
          )}

          {windowId === 'win-aurora-night' && (
            <>
              <rect x="255" y="42" width="210" height="144" fill="#020617" />
              <path
                d="M255,112 Q320,60 390,104 T465,86"
                fill="none"
                stroke="#34d399"
                strokeWidth="18"
                opacity="0.38"
              />
              <path
                d="M255,126 Q340,86 410,120 T465,102"
                fill="none"
                stroke="#818cf8"
                strokeWidth="12"
                opacity="0.35"
              />
              {[
                [278, 60], [312, 54], [356, 72], [404, 58], [442, 70], [332, 118],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="1.8" fill="#f8fafc" />
              ))}
              <path d="M255,162 L310,136 L365,158 L415,134 L465,160 L465,186 L255,186 Z" fill="#0f172a" />
            </>
          )}
        </g>

        {/* Window Frame & Mullions */}
        <rect
          x="255"
          y="42"
          width="210"
          height="144"
          rx="12"
          fill="none"
          className="stroke-amber-800/80 dark:stroke-slate-600"
          strokeWidth="6"
        />
        <line
          x1="360"
          y1="42"
          x2="360"
          y2="186"
          className="stroke-amber-800/70 dark:stroke-slate-600"
          strokeWidth="3.5"
        />
        <line
          x1="255"
          y1="114"
          x2="465"
          y2="114"
          className="stroke-amber-800/70 dark:stroke-slate-600"
          strokeWidth="3.5"
        />

        {/* SLOT 2: FURNITURE */}
        {furnitureId === 'furn-wood-bookshelf' && (
          <g>
            <rect x="52" y="106" width="136" height="196" rx="8" fill="#b45309" />
            <rect x="62" y="118" width="116" height="50" rx="4" className="fill-amber-100/90 dark:fill-slate-800" />
            <rect x="62" y="178" width="116" height="50" rx="4" className="fill-amber-100/90 dark:fill-slate-800" />
            <rect x="62" y="238" width="116" height="52" rx="4" className="fill-amber-100/90 dark:fill-slate-800" />
            {/* Books */}
            <rect x="70" y="130" width="14" height="38" rx="2" fill="#10b981" />
            <rect x="86" y="126" width="16" height="42" rx="2" fill="#6366f1" />
            <rect x="104" y="134" width="14" height="34" rx="2" fill="#f59e0b" />
            <rect x="122" y="128" width="18" height="40" rx="2" fill="#0ea5e9" />
            <rect x="74" y="190" width="18" height="38" rx="2" fill="#f43f5e" />
            <rect x="96" y="186" width="16" height="42" rx="2" fill="#14b8a6" />
            <rect x="116" y="194" width="22" height="34" rx="2" fill="#a855f7" />
          </g>
        )}

        {furnitureId === 'furn-round-rug' && (
          <g>
            <ellipse cx="360" cy="346" rx="154" ry="34" fill="#fbbf24" opacity="0.45" />
            <ellipse cx="360" cy="346" rx="122" ry="25" fill="#10b981" opacity="0.35" />
            <ellipse cx="360" cy="346" rx="86" ry="17" fill="#fef3c7" opacity="0.55" />
          </g>
        )}

        {furnitureId === 'furn-tea-table' && (
          <g>
            <rect x="92" y="294" width="136" height="16" rx="6" fill="#92400e" />
            <rect x="106" y="310" width="10" height="46" rx="3" fill="#78350f" />
            <rect x="204" y="310" width="10" height="46" rx="3" fill="#78350f" />
            {/* Steaming Tea Cup */}
            <rect x="142" y="272" width="28" height="22" rx="5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
            <path d="M170,278 Q179,278 179,284 Q179,290 170,290" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            <path d="M150,264 Q154,256 150,248" fill="none" stroke="#cbd5e1" strokeWidth="2" className="lc-steam" />
            <path d="M160,264 Q164,256 160,248" fill="none" stroke="#cbd5e1" strokeWidth="2" className="lc-steam" />
          </g>
        )}

        {furnitureId === 'furn-vinyl-player' && (
          <g>
            <rect x="64" y="220" width="128" height="90" rx="10" fill="#78350f" />
            <rect x="74" y="204" width="108" height="20" rx="6" fill="#334155" />
            <ellipse cx="118" cy="212" rx="30" ry="7" fill="#0f172a" />
            <ellipse cx="118" cy="212" rx="9" ry="2.5" fill="#f59e0b" />
            <line x1="158" y1="208" x2="132" y2="214" stroke="#cbd5e1" strokeWidth="2.5" />
            <circle cx="96" cy="264" r="18" fill="#451a03" />
            <circle cx="156" cy="264" r="18" fill="#451a03" />
          </g>
        )}

        {furnitureId === 'furn-cozy-cushion' && (
          <g>
            <ellipse cx="360" cy="340" rx="116" ry="28" fill="#059669" />
            <ellipse cx="360" cy="336" rx="102" ry="22" fill="#10b981" />
            <ellipse cx="360" cy="336" rx="76" ry="14" fill="#34d399" opacity="0.6" />
          </g>
        )}

        {/* SLOT 3: PLANT & LAMP (Right side of room) */}
        {plantLampId === 'pl-warm-desk-lamp' && (
          <g>
            <ellipse cx="584" cy="252" rx="90" ry="76" fill="url(#lc-lamp-glow)" />
            <rect x="578" y="198" width="8" height="114" rx="4" fill="#64748b" />
            <ellipse cx="582" cy="314" rx="28" ry="8" fill="#475569" />
            <polygon points="548,202 616,202 602,158 562,158" fill="#f59e0b" />
            <ellipse cx="582" cy="202" rx="34" ry="6" fill="#fde68a" />
          </g>
        )}

        {plantLampId === 'pl-pothos-pot' && (
          <g>
            <polygon points="548,320 616,320 606,272 558,272" fill="#ea580c" />
            <rect x="550" y="266" width="64" height="10" rx="4" fill="#c2410c" />
            <path d="M582,268 Q562,226 544,234" fill="none" stroke="#15803d" strokeWidth="4" />
            <path d="M582,268 Q586,216 606,218" fill="none" stroke="#16a34a" strokeWidth="4" />
            <path d="M582,268 Q614,242 628,266" fill="none" stroke="#15803d" strokeWidth="3.5" />
            <ellipse cx="546" cy="234" rx="18" ry="11" fill="#22c55e" />
            <ellipse cx="606" cy="218" rx="20" ry="12" fill="#4ade80" />
            <ellipse cx="626" cy="264" rx="16" ry="10" fill="#16a34a" />
            <ellipse cx="574" cy="236" rx="16" ry="10" fill="#16a34a" />
          </g>
        )}

        {plantLampId === 'pl-mini-cactus' && (
          <g>
            <polygon points="552,320 612,320 604,274 560,274" fill="#d97706" />
            <rect x="568" y="210" width="28" height="66" rx="14" fill="#16a34a" />
            <rect x="548" y="232" width="22" height="14" rx="7" fill="#15803d" />
            <rect x="548" y="220" width="12" height="24" rx="6" fill="#15803d" />
            <rect x="594" y="236" width="22" height="14" rx="7" fill="#15803d" />
            <rect x="604" y="224" width="12" height="24" rx="6" fill="#15803d" />
            <circle cx="582" cy="208" r="6" fill="#f43f5e" />
          </g>
        )}

        {plantLampId === 'pl-fairy-lantern' && (
          <g>
            <ellipse cx="584" cy="186" rx="76" ry="76" fill="url(#lc-lamp-glow)" />
            <line x1="584" y1="0" x2="584" y2="140" stroke="#94a3b8" strokeWidth="2.5" />
            <ellipse cx="584" cy="176" rx="34" ry="38" fill="#fbbf24" />
            <ellipse cx="584" cy="176" rx="20" ry="38" fill="none" stroke="#d97706" strokeWidth="1.5" />
            <rect x="568" y="136" width="32" height="8" rx="3" fill="#78350f" />
            <rect x="568" y="210" width="32" height="8" rx="3" fill="#78350f" />
          </g>
        )}

        {plantLampId === 'pl-bonsai-tree' && (
          <g>
            <rect x="540" y="294" width="88" height="26" rx="6" fill="#334155" />
            <path d="M582,294 Q572,262 590,242 Q598,228 576,216" fill="none" stroke="#78350f" strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="562" cy="214" rx="30" ry="16" fill="#10b981" />
            <ellipse cx="604" cy="228" rx="28" ry="15" fill="#059669" />
            <ellipse cx="582" cy="196" rx="24" ry="14" fill="#34d399" />
          </g>
        )}

        {/* CENTERPIECE: INTERACTIVE EVOLVING STUDY CAT */}
        <g
          onClick={handlePetCat}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handlePetCat();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={`Chạm vào ${stage.titleVi} để nghe lời cổ vũ`}
          className="cursor-pointer outline-none"
        >
          {/* Soft Floor Shadow */}
          <ellipse cx="360" cy="336" rx="68" ry="14" fill="#0f172a" opacity="0.14" />

          {/* Evolution Aura Ring for B2/C1/C2 */}
          {(stage.cefr === 'B2' || stage.cefr === 'C1' || stage.cefr === 'C2') && (
            <circle
              cx="360"
              cy="272"
              r="76"
              fill={stage.auraColor}
              opacity="0.13"
            />
          )}

          {/* Animated Tail */}
          <path
            d="M402,316 Q448,308 446,268 Q444,248 430,254"
            fill="none"
            stroke={stage.furPrimary}
            strokeWidth="15"
            strokeLinecap="round"
            className="lc-cat-tail"
          />

          {/* Cat Body */}
          <ellipse cx="360" cy="304" rx="52" ry="42" fill={stage.furPrimary} />
          <ellipse cx="360" cy="310" rx="32" ry="26" fill={stage.furSecondary} />

          {/* Cat Head */}
          <circle cx="360" cy="252" r="42" fill={stage.furPrimary} />

          {/* Ears */}
          <polygon points="325,232 320,192 350,214" fill={stage.furPrimary} />
          <polygon points="395,232 400,192 370,214" fill={stage.furPrimary} />
          <polygon points="328,224 326,202 344,216" fill="#fda4af" />
          <polygon points="392,224 394,202 376,216" fill="#fda4af" />

          {/* Cheeks */}
          <ellipse cx="332" cy="264" rx="7" ry="4" fill="#fda4af" opacity="0.7" />
          <ellipse cx="388" cy="264" rx="7" ry="4" fill="#fda4af" opacity="0.7" />

          {/* Blinking Eyes */}
          <g className="lc-cat-eyes">
            <circle cx="344" cy="252" r="5.5" fill="#0f172a" />
            <circle cx="376" cy="252" r="5.5" fill="#0f172a" />
            <circle cx="346" cy="250" r="1.8" fill="#ffffff" />
            <circle cx="378" cy="250" r="1.8" fill="#ffffff" />
          </g>

          {/* Nose & Happy Mouth */}
          <polygon points="356,260 364,260 360,265" fill="#f43f5e" />
          <path
            d="M352,268 Q356,273 360,267 Q364,273 368,268"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Whiskers */}
          <g stroke="#475569" strokeWidth="1.4" opacity="0.65">
            <line x1="316" y1="256" x2="332" y2="259" />
            <line x1="314" y1="264" x2="332" y2="264" />
            <line x1="388" y1="259" x2="404" y2="256" />
            <line x1="388" y1="264" x2="406" y2="264" />
          </g>

          {/* Paws */}
          <ellipse cx="336" cy="336" rx="14" ry="9" fill={stage.furSecondary} />
          <ellipse cx="384" cy="336" rx="14" ry="9" fill={stage.furSecondary} />

          {/* SLOT 4: CAT ACCESSORIES */}
          {accessoryId === 'acc-round-glasses' && (
            <g stroke="#1e293b" strokeWidth="2.8" fill="none">
              <circle cx="344" cy="252" r="11" fill="#ffffff" fillOpacity="0.22" />
              <circle cx="376" cy="252" r="11" fill="#ffffff" fillOpacity="0.22" />
              <line x1="355" y1="252" x2="365" y2="252" />
            </g>
          )}

          {accessoryId === 'acc-winter-scarf' && (
            <g>
              <rect x="324" y="284" width="72" height="14" rx="7" fill="#dc2626" />
              <rect x="372" y="290" width="15" height="28" rx="5" fill="#b91c1c" />
              <line x1="330" y1="291" x2="390" y2="291" stroke="#fef08a" strokeWidth="2" strokeDasharray="5 5" />
            </g>
          )}

          {accessoryId === 'acc-lofi-headphones' && (
            <g>
              <path
                d="M316,248 A44,44 0 0,1 404,248"
                fill="none"
                stroke="#0f172a"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <rect x="309" y="238" width="12" height="24" rx="6" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
              <rect x="399" y="238" width="12" height="24" rx="6" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
            </g>
          )}

          {accessoryId === 'acc-hot-tea-mug' && (
            <g>
              <rect x="404" y="314" width="26" height="24" rx="5" fill="#10b981" stroke="#065f46" strokeWidth="2" />
              <path d="M430,320 Q438,320 438,326 Q438,332 430,332" fill="none" stroke="#065f46" strokeWidth="2.5" />
              <path d="M412,306 Q416,298 412,292" fill="none" stroke="#94a3b8" strokeWidth="2" className="lc-steam" />
              <path d="M422,306 Q426,298 422,292" fill="none" stroke="#94a3b8" strokeWidth="2" className="lc-steam" />
            </g>
          )}

          {accessoryId === 'acc-grad-cap' && (
            <g>
              <polygon points="360,186 312,204 360,220 408,204" fill="#1e293b" />
              <rect x="336" y="210" width="48" height="12" rx="4" fill="#0f172a" />
              <line x1="402" y1="206" x2="402" y2="232" stroke="#facc15" strokeWidth="2.5" />
              <circle cx="402" cy="234" r="4" fill="#facc15" />
            </g>
          )}
        </g>
      </svg>

      {/* Interactive Speech Bubble when clicking the Cat */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
        {showBubble ? (
          <div className="flex-1 rounded-2xl border border-emerald-200/90 bg-white/95 px-3.5 py-2 text-xs dark:border-emerald-400/35 dark:bg-slate-900/90">
            <p className="font-bold text-slate-900 dark:text-slate-50">
              “{activeQuote.en}”
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              {activeQuote.vi}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Chạm vào <strong>{stage.titleVi}</strong> trong phòng để nghe tiếng meo dịu nhẹ và lời cổ vũ song ngữ!
          </p>
        )}
        <span className="rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
          {stage.cefr} · {stage.titleVi}
        </span>
      </div>
    </div>
  );
}

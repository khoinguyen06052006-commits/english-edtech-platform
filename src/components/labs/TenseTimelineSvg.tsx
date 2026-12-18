'use client';

import React from 'react';
import { TenseTimelineEntry } from '@/shared/constants/tense-timeline-data';

interface TenseTimelineSvgProps {
  entry: TenseTimelineEntry;
  accentTone?: 'emerald' | 'purple';
  hideTitle?: boolean;
}

function toX(pct: number): number {
  const clamped = Math.max(0, Math.min(100, pct));
  return 34 + (clamped / 100) * 392;
}

export function TenseTimelineSvg({
  entry,
  accentTone = 'emerald',
  hideTitle = false,
}: TenseTimelineSvgProps) {
  const nowX = toX(50);
  const startX = toX(entry.spanStart);
  const endX = toX(entry.spanEnd);
  const primaryStroke = accentTone === 'emerald' ? '#34d399' : '#c084fc';
  const primaryFill = accentTone === 'emerald' ? '#10b981' : '#a855f7';
  const softGlow = accentTone === 'emerald' ? '#6ee7b7' : '#e9d5ff';

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 text-white shadow-xl">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black tracking-wide text-white">
          {hideTitle ? '🔭 Trục thời gian bí ẩn — Đoán tên thì:' : `${entry.nameEn} · ${entry.nameVi}`}
        </span>
        {entry.milestoneLabel && (
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
              accentTone === 'emerald'
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-purple-400/50 bg-purple-500/20 text-purple-200'
            }`}
          >
            {entry.milestoneLabel}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 460 116"
        className="h-28 w-full sm:h-32"
        role="img"
        aria-label={hideTitle ? 'Biểu đồ trục thời gian câu hỏi' : `Trục thời gian ${entry.nameEn}`}
      >
        <defs>
          <linearGradient id={`spanGrad-${entry.id}-${accentTone}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={primaryStroke} stopOpacity="0.35" />
            <stop offset="50%" stopColor={primaryFill} stopOpacity="0.92" />
            <stop offset="100%" stopColor={softGlow} stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Era Labels */}
        <text x="34" y="18" fill="#94a3b8" fontSize="9.5" fontWeight="bold">
          ← PAST (Quá khứ)
        </text>
        <text x={nowX} y="16" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="900">
          NOW
        </text>
        <text x="426" y="18" textAnchor="end" fill="#94a3b8" fontSize="9.5" fontWeight="bold">
          FUTURE (Tương lai) →
        </text>

        {/* Main Horizontal Time Axis */}
        <line x1="24" y1="68" x2="436" y2="68" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="436,68 428,63 428,73" fill="#64748b" />

        {/* NOW Vertical Glowing Meridian */}
        <line
          x1={nowX}
          y1="22"
          x2={nowX}
          y2="104"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <circle cx={nowX} cy="68" r="4" fill="#38bdf8" />

        {/* Hypothetical Dashed Arc for Conditionals 2 / 3 / Mixed */}
        {entry.isHypothetical ? (
          <g>
            <path
              d={`M ${startX} 68 Q ${(startX + endX) / 2} 20 ${endX} 68`}
              fill="none"
              stroke="#c084fc"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
            <text
              x={(startX + endX) / 2}
              y="38"
              textAnchor="middle"
              fill="#e9d5ff"
              fontSize="9"
              fontWeight="bold"
            >
              Giả định (Hypothetical)
            </text>
          </g>
        ) : (
          /* Duration Span Bar */
          endX > startX && (
            <g>
              <rect
                x={startX}
                y="58"
                width={Math.max(8, endX - startX)}
                height="20"
                rx="10"
                fill={`url(#spanGrad-${entry.id}-${accentTone})`}
                stroke={primaryStroke}
                strokeWidth="1.5"
                strokeDasharray={entry.isOngoing ? '5 3' : undefined}
              />
              {entry.isOngoing && (
                <path
                  d={`M ${startX + 8} 68 Q ${(startX + endX) / 2} 54 ${endX - 8} 68`}
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                />
              )}
            </g>
          )
        )}

        {/* Event Points */}
        {entry.points.map((pt, idx) => {
          const px = toX(pt);
          return (
            <g key={idx}>
              <circle cx={px} cy="68" r="9.5" fill={primaryFill} opacity="0.28" />
              <circle cx={px} cy="68" r="5.5" fill={softGlow} stroke="#0f172a" strokeWidth="1.8" />
            </g>
          );
        })}

        {/* Interruption Slash / Lightning Bolt (Past Continuous interrupted by Past Simple) */}
        {typeof entry.interruptionPoint === 'number' && (
          <g>
            {(() => {
              const ix = toX(entry.interruptionPoint);
              return (
                <>
                  <line
                    x1={ix}
                    y1="30"
                    x2={ix}
                    y2="96"
                    stroke="#fb7185"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <circle cx={ix} cy="68" r="6.5" fill="#f43f5e" stroke="#fff" strokeWidth="2" />
                  <text
                    x={ix}
                    y="108"
                    textAnchor="middle"
                    fill="#fda4af"
                    fontSize="8.5"
                    fontWeight="bold"
                  >
                    ⚡ Bị cắt ngang!
                  </text>
                </>
              );
            })()}
          </g>
        )}
      </svg>
    </div>
  );
}

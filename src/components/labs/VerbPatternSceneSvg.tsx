'use client';

import React from 'react';
import type {
  VerbPatternMode,
  VerbPatternSide,
} from '@/shared/constants/verb-patterns-data';

interface VerbPatternSceneSvgProps {
  verb: string;
  mode: VerbPatternMode;
  side: VerbPatternSide;
}

export function VerbPatternSceneSvg({
  verb,
  mode,
  side,
}: VerbPatternSceneSvgProps) {
  const isToV = mode === 'toV';
  const accentStroke = isToV ? '#047857' : '#4F46E5';
  const accentDarkFill = isToV ? '#10B981' : '#818CF8';
  const nowX =
    side.nowPosition === 'left'
      ? 110
      : side.nowPosition === 'right'
        ? 410
        : 260;

  const isBackwardMemory = side.flowKind === 'memory';
  const isPassive = side.flowKind === 'passive';

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/75">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-extrabold text-slate-800 dark:text-slate-100">
          {side.formula}
        </span>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
            isToV
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
          }`}
        >
          {side.timelineLabelVi}
        </span>
      </div>

      <svg
        viewBox="0 0 520 175"
        className="w-full"
        role="img"
        aria-label={`Sơ đồ dòng thời gian cho ${verb} dạng ${side.formula}`}
      >
        <defs>
          <marker
            id={`vp-arrow-${mode}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={accentDarkFill} />
          </marker>
        </defs>

        {/* Horizontal Base Timeline */}
        <line
          x1="36"
          y1="138"
          x2="484"
          y2="138"
          className="stroke-slate-300 dark:stroke-slate-700"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <text
          x="36"
          y="160"
          className="fill-slate-500 text-[10px] font-bold dark:fill-slate-400"
        >
          QUÁ KHỨ
        </text>
        <text
          x="484"
          y="160"
          textAnchor="end"
          className="fill-slate-500 text-[10px] font-bold dark:fill-slate-400"
        >
          TƯƠNG LAI
        </text>

        {/* NOW Marker */}
        <circle cx={nowX} cy="138" r="6" fill={accentDarkFill} />
        <text
          x={nowX}
          y="160"
          textAnchor="middle"
          fill={accentStroke}
          className="text-[10px] font-extrabold dark:fill-emerald-300"
        >
          HIỆN TẠI (NOW)
        </text>

        {/* Step 1 Node (Left) */}
        <rect
          x="36"
          y="24"
          width="172"
          height="74"
          rx="16"
          className="fill-white stroke-slate-300 dark:fill-slate-800 dark:stroke-white/15"
          strokeWidth="1.8"
        />
        <text
          x="122"
          y="53"
          textAnchor="middle"
          className="fill-slate-900 text-[12px] font-extrabold dark:fill-slate-100"
        >
          {side.step1Title}
        </text>
        <text
          x="122"
          y="74"
          textAnchor="middle"
          className="fill-slate-500 text-[11px] font-semibold dark:fill-slate-400"
        >
          {side.step1Sub}
        </text>

        {/* Step 2 Node (Right) */}
        <rect
          x="312"
          y="24"
          width="172"
          height="74"
          rx="16"
          className={
            isToV
              ? 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-500/20 dark:stroke-emerald-400/60'
              : 'fill-indigo-50 stroke-indigo-400 dark:fill-indigo-500/20 dark:stroke-indigo-400/60'
          }
          strokeWidth="2"
        />
        <text
          x="398"
          y="53"
          textAnchor="middle"
          className="fill-slate-900 text-[12px] font-extrabold dark:fill-slate-50"
        >
          {side.step2Title}
        </text>
        <text
          x="398"
          y="74"
          textAnchor="middle"
          className={
            isToV
              ? 'fill-emerald-800 text-[11px] font-bold dark:fill-emerald-200'
              : 'fill-indigo-800 text-[11px] font-bold dark:fill-indigo-200'
          }
        >
          {side.step2Sub}
        </text>

        {/* Directional Curved Connector Arrow */}
        {isBackwardMemory ? (
          <>
            <path
              d="M 310 66 Q 260 105 214 66"
              fill="none"
              stroke={accentDarkFill}
              strokeWidth="3"
              strokeDasharray="6 4"
              markerEnd={`url(#vp-arrow-${mode})`}
            />
            <text
              x="260"
              y="46"
              textAnchor="middle"
              className="fill-indigo-700 text-[10px] font-extrabold dark:fill-indigo-300"
            >
              ↺ Hồi tưởng lại
            </text>
          </>
        ) : isPassive ? (
          <>
            <path
              d="M 310 61 L 214 61"
              fill="none"
              stroke={accentDarkFill}
              strokeWidth="3"
              markerEnd={`url(#vp-arrow-${mode})`}
            />
            <text
              x="260"
              y="46"
              textAnchor="middle"
              className="fill-indigo-700 text-[10px] font-extrabold dark:fill-indigo-300"
            >
              ← Tác động bị động
            </text>
          </>
        ) : (
          <>
            <path
              d="M 212 61 Q 260 32 306 61"
              fill="none"
              stroke={accentDarkFill}
              strokeWidth="3"
              markerEnd={`url(#vp-arrow-${mode})`}
            />
            <text
              x="260"
              y="88"
              textAnchor="middle"
              className={
                isToV
                  ? 'fill-emerald-700 text-[10px] font-extrabold dark:fill-emerald-300'
                  : 'fill-indigo-700 text-[10px] font-extrabold dark:fill-indigo-300'
              }
            >
              {side.flowKind === 'stop-habit'
                ? '✖ Chấm dứt / Tiếp diễn'
                : '→ Hướng tới hành động'}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

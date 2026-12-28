'use client';

import React from 'react';
import type { ConditionalUniverseItem } from '@/shared/constants/what-if-data';

interface WhatIfBranchSvgProps {
  item: ConditionalUniverseItem;
  isInverted: boolean;
}

export function WhatIfBranchSvg({ item, isInverted }: WhatIfBranchSvgProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/75">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-700 dark:text-slate-200">
          Sơ đồ Đa Vũ Trụ: Thực tế vs Nhánh &ldquo;Giá như&rdquo;
        </span>
        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          Điều kiện ({item.conditionTime}) → Kết quả ({item.resultTime})
        </span>
      </div>

      <svg
        viewBox="0 0 560 198"
        className="w-full"
        role="img"
        aria-label={`Sơ đồ đa vũ trụ cho ${item.titleVi}`}
      >
        <defs>
          <marker
            id="wi-arrow-real"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
          <marker
            id="wi-arrow-alt"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path
              d="M 0 1 L 10 5 L 0 9 z"
              fill={isInverted ? '#8B5CF6' : '#10B981'}
            />
          </marker>
        </defs>

        {/* Track 1 Label: Reality */}
        <text
          x="16"
          y="22"
          className="fill-slate-500 text-[10px] font-extrabold uppercase dark:fill-slate-400"
        >
          NHÁNH THỰC TẾ (REALITY)
        </text>

        {/* Reality Condition Box */}
        <rect
          x="16"
          y="30"
          width="218"
          height="52"
          rx="14"
          className="fill-white stroke-slate-300 dark:fill-slate-800 dark:stroke-white/15"
          strokeWidth="1.6"
        />
        <text
          x="125"
          y="52"
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400"
        >
          {item.conditionTime}
        </text>
        <text
          x="125"
          y="69"
          textAnchor="middle"
          className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100"
        >
          {item.realityConditionVi}
        </text>

        {/* Straight Arrow Reality -> Reality Result */}
        <line
          x1="238"
          y1="56"
          x2="318"
          y2="56"
          stroke="#64748B"
          strokeWidth="2.2"
          markerEnd="url(#wi-arrow-real)"
        />

        {/* Reality Result Box */}
        <rect
          x="326"
          y="30"
          width="218"
          height="52"
          rx="14"
          className="fill-white stroke-slate-300 dark:fill-slate-800 dark:stroke-white/15"
          strokeWidth="1.6"
        />
        <text
          x="435"
          y="52"
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[9px] font-bold dark:fill-slate-400"
        >
          {item.resultTime}
        </text>
        <text
          x="435"
          y="69"
          textAnchor="middle"
          className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100"
        >
          {item.realityResultVi}
        </text>

        {/* Divergence curve from Reality Condition down to What-If Condition */}
        <path
          d="M 125 84 C 125 104, 125 108, 125 124"
          fill="none"
          stroke={isInverted ? '#8B5CF6' : '#10B981'}
          strokeWidth="2.4"
          strokeDasharray="5 4"
          markerEnd="url(#wi-arrow-alt)"
        />

        {/* Track 2 Label: What-If Multiverse */}
        <text
          x="16"
          y="119"
          className={
            isInverted
              ? 'fill-violet-700 text-[10px] font-extrabold uppercase dark:fill-violet-300'
              : 'fill-emerald-700 text-[10px] font-extrabold uppercase dark:fill-emerald-300'
          }
        >
          NHÁNH &ldquo;GIÁ NHƯ&rdquo; ({isInverted ? 'ĐẢO NGỮ C1–C2' : 'WHAT-IF'})
        </text>

        {/* What-If Condition Box */}
        <rect
          x="16"
          y="128"
          width="218"
          height="54"
          rx="14"
          className={
            isInverted
              ? 'fill-violet-50 stroke-violet-400 dark:fill-violet-500/20 dark:stroke-violet-400/60'
              : 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-500/20 dark:stroke-emerald-400/60'
          }
          strokeWidth="2"
        />
        <text
          x="125"
          y="150"
          textAnchor="middle"
          className={
            isInverted
              ? 'fill-violet-700 font-mono text-[9px] font-extrabold dark:fill-violet-200'
              : 'fill-emerald-700 font-mono text-[9px] font-extrabold dark:fill-emerald-200'
          }
        >
          {isInverted && item.invertedLeadWord
            ? `${item.invertedLeadWord.toUpperCase()} ... (${item.conditionTime})`
            : `IF ... (${item.conditionTime})`}
        </text>
        <text
          x="125"
          y="168"
          textAnchor="middle"
          className="fill-slate-900 text-[11px] font-extrabold dark:fill-slate-50"
        >
          {item.whatIfConditionVi}
        </text>

        {/* Dashed Arrow What-If Condition -> What-If Result */}
        <line
          x1="238"
          y1="155"
          x2="318"
          y2="155"
          stroke={isInverted ? '#8B5CF6' : '#10B981'}
          strokeWidth="2.8"
          strokeDasharray="6 4"
          markerEnd="url(#wi-arrow-alt)"
        />

        {/* What-If Result Box */}
        <rect
          x="326"
          y="128"
          width="218"
          height="54"
          rx="14"
          className={
            isInverted
              ? 'fill-violet-50 stroke-violet-400 dark:fill-violet-500/20 dark:stroke-violet-400/60'
              : 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-500/20 dark:stroke-emerald-400/60'
          }
          strokeWidth="2"
        />
        <text
          x="435"
          y="150"
          textAnchor="middle"
          className={
            isInverted
              ? 'fill-violet-700 font-mono text-[9px] font-extrabold dark:fill-violet-200'
              : 'fill-emerald-700 font-mono text-[9px] font-extrabold dark:fill-emerald-200'
          }
        >
          KẾT QUẢ ({item.resultTime})
        </text>
        <text
          x="435"
          y="168"
          textAnchor="middle"
          className="fill-slate-900 text-[11px] font-extrabold dark:fill-slate-50"
        >
          {item.whatIfResultVi}
        </text>
      </svg>
    </div>
  );
}

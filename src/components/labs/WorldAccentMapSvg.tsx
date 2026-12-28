'use client';

import React from 'react';
import {
  ACCENT_REGIONS,
  AccentRegionCode,
} from '@/shared/constants/accent-atlas-data';

interface WorldAccentMapSvgProps {
  selectedCode: AccentRegionCode;
  onSelect: (code: AccentRegionCode) => void;
  nativeAvailability?: Partial<Record<AccentRegionCode, boolean>>;
}

const PIN_FILL: Record<AccentRegionCode, string> = {
  gb: '#6366f1',
  us: '#0ea5e9',
  au: '#f59e0b',
  ie: '#10b981',
  in: '#f43f5e',
  ca: '#0284c7',
};

export function WorldAccentMapSvg({
  selectedCode,
  onSelect,
  nativeAvailability = {},
}: WorldAccentMapSvgProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-sky-50/90 via-slate-50/80 to-emerald-50/60 p-2 sm:p-4 dark:border-white/10 dark:from-slate-950/90 dark:via-slate-900/90 dark:to-indigo-950/70">
      <svg
        viewBox="0 0 960 440"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Bản đồ 6 vùng giọng tiếng Anh lớn trên thế giới"
      >
        <defs>
          <pattern
            id="lc-atlas-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              className="stroke-slate-300/45 dark:stroke-white/[0.06]"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Subtle Latitude / Longitude Grid */}
        <rect width="960" height="440" fill="url(#lc-atlas-grid)" rx="16" />

        {/* Equator & Tropics guide lines */}
        <line
          x1="20"
          y1="245"
          x2="940"
          y2="245"
          strokeDasharray="4 6"
          className="stroke-sky-400/35 dark:stroke-sky-400/20"
          strokeWidth="1"
        />

        {/* Stylized Minimalist Continent Silhouettes */}
        <g className="fill-slate-200/95 stroke-slate-300/90 dark:fill-slate-800/85 dark:stroke-slate-700/80" strokeWidth="1.2" strokeLinejoin="round">
          {/* North America (Canada + USA + Mexico) */}
          <path d="M98,66 L146,50 L218,46 L284,60 L306,88 L272,114 L256,144 L234,178 L204,196 L186,216 L166,204 L144,174 L126,142 L112,110 L84,92 Z" />
          {/* Greenland */}
          <path d="M312,38 L368,32 L386,62 L356,88 L322,74 Z" />
          {/* South America */}
          <path d="M226,232 L268,236 L306,266 L296,314 L268,364 L244,402 L228,392 L224,338 L210,276 Z" />
          {/* Europe Mainland */}
          <path d="M466,80 L516,66 L568,78 L586,112 L566,146 L532,156 L494,154 L468,144 L456,126 Z" />
          {/* Great Britain & Ireland */}
          <path d="M454,108 L470,104 L476,128 L462,136 L454,124 Z" />
          <path d="M438,116 L450,114 L450,128 L438,128 Z" />
          {/* Africa */}
          <path d="M458,170 L526,166 L576,192 L592,238 L568,292 L542,348 L508,354 L488,302 L462,250 L444,206 Z" />
          {/* Asia + India + SE Asia */}
          <path d="M582,68 L684,56 L792,66 L844,102 L826,146 L786,184 L748,202 L724,234 L700,218 L680,238 L658,206 L632,174 L592,164 L574,124 Z" />
          {/* Japan / Maritime SE Asia */}
          <path d="M750,240 L790,248 L816,264 L782,268 L748,256 Z" />
          {/* Australia */}
          <path d="M752,292 L812,282 L856,304 L858,348 L820,368 L766,356 L746,326 Z" />
          {/* New Zealand */}
          <path d="M882,366 L900,356 L906,374 L886,386 Z" />
        </g>

        {/* Subtle Flight Arcs Connecting the 6 Regions */}
        <g
          fill="none"
          strokeDasharray="3 5"
          className="stroke-emerald-500/35 dark:stroke-emerald-400/25"
          strokeWidth="1.2"
        >
          <path d="M 208 102 Q 332 62 444 120" />
          <path d="M 202 158 Q 340 94 468 122" />
          <path d="M 468 122 Q 580 120 676 204" />
          <path d="M 676 204 Q 760 236 808 318" />
        </g>

        {/* Interactive Region Beacons */}
        {ACCENT_REGIONS.map((region) => {
          const isSelected = region.code === selectedCode;
          const color = PIN_FILL[region.code];
          const isNative = nativeAvailability[region.code];
          const labelOffsetY = region.code === 'ie' ? -18 : region.code === 'gb' ? -18 : 24;
          const labelOffsetX = region.code === 'ie' ? -24 : region.code === 'gb' ? 24 : 0;

          return (
            <g
              key={region.code}
              transform={`translate(${region.mapCoord.x}, ${region.mapCoord.y})`}
              onClick={() => onSelect(region.code)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(region.code);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Chọn giọng ${region.regionNameVi} (${region.langTag})`}
              aria-pressed={isSelected}
              className="cursor-pointer outline-none"
            >
              {/* Outer Pulse Halo */}
              <circle
                r={isSelected ? 22 : 13}
                fill={color}
                opacity={isSelected ? 0.24 : 0.14}
                className={isSelected ? 'animate-pulse motion-reduce:animate-none' : ''}
              />
              {isSelected && (
                <circle
                  r="14"
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  opacity="0.7"
                />
              )}

              {/* Core Beacon Dot */}
              <circle
                r={isSelected ? 8.5 : 6.5}
                fill={color}
                className="stroke-white dark:stroke-slate-950"
                strokeWidth="2.5"
              />

              {/* Small green indicator dot if exact native voice is installed */}
              {isNative && (
                <circle
                  cx="7"
                  cy="-7"
                  r="3.2"
                  fill="#10b981"
                  className="stroke-white dark:stroke-slate-950"
                  strokeWidth="1.2"
                />
              )}

              {/* Pill Label */}
              <g transform={`translate(${labelOffsetX}, ${labelOffsetY})`}>
                <rect
                  x="-36"
                  y="-11"
                  width="72"
                  height="20"
                  rx="10"
                  className={
                    isSelected
                      ? 'fill-slate-900 stroke-emerald-400 dark:fill-emerald-400 dark:stroke-emerald-200'
                      : 'fill-white/95 stroke-slate-300/90 dark:fill-slate-900/95 dark:stroke-white/15'
                  }
                  strokeWidth="1.2"
                />
                <text
                  textAnchor="middle"
                  y="3"
                  className={
                    isSelected
                      ? 'fill-white text-[10px] font-bold dark:fill-slate-950'
                      : 'fill-slate-800 text-[10px] font-semibold dark:fill-slate-100'
                  }
                >
                  {region.regionNameVi}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Map Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-600 dark:text-slate-400">
        <span>Chạm trực tiếp vào 1 trong 6 điểm sáng trên bản đồ để đổi vùng giọng.</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Chấm xanh nhỏ = Thiết bị có sẵn giọng bản xứ vùng đó
        </span>
      </div>
    </div>
  );
}

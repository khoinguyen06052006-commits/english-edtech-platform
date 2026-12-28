'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { Task1ChartSpec } from '@/shared/constants/essay-studio-prompts';

interface EssayTask1ChartSvgProps {
  chart: Task1ChartSpec;
  titleEn: string;
}

export function EssayTask1ChartSvg({ chart, titleEn }: EssayTask1ChartSvgProps) {
  if (chart.kind === 'process' && chart.stages) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-900/70">
        <p className="mb-3 text-xs font-bold text-slate-700 dark:text-slate-200">
          Sơ đồ quy trình: {titleEn}
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {chart.stages.map((stage, idx) => (
            <div
              key={stage.step}
              className="relative flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-emerald-400/25 dark:bg-slate-800/80"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-700 font-mono text-xs font-extrabold text-white dark:bg-emerald-500 dark:text-emerald-950">
                  {stage.step}
                </span>
                {idx < chart.stages!.length - 1 ? (
                  <ArrowRight
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={1.75}
                  />
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Loop → 1
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                {stage.title}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chart.kind === 'pie' && chart.slices) {
    const radius = 64;
    const cx = 86;
    const cy = 86;
    const circumference = 2 * Math.PI * radius;
    let cumulativePct = 0;

    return (
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-900/70">
        <p className="mb-3 text-xs font-bold text-slate-700 dark:text-slate-200">
          Biểu đồ cơ cấu (%): {titleEn}
        </p>
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <svg
            viewBox="0 0 172 172"
            className="h-44 w-44 shrink-0"
            role="img"
            aria-label={titleEn}
          >
            <g transform={`rotate(-90 ${cx} ${cy})`}>
              {chart.slices.map((slice) => {
                const dash = (slice.percent / 100) * circumference;
                const offset = -(cumulativePct / 100) * circumference;
                cumulativePct += slice.percent;
                return (
                  <circle
                    key={slice.label}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth="26"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={offset}
                  />
                );
              })}
            </g>
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              className="fill-slate-900 font-mono text-[16px] font-extrabold dark:fill-slate-100"
            >
              100%
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              className="fill-slate-500 text-[9px] font-semibold dark:fill-slate-400"
            >
              Total Usage
            </text>
          </svg>

          <div className="grid flex-1 gap-2 sm:grid-cols-1">
            {chart.slices.map((slice) => (
              <div
                key={slice.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/75"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  {slice.label}
                </span>
                <span className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {slice.percent}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Line or Bar SVG Chart
  const labels = chart.labels ?? [];
  const series = chart.series ?? [];
  const yMax = chart.yMax ?? 100;
  const W = 520;
  const H = 220;
  const padL = 40;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-900/70">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
          {titleEn} ({chart.unit})
        </p>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          {series.map((s) => (
            <span
              key={s.name}
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.name}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-52 w-full"
        role="img"
        aria-label={titleEn}
      >
        {/* Horizontal grid lines + Y labels */}
        {yTicks.map((val) => {
          const y = padT + innerH - (val / yMax) * innerH;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-700/80"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px] dark:fill-slate-400"
              >
                {val}
              </text>
            </g>
          );
        })}

        {chart.kind === 'line' &&
          series.map((s) => {
            const pts = s.values.map((v, idx) => {
              const x =
                padL +
                (labels.length > 1
                  ? (idx / (labels.length - 1)) * innerW
                  : innerW / 2);
              const y = padT + innerH - (v / yMax) * innerH;
              return { x, y, v };
            });
            const pathD = pts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
              .join(' ');
            return (
              <g key={s.name}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {pts.map((p, idx) => (
                  <g key={idx}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="4"
                      fill={s.color}
                      className="stroke-white dark:stroke-slate-900"
                      strokeWidth="1.5"
                    />
                    <text
                      x={p.x}
                      y={p.y - 8}
                      textAnchor="middle"
                      className="fill-slate-700 font-mono text-[9px] font-bold dark:fill-slate-200"
                    >
                      {p.v}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}

        {chart.kind === 'bar' &&
          labels.map((label, groupIdx) => {
            const groupW = innerW / Math.max(1, labels.length);
            const barAreaW = groupW * 0.72;
            const barW = barAreaW / Math.max(1, series.length);
            const groupStartX = padL + groupIdx * groupW + (groupW - barAreaW) / 2;

            return (
              <g key={label}>
                {series.map((s, sIdx) => {
                  const val = s.values[groupIdx] ?? 0;
                  const h = (val / yMax) * innerH;
                  const x = groupStartX + sIdx * barW + 2;
                  const y = padT + innerH - h;
                  return (
                    <g key={s.name}>
                      <rect
                        x={x}
                        y={y}
                        width={Math.max(8, barW - 4)}
                        height={Math.max(2, h)}
                        rx="4"
                        fill={s.color}
                      />
                      <text
                        x={x + Math.max(8, barW - 4) / 2}
                        y={y - 5}
                        textAnchor="middle"
                        className="fill-slate-700 font-mono text-[9px] font-bold dark:fill-slate-200"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

        {/* X Axis labels */}
        {labels.map((label, idx) => {
          const x =
            chart.kind === 'line'
              ? padL +
                (labels.length > 1
                  ? (idx / (labels.length - 1)) * innerW
                  : innerW / 2)
              : padL + ((idx + 0.5) * innerW) / Math.max(1, labels.length);
          return (
            <text
              key={label}
              x={x}
              y={H - 10}
              textAnchor="middle"
              className="fill-slate-600 font-mono text-[10px] font-bold dark:fill-slate-300"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

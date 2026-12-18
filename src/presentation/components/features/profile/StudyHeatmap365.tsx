'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, Flame } from 'lucide-react';
import { DailyStudyLog } from '@/core/entities/profile.entity';

export interface StudyHeatmap365Props {
  logs: DailyStudyLog[];
  todayDateStr: string;
}

interface HeatmapCell {
  dateStr: string;
  labelVi: string;
  cardsReviewed: number;
  quizzesCompleted: number;
  score: number;
  level: 0 | 1 | 2 | 3 | 4;
  isPadding: boolean;
}

const AURORA_LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 border-slate-200/70 dark:bg-slate-800/70 dark:border-white/5',
  1: 'bg-teal-200 border-teal-300/70 dark:bg-teal-900/75 dark:border-teal-700/60',
  2: 'bg-emerald-400 border-emerald-500/60 dark:bg-emerald-600/85 dark:border-emerald-500/60',
  3: 'bg-cyan-500 border-cyan-600/60 dark:bg-cyan-400/85 dark:border-cyan-300/60',
  4: 'bg-indigo-600 border-indigo-700/60 dark:bg-violet-400 dark:border-violet-300/70',
};

function resolveAuroraLevel(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score <= 0) return 0;
  if (score < 10) return 1;
  if (score < 25) return 2;
  if (score < 50) return 3;
  return 4;
}

function formatDateVi(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function StudyHeatmap365({
  logs,
  todayDateStr,
}: StudyHeatmap365Props) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const { weeks, monthLabels, activeDaysCount, totalCardsYear } = useMemo(() => {
    const byDate = new Map(logs.map((l) => [l.studyDate, l]));
    const [y, m, d] = todayDateStr.split('-').map(Number);
    const endUtc = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));

    const startUtc = new Date(endUtc);
    startUtc.setUTCDate(startUtc.getUTCDate() - 364);

    // Pad start back to Sunday (0) so weeks align vertically Sun -> Sat
    const padStartDays = startUtc.getUTCDay();
    const gridStartUtc = new Date(startUtc);
    gridStartUtc.setUTCDate(gridStartUtc.getUTCDate() - padStartDays);

    const cells: HeatmapCell[] = [];
    let activeDays = 0;
    let totalCards = 0;

    const cursor = new Date(gridStartUtc);
    while (cursor <= endUtc) {
      const dateStr = cursor.toISOString().slice(0, 10);
      const isPadding = cursor < startUtc;
      const log = !isPadding ? byDate.get(dateStr) : undefined;
      const cardsReviewed = log?.cardsReviewed ?? 0;
      const quizzesCompleted = log?.quizzesCompleted ?? 0;
      const score = cardsReviewed + quizzesCompleted * 5;

      if (!isPadding && score > 0) {
        activeDays += 1;
        totalCards += cardsReviewed;
      }

      cells.push({
        dateStr,
        labelVi: formatDateVi(dateStr),
        cardsReviewed,
        quizzesCompleted,
        score,
        level: isPadding ? 0 : resolveAuroraLevel(score),
        isPadding,
      });

      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    // Group into columns of 7 days (52-53 weeks)
    const columns: HeatmapCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      columns.push(cells.slice(i, i + 7));
    }

    const labels: Array<{ weekIdx: number; label: string }> = [];
    let lastMonth = -1;
    columns.forEach((week, weekIdx) => {
      const firstReal = week.find((c) => !c.isPadding);
      if (!firstReal) return;
      const monthNum = Number.parseInt(firstReal.dateStr.slice(5, 7), 10);
      if (monthNum !== lastMonth) {
        labels.push({ weekIdx, label: `T${monthNum}` });
        lastMonth = monthNum;
      }
    });

    return {
      weeks: columns,
      monthLabels: labels,
      activeDaysCount: activeDays,
      totalCardsYear: totalCards,
    };
  }, [logs, todayDateStr]);

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-extrabold text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200">
            <CalendarDays className="h-3.5 w-3.5" />
            Bản đồ nhiệt 365 ngày · Aurora Heatmap
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Nhịp độ học tập suốt 52 tuần gần nhất
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            {activeDaysCount} ngày học trong năm
          </span>
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
            {totalCardsYear.toLocaleString('vi-VN')} thẻ đã ôn
          </span>
        </div>
      </div>

      {/* Interactive Tooltip Banner (Mouse Hover or Mobile Tap) */}
      <div className="mt-3 flex min-h-[36px] items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2 text-xs dark:border-white/10 dark:bg-slate-800/70">
        {hoveredCell && !hoveredCell.isPadding ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
            <strong className="text-indigo-700 dark:text-cyan-300">
              Ngày {hoveredCell.labelVi}:
            </strong>
            <span>
              <strong>{hoveredCell.cardsReviewed}</strong> thẻ ôn tập
            </span>
            <span>·</span>
            <span>
              <strong>{hoveredCell.quizzesCompleted}</strong> bài test/luyện tập
            </span>
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Di chuột hoặc chạm vào từng ô ngày để xem chi tiết số thẻ ôn &amp; bài hoàn thành.
          </span>
        )}
      </div>

      {/* Scrollable 53-Week Grid */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="inline-block min-w-max">
          {/* Month labels */}
          <div className="relative mb-1.5 ml-7 h-4 text-[10px] font-bold text-slate-400 dark:text-slate-500">
            {monthLabels.map((m) => (
              <span
                key={`${m.weekIdx}-${m.label}`}
                style={{ left: `${m.weekIdx * 15}px` }}
                className="absolute top-0 whitespace-nowrap"
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex gap-1.5">
            {/* Weekday axis labels */}
            <div className="flex flex-col justify-between py-0.5 text-[10px] font-bold text-slate-400 dark:text-slate-500">
              <span>CN</span>
              <span>T3</span>
              <span>T5</span>
              <span>T7</span>
            </div>

            {/* 52-53 Week Columns */}
            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell) => {
                    if (cell.isPadding) {
                      return (
                        <div
                          key={cell.dateStr}
                          className="h-3 w-3 rounded-[3px] opacity-0"
                          aria-hidden="true"
                        />
                      );
                    }
                    const isSelected = hoveredCell?.dateStr === cell.dateStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        onClick={() => setHoveredCell(cell)}
                        title={`${cell.labelVi}: ${cell.cardsReviewed} thẻ · ${cell.quizzesCompleted} bài`}
                        aria-label={`Ngày ${cell.labelVi}: ${cell.cardsReviewed} thẻ ôn và ${cell.quizzesCompleted} bài hoàn thành`}
                        className={`h-3 w-3 rounded-[3px] border transition-transform hover:scale-125 focus:scale-125 focus:outline-none ${
                          AURORA_LEVEL_CLASSES[cell.level]
                        } ${
                          isSelected
                            ? 'ring-2 ring-indigo-500 dark:ring-cyan-300'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5-Level Aurora Intensity Legend */}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span>Ít</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span
            key={lvl}
            className={`inline-block h-3 w-3 rounded-[3px] border ${AURORA_LEVEL_CLASSES[lvl]}`}
          />
        ))}
        <span>Rực rỡ</span>
      </div>
    </section>
  );
}

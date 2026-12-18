'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { WeaknessDiagnosticReport } from '@/domain/diagnostics/weakness-analyzer';

export interface WeaknessDiagnosticsPanelProps {
  report: WeaknessDiagnosticReport;
  compact?: boolean;
}

export function WeaknessDiagnosticsPanel({
  report,
  compact = false,
}: WeaknessDiagnosticsPanelProps) {
  if (report.topWeaknesses.length === 0) {
    return (
      <section className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
            <Activity className="h-3 w-3" />
            Chẩn đoán Lỗ hổng Cá nhân
          </span>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Chưa phát hiện lỗ hổng nổi bật nào!
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Khi bạn học Flashcard SM-2 hoặc làm Bài Test, hệ thống sẽ tự động phân
            tích loại từ, cấp độ CEFR hoặc chủ điểm ngữ pháp bạn hay nhầm nhất để
            gợi ý bài luyện bù chuẩn xác.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-white/10">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Phong độ ổn định
          </span>
          <Link
            href="/placement-test"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            Kiểm tra trình độ ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  const bars = compact
    ? report.topWeaknesses.slice(0, 3)
    : report.topWeaknesses;

  return (
    <section className="flex flex-col justify-between rounded-3xl border border-rose-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
            <Activity className="h-3 w-3" />
            Chẩn đoán Lỗ hổng Cá nhân
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {report.totalMistakeSignals} tín hiệu lỗi sai
          </span>
        </div>

        {report.primaryRecommendation && (
          <div className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3 text-xs dark:border-rose-500/30 dark:bg-rose-950/30">
            <p className="flex items-center gap-1.5 font-extrabold text-rose-800 dark:text-rose-200">
              <Sparkles className="h-3.5 w-3.5" />
              {report.primaryRecommendation.title}
            </p>
            <p className="mt-0.5 text-slate-600 dark:text-slate-300">
              {report.primaryRecommendation.description}
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          {bars.map((item) => {
            const barGradient =
              item.dimension === 'pos'
                ? 'from-rose-500 to-orange-400'
                : item.dimension === 'level'
                ? 'from-amber-500 to-yellow-400'
                : 'from-violet-500 to-indigo-400';

            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-bold text-slate-800 dark:text-slate-100">
                    {item.label}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-black text-rose-600 dark:text-rose-300">
                      {item.count} lỗi
                    </span>
                    {!compact && (
                      <Link
                        href={item.ctaHref}
                        className="text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-300"
                      >
                        {item.ctaLabel}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
                    style={{ width: `${item.sharePercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {report.primaryRecommendation && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-white/10">
          <Link
            href="/review-mistakes"
            className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            Xem chi tiết lỗi sai
          </Link>
          <Link
            href={report.primaryRecommendation.ctaHref}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-rose-700"
          >
            Luyện bù ngay →
          </Link>
        </div>
      )}
    </section>
  );
}

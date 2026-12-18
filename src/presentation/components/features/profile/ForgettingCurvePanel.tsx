'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Brain, Info, Sliders, Sparkles } from 'lucide-react';
import {
  computeForgettingCurveReport,
  FsrsMemoryInput,
  loadLocalFsrsShadowMap,
  loadSrsPreferences,
  saveSrsPreferences,
  SchedulerMode,
  SRS_PREFS_EVENT,
} from '@/domain/srs/fsrs-engine';

interface ForgettingCurvePanelProps {
  studiedCards: FsrsMemoryInput[];
  isAuroraDark?: boolean;
}

export function ForgettingCurvePanel({
  studiedCards,
  isAuroraDark = false,
}: ForgettingCurvePanelProps) {
  const [schedulerMode, setSchedulerMode] = useState<SchedulerMode>('sm2');
  const [retentionPct, setRetentionPct] = useState(90);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prefs = loadSrsPreferences();
    setSchedulerMode(prefs.schedulerMode);
    setRetentionPct(Math.round(prefs.requestRetention * 100));

    const sync = () => {
      const next = loadSrsPreferences();
      setSchedulerMode(next.schedulerMode);
      setRetentionPct(Math.round(next.requestRetention * 100));
    };
    window.addEventListener(SRS_PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SRS_PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Merge server studied cards with any local FSRS shadow records
  const mergedCards = useMemo<FsrsMemoryInput[]>(() => {
    if (!mounted) return studiedCards;
    const localShadow = loadLocalFsrsShadowMap();
    const shadowValues = Object.values(localShadow);
    if (studiedCards.length > 0) return studiedCards;
    return shadowValues.map((rec) => ({
      repetitions: rec.reps,
      easeFactor: 2.5,
      intervalDays: rec.scheduledDays,
      totalReviews: Math.max(1, rec.reps),
      lapseCount: rec.lapses,
      status: rec.scheduledDays >= 21 ? 'mastered' : 'review',
      nextReviewAt: rec.nextReviewIso,
      lastReviewedAt: rec.lastReviewIso,
      fsrsStability: rec.stability,
      fsrsDifficulty: rec.difficulty,
      fsrsElapsedDays: rec.elapsedDays,
      fsrsScheduledDays: rec.scheduledDays,
      fsrsLapses: rec.lapses,
      fsrsState: rec.state,
      fsrsLastReview: rec.lastReviewIso,
    }));
  }, [mounted, studiedCards]);

  const report = useMemo(
    () => computeForgettingCurveReport(mergedCards, retentionPct / 100),
    [mergedCards, retentionPct]
  );

  const handleModeChange = (nextMode: SchedulerMode) => {
    setSchedulerMode(nextMode);
    saveSrsPreferences({
      schedulerMode: nextMode,
      requestRetention: retentionPct / 100,
    });
  };

  const handleRetentionChange = (nextPct: number) => {
    setRetentionPct(nextPct);
    saveSrsPreferences({
      schedulerMode,
      requestRetention: nextPct / 100,
    });
  };

  return (
    <section className="space-y-5 rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      {/* Top Row: Scheduler Switch SM-2 <-> FSRS */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Brain className="h-3.5 w-3.5" />
              Lõi Trí Nhớ SRS &amp; Đường Cong Quên Lãng (FSRS)
            </span>
            {report.trackedCardsCount > 0 && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Độ bền TB: {report.averageStabilityDays} ngày ·{' '}
                {report.trackedCardsCount} từ
              </span>
            )}
          </div>
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
            Thuật toán Ôn tập &amp; Dự báo Xác suất Ghi nhớ
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chuyển đổi linh hoạt giữa SM-2 cổ điển và FSRS thế hệ mới (tự ước lượng độ bền trí nhớ từ lịch sử SM-2 cũ mà không mất tiến độ).
          </p>
        </div>

        {/* SM-2 <-> FSRS Switch */}
        <div className="inline-flex shrink-0 rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => handleModeChange('sm2')}
            className={`rounded-xl px-3.5 py-2 transition ${
              schedulerMode === 'sm2'
                ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            SM-2 Cổ điển
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('fsrs')}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 transition ${
              schedulerMode === 'fsrs'
                ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            FSRS (Thích ứng)
          </button>
        </div>
      </div>

      {/* Request Retention Slider (80% - 96%, default 90%) */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/75">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="fsrs-retention-slider"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100"
          >
            <Sliders className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
            Mục tiêu ghi nhớ (Request Retention):
          </label>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-black ${
              retentionPct > 95
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
            }`}
          >
            {retentionPct}%
          </span>
        </div>

        <input
          id="fsrs-retention-slider"
          type="range"
          min={80}
          max={96}
          step={1}
          value={retentionPct}
          onChange={(e) => handleRetentionChange(Number(e.target.value))}
          className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-500 dark:bg-slate-700"
        />

        <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-slate-400">
          <span>80% (Nhẹ nhàng)</span>
          <span>90% (Khuyên dùng)</span>
          <span>96% (Cường độ cao)</span>
        </div>

        <p
          className={`mt-2 flex items-start gap-1.5 text-[11px] ${
            retentionPct > 95
              ? 'font-bold text-rose-700 dark:text-rose-300'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {retentionPct > 95
              ? 'Cảnh báo: Đặt mục tiêu trên 95% sẽ khiến số lượng thẻ cần ôn mỗi ngày tăng rất nhanh!'
              : 'Mặc định 90% giúp tối ưu giữa tỷ lệ thuộc bài cao và khối lượng ôn tập vừa phải (đặt trên 95% sẽ làm số thẻ ôn lặp tăng rất nhanh).'}
          </span>
        </p>
      </div>

      {/* 3-Day Memory Collapse Warning */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/80 p-4 dark:border-amber-400/35 dark:bg-amber-500/15">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
        <div className="space-y-0.5 text-xs">
          <p className="font-extrabold text-amber-950 dark:text-amber-100">
            Cảnh báo sụp trí nhớ (Dự báo 3 ngày tới)
          </p>
          <p className="leading-relaxed text-amber-900/90 dark:text-amber-200">
            {report.trackedCardsCount > 0 ? (
              <>
                Nếu nghỉ 3 ngày, ước tính khoảng{' '}
                <strong className="font-mono text-sm">
                  {report.cardsDroppingBelow80In3Days} từ
                </strong>{' '}
                sẽ tụt xuống dưới <strong>80%</strong> xác suất nhớ.
              </>
            ) : (
              <>
                Biểu đồ bên dưới mô phỏng đường cong quên lãng cho 1 thẻ mới học — hãy ôn ít nhất 5 thẻ Flashcard để hệ thống đo đường cong cá nhân thật của bạn!
              </>
            )}
          </p>
        </div>
      </div>

      {/* Recharts Forgetting Curve Area Chart (1 / 3 / 7 / 14 / 30 days) */}
      <div className="h-60 w-full rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-white/10 dark:bg-slate-800/60">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={report.points}
              margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="fsrsRetentionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isAuroraDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}
              />
              <XAxis
                dataKey="label"
                tick={{
                  fontSize: 11,
                  fill: isAuroraDark ? '#cbd5e1' : '#475569',
                }}
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{
                  fontSize: 11,
                  fill: isAuroraDark ? '#cbd5e1' : '#475569',
                }}
              />
              <Tooltip
                formatter={(value) => [`${value}%`, 'Xác suất nhớ TB']}
                contentStyle={{
                  borderRadius: 14,
                  border: isAuroraDark
                    ? '1px solid rgba(255,255,255,0.14)'
                    : '1px solid #e2e8f0',
                  backgroundColor: isAuroraDark
                    ? 'rgba(15, 23, 42, 0.95)'
                    : '#ffffff',
                  color: isAuroraDark ? '#f8fafc' : '#0f172a',
                  fontSize: 12,
                }}
              />
              <ReferenceLine
                y={80}
                stroke="#f59e0b"
                strokeDasharray="5 5"
                label={{
                  value: 'Ngưỡng 80%',
                  position: 'insideTopRight',
                  fill: '#f59e0b',
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="retentionPercent"
                stroke="#10b981"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#fsrsRetentionFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Đang tải biểu đồ đường cong quên lãng...
          </div>
        )}
      </div>
    </section>
  );
}

'use client';

import React, { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  Headphones,
  LogOut,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGlobalStudyDock } from '@/presentation/components/providers/GlobalStudyDockProvider';

export interface FocusSessionBarProps {
  /** Short title of the active learning/reading/quiz session. */
  title: string;
  /** Optional subtitle displayed below title on larger screens. */
  subtitle?: string;
  /** Navigation href for the left Back button (used if onBack is omitted). */
  backHref?: string;
  /** Custom click handler for the left Back button. */
  onBack?: () => void;
  /** Label for the back button (default: "Quay lại"). */
  backLabel?: string;
  /** Optional explicit exit handler for the right Exit button (defaults to backHref / onBack). */
  onExit?: () => void;
  /** Current item/step count (e.g., 4 of 20). */
  current?: number;
  /** Total items/steps. */
  total?: number;
  /** Explicit progress 0..100 (computed from current/total if omitted). */
  progressPercent?: number;
  /** Optional custom counter label next to the slim progress bar (e.g., "4 / 20 thẻ"). */
  counterLabel?: string;
  /** Optional formatted countdown timer string (rendered with tabular-nums). */
  timerText?: string;
  /** Highlight timer in urgent red state when low on time. */
  timerUrgent?: boolean;
  /** Optional compact extra controls rendered before the sound/exit buttons. */
  rightSlot?: ReactNode;
}

export function FocusSessionBar({
  title,
  subtitle,
  backHref,
  onBack,
  backLabel = 'Quay lại',
  onExit,
  current,
  total,
  progressPercent,
  counterLabel,
  timerText,
  timerUrgent = false,
  rightSlot,
}: FocusSessionBarProps) {
  const {
    isAudioActive,
    isMuted,
    isDockActive,
    openDock,
    toggleMute,
  } = useGlobalStudyDock();

  const resolvedProgress =
    typeof progressPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressPercent)))
      : total && total > 0 && typeof current === 'number'
        ? Math.max(0, Math.min(100, Math.round((current / total) * 100)))
        : 0;

  const resolvedCounter =
    counterLabel ??
    (typeof current === 'number' && typeof total === 'number' && total > 0
      ? `${current} / ${total}`
      : `${resolvedProgress}%`);

  const handleSoundButton = () => {
    if (isAudioActive) {
      toggleMute();
    } else {
      openDock();
    }
  };

  return (
    <div
      data-no-print="true"
      className="lc-focus-session-bar rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-sm sm:px-4 dark:border-white/10 dark:bg-slate-900/80"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Back Action + Session Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{backLabel}</span>
            </button>
          ) : backHref ? (
            <Link
              href={backHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          ) : null}

          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-slate-50">
              {title}
            </p>
            {subtitle && (
              <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Center: Slim Progress Bar (h-1.5) + tabular-nums Counter */}
        <div className="order-3 flex w-full items-center gap-2.5 md:order-2 md:max-w-xs md:flex-1 lg:max-w-sm">
          <div
            role="progressbar"
            aria-valuenow={resolvedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-400"
              style={{ width: `${resolvedProgress}%` }}
            />
          </div>
          <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300">
            {resolvedCounter}
          </span>
        </div>

        {/* Right: Timer + Extra Controls + Quick Audio/Mini-Dock Toggle + Exit */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 md:order-3">
          {timerText && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-xs font-extrabold tabular-nums ${
                timerUrgent
                  ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200'
                  : 'border-slate-200/80 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{timerText}</span>
            </span>
          )}

          {rightSlot}

          <button
            type="button"
            onClick={handleSoundButton}
            title={
              isAudioActive
                ? isMuted
                  ? 'Bật lại âm thanh nền'
                  : 'Tắt tiếng âm thanh nền'
                : 'Mở Study Mini-Dock (Âm thanh & Pomodoro)'
            }
            aria-label="Điều khiển âm thanh và Mini-Dock"
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-[0.98] ${
              isAudioActive && !isMuted
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                : isDockActive
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/45 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {isAudioActive ? (
              isMuted ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.75} />
              )
            ) : (
              <Headphones className="h-4 w-4" strokeWidth={1.75} />
            )}
            {isDockActive && (
              <span
                className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
            )}
          </button>

          {onExit ? (
            <button
              type="button"
              onClick={onExit}
              title="Thoát phiên học"
              aria-label="Thoát phiên học"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-400/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Thoát</span>
            </button>
          ) : backHref && onBack ? (
            <Link
              href={backHref}
              title="Thoát phiên học"
              aria-label="Thoát phiên học"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-400/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Thoát</span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

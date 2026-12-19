'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ActiveTimeboxSession,
  advanceTimeboxStep,
  clearActiveTimeboxSession,
  finishTimeboxEarly,
  loadActiveTimeboxSession,
  saveActiveTimeboxSession,
  TIMEBOX_SESSION_EVENT,
} from '@/domain/study/timebox-builder';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TimeboxSessionRail() {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<ActiveTimeboxSession | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [minimized, setMinimized] = useState(false);

  const syncFromStorage = useCallback(() => {
    const active = loadActiveTimeboxSession();
    setSession(active);
    if (active) {
      const elapsedSec = Math.floor((Date.now() - active.startedAtMs) / 1000);
      setRemainingSec(Math.max(0, active.durationMinutes * 60 - elapsedSec));
    }
  }, []);

  useEffect(() => {
    syncFromStorage();
    const onUpdate = () => syncFromStorage();
    window.addEventListener(TIMEBOX_SESSION_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener(TIMEBOX_SESSION_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, [syncFromStorage, pathname]);

  // 1-second countdown ticker while session is active and not finished
  useEffect(() => {
    if (!session || session.finished) return;
    const tick = () => {
      const elapsedSec = Math.floor((Date.now() - session.startedAtMs) / 1000);
      setRemainingSec(Math.max(0, session.durationMinutes * 60 - elapsedSec));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  // Hide rail on auth pages or when finished / empty
  if (
    !session ||
    session.finished ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return null;
  }

  const currentStep = session.steps[session.currentIndex];
  if (!currentStep) return null;

  const isLastStep = session.currentIndex >= session.steps.length - 1;

  const handleStepAction = (markAs: 'completed' | 'skipped') => {
    const { nextSession, nextHref } = advanceTimeboxStep(session, markAs);
    saveActiveTimeboxSession(nextSession);
    setSession(nextSession);
    router.push(nextHref);
  };

  const handleFinishEarly = () => {
    const ended = finishTimeboxEarly(session);
    saveActiveTimeboxSession(ended);
    setSession(ended);
    router.push('/timebox?completed=1');
  };

  const handleCancelCompletely = () => {
    clearActiveTimeboxSession();
    setSession(null);
  };

  if (minimized) {
    return (
      <div
        data-no-print="true"
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-3 z-40 sm:left-4 lg:bottom-4"
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-slate-900/90 px-4 py-2 text-xs font-extrabold tabular-nums text-emerald-200 shadow-2xl backdrop-blur-xl transition hover:scale-105"
        >
          <Clock className="h-3.5 w-3.5 text-amber-300" />
          <span>
            Timebox {session.currentIndex + 1}/{session.steps.length} ·{' '}
            {formatCountdown(remainingSec)}
          </span>
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-no-print="true"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex justify-center sm:inset-x-6"
    >
      <div className="pointer-events-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-slate-900/92 px-4 py-3 text-slate-100 shadow-2xl backdrop-blur-xl">
        {/* Left: Active Step & Progress Dots */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex flex-col items-center rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-amber-200">
            <span className="text-[9px] font-bold uppercase">Còn lại</span>
            <span className="font-mono text-sm font-black leading-none tabular-nums">
              {formatCountdown(remainingSec)}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                <Sparkles className="h-3 w-3" />
                Timebox {session.durationMinutes}p · Chặng{' '}
                {session.currentIndex + 1}/{session.steps.length}
              </span>
              <div className="flex items-center gap-1">
                {session.stepStatuses.map((st, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-4 rounded-full ${
                      st === 'completed'
                        ? 'bg-emerald-400'
                        : st === 'skipped'
                          ? 'bg-amber-400/70'
                          : idx === session.currentIndex
                            ? 'bg-sky-400'
                            : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-0.5 truncate text-xs font-extrabold text-white sm:text-sm">
              {currentStep.emoji} {currentStep.title}{' '}
              <span className="font-normal text-slate-400">
                ({currentStep.minutes} phút)
              </span>
            </p>
          </div>
        </div>

        {/* Right: Step Coordinator Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {pathname !== currentStep.href.split('?')[0] && (
            <button
              type="button"
              onClick={() => router.push(currentStep.href)}
              className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-sky-200 hover:bg-sky-500/30"
            >
              Mở chặng này
            </button>
          )}

          <button
            type="button"
            onClick={() => handleStepAction('completed')}
            className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-emerald-600"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isLastStep ? 'Hoàn thành phiên!' : 'Xong chặng này → Tiếp theo'}
          </button>

          {!isLastStep && (
            <button
              type="button"
              onClick={() => handleStepAction('skipped')}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Bỏ qua
            </button>
          )}

          <button
            type="button"
            onClick={handleFinishEarly}
            title="Kết thúc sớm & lưu tiến độ"
            className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <Flag className="h-3.5 w-3.5" />
            Kết thúc
          </button>

          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Thu gọn thanh Timebox"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <ChevronDown className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleCancelCompletely}
            aria-label="Hủy phiên Timebox"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

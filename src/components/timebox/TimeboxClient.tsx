'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  ActiveTimeboxSession,
  buildTimeboxPlan,
  clearActiveTimeboxSession,
  createActiveTimeboxSession,
  loadActiveTimeboxSession,
  saveActiveTimeboxSession,
  TIMEBOX_DURATION_META,
  TIMEBOX_MOOD_META,
  TIMEBOX_SESSION_EVENT,
  TimeboxDuration,
  TimeboxLearnerContext,
  TimeboxMood,
} from '@/domain/study/timebox-builder';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { StudyCatCompanion } from '@/presentation/components/features/companion/StudyCatCompanion';
import { loadLocalOnboardingPrefs } from '@/shared/constants/onboarding';

interface TimeboxClientProps {
  userId: string;
  userDisplayName: string;
  serverContext: TimeboxLearnerContext;
  totalLearnedWords: number;
  reviewedToday: number;
  dailyWordGoal: number;
  initialDefaultMinutes?: TimeboxDuration;
}

const VALID_CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export function TimeboxClient({
  userId,
  userDisplayName,
  serverContext,
  totalLearnedWords,
  reviewedToday,
  dailyWordGoal,
  initialDefaultMinutes = 12,
}: TimeboxClientProps) {
  const router = useRouter();
  const [duration, setDuration] = useState<TimeboxDuration>(initialDefaultMinutes);
  const [mood, setMood] = useState<TimeboxMood>('focused');
  const [estimatedCefr, setEstimatedCefr] = useState<
    TimeboxLearnerContext['estimatedCefr']
  >(serverContext.estimatedCefr);
  const [activeSession, setActiveSession] = useState<ActiveTimeboxSession | null>(
    null
  );
  const [streakSyncedMsg, setStreakSyncedMsg] = useState<string | null>(null);

  // Read placement test CEFR from localStorage + optional ?minutes=5|12|25 + active sessionStorage
  useEffect(() => {
    try {
      const rawPlacement = window.localStorage.getItem(
        `linguacore_placement_result_${userId}`
      );
      if (rawPlacement) {
        const parsed = JSON.parse(rawPlacement) as {
          estimatedCefr?: string;
          cefrLevel?: string;
        };
        const lvl = (parsed.estimatedCefr ?? parsed.cefrLevel ?? '').toUpperCase();
        if (VALID_CEFR.has(lvl)) {
          setEstimatedCefr(lvl as TimeboxLearnerContext['estimatedCefr']);
        }
      }

      const params = new URLSearchParams(window.location.search);
      const minParam = Number(params.get('minutes'));
      if (minParam === 5 || minParam === 12 || minParam === 25) {
        setDuration(minParam);
      } else {
        const onboarding = loadLocalOnboardingPrefs(userId);
        if (
          onboarding?.daily_minutes === 5 ||
          onboarding?.daily_minutes === 12 ||
          onboarding?.daily_minutes === 25
        ) {
          setDuration(onboarding.daily_minutes);
        }
      }
      const moodParam = params.get('mood');
      if (
        moodParam === 'gentle' ||
        moodParam === 'focused' ||
        moodParam === 'reflex'
      ) {
        setMood(moodParam);
      }
    } catch {
      // Ignore storage/URL parsing errors
    }

    const refreshSession = () => {
      setActiveSession(loadActiveTimeboxSession());
    };
    refreshSession();
    window.addEventListener(TIMEBOX_SESSION_EVENT, refreshSession);
    return () => {
      window.removeEventListener(TIMEBOX_SESSION_EVENT, refreshSession);
    };
  }, [userId]);

  // Auto-sync finished Timebox session into daily_study_logs to lock in Streak!
  useEffect(() => {
    if (!activeSession || !activeSession.finished || activeSession.syncedToStreak) {
      return;
    }

    const completedCount = activeSession.stepStatuses.filter(
      (s) => s === 'completed'
    ).length;
    const totalSteps = activeSession.steps.length;
    const accuracy = Math.max(
      60,
      Math.round((Math.max(1, completedCount) / Math.max(1, totalSteps)) * 100)
    );
    const creditCards = Math.max(
      3,
      Math.round(activeSession.durationMinutes * 0.8)
    );

    const updated: ActiveTimeboxSession = {
      ...activeSession,
      syncedToStreak: true,
    };
    saveActiveTimeboxSession(updated);
    setActiveSession(updated);

    void recordTargetRangeSessionAction({
      correctCount: creditCards,
      totalCount: creditCards,
      accuracyPercent: accuracy,
      totalScore: activeSession.durationMinutes * 40,
    }).then((res) => {
      if (res.ok) {
        const streakCount = res.streakStats?.currentStreak;
        setStreakSyncedMsg(
          typeof streakCount === 'number'
            ? `🔥 Đã đồng bộ vào nhật ký học hằng ngày · Chuỗi Streak hiện tại: ${streakCount} ngày!`
            : '🔥 Đã đồng bộ vào nhật ký học hằng ngày để giữ chuỗi Streak!'
        );
      }
    });
  }, [activeSession]);

  const effectiveContext: TimeboxLearnerContext = useMemo(
    () => ({
      ...serverContext,
      estimatedCefr,
    }),
    [serverContext, estimatedCefr]
  );

  const plan = useMemo(
    () => buildTimeboxPlan(duration, mood, effectiveContext),
    [duration, mood, effectiveContext]
  );

  const handleStartTimebox = () => {
    const newSession = createActiveTimeboxSession(plan);
    saveActiveTimeboxSession(newSession);
    setActiveSession(newSession);
    setStreakSyncedMsg(null);
    const firstHref = newSession.steps[0]?.href ?? '/flashcards';
    router.push(firstHref);
  };

  const handleResetForNewPlan = () => {
    clearActiveTimeboxSession();
    setActiveSession(null);
    setStreakSyncedMsg(null);
    router.replace('/timebox');
  };

  const completedStepsCount = activeSession
    ? activeSession.stepStatuses.filter((s) => s === 'completed').length
    : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Timer className="h-3.5 w-3.5" />
                Timebox Study Engine · Học Đúng Số Phút Rảnh
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                CEFR {estimatedCefr} · {serverContext.dueCardsCount} thẻ đến hạn ·{' '}
                {serverContext.mistakesCount} lỗi cần vá
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              ⏱️ Phiên Học Theo Quỹ Thời Gian của {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Chọn đúng số phút bạn đang rảnh (<strong>5p / 12p / 25p</strong>) và tâm trạng hôm nay — hệ thống tự lắp playlist cá nhân hóa từ lịch FSRS, lỗi sai &amp; bài đọc chưa hoàn thành kèm thanh <strong>Session Rail</strong> dẫn đường xuyên suốt.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
          >
            ← Về Tổng quan
          </Link>
        </div>
      </section>

      {/* CELEBRATION VIEW WHEN TIMEBOX SESSION COMPLETES */}
      {activeSession && activeSession.finished && (
        <section className="grid gap-5 rounded-3xl border border-emerald-300/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:grid-cols-12 dark:border-emerald-400/40 dark:bg-slate-900/75">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              {activeSession.finishedEarly
                ? 'Đã hoàn tất phiên học sớm!'
                : '🎉 Chúc mừng hoàn thành trọn vẹn phiên Timebox!'}
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Bạn đã hoàn thành {completedStepsCount}/{activeSession.steps.length} chặng ({activeSession.durationMinutes} phút)
            </h2>

            <div className="space-y-2">
              {activeSession.steps.map((st, idx) => {
                const status = activeSession.stepStatuses[idx];
                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {st.emoji} {st.title} ({st.minutes}p)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : status === 'skipped'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {status === 'completed'
                        ? '✓ Hoàn thành'
                        : status === 'skipped'
                          ? 'Đã bỏ qua'
                          : 'Dừng sớm'}
                    </span>
                  </div>
                );
              })}
            </div>

            {streakSyncedMsg && (
              <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-100">
                <Flame className="h-4 w-4 shrink-0 text-amber-500" />
                <span>{streakSyncedMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleResetForNewPlan}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tạo phiên Timebox mới
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Về trang Tổng quan
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <StudyCatCompanion
              totalWords={totalLearnedWords}
              reviewedToday={Math.max(dailyWordGoal, reviewedToday + 5)}
              dailyWordGoal={Math.max(1, dailyWordGoal)}
              forceVisible
              compact
            />
          </div>
        </section>
      )}

      {/* IN-PROGRESS SESSION RESUME BANNER */}
      {activeSession && !activeSession.finished && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-300 bg-sky-50/90 p-4 text-xs dark:border-sky-400/50 dark:bg-sky-500/15">
          <div>
            <p className="font-extrabold text-sky-900 dark:text-sky-100">
              ⏱️ Bạn đang có phiên Timebox {activeSession.durationMinutes} phút (Chặng{' '}
              {activeSession.currentIndex + 1}/{activeSession.steps.length})
            </p>
            <p className="mt-0.5 text-sky-700 dark:text-sky-200">
              Chặng hiện tại:{' '}
              <strong>
                {activeSession.steps[activeSession.currentIndex]?.title}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push(
                  activeSession.steps[activeSession.currentIndex]?.href ??
                    '/flashcards'
                )
              }
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2 font-extrabold text-white hover:bg-sky-700"
            >
              Tiếp tục chặng đang học
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetForNewPlan}
              className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 font-bold text-slate-700 dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-200"
            >
              Đổi lịch mới
            </button>
          </div>
        </section>
      )}

      {/* TIMEBOX CONFIGURATOR + LIVE PLAYLIST PREVIEW */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Duration + Mood Picker */}
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-5 dark:border-white/10 dark:bg-slate-900/55">
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              1. Quỹ thời gian hôm nay
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([5, 12, 25] as TimeboxDuration[]).map((mins) => {
                const m = TIMEBOX_DURATION_META[mins];
                const active = duration === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400/30 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-white'
                        : 'border-slate-200/80 bg-slate-50/75 text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-xl">{m.emoji}</span>
                    <span className="mt-1 text-base font-black">{mins}p</span>
                    <span className="text-[10px] opacity-75">
                      {mins === 5
                        ? 'Chớp nhoáng'
                        : mins === 12
                          ? 'Tiêu chuẩn'
                          : 'Học sâu'}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {TIMEBOX_DURATION_META[duration].taglineVi}
            </p>
          </div>

          <div className="space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              2. Tâm trạng &amp; phong cách học
            </p>
            <div className="space-y-2">
              {(['gentle', 'focused', 'reflex'] as TimeboxMood[]).map((md) => {
                const info = TIMEBOX_MOOD_META[md];
                const active = mood === md;
                return (
                  <button
                    key={md}
                    type="button"
                    onClick={() => setMood(md)}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-950 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-white'
                        : 'border-slate-200/80 bg-slate-50/75 text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-xl">{info.emoji}</span>
                    <div>
                      <p className="text-xs font-extrabold">{info.labelVi}</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        {info.descriptionVi}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartTimebox}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-600"
          >
            <Play className="h-4 w-4 fill-current" />
            Bắt đầu phiên {duration} phút ngay!
          </button>
        </section>

        {/* Right: Minute-by-Minute Personalized Playlist Preview */}
        <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/55">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {plan.labelVi}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng thời lượng chính xác: <strong>{plan.totalMinutes} phút</strong> ·{' '}
                {plan.steps.length} chặng cá nhân hóa
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Clock className="h-3.5 w-3.5" />
              {TIMEBOX_MOOD_META[mood].emoji} {TIMEBOX_MOOD_META[mood].labelVi}
            </span>
          </div>

          <div className="space-y-3">
            {plan.steps.map((step) => (
              <div
                key={step.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-800/75"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl border border-emerald-300/70 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                    <span className="text-sm font-black leading-none">
                      {step.minutes}p
                    </span>
                    <span className="text-[9px] font-bold">Chặng {step.order}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {step.emoji} {step.title}
                      </span>
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {step.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {step.subtitle}
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="mr-1 inline h-3 w-3" />
                      {step.reasonVi}
                    </p>
                  </div>
                </div>

                <Link
                  href={step.href}
                  className="inline-flex shrink-0 items-center gap-1 self-end rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-400 hover:text-emerald-700 sm:self-center dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-emerald-400/50"
                >
                  Xem thử
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

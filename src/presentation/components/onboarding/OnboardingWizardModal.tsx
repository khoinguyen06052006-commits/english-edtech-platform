'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Clock,
  Compass,
  GraduationCap,
  Loader2,
  MessageCircle,
  Moon,
  Palette,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { syncOnboardingProfileAction } from '@/presentation/actions/profile.actions';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { BACKGROUND_ASSETS } from '@/shared/constants/background-assets';
import {
  BACKGROUND_WORLDS,
  BackgroundWorldId,
} from '@/shared/constants/background-worlds';
import {
  getDailyCardsForMinutes,
  getOnboardingGoalMeta,
  ONBOARDING_FEATURED_WORLDS,
  ONBOARDING_GOAL_OPTIONS,
  ONBOARDING_TIME_OPTIONS,
  OnboardingDailyMinutes,
  OnboardingGoalId,
  OnboardingPreferences,
  saveLocalOnboardingPrefs,
} from '@/shared/constants/onboarding';

const GOAL_ICONS: Record<OnboardingGoalId, LucideIcon> = {
  foundation_a1_a2: BookOpen,
  communication: MessageCircle,
  ielts: GraduationCap,
  work_toeic: Briefcase,
};

interface OnboardingWizardModalProps {
  open: boolean;
  userId: string;
  initialPrefs?: OnboardingPreferences | null;
  onClose: () => void;
  onCompleted?: (prefs: OnboardingPreferences) => void;
}

export function OnboardingWizardModal({
  open,
  userId,
  initialPrefs = null,
  onClose,
  onCompleted,
}: OnboardingWizardModalProps) {
  const { world, setWorld } = useBackgroundStudio();
  const { isAuroraDark, setSurfaceMode } = useExperiencePreferences();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedGoal, setSelectedGoal] = useState<OnboardingGoalId>(
    initialPrefs?.learning_goal ?? 'communication'
  );
  const [selectedMinutes, setSelectedMinutes] =
    useState<OnboardingDailyMinutes>(initialPrefs?.daily_minutes ?? 12);
  const [selectedWorld, setSelectedWorld] = useState<BackgroundWorldId>(
    initialPrefs?.preferred_world ??
      (ONBOARDING_FEATURED_WORLDS.includes(world) ? world : 'aurora-ribbons')
  );
  const [failedThumbs, setFailedThumbs] = useState<Record<string, true>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Sync defaults cleanly each time modal is opened
  useEffect(() => {
    if (!open) return;
    setStep(1);
    if (initialPrefs?.learning_goal) {
      setSelectedGoal(initialPrefs.learning_goal);
    }
    if (initialPrefs?.daily_minutes) {
      setSelectedMinutes(initialPrefs.daily_minutes);
    }
    if (
      initialPrefs?.preferred_world &&
      ONBOARDING_FEATURED_WORLDS.includes(initialPrefs.preferred_world)
    ) {
      setSelectedWorld(initialPrefs.preferred_world);
    } else if (ONBOARDING_FEATURED_WORLDS.includes(world)) {
      setSelectedWorld(world);
    }
  }, [open, initialPrefs, world]);

  // Escape key closes/skips cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        void handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isSaving]);

  if (!open) return null;

  const persistOnboarding = async (prefs: OnboardingPreferences) => {
    setIsSaving(true);
    // 1. Always persist locally immediately so UI responds instantaneously
    saveLocalOnboardingPrefs(userId, prefs);

    // 2. Persist into Supabase user_metadata (safe, zero schema migrations required)
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.updateUser({
        data: {
          onboarding_completed: true,
          learning_goal: prefs.learning_goal,
          daily_minutes: prefs.daily_minutes,
          preferred_cefr: prefs.preferred_cefr,
        },
      });
    } catch {
      // Non-blocking fallback — localStorage already saved
    }

    // 3. Sync existing profiles columns (`target_goal`, `daily_word_goal`) so Dashboard & Profile stay aligned
    try {
      const goalMeta = getOnboardingGoalMeta(prefs.learning_goal);
      await syncOnboardingProfileAction({
        targetGoal: goalMeta.profileTargetGoal,
        dailyWordGoal: prefs.daily_word_goal,
      });
    } catch {
      // Non-blocking fallback
    }

    setIsSaving(false);
    onCompleted?.(prefs);
    onClose();
  };

  const handleSkip = async () => {
    if (isSaving) return;
    const goalMeta = getOnboardingGoalMeta(selectedGoal);
    const prefs: OnboardingPreferences = {
      onboarding_completed: true,
      learning_goal: initialPrefs?.learning_goal ?? selectedGoal,
      daily_minutes: initialPrefs?.daily_minutes ?? selectedMinutes,
      daily_word_goal: getDailyCardsForMinutes(
        initialPrefs?.daily_minutes ?? selectedMinutes
      ),
      preferred_cefr:
        initialPrefs?.preferred_cefr ?? goalMeta.recommendedCefr,
      preferred_world: world,
      preferred_surface: isAuroraDark ? 'aurora' : 'light',
      updated_at: new Date().toISOString(),
    };
    saveLocalOnboardingPrefs(userId, prefs);

    // Mark completed in user_metadata silently so wizard doesn't re-appear on next login
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.auth.updateUser({
        data: {
          onboarding_completed: true,
        },
      });
    } catch {
      // Ignore
    }

    onCompleted?.(prefs);
    onClose();
  };

  const handleFinish = async () => {
    const goalMeta = getOnboardingGoalMeta(selectedGoal);
    const prefs: OnboardingPreferences = {
      onboarding_completed: true,
      learning_goal: selectedGoal,
      daily_minutes: selectedMinutes,
      daily_word_goal: getDailyCardsForMinutes(selectedMinutes),
      preferred_cefr: goalMeta.recommendedCefr,
      preferred_world: selectedWorld,
      preferred_surface: isAuroraDark ? 'aurora' : 'light',
      updated_at: new Date().toISOString(),
    };
    await persistOnboarding(prefs);
  };

  const handleSelectWorld = (worldId: BackgroundWorldId) => {
    setSelectedWorld(worldId);
    setWorld(worldId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thiết lập lộ trình học tập cá nhân"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl dark:border-white/15 dark:bg-slate-900">
        {/* Top Bar: Step Indicator + Compact Skip Button */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Compass className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                Cá nhân hóa lộ trình LinguaCore
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Bước {step} / 3 · Chỉ mất 20 giây
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSkip()}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
          >
            <span>Bỏ qua</span>
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {/* 3-Step Progress Strip */}
        <div className="grid grid-cols-3 gap-1.5 px-5 pt-3 sm:px-7">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                s <= step
                  ? 'bg-emerald-600 dark:bg-emerald-400'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                  Mục tiêu chính của bạn là gì?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Chúng tôi sẽ gợi ý cấp độ CEFR phù hợp trên Dashboard và ưu
                  tiên các phòng luyện tập đúng nhu cầu của bạn.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {ONBOARDING_GOAL_OPTIONS.map((goal) => {
                  const Icon = GOAL_ICONS[goal.id];
                  const active = selectedGoal === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setSelectedGoal(goal.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/40 dark:border-emerald-400/70 dark:bg-emerald-500/15'
                          : 'border-slate-200/90 bg-slate-50/60 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                              active
                                ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                                : 'bg-white text-slate-700 shadow-sm dark:bg-slate-900/80 dark:text-slate-200'
                            }`}
                          >
                            <Icon className="h-4 w-4" strokeWidth={1.75} />
                          </span>
                          <span className="rounded-full border border-slate-200/80 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200">
                            Gợi ý {goal.recommendedCefr}
                          </span>
                        </div>

                        <div>
                          <p className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-50">
                            {goal.title}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            {goal.subtitle}
                          </p>
                        </div>

                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {goal.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                  Mỗi ngày bạn có thể dành bao nhiêu phút?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Mức bạn chọn sẽ tự đồng bộ với vòng mục tiêu ngày trên
                  Dashboard và đồng hồ phiên học nhanh Timebox.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {ONBOARDING_TIME_OPTIONS.map((opt) => {
                  const active = selectedMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setSelectedMinutes(opt.minutes)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/40 dark:border-emerald-400/70 dark:bg-emerald-500/15'
                          : 'border-slate-200/90 bg-slate-50/60 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                              active
                                ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                                : 'bg-white text-slate-700 shadow-sm dark:bg-slate-900/80 dark:text-slate-200'
                            }`}
                          >
                            <Clock className="h-4 w-4" strokeWidth={1.75} />
                          </span>
                          {opt.minutes === 12 && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                              Khuyên dùng
                            </span>
                          )}
                        </div>

                        <p className="font-mono text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                          {opt.minutes}{' '}
                          <span className="font-sans text-xs font-semibold text-slate-500 dark:text-slate-400">
                            phút/ngày
                          </span>
                        </p>

                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          {opt.label} — {opt.cardsPerDay} thẻ/ngày
                        </p>

                        <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                    Chọn không gian học yêu thích
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Bấm chọn để xem hiệu ứng nền thay đổi trực tiếp ngay phía
                    sau — bạn luôn có thể đổi lại bất cứ lúc nào.
                  </p>
                </div>

                {/* Live Light / Dark Switcher */}
                <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setSurfaceMode('light')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      !isAuroraDark
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Sáng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurfaceMode('aurora')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      isAuroraDark
                        ? 'bg-emerald-500 text-emerald-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Tối</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {ONBOARDING_FEATURED_WORLDS.map((worldId) => {
                  const meta = BACKGROUND_WORLDS[worldId];
                  const assetPair = BACKGROUND_ASSETS[worldId];
                  const variant = isAuroraDark
                    ? assetPair?.dark
                    : assetPair?.light;
                  const thumbSrc = variant?.thumb ?? null;
                  const thumbOk =
                    Boolean(thumbSrc) && !failedThumbs[thumbSrc ?? ''];
                  const active = selectedWorld === worldId;

                  return (
                    <button
                      key={worldId}
                      type="button"
                      onClick={() => handleSelectWorld(worldId)}
                      className={`group overflow-hidden rounded-2xl border p-2.5 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/40 dark:border-emerald-400/70 dark:bg-emerald-500/15'
                          : 'border-slate-200/90 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                      }`}
                    >
                      <div
                        className="relative mb-2 h-24 w-full overflow-hidden rounded-xl border border-black/5 dark:border-white/10"
                        style={{
                          background: isAuroraDark
                            ? meta.previewDarkGradient
                            : meta.previewLightGradient,
                        }}
                      >
                        {thumbOk && thumbSrc && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbSrc}
                            alt={meta.nameVi}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setFailedThumbs((prev) => ({
                                ...prev,
                                [thumbSrc]: true,
                              }))
                            }
                            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
                        <span className="pointer-events-none absolute bottom-2 left-2.5 right-8 truncate text-xs font-bold text-white drop-shadow-sm">
                          {meta.nameVi}
                        </span>
                        {active && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-1 px-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {meta.shortDescVi}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                <Palette
                  className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                  strokeWidth={1.75}
                />
                <span>
                  Mẹo: Bạn có thể đổi thêm 2 thế giới khác hoặc tải ảnh nền riêng
                  trong nút <strong>Background Studio</strong> trên thanh công cụ.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7 dark:border-white/10 dark:bg-slate-900/95">
          {step > 1 ? (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Quay lại</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Có thể thay đổi lại trong mục Hồ sơ
            </span>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <span>Tiếp theo</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleFinish()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>
                {isSaving ? 'Đang lưu lộ trình...' : 'Hoàn tất & Vào học ngay'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { computeNextStreak } from '@/core/services/streak-calculator.service';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import {
  requireActionUser,
  UNAUTHORIZED_MESSAGE,
} from '@/infrastructure/supabase/require-auth';

const UpdateProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập tên hiển thị.').max(100),
  targetGoal: z.enum(['IELTS', 'TOEIC', 'Giao tiếp']),
  dailyWordGoal: z.coerce.number().int().min(1).max(500),
  timezone: z.string().trim().min(1).max(80).optional(),
});

export interface RecordStudyActivityResult {
  studyDate: string;
  currentStreak: number;
  longestStreak: number;
  cardsReviewedToday: number;
  quizzesCompletedToday: number;
  avgScoreToday: number;
  streakFreezeUsed?: boolean;
  freezeNotice?: string | null;
}

/**
 * Records study activity in the user's local timezone, calculates streak changes,
 * and accumulates counts + weighted quiz avg_score into daily_study_logs.
 */
export async function recordStudyActivity(
  userId: string,
  cardsCount: number,
  quizScore?: number | null,
  explicitTimezone?: string
): Promise<RecordStudyActivityResult | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser || authUser.id !== userId) {
    throw new Error(UNAUTHORIZED_MESSAGE);
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('current_streak, longest_streak, last_study_date, timezone')
    .eq('id', userId)
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  const effectiveTimezone =
    explicitTimezone ?? profile.timezone ?? 'Asia/Ho_Chi_Minh';

  let availableFreezeTickets = 0;
  try {
    const { data: questRow } = await supabase
      .from('user_quest_state')
      .select('streak_freeze_tickets')
      .eq('user_id', userId)
      .maybeSingle();
    if (questRow && typeof questRow.streak_freeze_tickets === 'number') {
      availableFreezeTickets = Math.max(0, questRow.streak_freeze_tickets);
    }
  } catch {
    availableFreezeTickets = 0;
  }

  const streakResult = computeNextStreak({
    lastStudyDate: profile.last_study_date,
    currentStreak: profile.current_streak,
    longestStreak: profile.longest_streak,
    streakFreezeTickets: availableFreezeTickets,
    timeZone: effectiveTimezone,
  });

  const { data: existingLog } = await supabase
    .from('daily_study_logs')
    .select('id, cards_reviewed, quizzes_completed, avg_score')
    .eq('user_id', userId)
    .eq('study_date', streakResult.studyDate)
    .maybeSingle();

  const safeCardsDelta = Math.max(0, Math.round(cardsCount));
  const prevCards = existingLog?.cards_reviewed ?? 0;
  const prevQuizzes = existingLog?.quizzes_completed ?? 0;
  const prevAvgScore = Number(existingLog?.avg_score ?? 0);

  const nextCardsReviewed = prevCards + safeCardsDelta;
  let nextQuizzesCompleted = prevQuizzes;
  let nextAvgScore = prevAvgScore;

  if (typeof quizScore === 'number' && Number.isFinite(quizScore)) {
    const clampedScore = Math.max(0, Math.min(100, quizScore));
    nextQuizzesCompleted = prevQuizzes + 1;
    nextAvgScore = Number(
      (
        (prevAvgScore * prevQuizzes + clampedScore) /
        nextQuizzesCompleted
      ).toFixed(2)
    );
  }

  const { error: logUpsertError } = await supabase
    .from('daily_study_logs')
    .upsert(
      {
        user_id: userId,
        study_date: streakResult.studyDate,
        cards_reviewed: nextCardsReviewed,
        quizzes_completed: nextQuizzesCompleted,
        avg_score: nextAvgScore,
      },
      { onConflict: 'user_id,study_date' }
    );

  if (logUpsertError) {
    throw new Error(logUpsertError.message);
  }

  const { error: profileUpdateError } = await supabase
    .from('profiles')
    .update({
      current_streak: streakResult.currentStreak,
      longest_streak: streakResult.longestStreak,
      last_study_date: streakResult.studyDate,
    })
    .eq('id', userId);

  if (profileUpdateError) {
    throw new Error(profileUpdateError.message);
  }

  if (streakResult.freezeUsed && availableFreezeTickets > 0) {
    try {
      await supabase
        .from('user_quest_state')
        .update({
          streak_freeze_tickets: Math.max(0, availableFreezeTickets - 1),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);
    } catch {
      // Non-blocking freeze decrement
    }
  }

  revalidatePath('/profile');
  revalidatePath('/dashboard');
  revalidatePath('/');

  return {
    studyDate: streakResult.studyDate,
    currentStreak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
    cardsReviewedToday: nextCardsReviewed,
    quizzesCompletedToday: nextQuizzesCompleted,
    avgScoreToday: nextAvgScore,
    streakFreezeUsed: streakResult.freezeUsed,
    freezeNotice: streakResult.freezeNotice,
  };
}

export async function updateProfileSettingsAction(input: {
  fullName: string;
  targetGoal: 'IELTS' | 'TOEIC' | 'Giao tiếp';
  dailyWordGoal: number;
  timezone?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }
  const { user, supabase } = auth;

  const parsed = UpdateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Thông tin cập nhật không hợp lệ.',
    };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      target_goal: parsed.data.targetGoal,
      daily_word_goal: parsed.data.dailyWordGoal,
      ...(parsed.data.timezone ? { timezone: parsed.data.timezone } : {}),
    })
    .eq('id', user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/profile');
  revalidatePath('/dashboard');
  revalidatePath('/');

  return { ok: true };
}

export async function syncOnboardingProfileAction(input: {
  targetGoal: 'IELTS' | 'TOEIC' | 'Giao tiếp';
  dailyWordGoal: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }
  const { user, supabase } = auth;

  const safeGoal =
    input.targetGoal === 'IELTS' ||
    input.targetGoal === 'TOEIC' ||
    input.targetGoal === 'Giao tiếp'
      ? input.targetGoal
      : 'Giao tiếp';
  const safeDailyWords = Math.max(
    5,
    Math.min(200, Math.round(Number(input.dailyWordGoal) || 20))
  );

  const { error } = await supabase
    .from('profiles')
    .update({
      target_goal: safeGoal,
      daily_word_goal: safeDailyWords,
    })
    .eq('id', user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/profile');
  revalidatePath('/dashboard');
  revalidatePath('/practice');
  revalidatePath('/timebox');
  revalidatePath('/');

  return { ok: true };
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect('/login');
}

export async function resetLearningProgressAction(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };
    }

    const { supabase, repositories } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, error: 'Vui lòng đăng nhập để thực hiện thao tác này.' };
    }

    await repositories.profileRepository.resetLearningProgress(user.id);

    revalidatePath('/profile');
    revalidatePath('/dashboard');
    revalidatePath('/');
    revalidatePath('/flashcards');
    revalidatePath('/decks');
    revalidatePath('/review-mistakes');

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Không thể đặt lại tiến độ học tập.',
    };
  }
}

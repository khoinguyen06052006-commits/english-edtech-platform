'use server';

import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

export async function recordPomodoroFocusSessionAction(input: {
  focusMinutes: number;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  try {
    const safeMinutes = Math.max(1, Math.min(180, Math.round(input.focusMinutes)));
    // Convert focus minutes into equivalent study-log units so daily_study_logs & Streak stay credited
    const studyUnits = Math.max(1, Math.round(safeMinutes / 5));
    const stats = await recordStudyActivity(auth.user.id, studyUnits, null);

    return {
      ok: true as const,
      recordedMinutes: safeMinutes,
      currentStreak: stats?.currentStreak ?? null,
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể đồng bộ phiên Pomodoro lúc này.',
    };
  }
}

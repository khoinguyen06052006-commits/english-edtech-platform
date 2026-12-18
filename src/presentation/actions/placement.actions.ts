'use server';

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export async function savePlacementResultAction(input: {
  estimatedLevel: CEFRLevel;
  accuracyPercent: number;
  totalAnswered: number;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const level = VALID_LEVELS.includes(input.estimatedLevel)
    ? input.estimatedLevel
    : 'B1';

  let profileUpdated = false;
  try {
    const container = createServerContainer();
    const { error } = await container.supabase
      .from('profiles')
      .update({
        current_level: level,
        updated_at: new Date().toISOString(),
      })
      .eq('id', auth.user.id);
    if (!error) {
      profileUpdated = true;
    }
  } catch {
    // Gracefully ignore if profile update fails or schema lags
    profileUpdated = false;
  }

  let streakDays: number | null = null;
  try {
    const safeCards = Math.max(1, Math.round(input.totalAnswered));
    const safeScore = Math.max(
      0,
      Math.min(100, Math.round(input.accuracyPercent))
    );
    const stats = await recordStudyActivity(auth.user.id, safeCards, safeScore);
    streakDays = stats?.currentStreak ?? null;
  } catch {
    // Non-blocking streak sync
  }

  return {
    ok: true as const,
    profileUpdated,
    streakDays,
  };
}

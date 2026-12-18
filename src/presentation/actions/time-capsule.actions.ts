'use server';

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import {
  TimeCapsuleRecord,
  TimeCapsuleSnapshotStats,
  WaxSealColor,
} from '@/infrastructure/queries/journal.queries';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const VALID_SEALS: WaxSealColor[] = ['crimson', 'aurora', 'antique', 'midnight'];
const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export async function createTimeCapsuleAction(input: {
  title: string;
  content: string;
  sealColor: WaxSealColor;
  unlockMonths: 1 | 3 | 6 | 12;
  snapshotStats: TimeCapsuleSnapshotStats;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const title = input.title.trim();
  const content = input.content.trim();
  if (!title || !content) {
    return {
      ok: false as const,
      error: 'Hãy nhập tiêu đề và nội dung bức thư trước khi niêm phong nhé!',
    };
  }

  const sealColor: WaxSealColor = VALID_SEALS.includes(input.sealColor)
    ? input.sealColor
    : 'aurora';
  const months = [1, 3, 6, 12].includes(input.unlockMonths)
    ? input.unlockMonths
    : 3;

  const now = new Date();
  const unlockDate = new Date(now);
  unlockDate.setMonth(unlockDate.getMonth() + months);

  const safeStats: TimeCapsuleSnapshotStats = {
    masteredWords: Math.max(0, Math.round(input.snapshotStats.masteredWords || 0)),
    longestStreak: Math.max(0, Math.round(input.snapshotStats.longestStreak || 0)),
    cefrLevel: VALID_LEVELS.includes(input.snapshotStats.cefrLevel)
      ? input.snapshotStats.cefrLevel
      : 'B1',
  };

  let persistedToDb = false;
  let capsule: TimeCapsuleRecord = {
    id: `local-capsule-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    content,
    sealColor,
    createdAt: now.toISOString(),
    unlockAt: unlockDate.toISOString(),
    openedAt: null,
    snapshotStats: safeStats,
    source: 'local',
  };

  try {
    const container = createServerContainer();
    const { data, error } = await container.supabase
      .from('time_capsules')
      .insert({
        user_id: auth.user.id,
        title,
        content,
        seal_color: sealColor,
        unlock_at: unlockDate.toISOString(),
        snapshot_stats: {
          masteredWords: safeStats.masteredWords,
          longestStreak: safeStats.longestStreak,
          cefrLevel: safeStats.cefrLevel,
        },
      })
      .select('*')
      .single();

    if (!error && data) {
      persistedToDb = true;
      capsule = {
        id: data.id,
        title: data.title,
        content: data.content,
        sealColor: VALID_SEALS.includes(data.seal_color)
          ? data.seal_color
          : sealColor,
        createdAt: data.created_at,
        unlockAt: data.unlock_at,
        openedAt: data.opened_at,
        snapshotStats: safeStats,
        source: 'supabase',
      };
    }
  } catch {
    persistedToDb = false;
  }

  // Credit writing activity if >= 15 words
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 15) {
    try {
      await recordStudyActivity(auth.user.id, 3, 100);
    } catch {
      // Non-blocking streak credit
    }
  }

  return {
    ok: true as const,
    capsule,
    persistedToDb,
  };
}

export async function openTimeCapsuleAction(capsuleId: string) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const openedAt = new Date().toISOString();

  if (capsuleId.startsWith('local-capsule-') || capsuleId.startsWith('demo-')) {
    return { ok: true as const, openedAt, persistedToDb: false };
  }

  try {
    const container = createServerContainer();
    const { error } = await container.supabase
      .from('time_capsules')
      .update({ opened_at: openedAt })
      .eq('id', capsuleId)
      .eq('user_id', auth.user.id);

    if (!error) {
      return { ok: true as const, openedAt, persistedToDb: true };
    }
  } catch {
    // Graceful fallback
  }

  return { ok: true as const, openedAt, persistedToDb: false };
}

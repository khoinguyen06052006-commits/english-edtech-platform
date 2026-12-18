'use server';

import {
  LuckyChestReward,
  MAX_STREAK_FREEZE_TICKETS,
  StoredQuestState,
  rollLuckyChestReward,
} from '@/domain/gamification/daily-quests';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';

export async function claimDailyQuestChestAction(input: {
  todayStr: string;
  currentState: StoredQuestState;
}): Promise<
  | {
      ok: true;
      reward: LuckyChestReward;
      nextState: StoredQuestState;
      persistedToDb: boolean;
    }
  | { ok: false; error: string }
> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  if (input.currentState.chestClaimedDate === input.todayStr) {
    return { ok: false, error: 'Bạn đã mở Rương May Mắn hôm nay rồi!' };
  }

  const baseState: StoredQuestState = {
    ...input.currentState,
    questDate: input.todayStr,
  };

  // Sync freshest ticket count & unlocked rewards from DB if available
  const container = createServerContainer();
  try {
    const { data: row } = await container.supabase
      .from('user_quest_state')
      .select('*')
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (row) {
      if (row.chest_claimed_date === input.todayStr) {
        return { ok: false, error: 'Bạn đã mở Rương May Mắn hôm nay rồi!' };
      }
      baseState.streakFreezeTickets = Math.min(
        MAX_STREAK_FREEZE_TICKETS,
        Math.max(baseState.streakFreezeTickets, row.streak_freeze_tickets)
      );
      baseState.unlockedRewards = Array.from(
        new Set([...baseState.unlockedRewards, ...(row.unlocked_rewards ?? [])])
      );
    }
  } catch {
    // Gracefully fall back if migration 0006 hasn't been applied yet
  }

  const { reward, nextState } = rollLuckyChestReward(baseState);
  let persistedToDb = false;

  try {
    const { error } = await container.supabase
      .from('user_quest_state')
      .upsert(
        {
          user_id: auth.user.id,
          quest_date: input.todayStr,
          chest_claimed_date: input.todayStr,
          streak_freeze_tickets: nextState.streakFreezeTickets,
          unlocked_rewards: nextState.unlockedRewards,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
    if (!error) {
      persistedToDb = true;
    }
  } catch {
    persistedToDb = false;
  }

  return {
    ok: true,
    reward,
    nextState,
    persistedToDb,
  };
}

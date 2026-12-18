import { createServerContainer } from '@/infrastructure/di/container';
import { extractCompanionAccessories } from '@/domain/gamification/daily-quests';
import type { ComboboxDeckItem } from '@/presentation/components/features/games/DeckSearchCombobox';
import { formatFriendlyDisplayName } from '@/shared/utils/display-name';

export interface StudyRoomServerData {
  userId: string;
  userDisplayName: string;
  totalLearnedWords: number;
  reviewedToday: number;
  dailyWordGoal: number;
  currentStreak: number;
  unlockedAccessories: string[];
  decks: ComboboxDeckItem[];
}

export async function loadStudyRoomData(): Promise<StudyRoomServerData | null> {
  const container = createServerContainer();
  const {
    data: { user },
  } = await container.supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  const [profileRes, decks, learnedCountRes, todayLogRes, questRes] =
    await Promise.all([
      container.supabase
        .from('profiles')
        .select('full_name, daily_word_goal, current_streak')
        .eq('id', user.id)
        .maybeSingle(),
      container.repositories.deckRepository.findAccessibleDecks(),
      container.supabase
        .from('user_card_progress')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .in('status', ['learning', 'review', 'mastered']),
      container.supabase
        .from('daily_study_logs')
        .select('cards_reviewed')
        .eq('user_id', user.id)
        .eq('study_date', todayIso)
        .maybeSingle(),
      container.supabase
        .from('user_quest_state')
        .select('unlocked_rewards')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

  const rawName =
    profileRes.data?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'bạn';

  const comboboxDecks: ComboboxDeckItem[] = decks
    .filter((d) => d.cardsCount > 0)
    .map((d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title,
      cefrLevel: d.cefrLevel,
      topic: d.topic,
      cardsCount: d.cardsCount,
    }));

  return {
    userId: user.id,
    userDisplayName: formatFriendlyDisplayName(rawName) || 'bạn',
    totalLearnedWords: learnedCountRes.count ?? 0,
    reviewedToday: todayLogRes.data?.cards_reviewed ?? 0,
    dailyWordGoal: profileRes.data?.daily_word_goal ?? 20,
    currentStreak: profileRes.data?.current_streak ?? 0,
    unlockedAccessories: extractCompanionAccessories(
      questRes.data?.unlocked_rewards ?? []
    ),
    decks: comboboxDecks,
  };
}

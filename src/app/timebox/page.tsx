import { redirect } from 'next/navigation';
import { TimeboxClient } from '@/components/timebox/TimeboxClient';
import { TimeboxLearnerContext } from '@/domain/study/timebox-builder';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { parseOnboardingFromUserMetadata } from '@/shared/constants/onboarding';

export const dynamic = 'force-dynamic';

export default async function TimeboxPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Ftimebox');
  }

  const container = createServerContainer();
  const nowIso = new Date().toISOString();

  const [
    profileStats,
    decks,
    dueRowsRes,
    wrongAnswers,
    passagesRes,
    readingProgressRes,
  ] = await Promise.all([
    container.repositories.profileRepository
      .getDashboardStats({
        id: player.userId,
        fullName: player.userDisplayName,
      })
      .catch(() => null),
    container.repositories.deckRepository.findAccessibleDecks().catch(() => []),
    container.supabase
      .from('user_card_progress')
      .select('card_id, deck_id, next_review_at')
      .eq('user_id', player.userId)
      .lte('next_review_at', nowIso)
      .limit(200),
    container.useCases.getWrongAnswersReview
      .execute(player.userId, 40)
      .catch(() => []),
    container.supabase
      .from('reading_passages')
      .select('id, slug, title, cefr_level')
      .eq('is_public', true)
      .order('cefr_level', { ascending: true })
      .limit(80),
    container.supabase
      .from('user_reading_progress')
      .select('passage_id, status')
      .eq('user_id', player.userId),
  ]);

  const dueRows = dueRowsRes.data ?? [];
  const dueCardsCount = dueRows.length;

  // Identify deck with the most due cards
  const dueCountByDeck = new Map<string, number>();
  for (const row of dueRows) {
    if (row.deck_id) {
      dueCountByDeck.set(row.deck_id, (dueCountByDeck.get(row.deck_id) ?? 0) + 1);
    }
  }
  let topDueDeckId: string | null = null;
  let topDueCount = 0;
  dueCountByDeck.forEach((count, deckId) => {
    if (count > topDueCount) {
      topDueCount = count;
      topDueDeckId = deckId;
    }
  });
  const topDueDeck = decks.find((d) => d.id === topDueDeckId) ?? null;

  // Foundation A1/A2 fallback deck for brand-new learners (guarantees zero empty steps!)
  const foundationDeck =
    decks.find((d) => d.cefrLevel === 'A1' && d.cardsCount >= 10) ??
    decks.find((d) => d.cefrLevel === 'A2' && d.cardsCount >= 10) ??
    decks.find((d) => d.cardsCount >= 5) ??
    null;

  // Find first unread passage
  const completedPassageIds = new Set(
    (readingProgressRes.data ?? [])
      .filter((r) => r.status === 'completed')
      .map((r) => r.passage_id)
  );
  const unreadPassage =
    (passagesRes.data ?? []).find((p) => !completedPassageIds.has(p.id)) ??
    (passagesRes.data ?? [])[0] ??
    null;

  const estimatedCefr: TimeboxLearnerContext['estimatedCefr'] =
    (profileStats?.masteredWords ?? 0) >= 350
      ? 'B2'
      : (profileStats?.masteredWords ?? 0) >= 120
        ? 'B1'
        : 'A2';

  const serverContext: TimeboxLearnerContext = {
    dueCardsCount,
    mistakesCount: wrongAnswers.length,
    estimatedCefr,
    dueDeckId: topDueDeck?.id ?? null,
    dueDeckTitle: topDueDeck?.title ?? null,
    foundationDeckId: foundationDeck?.id ?? null,
    foundationDeckTitle: foundationDeck?.title ?? null,
    nextUnreadPassageSlug: unreadPassage?.slug ?? null,
    nextUnreadPassageTitle: unreadPassage?.title ?? null,
  };

  const authUser = await getCachedAuthUser();
  const initialDefaultMinutes =
    parseOnboardingFromUserMetadata(authUser?.user_metadata)?.daily_minutes ??
    12;

  return (
    <TimeboxClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
      serverContext={serverContext}
      totalLearnedWords={
        (profileStats?.masteredWords ?? 0) + (profileStats?.learningWords ?? 0)
      }
      reviewedToday={profileStats?.dailyCardsDone ?? 0}
      dailyWordGoal={profileStats?.dailyCardsGoal ?? 20}
      initialDefaultMinutes={initialDefaultMinutes}
    />
  );
}

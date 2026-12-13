import { redirect } from 'next/navigation';
import { TargetRangeMode } from '@/domain/games/target-range-engine';
import { loadTargetRangeLobbyData } from '@/infrastructure/queries/game.queries';
import { VocabTargetRangeGame } from '@/presentation/components/features/games/VocabTargetRangeGame';

export const dynamic = 'force-dynamic';

export default async function VocabTargetRangePage({
  searchParams,
}: {
  searchParams?: {
    deckId?: string;
    count?: string;
    mode?: string;
    autostart?: string;
  };
}) {
  const lobbyData = await loadTargetRangeLobbyData({
    deckId: searchParams?.deckId,
  });

  if (!lobbyData) {
    redirect('/login?redirectTo=%2Fgames%2Ftarget-range');
  }

  let initialCount: number | 'all' = 10;
  if (searchParams?.count === 'all') {
    initialCount = 'all';
  } else if (searchParams?.count) {
    const parsed = Number.parseInt(searchParams.count, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      initialCount = parsed;
    }
  }

  const initialMode: TargetRangeMode =
    searchParams?.mode === 'vi_listen_to_en' ? 'vi_listen_to_en' : 'en_to_vi';

  const autoStart = searchParams?.autostart === '1';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <VocabTargetRangeGame
        userId={lobbyData.userId}
        userDisplayName={lobbyData.userDisplayName}
        dueCards={lobbyData.dueCards}
        weakCards={lobbyData.weakCards}
        masteredCardIds={lobbyData.masteredCardIds}
        allDecks={lobbyData.allDecks}
        distractorPool={lobbyData.distractorPool}
        preloadedDeck={lobbyData.preloadedDeck}
        initialCount={initialCount}
        initialMode={initialMode}
        autoStart={autoStart}
      />
    </div>
  );
}

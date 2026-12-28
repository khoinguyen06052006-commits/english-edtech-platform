import { redirect } from 'next/navigation';
import {
  PartyDeckOption,
  PartyQuizClient,
} from '@/components/games/PartyQuizClient';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

interface PartyQuizPageProps {
  searchParams?: { code?: string };
}

export default async function PartyQuizPage({ searchParams }: PartyQuizPageProps) {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fparty-quiz');
  }

  const container = createServerContainer();
  const accessibleDecks = await container.repositories.deckRepository
    .findAccessibleDecks()
    .catch(() => []);

  const decks: PartyDeckOption[] = accessibleDecks
    .filter((d) => d.cardsCount >= 4)
    .slice(0, 120)
    .map((d) => ({
      id: d.id,
      title: d.title,
      cefrLevel: d.cefrLevel,
      cardsCount: d.cardsCount,
    }));

  return (
    <PartyQuizClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
      decks={decks}
      initialJoinCode={
        typeof searchParams?.code === 'string' ? searchParams.code : ''
      }
    />
  );
}

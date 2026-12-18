import { redirect } from 'next/navigation';
import { DuelArena, DuelDeckOption } from '@/components/duel/DuelArena';
import {
  FALLBACK_DUEL_WORDS,
  normalizeDuelCards,
} from '@/domain/games/duel-engine';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function DuelPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fduel');
  }

  const container = createServerContainer();
  const [accessibleDecks, defaultCards] = await Promise.all([
    container.repositories.deckRepository.findAccessibleDecks().catch(() => []),
    container.repositories.cardRepository
      .findPublicByLevels(['A2', 'B1'], 60)
      .catch(() => []),
  ]);

  const decks: DuelDeckOption[] = accessibleDecks
    .filter((d) => d.cardsCount >= 4)
    .slice(0, 120)
    .map((d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title,
      cefrLevel: d.cefrLevel,
      cardsCount: d.cardsCount,
    }));

  const normalizedInitial = normalizeDuelCards(defaultCards);

  return (
    <DuelArena
      userId={player.userId}
      userDisplayName={player.userDisplayName}
      decks={decks}
      initialCards={
        normalizedInitial.length >= 12 ? normalizedInitial : FALLBACK_DUEL_WORDS
      }
    />
  );
}

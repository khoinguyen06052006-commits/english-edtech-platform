import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { DeckCatalogClient } from '@/presentation/components/features/flashcards/DeckCatalogClient';

export default async function FlashcardsPage() {
  const { decks, currentUserId, isDemo, deckProgressMap } =
    await loadDeckCatalogData();

  return (
    <DeckCatalogClient
      decks={decks}
      currentUserId={currentUserId}
      basePath="/flashcards"
      isDemo={isDemo}
      deckProgressMap={deckProgressMap}
    />
  );
}

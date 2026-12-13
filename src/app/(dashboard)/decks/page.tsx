import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { DeckCatalogClient } from '@/presentation/components/features/flashcards/DeckCatalogClient';

export default async function DecksPage() {
  const { decks, currentUserId, isDemo, deckProgressMap } =
    await loadDeckCatalogData();

  return (
    <DeckCatalogClient
      decks={decks}
      currentUserId={currentUserId}
      basePath="/decks"
      isDemo={isDemo}
      deckProgressMap={deckProgressMap}
    />
  );
}

import { notFound } from 'next/navigation';
import { loadDeckDetailData } from '@/infrastructure/queries/flashcard.queries';
import { DeckDetailClient } from '@/presentation/components/features/flashcards/DeckDetailClient';

export default async function FlashcardDeckDetailPage({
  params,
}: {
  params: { deckId: string };
}) {
  const detail = await loadDeckDetailData(params.deckId);
  if (!detail) {
    notFound();
  }

  return (
    <DeckDetailClient
      deck={detail.deck}
      initialCards={detail.cards}
      canEdit={detail.canEdit}
      backHref="/flashcards"
      studyHref={`/flashcards/${detail.deck.id}/study`}
    />
  );
}

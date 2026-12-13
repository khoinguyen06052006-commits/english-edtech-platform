import { notFound } from 'next/navigation';
import { loadDeckDetailData } from '@/infrastructure/queries/flashcard.queries';
import { DeckDetailClient } from '@/presentation/components/features/flashcards/DeckDetailClient';

export default async function DeckDetailPage({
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
      backHref="/decks"
      studyHref={`/decks/${detail.deck.id}/study`}
    />
  );
}

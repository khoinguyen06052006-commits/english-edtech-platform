import { notFound } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  FlashcardSession,
  StudyQueueScope,
} from '@/presentation/components/features/flashcards/FlashcardSession';
import {
  DEMO_DECKS,
  DEMO_FLASHCARDS,
} from '@/shared/data/demo-learning-data';

export const dynamic = 'force-dynamic';

export default async function StudyDeckPage({
  params,
  searchParams,
}: {
  params: { deckId: string };
  searchParams?: { scope?: string };
}) {
  const initialScope: StudyQueueScope =
    searchParams?.scope === 'all' ? 'all' : 'due';

  if (params.deckId === 'demo-deck-mistakes') {
    return (
      <FlashcardSession
        deckId="demo-deck-mistakes"
        deckTitle="Từ & Câu Sai Đã Lưu"
        initialQueue={[]}
        allDeckQueue={[]}
        initialScope={initialScope}
        isDemoMode
      />
    );
  }

  const demoDeck = DEMO_DECKS.find(
    (d) => d.id === params.deckId || d.slug === params.deckId
  );
  if (demoDeck) {
    return (
      <FlashcardSession
        deckId={demoDeck.id}
        deckTitle={demoDeck.title}
        initialQueue={DEMO_FLASHCARDS}
        allDeckQueue={DEMO_FLASHCARDS}
        initialScope={initialScope}
        isDemoMode
      />
    );
  }

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { supabase, repositories, useCases } = createServerContainer();
  const deck = await repositories.deckRepository.findById(params.deckId);

  if (!deck) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const cards = await repositories.cardRepository.findByDeckId(deck.id);
    const fullQueue = cards.map((card) => ({ card, progress: null }));
    return (
      <FlashcardSession
        deckId={deck.id}
        deckTitle={deck.title}
        initialQueue={fullQueue}
        allDeckQueue={fullQueue}
        initialScope="all"
        isDemoMode
      />
    );
  }

  const { dueQueue, allCardsQueue } = await useCases.getDueCards.executeFullDeck(
    {
      userId: user.id,
      deckId: deck.id,
    }
  );

  return (
    <FlashcardSession
      deckId={deck.id}
      deckTitle={deck.title}
      initialQueue={dueQueue}
      allDeckQueue={allCardsQueue}
      initialScope={initialScope}
    />
  );
}

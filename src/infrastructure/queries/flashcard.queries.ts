import { Card, Deck } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  DEMO_DECKS,
  DEMO_FLASHCARDS,
} from '@/shared/data/demo-learning-data';

export async function loadDeckCatalogData(): Promise<{
  decks: Deck[];
  currentUserId: string | null;
  isDemo: boolean;
  deckProgressMap: Record<
    string,
    { learnedCount: number; masteredCount: number }
  >;
}> {
  if (!isSupabaseConfigured()) {
    return {
      decks: DEMO_DECKS,
      currentUserId: null,
      isDemo: true,
      deckProgressMap: {},
    };
  }

  try {
    const { supabase, repositories } = createServerContainer();
    const [decks, userRes] = await Promise.all([
      repositories.deckRepository.findAccessibleDecks(),
      supabase.auth.getUser(),
    ]);

    const currentUserId = userRes.data.user?.id ?? null;
    const deckProgressMap: Record<
      string,
      { learnedCount: number; masteredCount: number }
    > = {};

    if (currentUserId) {
      const { data: progRows } = await supabase
        .from('user_card_progress')
        .select('deck_id, status')
        .eq('user_id', currentUserId);

      for (const row of progRows ?? []) {
        if (!row.deck_id) continue;
        if (!deckProgressMap[row.deck_id]) {
          deckProgressMap[row.deck_id] = { learnedCount: 0, masteredCount: 0 };
        }
        if (row.status !== 'new') {
          deckProgressMap[row.deck_id]!.learnedCount++;
        }
        if (row.status === 'mastered') {
          deckProgressMap[row.deck_id]!.masteredCount++;
        }
      }
    }

    if (decks.length === 0) {
      return {
        decks: DEMO_DECKS,
        currentUserId,
        isDemo: true,
        deckProgressMap,
      };
    }

    return {
      decks,
      currentUserId,
      isDemo: false,
      deckProgressMap,
    };
  } catch {
    return {
      decks: DEMO_DECKS,
      currentUserId: null,
      isDemo: true,
      deckProgressMap: {},
    };
  }
}

export async function loadDeckDetailData(deckId: string): Promise<{
  deck: Deck;
  cards: Card[];
  canEdit: boolean;
} | null> {
  const demoDeck = DEMO_DECKS.find((d) => d.id === deckId || d.slug === deckId);
  if (demoDeck) {
    return {
      deck: demoDeck,
      cards: DEMO_FLASHCARDS.map((item) => item.card),
      canEdit: false,
    };
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  const { supabase, repositories } = createServerContainer();
  const deck = await repositories.deckRepository.findById(deckId);
  if (!deck) {
    return null;
  }

  const [cards, userRes] = await Promise.all([
    repositories.cardRepository.findByDeckId(deck.id),
    supabase.auth.getUser(),
  ]);

  const user = userRes.data.user;
  let canEdit = false;

  if (user) {
    if (deck.createdBy === user.id) {
      canEdit = true;
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      canEdit = profile?.role === 'admin';
    }
  }

  return {
    deck,
    cards,
    canEdit,
  };
}

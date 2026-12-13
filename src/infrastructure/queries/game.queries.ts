import { Card } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { TargetRangeDeckSummary } from '@/presentation/components/features/games/VocabTargetRangeGame';
import { formatFriendlyDisplayName } from '@/shared/utils/display-name';

export interface TargetRangeLobbyData {
  userId: string;
  userDisplayName: string;
  dueCards: Card[];
  weakCards: Card[];
  masteredCardIds: string[];
  allDecks: TargetRangeDeckSummary[];
  distractorPool: Card[];
  preloadedDeck: {
    id: string;
    slug: string;
    title: string;
    cards: Card[];
  } | null;
}

export async function loadTargetRangeLobbyData(options?: {
  deckId?: string;
}): Promise<TargetRangeLobbyData | null> {
  const container = createServerContainer();
  const {
    data: { user },
  } = await container.supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [
    profileRes,
    accessibleDecks,
    progressRows,
    masteredRowsRes,
    wrongAttempts,
    distractorPool,
  ] = await Promise.all([
    container.supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle(),
    container.repositories.deckRepository.findAccessibleDecks(),
    container.repositories.progressRepository.findWeakOrStudiedProgress(
      user.id,
      150
    ),
    container.supabase
      .from('user_card_progress')
      .select('card_id')
      .eq('user_id', user.id)
      .eq('status', 'mastered'),
    container.useCases.getWrongAnswersReview.execute(user.id, 40),
    container.repositories.cardRepository.findDistractorPool({ limit: 180 }),
  ]);

  const masteredCardIds = (masteredRowsRes.data ?? [])
    .map((row) => row.card_id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0);

  const rawName =
    profileRes.data?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'bạn';
  const userDisplayName = formatFriendlyDisplayName(rawName);

  const now = new Date();
  const dueCardIds: string[] = [];
  const weakCardIdSet = new Set<string>();

  for (let i = 0; i < progressRows.length; i += 1) {
    const row = progressRows[i];
    if (row.nextReviewAt <= now) {
      dueCardIds.push(row.cardId);
    }
    if (
      row.lapseCount > 0 ||
      row.lastQuality === 1 ||
      row.lastQuality === 2 ||
      row.status === 'relearning'
    ) {
      weakCardIdSet.add(row.cardId);
    }
  }

  // Include personal mistake-bank deck cards and quiz wrong-answer source words
  const mistakeDeck = accessibleDecks.find((deck) =>
    deck.slug.startsWith('mistake-bank-')
  );
  const wrongWordSet = new Set<string>();
  for (let i = 0; i < wrongAttempts.length; i += 1) {
    const attempt = wrongAttempts[i];
    const wrongs = attempt.wrongAnswers ?? [];
    for (let j = 0; j < wrongs.length; j += 1) {
      const sc = wrongs[j]?.sourceCard;
      if (sc?.cardId) {
        weakCardIdSet.add(sc.cardId);
      }
      const front = (sc?.frontText ?? '').trim();
      if (front.length > 0) {
        wrongWordSet.add(front);
      }
    }
  }
  const wrongWords = Array.from(wrongWordSet);

  const [dueCardsRaw, weakProgressCards, mistakeDeckCards, wrongWordCards] =
    await Promise.all([
      dueCardIds.length > 0
        ? container.repositories.cardRepository.findByIds(dueCardIds.slice(0, 100))
        : Promise.resolve([]),
      weakCardIdSet.size > 0
        ? container.repositories.cardRepository.findByIds(
            Array.from(weakCardIdSet).slice(0, 100)
          )
        : Promise.resolve([]),
      mistakeDeck
        ? container.repositories.cardRepository.findByDeckId(mistakeDeck.id)
        : Promise.resolve([]),
      wrongWords.length > 0
        ? container.repositories.cardRepository.findByFrontTexts(
            wrongWords.slice(0, 60)
          )
        : Promise.resolve([]),
    ]);

  // Deduplicate weak cards carefully
  const weakMap = new Map<string, Card>();
  const combinedWeak = [
    ...mistakeDeckCards,
    ...weakProgressCards,
    ...wrongWordCards,
  ];
  for (let i = 0; i < combinedWeak.length; i += 1) {
    const card = combinedWeak[i];
    if (!weakMap.has(card.id)) {
      weakMap.set(card.id, card);
    }
  }

  let preloadedDeck: TargetRangeLobbyData['preloadedDeck'] = null;
  if (options?.deckId) {
    const foundDeck = await container.repositories.deckRepository.findById(
      options.deckId
    );
    if (foundDeck && (foundDeck.isPublic || foundDeck.createdBy === user.id)) {
      const deckCards = await container.repositories.cardRepository.findByDeckId(
        foundDeck.id
      );
      preloadedDeck = {
        id: foundDeck.id,
        slug: foundDeck.slug,
        title: foundDeck.title,
        cards: deckCards,
      };
    }
  }

  const allDecks: TargetRangeDeckSummary[] = accessibleDecks
    .filter((deck) => deck.cardsCount > 0)
    .map((deck) => ({
      id: deck.id,
      slug: deck.slug,
      title: deck.title,
      cefrLevel: deck.cefrLevel,
      topic: deck.topic,
      cardsCount: deck.cardsCount,
    }));

  return {
    userId: user.id,
    userDisplayName,
    dueCards: dueCardsRaw,
    weakCards: Array.from(weakMap.values()),
    masteredCardIds,
    allDecks,
    distractorPool,
    preloadedDeck,
  };
}

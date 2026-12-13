import {
  Card,
  Deck,
  DeckLevel,
  DueFlashcardItem,
  LearningGoal,
  UserCardProgress,
} from '../entities/flashcard.entity';

export interface DeckFilter {
  goal?: LearningGoal;
  cefrLevel?: DeckLevel;
  topic?: string;
}

export interface UpsertCardProgressInput {
  userId: string;
  cardId: string;
  deckId: string;
  status: UserCardProgress['status'];
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  lastQuality: UserCardProgress['lastQuality'];
  nextReviewAt: Date;
  lastReviewedAt: Date;
  totalReviews: number;
  lapseCount: number;
}

export interface CreateDeckInput {
  slug: string;
  title: string;
  description?: string | null;
  goal: LearningGoal;
  topic: string;
  cefrLevel: DeckLevel;
  examTag?: string | null;
  isPublic?: boolean;
  createdBy: string;
}

export interface CreateCardInput {
  deckId: string;
  frontText: string;
  backText: string;
  partOfSpeech?: string | null;
  ipa?: string | null;
  exampleSentence?: string | null;
  exampleTranslation?: string | null;
  synonyms?: string[];
  usageNote?: string | null;
  audioUrl?: string | null;
  position?: number;
}

export interface IDeckRepository {
  findAccessibleDecks(filter?: DeckFilter): Promise<Deck[]>;
  findById(deckId: string): Promise<Deck | null>;
  createDeck(input: CreateDeckInput): Promise<Deck>;
  findOrCreatePersonalDeck(input: CreateDeckInput): Promise<Deck>;
}

export interface BatchCreateCardsResult {
  inserted: Card[];
  skippedCount: number;
}

export interface ICardRepository {
  findById(cardId: string): Promise<Card | null>;
  findByDeckId(deckId: string): Promise<Card[]>;
  findByDeckIds(deckIds: string[]): Promise<Card[]>;
  findByIds(cardIds: string[]): Promise<Card[]>;
  findPublicByLevels(levels: DeckLevel[], limit?: number): Promise<Card[]>;
  findByFrontTexts(words: string[]): Promise<Card[]>;
  findDistractorPool(options?: {
    excludeDeckIds?: string[];
    levels?: DeckLevel[];
    limit?: number;
  }): Promise<Card[]>;
  createCardIfNotExists(input: CreateCardInput): Promise<Card>;
  createCardsBatch(
    deckId: string,
    inputs: CreateCardInput[]
  ): Promise<BatchCreateCardsResult>;
  deleteCard(cardId: string): Promise<void>;
}

export interface IUserCardProgressRepository {
  findByUserAndCard(userId: string, cardId: string): Promise<UserCardProgress | null>;
  findWeakOrStudiedProgress(
    userId: string,
    limit?: number
  ): Promise<UserCardProgress[]>;
  findDueQueueForDeck(
    userId: string,
    deckId: string,
    limit?: number,
    asOf?: Date
  ): Promise<DueFlashcardItem[]>;
  findAllDeckStudyItems(
    userId: string,
    deckId: string,
    asOf?: Date
  ): Promise<{
    dueQueue: DueFlashcardItem[];
    allCardsQueue: DueFlashcardItem[];
  }>;
  upsertProgress(input: UpsertCardProgressInput): Promise<UserCardProgress>;
}

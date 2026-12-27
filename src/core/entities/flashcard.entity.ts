export type LearningGoal = 'vocabulary' | 'grammar' | 'exam_prep';

export const PART_OF_SPEECH_VALUES = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'interjection',
  'determiner',
  'phrase',
  'phrasal_verb',
  'collocation',
  'idiom',
] as const;

export type PartOfSpeech = (typeof PART_OF_SPEECH_VALUES)[number];

export const PART_OF_SPEECH_LABELS: Record<PartOfSpeech, string> = {
  noun: 'Danh từ (n.)',
  verb: 'Động từ (v.)',
  adjective: 'Tính từ (adj.)',
  adverb: 'Trạng từ (adv.)',
  preposition: 'Giới từ (prep.)',
  conjunction: 'Liên từ (conj.)',
  pronoun: 'Đại từ (pron.)',
  interjection: 'Thán từ (interj.)',
  determiner: 'Từ hạn định (det.)',
  phrasal_verb: 'Cụm động từ',
  collocation: 'Cụm từ cố định',
  phrase: 'Cụm từ / Thành ngữ',
  idiom: 'Cụm từ / Thành ngữ',
};

export function formatPartOfSpeechLabel(pos: string | null | undefined): string {
  if (!pos) return '';
  const key = pos.trim().toLowerCase().replace(/\s+/g, '_') as PartOfSpeech;
  return PART_OF_SPEECH_LABELS[key] ?? pos;
}

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type DeckLevel = CEFRLevel | 'ALL';

export type CardLearningStatus =
  | 'new'
  | 'learning'
  | 'review'
  | 'relearning'
  | 'mastered';

/**
 * SuperMemo SM-2 review quality scale (0-5)
 */
export type SM2Quality = 0 | 1 | 2 | 3 | 4 | 5;

export type StudyRating = 'again' | 'hard' | 'good' | 'easy';

export interface Deck {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  goal: LearningGoal;
  topic: string;
  cefrLevel: DeckLevel;
  examTag: string | null;
  coverImageUrl: string | null;
  cardsCount: number;
  isPublic: boolean;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Card {
  id: string;
  deckId: string;
  frontText: string;
  backText: string;
  partOfSpeech: string | null;
  ipa: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  synonyms: string[];
  usageNote: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCardProgress {
  id: string;
  userId: string;
  cardId: string;
  deckId: string;
  status: CardLearningStatus;
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  lastQuality: SM2Quality | null;
  nextReviewAt: Date;
  lastReviewedAt: Date | null;
  totalReviews: number;
  lapseCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DueFlashcardItem {
  card: Card;
  progress: UserCardProgress | null;
}

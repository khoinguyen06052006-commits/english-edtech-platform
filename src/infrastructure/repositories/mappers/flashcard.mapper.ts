import {
  Card,
  Deck,
  SM2Quality,
  UserCardProgress,
} from '@/core/entities/flashcard.entity';
import { Database } from '@/infrastructure/supabase/database.types';

type DeckRow = Database['public']['Tables']['decks']['Row'];
type CardRow = Database['public']['Tables']['cards']['Row'];
type ProgressRow = Database['public']['Tables']['user_card_progress']['Row'];

export function mapDeckRowToEntity(row: DeckRow): Deck {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    goal: row.goal,
    topic: row.topic,
    cefrLevel: row.cefr_level,
    examTag: row.exam_tag,
    coverImageUrl: row.cover_image_url,
    cardsCount: row.cards_count,
    isPublic: row.is_public,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export function mapCardRowToEntity(row: CardRow): Card {
  return {
    id: row.id,
    deckId: row.deck_id,
    frontText: row.front_text,
    backText: row.back_text,
    partOfSpeech: row.part_of_speech,
    ipa: row.ipa,
    exampleSentence: row.example_sentence,
    exampleTranslation: row.example_translation,
    synonyms: row.synonyms ?? [],
    usageNote: row.usage_note,
    audioUrl: row.audio_url,
    imageUrl: row.image_url,
    position: row.position,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export function mapProgressRowToEntity(row: ProgressRow): UserCardProgress {
  return {
    id: row.id,
    userId: row.user_id,
    cardId: row.card_id,
    deckId: row.deck_id,
    status: row.status,
    repetitions: row.repetitions,
    easeFactor: Number(row.ease_factor),
    intervalDays: row.interval_days,
    lastQuality: row.last_quality as SM2Quality | null,
    nextReviewAt: new Date(row.next_review_at),
    lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at) : null,
    totalReviews: row.total_reviews,
    lapseCount: row.lapse_count,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

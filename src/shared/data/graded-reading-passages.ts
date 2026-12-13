import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  ReadingPassage,
  ReadingCategory,
} from '@/core/entities/reading.entity';
import { CURATED_PASSAGES_A1_B1 } from './graded-reading-a1-b1';
import { CURATED_PASSAGES_B2_C2 } from './graded-reading-b2-c2';

/**
 * 36 curated high-quality graded reading passages (6 per CEFR level A1–C2 × 6 categories).
 * Used both as offline-ready seed source for `scripts/seed-reading-passages.ts`
 * and as deterministic fallback when Supabase `reading_passages` has not yet been seeded.
 */
export const CURATED_READING_PASSAGES: ReadingPassage[] = [
  ...CURATED_PASSAGES_A1_B1,
  ...CURATED_PASSAGES_B2_C2,
];

export function getCuratedPassageBySlug(slug: string): ReadingPassage | null {
  return CURATED_READING_PASSAGES.find((p) => p.slug === slug) ?? null;
}

export function getCuratedPassagesByLevelAndCategory(
  level?: CEFRLevel,
  category?: ReadingCategory
): ReadingPassage[] {
  return CURATED_READING_PASSAGES.filter((p) => {
    if (level && p.cefrLevel !== level) return false;
    if (category && p.category !== category) return false;
    return true;
  });
}

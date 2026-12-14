import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  formatGrammarCategoryLabel,
  GRAMMAR_CATEGORIES,
  GrammarCategory,
} from '@/core/entities/grammar.entity';
import { fetchGrammarCatalogData } from '@/infrastructure/queries/grammar.queries';
import { GrammarCatalogClient } from '@/presentation/components/features/grammar/GrammarCatalogClient';

export const dynamic = 'force-dynamic';

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default async function GrammarLibraryPage({
  searchParams,
}: {
  searchParams?: { level?: string; category?: string };
}) {
  const catalog = await fetchGrammarCatalogData();

  const rawLevel = searchParams?.level?.toUpperCase() as CEFRLevel | undefined;
  const initialLevel =
    rawLevel && VALID_LEVELS.includes(rawLevel) ? rawLevel : 'ALL';

  const rawCategory = searchParams?.category?.trim();
  const matchedCategory = rawCategory
    ? GRAMMAR_CATEGORIES.find(
        (cat) =>
          cat === rawCategory || formatGrammarCategoryLabel(cat) === rawCategory
      )
    : undefined;
  const initialCategory: GrammarCategory | 'ALL' = matchedCategory ?? 'ALL';

  return (
    <GrammarCatalogClient
      topics={catalog.topics}
      initialProgressBySlug={catalog.progressBySlug}
      initialLevel={initialLevel}
      initialCategory={initialCategory}
    />
  );
}

import { redirect } from 'next/navigation';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { fetchReadingCatalogData } from '@/infrastructure/queries/reading.queries';
import { ReadingCatalogClient } from '@/presentation/components/features/reading/ReadingCatalogClient';

export const dynamic = 'force-dynamic';

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default async function ReadingLibraryPage({
  searchParams,
}: {
  searchParams?: { level?: string };
}) {
  const catalog = await fetchReadingCatalogData();

  if (!catalog.isAuthenticated) {
    const levelSuffix = searchParams?.level
      ? `?level=${encodeURIComponent(searchParams.level)}`
      : '';
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/reading${levelSuffix}`)}`
    );
  }

  const rawLevel = searchParams?.level?.toUpperCase() as CEFRLevel | undefined;
  const initialLevel =
    rawLevel && VALID_LEVELS.includes(rawLevel) ? rawLevel : 'ALL';

  return (
    <ReadingCatalogClient
      passages={catalog.passages}
      initialProgressBySlug={catalog.progressBySlug}
      initialLevel={initialLevel}
    />
  );
}

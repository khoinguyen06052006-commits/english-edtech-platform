import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { DeckCatalogClient } from '@/presentation/components/features/flashcards/DeckCatalogClient';
import {
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams?: { branch?: string; leaf?: string };
}) {
  const { decks, currentUserId, isDemo, deckProgressMap } =
    await loadDeckCatalogData();

  const branchParam = searchParams?.branch;
  const initialBranchId = VOCABULARY_MINDMAP_BRANCHES.some(
    (b) => b.id === branchParam
  )
    ? (branchParam as MindmapBranchId)
    : null;
  const initialLeafSlug = searchParams?.leaf ?? null;

  return (
    <DeckCatalogClient
      decks={decks}
      currentUserId={currentUserId}
      basePath="/flashcards"
      isDemo={isDemo}
      deckProgressMap={deckProgressMap}
      initialBranchId={initialBranchId}
      initialLeafSlug={initialLeafSlug}
    />
  );
}

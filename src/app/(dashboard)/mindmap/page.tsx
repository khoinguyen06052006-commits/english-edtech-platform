import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { VocabularyMindmapTree } from '@/presentation/components/features/flashcards/VocabularyMindmapTree';
import {
  MINDMAP_TOTAL_COUNTS,
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';
import { computeMindmapWordSummary } from '@/shared/utils/pillar-progress';

export const dynamic = 'force-dynamic';

export default async function MindmapPage({
  searchParams,
}: {
  searchParams?: { branch?: string; leaf?: string };
}) {
  const { decks, deckProgressMap } = await loadDeckCatalogData();
  const wordSummary = computeMindmapWordSummary(decks);
  const standardWordsCount =
    wordSummary.mindmapTopicsMatched > 0
      ? wordSummary.mindmapWordsCount
      : MINDMAP_TOTAL_COUNTS.standardWordsBaseline;

  const branchParam = searchParams?.branch;
  const initialBranchId = VOCABULARY_MINDMAP_BRANCHES.some(
    (b) => b.id === branchParam
  )
    ? (branchParam as MindmapBranchId)
    : null;
  const initialLeafSlug = searchParams?.leaf ?? null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          🌳 Cây Tri Thức Từ Vựng
        </h1>
        <p className="text-sm text-slate-600">
          Lộ trình trực quan gồm {MINDMAP_TOTAL_COUNTS.branches} nhánh lớn →{' '}
          {MINDMAP_TOTAL_COUNTS.subBranches} nhánh phụ →{' '}
          {MINDMAP_TOTAL_COUNTS.leaves} chủ đề thực chiến (Kho chuẩn{' '}
          {standardWordsCount.toLocaleString()} từ từ A1 đến C1
          {wordSummary.extraDecksCount > 0
            ? `, kèm ${wordSummary.extraDecksCount} bộ thẻ mở rộng / cá nhân (${wordSummary.extraWordsCount.toLocaleString()} từ)`
            : ''}
          ).
        </p>
      </div>

      <VocabularyMindmapTree
        decks={decks}
        deckProgressMap={deckProgressMap}
        basePath="/flashcards"
        initialBranchId={initialBranchId}
        initialLeafSlug={initialLeafSlug}
      />
    </div>
  );
}

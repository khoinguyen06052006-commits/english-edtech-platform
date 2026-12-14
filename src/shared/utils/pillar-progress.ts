import { CEFRLevel, Deck } from '@/core/entities/flashcard.entity';
import { GRAMMAR_LEVEL_META } from '@/core/entities/grammar.entity';
import {
  MindmapLeafTopic,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';
import { CURATED_READING_PASSAGES } from '@/shared/data/graded-reading-passages';
import { CURATED_GRAMMAR_TOPICS } from '@/shared/data/grammar-curriculum-116';

export interface PillarBranchProgress {
  completedTopics: number;
  totalTopics: number;
}

export interface PillarLevelProgress {
  completed: number;
  total: number;
}

export interface DashboardPillarProgress {
  mindmapByBranch: Record<string, PillarBranchProgress>;
  readingByLevel: Record<CEFRLevel, PillarLevelProgress>;
  grammarByLevel: Record<CEFRLevel, PillarLevelProgress>;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function createEmptyPillarProgress(): DashboardPillarProgress {
  const mindmapByBranch: Record<string, PillarBranchProgress> = {};
  for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
    const totalTopics = branch.subBranches.reduce(
      (sum, sb) => sum + sb.leaves.length,
      0
    );
    mindmapByBranch[branch.id] = {
      completedTopics: 0,
      totalTopics,
    };
  }

  const readingByLevel = {} as Record<CEFRLevel, PillarLevelProgress>;
  const grammarByLevel = {} as Record<CEFRLevel, PillarLevelProgress>;

  for (const lvl of LEVELS) {
    const curatedReadingCount = CURATED_READING_PASSAGES.filter(
      (p) => p.cefrLevel === lvl
    ).length;
    readingByLevel[lvl] = {
      completed: 0,
      total: curatedReadingCount,
    };

    const grammarMeta = GRAMMAR_LEVEL_META.find((m) => m.level === lvl);
    grammarByLevel[lvl] = {
      completed: 0,
      total: grammarMeta?.expectedCount ?? 0,
    };
  }

  return {
    mindmapByBranch,
    readingByLevel,
    grammarByLevel,
  };
}

export type MindmapMatchableDeck = Pick<
  Deck,
  'id' | 'slug' | 'title' | 'topic' | 'cardsCount'
>;

export interface MindmapWordSummary {
  mindmapTopicsMatched: number;
  mindmapWordsCount: number;
  extraDecksCount: number;
  extraWordsCount: number;
}

export function findMatchedDeckForLeaf<
  T extends Pick<Deck, 'slug' | 'title' | 'topic'>
>(leaf: MindmapLeafTopic, deckBySlug: Map<string, T>, allDecks: T[]): T | null {
  const exact = deckBySlug.get(leaf.slug);
  if (exact) return exact;

  const cleanLeafTitle = leaf.title.toLowerCase();
  const parenMatch = leaf.title.match(/\(([^)]+)\)/);
  const enTitle = parenMatch?.[1]?.toLowerCase() ?? '';

  for (const d of allDecks) {
    const titleLower = d.title.toLowerCase();
    const topicLower = d.topic.toLowerCase();
    if (
      titleLower === cleanLeafTitle ||
      (enTitle && (titleLower.includes(enTitle) || topicLower.includes(enTitle)))
    ) {
      return d;
    }
  }
  return null;
}

export function computeMindmapWordSummary<T extends MindmapMatchableDeck>(
  decks: T[]
): MindmapWordSummary {
  const deckBySlug = new Map(decks.map((d) => [d.slug, d]));
  const matchedDeckIds = new Set<string>();
  let mindmapTopicsMatched = 0;
  let mindmapWordsCount = 0;

  for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
    for (const subBranch of branch.subBranches) {
      for (const leaf of subBranch.leaves) {
        const matched = findMatchedDeckForLeaf(leaf, deckBySlug, decks);
        if (matched) {
          mindmapTopicsMatched += 1;
          if (!matchedDeckIds.has(matched.id)) {
            matchedDeckIds.add(matched.id);
            mindmapWordsCount += matched.cardsCount;
          }
        }
      }
    }
  }

  let extraDecksCount = 0;
  let extraWordsCount = 0;
  for (const d of decks) {
    if (!matchedDeckIds.has(d.id)) {
      extraDecksCount += 1;
      extraWordsCount += d.cardsCount;
    }
  }

  return {
    mindmapTopicsMatched,
    mindmapWordsCount,
    extraDecksCount,
    extraWordsCount,
  };
}

export function computeMindmapBranchProgress(
  decks: Array<Pick<Deck, 'id' | 'slug' | 'title' | 'topic'>>,
  learnedDeckIds: Set<string>
): Record<string, PillarBranchProgress> {
  const fullDecks = decks as Deck[];
  const deckBySlug = new Map(fullDecks.map((d) => [d.slug, d]));
  const result: Record<string, PillarBranchProgress> = {};

  for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
    let totalTopics = 0;
    let completedTopics = 0;

    for (const subBranch of branch.subBranches) {
      for (const leaf of subBranch.leaves) {
        totalTopics += 1;
        const matchedDeck = findMatchedDeckForLeaf(leaf, deckBySlug, fullDecks);
        if (matchedDeck && learnedDeckIds.has(matchedDeck.id)) {
          completedTopics += 1;
        }
      }
    }

    result[branch.id] = {
      completedTopics,
      totalTopics,
    };
  }

  return result;
}

/**
 * Merges guest/local browser Reading & Grammar completion records with SSR Supabase counts
 * so learners always see accurate progress bars both logged-in and in demo/guest mode.
 */
export function mergeClientPillarProgress(
  base: DashboardPillarProgress,
  localReadingProgress: Record<string, { status: 'in_progress' | 'completed' }>,
  localGrammarProgress: Record<
    string,
    { status: 'not_started' | 'learning' | 'mastered' }
  >
): DashboardPillarProgress {
  const readingByLevel = { ...base.readingByLevel };
  const grammarByLevel = { ...base.grammarByLevel };

  const localReadingCompleted = new Map<CEFRLevel, number>();
  const readingSlugToLevel = new Map(
    CURATED_READING_PASSAGES.map((p) => [p.slug, p.cefrLevel])
  );
  for (const [slug, rec] of Object.entries(localReadingProgress)) {
    if (rec.status !== 'completed') continue;
    const lvl = readingSlugToLevel.get(slug);
    if (lvl) {
      localReadingCompleted.set(lvl, (localReadingCompleted.get(lvl) ?? 0) + 1);
    }
  }

  const localGrammarMastered = new Map<CEFRLevel, number>();
  const grammarSlugToLevel = new Map(
    CURATED_GRAMMAR_TOPICS.map((t) => [t.slug, t.cefrLevel])
  );
  for (const [slug, rec] of Object.entries(localGrammarProgress)) {
    if (rec.status !== 'mastered') continue;
    const lvl = grammarSlugToLevel.get(slug);
    if (lvl) {
      localGrammarMastered.set(lvl, (localGrammarMastered.get(lvl) ?? 0) + 1);
    }
  }

  for (const lvl of LEVELS) {
    const baseRead = base.readingByLevel[lvl];
    readingByLevel[lvl] = {
      total: baseRead.total,
      completed: Math.min(
        baseRead.total,
        Math.max(baseRead.completed, localReadingCompleted.get(lvl) ?? 0)
      ),
    };

    const baseGram = base.grammarByLevel[lvl];
    grammarByLevel[lvl] = {
      total: baseGram.total,
      completed: Math.min(
        baseGram.total,
        Math.max(baseGram.completed, localGrammarMastered.get(lvl) ?? 0)
      ),
    };
  }

  return {
    mindmapByBranch: base.mindmapByBranch,
    readingByLevel,
    grammarByLevel,
  };
}

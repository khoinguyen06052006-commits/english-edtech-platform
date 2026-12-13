import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  computePassageWordCount,
  ReadingCategory,
  ReadingComprehensionQuestion,
  ReadingGrammarHighlight,
  ReadingParagraph,
  ReadingPassage,
  ReadingProgressStatus,
  ReadingVocabularyNote,
  UserReadingProgress,
} from '@/core/entities/reading.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { Database } from '@/infrastructure/supabase/database.types';
import {
  CURATED_READING_PASSAGES,
  getCuratedPassageBySlug,
} from '@/shared/data/graded-reading-passages';
import { attachGrammarLinksToHighlights } from '@/shared/utils/grammar-matcher';

type PassageRow = Database['public']['Tables']['reading_passages']['Row'];
type ProgressRow = Database['public']['Tables']['user_reading_progress']['Row'];

export function mapPassageRowToEntity(row: PassageRow): ReadingPassage {
  const paragraphs = (Array.isArray(row.paragraphs)
    ? row.paragraphs
    : []) as unknown as ReadingParagraph[];
  const vocabularyNotes = (Array.isArray(row.vocabulary_notes)
    ? row.vocabulary_notes
    : []) as unknown as ReadingVocabularyNote[];
  const rawGrammarHighlights = (Array.isArray(row.grammar_highlights)
    ? row.grammar_highlights
    : []) as unknown as ReadingGrammarHighlight[];
  const cefrLevel = row.cefr_level as CEFRLevel;
  const grammarHighlights = attachGrammarLinksToHighlights(
    rawGrammarHighlights,
    cefrLevel
  );
  const comprehensionQuestions = (Array.isArray(row.comprehension_questions)
    ? row.comprehension_questions
    : []) as unknown as ReadingComprehensionQuestion[];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleVi: row.title_vi,
    cefrLevel,
    category: row.category as ReadingCategory,
    summaryVi: row.summary_vi,
    estimatedMinutes: row.estimated_minutes,
    wordCount:
      row.word_count > 0 ? row.word_count : computePassageWordCount(paragraphs),
    paragraphs,
    vocabularyNotes,
    grammarHighlights,
    comprehensionQuestions,
    isPublic: row.is_public,
    createdAt: row.created_at,
  };
}

export function mapProgressRowToEntity(row: ProgressRow): UserReadingProgress {
  return {
    id: row.id,
    userId: row.user_id,
    passageId: row.passage_id,
    status: row.status as ReadingProgressStatus,
    quizScore: row.quiz_score,
    savedWordsCount: row.saved_words_count,
    completedAt: row.completed_at,
  };
}

export interface ReadingCatalogData {
  passages: ReadingPassage[];
  progressByPassageId: Record<string, UserReadingProgress>;
  progressBySlug: Record<string, UserReadingProgress>;
  isAuthenticated: boolean;
  isFromDatabase: boolean;
}

const LEVEL_ORDER: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

function mergePassagesPreferringDb(
  dbPassages: ReadingPassage[],
  curated: ReadingPassage[]
): ReadingPassage[] {
  const bySlug = new Map<string, ReadingPassage>();
  for (const p of curated) {
    bySlug.set(p.slug, p);
  }
  for (const dbp of dbPassages) {
    bySlug.set(dbp.slug, dbp);
  }
  return Array.from(bySlug.values()).sort((a, b) => {
    const lvlDiff = LEVEL_ORDER[a.cefrLevel] - LEVEL_ORDER[b.cefrLevel];
    if (lvlDiff !== 0) return lvlDiff;
    return a.title.localeCompare(b.title);
  });
}

/**
 * Fetches public reading passages from Supabase (merged with curated offline fallback
 * so all 36 curated passages are always accessible even before running SQL seed),
 * along with the signed-in user's completion/score records.
 */
export async function fetchReadingCatalogData(): Promise<ReadingCatalogData> {
  if (!isSupabaseConfigured()) {
    return {
      passages: CURATED_READING_PASSAGES,
      progressByPassageId: {},
      progressBySlug: {},
      isAuthenticated: false,
      isFromDatabase: false,
    };
  }

  try {
    const { supabase } = createServerContainer();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: rows, error } = await supabase
      .from('reading_passages')
      .select('*')
      .eq('is_public', true)
      .order('cefr_level', { ascending: true })
      .order('created_at', { ascending: false });

    const dbPassages = !error && rows ? rows.map(mapPassageRowToEntity) : [];
    const passages =
      dbPassages.length > 0
        ? mergePassagesPreferringDb(dbPassages, CURATED_READING_PASSAGES)
        : CURATED_READING_PASSAGES;

    const progressByPassageId: Record<string, UserReadingProgress> = {};
    const progressBySlug: Record<string, UserReadingProgress> = {};

    if (user && !error) {
      const { data: progressRows } = await supabase
        .from('user_reading_progress')
        .select('*')
        .eq('user_id', user.id);

      const idToSlug = new Map(passages.map((p) => [p.id, p.slug]));
      for (const prow of progressRows ?? []) {
        const entity = mapProgressRowToEntity(prow);
        progressByPassageId[entity.passageId] = entity;
        const slug = idToSlug.get(entity.passageId);
        if (slug) {
          progressBySlug[slug] = entity;
        }
      }
    }

    return {
      passages,
      progressByPassageId,
      progressBySlug,
      isAuthenticated: Boolean(user),
      isFromDatabase: dbPassages.length > 0,
    };
  } catch (err) {
    console.warn('[fetchReadingCatalogData Fallback]', err);
    return {
      passages: CURATED_READING_PASSAGES,
      progressByPassageId: {},
      progressBySlug: {},
      isAuthenticated: false,
      isFromDatabase: false,
    };
  }
}

export interface ReadingPassageDetailData {
  passage: ReadingPassage | null;
  progress: UserReadingProgress | null;
  isAuthenticated: boolean;
  savedFrontTexts: string[];
  relatedPassages: Array<
    Pick<
      ReadingPassage,
      'slug' | 'title' | 'titleVi' | 'cefrLevel' | 'category' | 'estimatedMinutes'
    >
  >;
}

/**
 * Loads a single graded reading passage by slug plus user's reading progress and already-saved card words.
 */
export async function fetchReadingPassageBySlug(
  slug: string
): Promise<ReadingPassageDetailData> {
  let passage: ReadingPassage | null = null;
  let progress: UserReadingProgress | null = null;
  let isAuthenticated = false;
  let savedFrontTexts: string[] = [];

  if (isSupabaseConfigured()) {
    try {
      const { supabase } = createServerContainer();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);

      const { data: row, error } = await supabase
        .from('reading_passages')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (!error && row) {
        passage = mapPassageRowToEntity(row);
      }

      if (user) {
        if (passage) {
          const { data: prow } = await supabase
            .from('user_reading_progress')
            .select('*')
            .eq('user_id', user.id)
            .eq('passage_id', passage.id)
            .maybeSingle();

          if (prow) {
            progress = mapProgressRowToEntity(prow);
          }
        }

        // Load saved words from user's personal Reading Vocabulary deck so the UI disables duplicates
        const deckSlug = `reading-vocab-${user.id.slice(0, 8)}`;
        const { data: deckRow } = await supabase
          .from('decks')
          .select('id')
          .eq('slug', deckSlug)
          .maybeSingle();

        if (deckRow) {
          const { data: cardRows } = await supabase
            .from('cards')
            .select('front_text')
            .eq('deck_id', deckRow.id);

          savedFrontTexts = (cardRows ?? []).map((c) =>
            c.front_text.toLowerCase()
          );
        }
      }
    } catch (err) {
      console.warn('[fetchReadingPassageBySlug Fallback]', err);
    }
  }

  if (!passage) {
    const curated = getCuratedPassageBySlug(slug);
    if (curated) {
      passage = {
        ...curated,
        grammarHighlights: attachGrammarLinksToHighlights(
          curated.grammarHighlights,
          curated.cefrLevel
        ),
      };
    }
  }

  if (!passage) {
    return {
      passage: null,
      progress: null,
      isAuthenticated,
      savedFrontTexts: [],
      relatedPassages: [],
    };
  }

  let relatedPassages: ReadingPassageDetailData['relatedPassages'] = [];
  if (isSupabaseConfigured()) {
    try {
      const { supabase } = createServerContainer();
      const { data: relRows } = await supabase
        .from('reading_passages')
        .select('slug, title, title_vi, cefr_level, category, estimated_minutes')
        .eq('is_public', true)
        .eq('cefr_level', passage.cefrLevel)
        .neq('slug', passage.slug)
        .limit(3);

      if (relRows && relRows.length > 0) {
        relatedPassages = relRows.map((r) => ({
          slug: r.slug,
          title: r.title,
          titleVi: r.title_vi,
          cefrLevel: r.cefr_level as CEFRLevel,
          category: r.category as ReadingCategory,
          estimatedMinutes: r.estimated_minutes,
        }));
      }
    } catch {
      // Fallback gracefully
    }
  }

  if (relatedPassages.length === 0) {
    relatedPassages = CURATED_READING_PASSAGES.filter(
      (p) => p.slug !== passage!.slug && p.cefrLevel === passage!.cefrLevel
    )
      .slice(0, 3)
      .map((p) => ({
        slug: p.slug,
        title: p.title,
        titleVi: p.titleVi,
        cefrLevel: p.cefrLevel,
        category: p.category,
        estimatedMinutes: p.estimatedMinutes,
      }));
  }

  return {
    passage,
    progress,
    isAuthenticated,
    savedFrontTexts,
    relatedPassages,
  };
}

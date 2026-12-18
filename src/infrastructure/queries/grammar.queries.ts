import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  GrammarCategory,
  GrammarExample,
  GrammarExercise,
  GrammarProgressStatus,
  GrammarTopic,
  UserGrammarProgress,
} from '@/core/entities/grammar.entity';
import {
  normalizeCefrLevel,
  normalizeGrammarCategory,
} from '@/core/services/grammar-exercise-builder.service';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { Database } from '@/infrastructure/supabase/database.types';
import { ADVANCED_GRAMMAR_TOPICS } from '@/data/grammar-advanced';
import {
  CURATED_GRAMMAR_TOPICS,
  getCuratedGrammarTopicBySlug,
} from '@/shared/data/grammar-curriculum-116';

const ALL_CURATED_GRAMMAR_TOPICS: GrammarTopic[] = [
  ...CURATED_GRAMMAR_TOPICS,
  ...ADVANCED_GRAMMAR_TOPICS,
];

type GrammarTopicRow = Database['public']['Tables']['grammar_topics']['Row'];
type UserGrammarProgressRow =
  Database['public']['Tables']['user_grammar_progress']['Row'];

export function mapGrammarTopicRowToEntity(row: GrammarTopicRow): GrammarTopic {
  return {
    id: row.id,
    code: row.code,
    cefrLevel: normalizeCefrLevel(row.cefr_level),
    category: normalizeGrammarCategory(row.category) as GrammarCategory,
    slug: row.slug,
    titleEn: row.title_en,
    titleVi: row.title_vi,
    formula: row.formula,
    explanationVi: row.explanation_vi,
    examples: (Array.isArray(row.examples)
      ? row.examples
      : []) as unknown as GrammarExample[],
    commonMistakes: row.common_mistakes,
    exercises: (Array.isArray(row.exercises)
      ? row.exercises
      : []) as unknown as GrammarExercise[],
    relatedVocabSlugs: Array.isArray(row.related_vocab_slugs)
      ? row.related_vocab_slugs
      : [],
    position: row.position,
    isPublic: row.is_public,
    createdAt: row.created_at,
  };
}

export function mapGrammarProgressRowToEntity(
  row: UserGrammarProgressRow
): UserGrammarProgress {
  return {
    id: row.id,
    userId: row.user_id,
    topicId: row.topic_id,
    status: row.status as GrammarProgressStatus,
    bestScore: row.best_score,
    attemptsCount: row.attempts_count,
    lastPracticedAt: row.last_practiced_at,
  };
}

function mergeTopicsPreferringDb(
  dbTopics: GrammarTopic[],
  curated: GrammarTopic[]
): GrammarTopic[] {
  const bySlug = new Map<string, GrammarTopic>();
  for (const t of curated) {
    bySlug.set(t.slug, t);
  }
  for (const dbt of dbTopics) {
    bySlug.set(dbt.slug, dbt);
  }
  return Array.from(bySlug.values()).sort(
    (a, b) => a.position - b.position || a.code.localeCompare(b.code)
  );
}

export interface GrammarCatalogData {
  topics: GrammarTopic[];
  progressBySlug: Record<string, UserGrammarProgress>;
  isAuthenticated: boolean;
  isFromDatabase: boolean;
}

export async function fetchGrammarCatalogData(): Promise<GrammarCatalogData> {
  if (!isSupabaseConfigured()) {
    return {
      topics: ALL_CURATED_GRAMMAR_TOPICS,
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
      .from('grammar_topics')
      .select('*')
      .eq('is_public', true)
      .order('position', { ascending: true });

    const dbTopics = !error && rows ? rows.map(mapGrammarTopicRowToEntity) : [];
    const topics =
      dbTopics.length > 0
        ? mergeTopicsPreferringDb(dbTopics, ALL_CURATED_GRAMMAR_TOPICS)
        : ALL_CURATED_GRAMMAR_TOPICS;

    const progressBySlug: Record<string, UserGrammarProgress> = {};
    if (user && !error) {
      const { data: prowList } = await supabase
        .from('user_grammar_progress')
        .select('*')
        .eq('user_id', user.id);

      const idToSlug = new Map(topics.map((t) => [t.id, t.slug]));
      for (const prow of prowList ?? []) {
        const entity = mapGrammarProgressRowToEntity(prow);
        const slug = idToSlug.get(entity.topicId);
        if (slug) {
          progressBySlug[slug] = entity;
        }
      }
    }

    return {
      topics,
      progressBySlug,
      isAuthenticated: Boolean(user),
      isFromDatabase: dbTopics.length > 0,
    };
  } catch (err) {
    console.warn('[fetchGrammarCatalogData Fallback]', err);
    return {
      topics: ALL_CURATED_GRAMMAR_TOPICS,
      progressBySlug: {},
      isAuthenticated: false,
      isFromDatabase: false,
    };
  }
}

export interface GrammarTopicNeighbor {
  code: string;
  slug: string;
  titleVi: string;
  cefrLevel: CEFRLevel;
}

export interface GrammarTopicDetailData {
  topic: GrammarTopic | null;
  progress: UserGrammarProgress | null;
  prevTopic: GrammarTopicNeighbor | null;
  nextTopic: GrammarTopicNeighbor | null;
  isAuthenticated: boolean;
}

export async function fetchGrammarTopicBySlug(
  slug: string
): Promise<GrammarTopicDetailData> {
  const catalog = await fetchGrammarCatalogData();
  const idx = catalog.topics.findIndex((t) => t.slug === slug);

  const topic =
    idx >= 0
      ? catalog.topics[idx]!
      : ALL_CURATED_GRAMMAR_TOPICS.find((t) => t.slug === slug) ??
        getCuratedGrammarTopicBySlug(slug);
  if (!topic) {
    return {
      topic: null,
      progress: null,
      prevTopic: null,
      nextTopic: null,
      isAuthenticated: catalog.isAuthenticated,
    };
  }

  const prev = idx > 0 ? catalog.topics[idx - 1]! : null;
  const next =
    idx >= 0 && idx + 1 < catalog.topics.length ? catalog.topics[idx + 1]! : null;

  return {
    topic,
    progress: catalog.progressBySlug[topic.slug] ?? null,
    prevTopic: prev
      ? {
          code: prev.code,
          slug: prev.slug,
          titleVi: prev.titleVi,
          cefrLevel: prev.cefrLevel,
        }
      : null,
    nextTopic: next
      ? {
          code: next.code,
          slug: next.slug,
          titleVi: next.titleVi,
          cefrLevel: next.cefrLevel,
        }
      : null,
    isAuthenticated: catalog.isAuthenticated,
  };
}

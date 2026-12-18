import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import {
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';

export interface GalaxyStarPayload {
  id: string;
  deckId: string;
  deckTitle: string;
  branchId: MindmapBranchId;
  cefrLevel: string;
  frontText: string;
  backText: string;
  ipa: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  synonyms: string[];
  memoryState: 'new' | 'due' | 'mastered';
  retrievability: number;
  stability: number;
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  totalReviews: number;
  lapseCount: number;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
}

function buildLeafSlugToBranchMap(): Map<string, MindmapBranchId> {
  const map = new Map<string, MindmapBranchId>();
  for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
    for (const sb of branch.subBranches) {
      for (const leaf of sb.leaves) {
        map.set(leaf.slug.toLowerCase(), branch.id);
      }
    }
  }
  return map;
}

const LEAF_SLUG_TO_BRANCH = buildLeafSlugToBranchMap();

function resolveDeckBranchId(
  slug: string,
  topic: string,
  title: string
): MindmapBranchId {
  const slugLower = slug.toLowerCase();
  const exact = LEAF_SLUG_TO_BRANCH.get(slugLower);
  if (exact) return exact;

  const hay = `${slug} ${topic} ${title}`.toLowerCase();
  if (/(fruit|veg|food|cook|drink|cafe|animal|plant|flower|weather|nature|climate|disaster|energy|nature-food)/.test(hay)) {
    return 'nature-food';
  }
  if (/(body|health|medical|emotion|mood|personality|family|doctor|hospital|human-health)/.test(hay)) {
    return 'human-health';
  }
  if (/(home|house|kitchen|cloth|fashion|routine|hobby|lifestyle|home-lifestyle)/.test(hay)) {
    return 'home-lifestyle';
  }
  if (/(city|travel|transport|airport|hotel|shop|direction|restaurant|city-travel)/.test(hay)) {
    return 'city-travel';
  }
  if (/(job|career|business|office|finance|contract|toeic|work|meeting|interview|career-business)/.test(hay)) {
    return 'career-business';
  }
  if (/(tech|computer|internet|art|music|movie|sport|game|media|tech-arts)/.test(hay)) {
    return 'tech-arts';
  }
  if (/(society|science|law|politic|history|education|school|ielts|academic|space|society-science)/.test(hay)) {
    return 'society-science';
  }
  if (/(grammar|phrasal|idiom|collocation|preposition|adverb|conjunction|verb|pronoun|grammar-idioms)/.test(hay)) {
    return 'grammar-idioms';
  }

  // Deterministic spread across the 8 constellations for custom/core decks
  let hash = 0;
  for (let i = 0; i < slugLower.length; i += 1) {
    hash = (hash * 31 + slugLower.charCodeAt(i)) >>> 0;
  }
  return VOCABULARY_MINDMAP_BRANCHES[hash % VOCABULARY_MINDMAP_BRANCHES.length]!.id;
}

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ stars: [] as GalaxyStarPayload[] }, { headers });
  }

  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Vui lòng đăng nhập để mở Vũ Trụ Từ Vựng.' },
        { status: 401, headers }
      );
    }

    const [decksRes, progressRes] = await Promise.all([
      supabase
        .from('decks')
        .select('id, slug, title, topic, cefr_level, cards_count')
        .or(`is_public.eq.true,created_by.eq.${user.id}`)
        .gt('cards_count', 0)
        .limit(350),
      supabase
        .from('user_card_progress')
        .select('*')
        .eq('user_id', user.id)
        .limit(5000),
    ]);

    const decks = decksRes.data ?? [];
    const deckMap = new Map(
      decks.map((d) => [
        d.id,
        {
          title: d.title,
          cefrLevel: d.cefr_level,
          branchId: resolveDeckBranchId(d.slug, d.topic, d.title),
        },
      ])
    );

    const progressMap = new Map<
      string,
      (typeof progressRes.data extends Array<infer R> | null ? R : never) & {
        fsrs_stability?: number | null;
      }
    >();
    for (const row of progressRes.data ?? []) {
      progressMap.set(
        row.card_id,
        row as (typeof row) & { fsrs_stability?: number | null }
      );
    }

    const deckIds = decks.map((d) => d.id);
    if (deckIds.length === 0) {
      return NextResponse.json({ stars: [] as GalaxyStarPayload[] }, { headers });
    }

    // Fetch cards cleanly in paginated ranges (up to 4,500 cards)
    const allCards: Array<{
      id: string;
      deck_id: string;
      front_text: string;
      back_text: string;
      ipa: string | null;
      part_of_speech: string | null;
      example_sentence: string | null;
      synonyms: string[];
    }> = [];

    const PAGE_SIZE = 1000;
    for (let offset = 0; offset < 4500; offset += PAGE_SIZE) {
      const { data: batch } = await supabase
        .from('cards')
        .select(
          'id, deck_id, front_text, back_text, ipa, part_of_speech, example_sentence, synonyms'
        )
        .in('deck_id', deckIds)
        .order('id', { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);

      if (!batch || batch.length === 0) break;
      allCards.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }

    const nowMs = Date.now();
    const MS_PER_DAY = 24 * 60 * 60 * 1000;

    const stars: GalaxyStarPayload[] = allCards.map((c) => {
      const meta = deckMap.get(c.deck_id);
      const prog = progressMap.get(c.id);

      let memoryState: 'new' | 'due' | 'mastered' = 'new';
      let retrievability = 0;
      let stability = 0;

      if (prog && (prog.total_reviews > 0 || prog.repetitions > 0)) {
        stability =
          typeof prog.fsrs_stability === 'number' && prog.fsrs_stability > 0
            ? prog.fsrs_stability
            : Math.max(0.5, prog.interval_days || 1);

        const lastMs = prog.last_reviewed_at
          ? new Date(prog.last_reviewed_at).getTime()
          : nowMs;
        const elapsedDays = Math.max(0, (nowMs - lastMs) / MS_PER_DAY);
        retrievability = Math.max(
          0,
          Math.min(1, Math.pow(1 + (19 / 81) * (elapsedDays / stability), -0.5))
        );

        const nextReviewMs = prog.next_review_at
          ? new Date(prog.next_review_at).getTime()
          : nowMs;
        const isDue = nextReviewMs <= nowMs || retrievability < 0.8;

        if (!isDue && (prog.status === 'mastered' || stability >= 14)) {
          memoryState = 'mastered';
        } else if (isDue || prog.status === 'learning' || prog.status === 'relearning') {
          memoryState = 'due';
        } else {
          memoryState = 'mastered';
        }
      }

      return {
        id: c.id,
        deckId: c.deck_id,
        deckTitle: meta?.title ?? 'Flashcards',
        branchId: meta?.branchId ?? 'society-science',
        cefrLevel: meta?.cefrLevel ?? 'B1',
        frontText: c.front_text,
        backText: c.back_text,
        ipa: c.ipa,
        partOfSpeech: c.part_of_speech,
        exampleSentence: c.example_sentence,
        synonyms: c.synonyms ?? [],
        memoryState,
        retrievability: Number(retrievability.toFixed(3)),
        stability: Number(stability.toFixed(2)),
        repetitions: prog?.repetitions ?? 0,
        easeFactor: prog?.ease_factor ?? 2.5,
        intervalDays: prog?.interval_days ?? 0,
        totalReviews: prog?.total_reviews ?? 0,
        lapseCount: prog?.lapse_count ?? 0,
        nextReviewAt: prog?.next_review_at ?? null,
        lastReviewedAt: prog?.last_reviewed_at ?? null,
      };
    });

    return NextResponse.json({ stars }, { headers });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Không thể tải dữ liệu Vũ Trụ Từ Vựng.',
      },
      { status: 500, headers }
    );
  }
}

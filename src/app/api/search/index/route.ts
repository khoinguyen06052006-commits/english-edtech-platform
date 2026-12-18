import { NextRequest, NextResponse } from 'next/server';
import { ADVANCED_GRAMMAR_TOPICS } from '@/data/grammar-advanced';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { CURATED_READING_PASSAGES } from '@/shared/data/graded-reading-passages';
import { CURATED_GRAMMAR_TOPICS } from '@/shared/data/grammar-curriculum-116';

export interface SearchDeckIndexItem {
  id: string;
  slug: string;
  title: string;
  topic: string;
  cefrLevel: string;
  cardsCount: number;
}

export interface SearchGrammarIndexItem {
  code: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  formula: string;
  cefrLevel: string;
  category: string;
}

export interface SearchReadingIndexItem {
  slug: string;
  title: string;
  titleVi: string;
  cefrLevel: string;
  category: string;
}

export interface SearchCardIndexItem {
  id: string;
  deckId: string;
  frontText: string;
  backText: string;
  partOfSpeech: string | null;
  ipa: string | null;
}

export interface CommandSearchIndexResponse {
  decks: SearchDeckIndexItem[];
  grammarTopics: SearchGrammarIndexItem[];
  readingPassages: SearchReadingIndexItem[];
  cards: SearchCardIndexItem[];
}

function buildCuratedGrammarItems(): SearchGrammarIndexItem[] {
  const combined = [...CURATED_GRAMMAR_TOPICS, ...ADVANCED_GRAMMAR_TOPICS];
  const bySlug = new Map<string, SearchGrammarIndexItem>();
  for (const topic of combined) {
    bySlug.set(topic.slug, {
      code: topic.code,
      slug: topic.slug,
      titleVi: topic.titleVi,
      titleEn: topic.titleEn,
      formula: topic.formula,
      cefrLevel: topic.cefrLevel,
      category: topic.category,
    });
  }
  return Array.from(bySlug.values());
}

function buildCuratedReadingItems(): SearchReadingIndexItem[] {
  return CURATED_READING_PASSAGES.map((passage) => ({
    slug: passage.slug,
    title: passage.title,
    titleVi: passage.titleVi,
    cefrLevel: passage.cefrLevel,
    category: passage.category,
  }));
}

function sanitizeCardSearchQuery(raw: string): string {
  return raw
    .trim()
    .replace(/[%_,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 48);
}

export async function GET(request: NextRequest) {
  const cardsQ = request.nextUrl.searchParams.get('cardsQ');

  if (!isSupabaseConfigured()) {
    if (cardsQ) {
      return NextResponse.json({ cards: [] }, { status: 200 });
    }
    return NextResponse.json<CommandSearchIndexResponse>(
      {
        decks: [],
        grammarTopics: buildCuratedGrammarItems(),
        readingPassages: buildCuratedReadingItems(),
        cards: [],
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'private, max-age=60' },
      }
    );
  }

  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Vui lòng đăng nhập để tìm kiếm kho dữ liệu.' },
        { status: 401 }
      );
    }

    // Fast live card lookup mode when user types >= 2 characters
    if (cardsQ !== null) {
      const cleaned = sanitizeCardSearchQuery(cardsQ);
      if (cleaned.length < 2) {
        return NextResponse.json({ cards: [] as SearchCardIndexItem[] });
      }

      const { data: accessibleDecks } = await supabase
        .from('decks')
        .select('id')
        .or(`is_public.eq.true,created_by.eq.${user.id}`)
        .limit(300);

      const deckIds = (accessibleDecks ?? []).map((d) => d.id);
      if (deckIds.length === 0) {
        return NextResponse.json({ cards: [] as SearchCardIndexItem[] });
      }

      const pattern = `%${cleaned}%`;
      const { data: matchedCards } = await supabase
        .from('cards')
        .select('id, deck_id, front_text, back_text, part_of_speech, ipa')
        .in('deck_id', deckIds)
        .or(`front_text.ilike.${pattern},back_text.ilike.${pattern}`)
        .limit(30);

      const cards: SearchCardIndexItem[] = (matchedCards ?? []).map((row) => ({
        id: row.id,
        deckId: row.deck_id,
        frontText: row.front_text,
        backText: row.back_text,
        partOfSpeech: row.part_of_speech,
        ipa: row.ipa,
      }));

      return NextResponse.json(
        { cards },
        { headers: { 'Cache-Control': 'private, max-age=30' } }
      );
    }

    // Compact initial index load (only triggered lazily when user opens Ctrl+K)
    const [decksRes, grammarRes, readingRes] = await Promise.all([
      supabase
        .from('decks')
        .select('id, slug, title, topic, cefr_level, cards_count')
        .or(`is_public.eq.true,created_by.eq.${user.id}`)
        .order('cards_count', { ascending: false })
        .limit(240),
      supabase
        .from('grammar_topics')
        .select('code, slug, title_vi, title_en, formula, cefr_level, category')
        .eq('is_public', true)
        .order('position', { ascending: true })
        .limit(200),
      supabase
        .from('reading_passages')
        .select('slug, title, title_vi, cefr_level, category')
        .eq('is_public', true)
        .order('cefr_level', { ascending: true })
        .limit(260),
    ]);

    const decks: SearchDeckIndexItem[] = (decksRes.data ?? []).map((d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title,
      topic: d.topic,
      cefrLevel: d.cefr_level,
      cardsCount: d.cards_count,
    }));

    // Merge DB grammar topics with curated + advanced 140 topics
    const grammarMap = new Map<string, SearchGrammarIndexItem>();
    for (const item of buildCuratedGrammarItems()) {
      grammarMap.set(item.slug, item);
    }
    for (const row of grammarRes.data ?? []) {
      grammarMap.set(row.slug, {
        code: row.code,
        slug: row.slug,
        titleVi: row.title_vi,
        titleEn: row.title_en,
        formula: row.formula,
        cefrLevel: row.cefr_level,
        category: row.category,
      });
    }

    // Merge DB reading passages with curated fallback
    const readingMap = new Map<string, SearchReadingIndexItem>();
    for (const item of buildCuratedReadingItems()) {
      readingMap.set(item.slug, item);
    }
    for (const row of readingRes.data ?? []) {
      readingMap.set(row.slug, {
        slug: row.slug,
        title: row.title,
        titleVi: row.title_vi,
        cefrLevel: row.cefr_level,
        category: row.category,
      });
    }

    // Seed a lightweight sample of accessible cards (e.g. user's decks + top decks)
    const deckIdsForSeed = decks.slice(0, 40).map((d) => d.id);
    let cards: SearchCardIndexItem[] = [];
    if (deckIdsForSeed.length > 0) {
      const { data: cardRows } = await supabase
        .from('cards')
        .select('id, deck_id, front_text, back_text, part_of_speech, ipa')
        .in('deck_id', deckIdsForSeed)
        .limit(350);

      cards = (cardRows ?? []).map((row) => ({
        id: row.id,
        deckId: row.deck_id,
        frontText: row.front_text,
        backText: row.back_text,
        partOfSpeech: row.part_of_speech,
        ipa: row.ipa,
      }));
    }

    return NextResponse.json<CommandSearchIndexResponse>(
      {
        decks,
        grammarTopics: Array.from(grammarMap.values()),
        readingPassages: Array.from(readingMap.values()),
        cards,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'private, max-age=60' },
      }
    );
  } catch {
    return NextResponse.json<CommandSearchIndexResponse>(
      {
        decks: [],
        grammarTopics: buildCuratedGrammarItems(),
        readingPassages: buildCuratedReadingItems(),
        cards: [],
      },
      { status: 200 }
    );
  }
}

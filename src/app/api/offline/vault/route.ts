import { NextRequest, NextResponse } from 'next/server';
import { ADVANCED_GRAMMAR_TOPICS } from '@/data/grammar-advanced';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { CURATED_READING_PASSAGES } from '@/shared/data/graded-reading-passages';
import { CURATED_GRAMMAR_TOPICS } from '@/shared/data/grammar-curriculum-116';

export async function GET(request: NextRequest) {
  const resource = request.nextUrl.searchParams.get('resource') ?? 'decks';
  const offset = Math.max(
    0,
    Number.parseInt(request.nextUrl.searchParams.get('offset') ?? '0', 10) || 0
  );
  const limit = Math.max(
    50,
    Math.min(
      800,
      Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '500', 10) ||
        500
    )
  );

  const headers = { 'Cache-Control': 'no-store' };

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { items: [], hasMore: false, total: 0 },
      { status: 200, headers }
    );
  }

  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Vui lòng đăng nhập để tải gói học liệu ngoại tuyến.' },
        { status: 401, headers }
      );
    }

    if (resource === 'decks') {
      const { data, error } = await supabase
        .from('decks')
        .select('id, slug, title, description, goal, topic, cefr_level, cards_count, is_public')
        .or(`is_public.eq.true,created_by.eq.${user.id}`)
        .order('cards_count', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500, headers });
      }

      const items = (data ?? []).map((d) => ({
        id: d.id,
        slug: d.slug,
        title: d.title,
        description: d.description,
        goal: d.goal,
        topic: d.topic,
        cefrLevel: d.cefr_level,
        cardsCount: d.cards_count,
        isPublic: d.is_public,
      }));

      return NextResponse.json(
        { items, hasMore: items.length === limit, nextOffset: offset + items.length },
        { headers }
      );
    }

    if (resource === 'cards') {
      const { data: accessibleDecks } = await supabase
        .from('decks')
        .select('id')
        .or(`is_public.eq.true,created_by.eq.${user.id}`)
        .limit(350);

      const deckIds = (accessibleDecks ?? []).map((d) => d.id);
      if (deckIds.length === 0) {
        return NextResponse.json(
          { items: [], hasMore: false, total: 0 },
          { headers }
        );
      }

      const { data, count, error } = await supabase
        .from('cards')
        .select(
          'id, deck_id, front_text, back_text, part_of_speech, ipa, example_sentence, example_translation, synonyms',
          { count: 'exact' }
        )
        .in('deck_id', deckIds)
        .order('id', { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500, headers });
      }

      const items = (data ?? []).map((c) => ({
        id: c.id,
        deckId: c.deck_id,
        frontText: c.front_text,
        backText: c.back_text,
        partOfSpeech: c.part_of_speech,
        ipa: c.ipa,
        exampleSentence: c.example_sentence,
        exampleTranslation: c.example_translation,
        synonyms: c.synonyms ?? [],
      }));

      const total = count ?? offset + items.length;
      return NextResponse.json(
        {
          items,
          total,
          hasMore: offset + items.length < total && items.length > 0,
          nextOffset: offset + items.length,
        },
        { headers }
      );
    }

    if (resource === 'passages') {
      const { data } = await supabase
        .from('reading_passages')
        .select('slug, title, title_vi, cefr_level, category, summary_vi, word_count, paragraphs')
        .eq('is_public', true)
        .order('cefr_level', { ascending: true })
        .range(offset, offset + limit - 1);

      const bySlug = new Map<string, Record<string, unknown>>();
      for (const p of CURATED_READING_PASSAGES) {
        bySlug.set(p.slug, {
          slug: p.slug,
          title: p.title,
          titleVi: p.titleVi,
          cefrLevel: p.cefrLevel,
          category: p.category,
          summaryVi: p.summaryVi,
          wordCount: p.wordCount,
          paragraphs: p.paragraphs,
        });
      }
      for (const row of data ?? []) {
        bySlug.set(row.slug, {
          slug: row.slug,
          title: row.title,
          titleVi: row.title_vi,
          cefrLevel: row.cefr_level,
          category: row.category,
          summaryVi: row.summary_vi,
          wordCount: row.word_count,
          paragraphs: row.paragraphs,
        });
      }

      const items = Array.from(bySlug.values());
      return NextResponse.json(
        { items, hasMore: false, total: items.length },
        { headers }
      );
    }

    if (resource === 'grammar') {
      const { data } = await supabase
        .from('grammar_topics')
        .select('code, slug, cefr_level, category, title_en, title_vi, formula, explanation_vi, common_mistakes')
        .eq('is_public', true)
        .order('position', { ascending: true })
        .limit(250);

      const bySlug = new Map<string, Record<string, unknown>>();
      for (const g of [...CURATED_GRAMMAR_TOPICS, ...ADVANCED_GRAMMAR_TOPICS]) {
        bySlug.set(g.slug, {
          code: g.code,
          slug: g.slug,
          cefrLevel: g.cefrLevel,
          category: g.category,
          titleEn: g.titleEn,
          titleVi: g.titleVi,
          formula: g.formula,
          explanationVi: g.explanationVi,
          commonMistakes: g.commonMistakes,
        });
      }
      for (const row of data ?? []) {
        bySlug.set(row.slug, {
          code: row.code,
          slug: row.slug,
          cefrLevel: row.cefr_level,
          category: row.category,
          titleEn: row.title_en,
          titleVi: row.title_vi,
          formula: row.formula,
          explanationVi: row.explanation_vi,
          commonMistakes: row.common_mistakes,
        });
      }

      const items = Array.from(bySlug.values());
      return NextResponse.json(
        { items, hasMore: false, total: items.length },
        { headers }
      );
    }

    return NextResponse.json(
      { error: 'Unknown resource parameter' },
      { status: 400, headers }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Không thể xuất gói học liệu ngoại tuyến.',
      },
      { status: 500, headers }
    );
  }
}

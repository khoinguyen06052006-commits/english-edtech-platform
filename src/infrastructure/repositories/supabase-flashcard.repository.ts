import { SupabaseClient } from '@supabase/supabase-js';
import {
  Card,
  Deck,
  DeckLevel,
  DueFlashcardItem,
  UserCardProgress,
} from '@/core/entities/flashcard.entity';
import {
  BatchCreateCardsResult,
  CreateCardInput,
  CreateDeckInput,
  DeckFilter,
  ICardRepository,
  IDeckRepository,
  IUserCardProgressRepository,
  UpsertCardProgressInput,
} from '@/core/repositories/flashcard.repository';
import { Database } from '@/infrastructure/supabase/database.types';
import {
  mapCardRowToEntity,
  mapDeckRowToEntity,
  mapProgressRowToEntity,
} from './mappers/flashcard.mapper';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SupabaseDeckRepository implements IDeckRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findAccessibleDecks(filter?: DeckFilter): Promise<Deck[]> {
    let query = this.supabase
      .from('decks')
      .select('*')
      .order('created_at', { ascending: false });

    if (filter?.goal) {
      query = query.eq('goal', filter.goal);
    }
    if (filter?.cefrLevel) {
      query = query.eq('cefr_level', filter.cefrLevel);
    }
    if (filter?.topic) {
      query = query.eq('topic', filter.topic);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapDeckRowToEntity);
  }

  async findById(deckIdOrSlug: string): Promise<Deck | null> {
    const column = UUID_REGEX.test(deckIdOrSlug) ? 'id' : 'slug';
    const { data, error } = await this.supabase
      .from('decks')
      .select('*')
      .eq(column, deckIdOrSlug)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapDeckRowToEntity(data) : null;
  }

  async createDeck(input: CreateDeckInput): Promise<Deck> {
    const { data: created, error } = await this.supabase
      .from('decks')
      .insert({
        slug: input.slug,
        title: input.title,
        description: input.description ?? null,
        goal: input.goal,
        topic: input.topic,
        cefr_level: input.cefrLevel,
        exam_tag: input.examTag ?? null,
        is_public: input.isPublic ?? false,
        created_by: input.createdBy,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapDeckRowToEntity(created);
  }

  async findOrCreatePersonalDeck(input: CreateDeckInput): Promise<Deck> {
    const { data: existing, error: findError } = await this.supabase
      .from('decks')
      .select('*')
      .eq('slug', input.slug)
      .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (existing) return mapDeckRowToEntity(existing);

    return this.createDeck(input);
  }
}

export class SupabaseCardRepository implements ICardRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findById(cardId: string): Promise<Card | null> {
    const { data, error } = await this.supabase
      .from('cards')
      .select('*')
      .eq('id', cardId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapCardRowToEntity(data) : null;
  }

  async findByDeckId(deckId: string): Promise<Card[]> {
    const pageSize = 1000;
    const allRows: Database['public']['Tables']['cards']['Row'][] = [];
    let from = 0;

    while (true) {
      const { data, error } = await this.supabase
        .from('cards')
        .select('*')
        .eq('deck_id', deckId)
        .order('position', { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) throw new Error(error.message);
      const batch = data ?? [];
      allRows.push(...batch);
      if (batch.length < pageSize) break;
      from += pageSize;
    }

    return allRows.map(mapCardRowToEntity);
  }

  async findByDeckIds(deckIds: string[]): Promise<Card[]> {
    const uniqueIds = Array.from(new Set(deckIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const { data, error } = await this.supabase
      .from('cards')
      .select('*')
      .in('deck_id', uniqueIds)
      .order('position', { ascending: true })
      .limit(600);

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapCardRowToEntity);
  }

  async findByIds(cardIds: string[]): Promise<Card[]> {
    const uniqueIds = Array.from(new Set(cardIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const { data, error } = await this.supabase
      .from('cards')
      .select('*')
      .in('id', uniqueIds);

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapCardRowToEntity);
  }

  async findPublicByLevels(
    levels: DeckLevel[],
    limit = 200
  ): Promise<Card[]> {
    const uniqueLevels = Array.from(new Set(levels));
    if (uniqueLevels.length === 0) return [];

    const { data: deckRows, error: deckError } = await this.supabase
      .from('decks')
      .select('id')
      .in('cefr_level', uniqueLevels)
      .limit(100);

    if (deckError) throw new Error(deckError.message);

    const deckIds = (deckRows ?? []).map((d) => d.id);
    if (deckIds.length === 0) return [];

    const { data: cardRows, error: cardError } = await this.supabase
      .from('cards')
      .select('*')
      .in('deck_id', deckIds)
      .limit(limit);

    if (cardError) throw new Error(cardError.message);
    return (cardRows ?? []).map(mapCardRowToEntity);
  }

  async findByFrontTexts(words: string[]): Promise<Card[]> {
    const variants = Array.from(
      new Set(
        words
          .map((w) => w.trim())
          .filter(Boolean)
          .flatMap((w) => [w, w.toLowerCase()])
      )
    ).slice(0, 80);

    if (variants.length === 0) return [];

    const { data, error } = await this.supabase
      .from('cards')
      .select('*')
      .in('front_text', variants)
      .limit(120);

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapCardRowToEntity);
  }

  async findDistractorPool(options?: {
    excludeDeckIds?: string[];
    levels?: DeckLevel[];
    limit?: number;
  }): Promise<Card[]> {
    const limit = options?.limit ?? 160;
    const excludeSet = new Set(options?.excludeDeckIds ?? []);

    let deckQuery = this.supabase
      .from('decks')
      .select('id, cefr_level')
      .eq('is_public', true)
      .gt('cards_count', 0)
      .limit(60);

    if (options?.levels && options.levels.length > 0) {
      deckQuery = deckQuery.in('cefr_level', options.levels);
    }

    const { data: deckRows, error: deckErr } = await deckQuery;
    if (deckErr) throw new Error(deckErr.message);

    let targetDeckIds = (deckRows ?? [])
      .map((d) => d.id)
      .filter((id) => !excludeSet.has(id));

    // If level-scoped filter returned nothing, broaden to any public deck
    if (targetDeckIds.length === 0 && options?.levels?.length) {
      const { data: fallbackDecks } = await this.supabase
        .from('decks')
        .select('id')
        .eq('is_public', true)
        .gt('cards_count', 0)
        .limit(40);
      targetDeckIds = (fallbackDecks ?? [])
        .map((d) => d.id)
        .filter((id) => !excludeSet.has(id));
    }

    if (targetDeckIds.length === 0) return [];

    const { data: cards, error: cardErr } = await this.supabase
      .from('cards')
      .select('*')
      .in('deck_id', targetDeckIds.slice(0, 25))
      .limit(limit);

    if (cardErr) throw new Error(cardErr.message);
    return (cards ?? []).map(mapCardRowToEntity);
  }

  async createCardIfNotExists(input: CreateCardInput): Promise<Card> {
    const normalizedFront = input.frontText.trim();
    const { data: existing, error: findError } = await this.supabase
      .from('cards')
      .select('*')
      .eq('deck_id', input.deckId)
      .ilike('front_text', normalizedFront)
      .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (existing) return mapCardRowToEntity(existing);

    let nextPosition = input.position;
    if (nextPosition === undefined) {
      const { data: lastCard } = await this.supabase
        .from('cards')
        .select('position')
        .eq('deck_id', input.deckId)
        .order('position', { ascending: false })
        .limit(1)
        .maybeSingle();
      nextPosition = (lastCard?.position ?? 0) + 1;
    }

    const { data: created, error: createError } = await this.supabase
      .from('cards')
      .insert({
        deck_id: input.deckId,
        front_text: normalizedFront,
        back_text: input.backText.trim(),
        part_of_speech: input.partOfSpeech ?? null,
        ipa: input.ipa ?? null,
        example_sentence: input.exampleSentence ?? null,
        example_translation: input.exampleTranslation ?? null,
        synonyms: input.synonyms ?? [],
        usage_note: input.usageNote ?? null,
        audio_url: input.audioUrl ?? null,
        position: nextPosition,
      })
      .select('*')
      .single();

    if (createError) throw new Error(createError.message);
    return mapCardRowToEntity(created);
  }

  async createCardsBatch(
    deckId: string,
    inputs: CreateCardInput[]
  ): Promise<BatchCreateCardsResult> {
    if (inputs.length === 0) {
      return { inserted: [], skippedCount: 0 };
    }

    const { data: existingRows, error: fetchError } = await this.supabase
      .from('cards')
      .select('front_text, position')
      .eq('deck_id', deckId);

    if (fetchError) throw new Error(fetchError.message);

    const existingKeys = new Set<string>();
    let maxPosition = 0;

    for (const row of existingRows ?? []) {
      existingKeys.add(row.front_text.trim().toLowerCase());
      if (row.position > maxPosition) {
        maxPosition = row.position;
      }
    }

    const rowsToInsert: Database['public']['Tables']['cards']['Insert'][] = [];
    let skippedCount = 0;

    for (const item of inputs) {
      const normalizedFront = item.frontText.trim();
      const key = normalizedFront.toLowerCase();

      if (!normalizedFront || existingKeys.has(key)) {
        skippedCount += 1;
        continue;
      }

      existingKeys.add(key);
      maxPosition += 1;

      rowsToInsert.push({
        deck_id: deckId,
        front_text: normalizedFront,
        back_text: item.backText.trim(),
        part_of_speech: item.partOfSpeech ?? null,
        ipa: item.ipa ?? null,
        example_sentence: item.exampleSentence ?? null,
        example_translation: item.exampleTranslation ?? null,
        synonyms: item.synonyms ?? [],
        usage_note: item.usageNote ?? null,
        audio_url: item.audioUrl ?? null,
        position: maxPosition,
      });
    }

    if (rowsToInsert.length === 0) {
      return { inserted: [], skippedCount };
    }

    const { data: createdRows, error: insertError } = await this.supabase
      .from('cards')
      .insert(rowsToInsert)
      .select('*');

    if (insertError) throw new Error(insertError.message);

    return {
      inserted: (createdRows ?? []).map(mapCardRowToEntity),
      skippedCount,
    };
  }

  async deleteCard(cardId: string): Promise<void> {
    const { error } = await this.supabase
      .from('cards')
      .delete()
      .eq('id', cardId);

    if (error) throw new Error(error.message);
  }
}

export class SupabaseUserCardProgressRepository
  implements IUserCardProgressRepository
{
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findByUserAndCard(
    userId: string,
    cardId: string
  ): Promise<UserCardProgress | null> {
    const { data, error } = await this.supabase
      .from('user_card_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('card_id', cardId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapProgressRowToEntity(data) : null;
  }

  async findWeakOrStudiedProgress(
    userId: string,
    limit = 60
  ): Promise<UserCardProgress[]> {
    const { data, error } = await this.supabase
      .from('user_card_progress')
      .select('*')
      .eq('user_id', userId)
      .order('lapse_count', { ascending: false })
      .order('last_reviewed_at', { ascending: false })
      .limit(limit * 2);

    if (error) throw new Error(error.message);

    const nowMs = Date.now();
    const mapped = (data ?? []).map(mapProgressRowToEntity);

    // Prioritize cards with lapses / low lastQuality / relearning / overdue first
    const scorePriority = (p: UserCardProgress): number => {
      let score = 0;
      if (p.lapseCount > 0) score += 100 + p.lapseCount * 10;
      if (p.lastQuality !== null && p.lastQuality < 3) score += 80;
      if (p.status === 'relearning') score += 60;
      if (p.status === 'learning') score += 40;
      if (p.nextReviewAt.getTime() <= nowMs) score += 25;
      if (p.status === 'review') score += 10;
      return score;
    };

    return mapped
      .sort((a, b) => scorePriority(b) - scorePriority(a))
      .slice(0, limit);
  }

  private async fetchDeckCardsAndProgress(
    userId: string,
    deckId: string
  ): Promise<{
    cards: Card[];
    progressMap: Map<string, UserCardProgress>;
  }> {
    const pageSize = 1000;
    const cardRows: Database['public']['Tables']['cards']['Row'][] = [];
    const progressRows: Database['public']['Tables']['user_card_progress']['Row'][] = [];

    let cardFrom = 0;
    while (true) {
      const { data, error } = await this.supabase
        .from('cards')
        .select('*')
        .eq('deck_id', deckId)
        .order('position', { ascending: true })
        .range(cardFrom, cardFrom + pageSize - 1);

      if (error) throw new Error(error.message);
      const batch = data ?? [];
      cardRows.push(...batch);
      if (batch.length < pageSize) break;
      cardFrom += pageSize;
    }

    let progressFrom = 0;
    while (true) {
      const { data, error } = await this.supabase
        .from('user_card_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('deck_id', deckId)
        .range(progressFrom, progressFrom + pageSize - 1);

      if (error) throw new Error(error.message);
      const batch = data ?? [];
      progressRows.push(...batch);
      if (batch.length < pageSize) break;
      progressFrom += pageSize;
    }

    const progressMap = new Map<string, UserCardProgress>();
    for (const row of progressRows) {
      const entity = mapProgressRowToEntity(row);
      progressMap.set(entity.cardId, entity);
    }

    return {
      cards: cardRows.map(mapCardRowToEntity),
      progressMap,
    };
  }

  async findDueQueueForDeck(
    userId: string,
    deckId: string,
    limit?: number,
    asOf: Date = new Date()
  ): Promise<DueFlashcardItem[]> {
    const { dueQueue } = await this.findAllDeckStudyItems(userId, deckId, asOf);
    return typeof limit === 'number' ? dueQueue.slice(0, limit) : dueQueue;
  }

  async findAllDeckStudyItems(
    userId: string,
    deckId: string,
    asOf: Date = new Date()
  ): Promise<{
    dueQueue: DueFlashcardItem[];
    allCardsQueue: DueFlashcardItem[];
  }> {
    const { cards, progressMap } = await this.fetchDeckCardsAndProgress(
      userId,
      deckId
    );

    const dueItems: DueFlashcardItem[] = [];
    const newItems: DueFlashcardItem[] = [];
    const scheduledItems: DueFlashcardItem[] = [];

    for (const card of cards) {
      const progress = progressMap.get(card.id) ?? null;

      if (!progress) {
        newItems.push({ card, progress: null });
      } else if (progress.nextReviewAt.getTime() <= asOf.getTime()) {
        dueItems.push({ card, progress });
      } else {
        scheduledItems.push({ card, progress });
      }
    }

    dueItems.sort(
      (a, b) =>
        (a.progress?.nextReviewAt.getTime() ?? 0) -
        (b.progress?.nextReviewAt.getTime() ?? 0)
    );

    const dueQueue = [...dueItems, ...newItems];
    // Preserve full deck coverage: overdue due cards, new cards, then already-scheduled cards
    const allCardsQueue = [...dueItems, ...newItems, ...scheduledItems];

    return { dueQueue, allCardsQueue };
  }

  async upsertProgress(
    input: UpsertCardProgressInput
  ): Promise<UserCardProgress> {
    const { data, error } = await this.supabase
      .from('user_card_progress')
      .upsert(
        {
          user_id: input.userId,
          card_id: input.cardId,
          deck_id: input.deckId,
          status: input.status,
          repetitions: input.repetitions,
          ease_factor: input.easeFactor,
          interval_days: input.intervalDays,
          last_quality: input.lastQuality,
          next_review_at: input.nextReviewAt.toISOString(),
          last_reviewed_at: input.lastReviewedAt.toISOString(),
          total_reviews: input.totalReviews,
          lapse_count: input.lapseCount,
        },
        { onConflict: 'user_id,card_id' }
      )
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapProgressRowToEntity(data);
  }
}

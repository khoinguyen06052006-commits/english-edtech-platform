import { SupabaseClient } from '@supabase/supabase-js';
import { GenerateVocabQuizUseCase } from '@/application/use-cases/quiz/generate-vocab-quiz.use-case';
import { Deck } from '@/core/entities/flashcard.entity';
import { mapDeckRowToEntity } from '@/infrastructure/repositories/mappers/flashcard.mapper';
import { mapQuestionEntityToInsertRow } from '@/infrastructure/repositories/mappers/quiz.mapper';
import {
  SupabaseCardRepository,
  SupabaseDeckRepository,
  SupabaseUserCardProgressRepository,
} from '@/infrastructure/repositories/supabase-flashcard.repository';
import { SupabaseQuizAttemptRepository } from '@/infrastructure/repositories/supabase-quiz.repository';
import { Database } from '@/infrastructure/supabase/database.types';

export interface SeedSampleVocabQuizzesResult {
  createdCount: number;
  skippedCount: number;
  createdQuizSlugs: string[];
}

function selectRepresentativeDecks(decks: Deck[], maxCount: number): Deck[] {
  const curatedDecks: Deck[] = [];
  const coreByLevel = new Map<string, Deck>();

  for (const deck of decks) {
    if (deck.slug.startsWith('mistake-bank-') || deck.cardsCount < 4) {
      continue;
    }

    if (deck.slug.startsWith('core-vocabulary-')) {
      if (!coreByLevel.has(deck.cefrLevel)) {
        coreByLevel.set(deck.cefrLevel, deck);
      }
      continue;
    }

    curatedDecks.push(deck);
  }

  const orderedLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const coreSamples: Deck[] = [];
  for (const lvl of orderedLevels) {
    const match = coreByLevel.get(lvl);
    if (match) coreSamples.push(match);
  }

  const combined = [...curatedDecks, ...coreSamples];
  return combined.slice(0, maxCount);
}

/**
 * Idempotently generates published sample vocabulary quizzes in `public.quizzes` & `public.questions`
 * for major public vocabulary decks so unauthenticated guests can try them right away.
 */
export async function seedSampleVocabQuizzes(
  adminClient: SupabaseClient<Database>,
  options?: { maxDecks?: number; questionCount?: number }
): Promise<SeedSampleVocabQuizzesResult> {
  const maxDecks = options?.maxDecks ?? 12;
  const defaultQuestions = options?.questionCount ?? 10;

  const { data: deckRows, error: deckErr } = await adminClient
    .from('decks')
    .select('*')
    .eq('is_public', true)
    .gte('cards_count', 4)
    .order('cards_count', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(80);

  if (deckErr) {
    throw new Error(`Không thể tải danh sách deck mẫu: ${deckErr.message}`);
  }

  const candidateDecks = selectRepresentativeDecks(
    (deckRows ?? []).map(mapDeckRowToEntity),
    maxDecks
  );

  if (candidateDecks.length === 0) {
    return { createdCount: 0, skippedCount: 0, createdQuizSlugs: [] };
  }

  const expectedSlugs = candidateDecks.map(
    (d) => `sample-vocab-${d.slug.slice(0, 48)}`
  );

  const { data: existingQuizzes, error: existingErr } = await adminClient
    .from('quizzes')
    .select('slug')
    .in('slug', expectedSlugs);

  if (existingErr) {
    throw new Error(`Không thể kiểm tra quizzes hiện có: ${existingErr.message}`);
  }

  const existingSlugSet = new Set((existingQuizzes ?? []).map((q) => q.slug));

  const generateUseCase = new GenerateVocabQuizUseCase(
    new SupabaseDeckRepository(adminClient),
    new SupabaseCardRepository(adminClient),
    new SupabaseUserCardProgressRepository(adminClient),
    new SupabaseQuizAttemptRepository(adminClient)
  );

  let createdCount = 0;
  let skippedCount = 0;
  const createdQuizSlugs: string[] = [];

  for (const deck of candidateDecks) {
    const slug = `sample-vocab-${deck.slug.slice(0, 48)}`;
    if (existingSlugSet.has(slug)) {
      skippedCount += 1;
      continue;
    }

    const questionCount = Math.min(
      15,
      Math.max(4, Math.min(defaultQuestions, deck.cardsCount))
    );

    const generated = await generateUseCase.execute({
      sourceMode: 'decks',
      deckIds: [deck.id],
      questionMode: 'mixed',
      questionCount,
    });

    const { error: quizInsertErr } = await adminClient.from('quizzes').insert({
      id: generated.quizId,
      slug,
      title: `Bài Test Từ Vựng: ${deck.title}`,
      description: `Đề kiểm tra ${generated.questions.length} câu tổng hợp trực tiếp từ bộ thẻ "${deck.title}" (${deck.cefrLevel}). Dành cho cả khách trải nghiệm ngay!`,
      goal: deck.goal,
      skill: 'vocabulary',
      cefr_level: generated.cefrLevel,
      exam_tag: deck.examTag,
      topic: deck.topic,
      deck_id: deck.id,
      time_limit_seconds: generated.timeLimitSeconds,
      pass_score_percent: 70,
      is_published: true,
    });

    if (quizInsertErr) {
      throw new Error(
        `Không thể tạo đề mẫu cho deck ${deck.slug}: ${quizInsertErr.message}`
      );
    }

    const questionRows = generated.questions.map((q) =>
      mapQuestionEntityToInsertRow(q, generated.quizId)
    );

    const { error: qInsertErr } = await adminClient
      .from('questions')
      .insert(questionRows);

    if (qInsertErr) {
      await adminClient.from('quizzes').delete().eq('id', generated.quizId);
      throw new Error(
        `Không thể nạp câu hỏi mẫu cho ${slug}: ${qInsertErr.message}`
      );
    }

    createdCount += 1;
    createdQuizSlugs.push(slug);
  }

  return {
    createdCount,
    skippedCount,
    createdQuizSlugs,
  };
}

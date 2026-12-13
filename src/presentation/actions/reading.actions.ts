'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { CEFRLevel, PART_OF_SPEECH_VALUES } from '@/core/entities/flashcard.entity';
import { normalizePartOfSpeechTag } from '@/core/services/vocab-sanitization.service';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SaveReadingWordSchema = z.object({
  passageId: z.string().min(1),
  passageSlug: z.string().min(1),
  word: z.string().trim().min(1).max(120),
  meaningVi: z.string().trim().min(1).max(400),
  ipa: z.string().trim().max(120).optional().nullable(),
  partOfSpeech: z.string().trim().max(40).optional().nullable(),
  exampleSentence: z.string().trim().max(500).optional().nullable(),
  exampleTranslation: z.string().trim().max(500).optional().nullable(),
  synonyms: z.array(z.string().trim()).max(8).optional(),
  cefrLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).default('B1'),
});

const CompleteReadingPassageSchema = z.object({
  passageId: z.string().min(1),
  passageSlug: z.string().min(1),
  scorePercent: z.number().min(0).max(100),
  savedWordsCount: z.number().int().min(0).optional(),
});

async function resolveDatabasePassageId(
  passageId: string,
  slug: string
): Promise<string | null> {
  const { supabase } = createServerContainer();
  if (UUID_REGEX.test(passageId)) {
    const { data } = await supabase
      .from('reading_passages')
      .select('id')
      .eq('id', passageId)
      .maybeSingle();
    if (data?.id) return data.id;
  }

  const { data: bySlug } = await supabase
    .from('reading_passages')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  return bySlug?.id ?? null;
}

export async function saveReadingWordToFlashcardAction(input: {
  passageId: string;
  passageSlug: string;
  word: string;
  meaningVi: string;
  ipa?: string | null;
  partOfSpeech?: string | null;
  exampleSentence?: string | null;
  exampleTranslation?: string | null;
  synonyms?: string[];
  cefrLevel?: CEFRLevel;
}): Promise<
  ActionResult<{
    deckId: string;
    cardId: string;
    savedWord: string;
  }>
> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }
  const { user, supabase } = auth;

  const parsed = SaveReadingWordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Thông tin từ vựng lưu Flashcard không hợp lệ.',
    };
  }

  try {
    const { repositories } = createServerContainer();

    const deck = await repositories.deckRepository.findOrCreatePersonalDeck({
      slug: `reading-vocab-${user.id.slice(0, 8)}`,
      title: 'Từ vựng từ Bài Đọc',
      description:
        'Kho từ vựng bạn đã đánh dấu và lưu lại trực tiếp trong khi luyện đọc phân cấp A1–C2.',
      goal: 'vocabulary',
      topic: 'Reading Comprehension Vocabulary',
      cefrLevel: parsed.data.cefrLevel,
      examTag: null,
      isPublic: false,
      createdBy: user.id,
    });

    const normalizedPos = parsed.data.partOfSpeech
      ? normalizePartOfSpeechTag(parsed.data.partOfSpeech, parsed.data.word)
      : PART_OF_SPEECH_VALUES[0];

    const card = await repositories.cardRepository.createCardIfNotExists({
      deckId: deck.id,
      frontText: parsed.data.word,
      backText: parsed.data.meaningVi,
      partOfSpeech: normalizedPos,
      ipa: parsed.data.ipa ?? null,
      exampleSentence: parsed.data.exampleSentence ?? null,
      exampleTranslation: parsed.data.exampleTranslation ?? null,
      synonyms: parsed.data.synonyms ?? [],
      usageNote: `Lưu từ bài đọc: ${parsed.data.passageSlug}`,
    });

    try {
      const dbPassageId = await resolveDatabasePassageId(
        parsed.data.passageId,
        parsed.data.passageSlug
      );
      if (dbPassageId) {
        const { data: existing } = await supabase
          .from('user_reading_progress')
          .select('id, saved_words_count, status, quiz_score, completed_at')
          .eq('user_id', user.id)
          .eq('passage_id', dbPassageId)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('user_reading_progress')
            .update({ saved_words_count: existing.saved_words_count + 1 })
            .eq('id', existing.id);
        } else {
          await supabase.from('user_reading_progress').insert({
            user_id: user.id,
            passage_id: dbPassageId,
            status: 'in_progress',
            saved_words_count: 1,
          });
        }
      }
    } catch {
      // Non-blocking if migration 0004_graded_reading_system hasn't been applied
    }

    revalidatePath('/flashcards');
    revalidatePath(`/flashcards/${deck.id}`);
    revalidatePath(`/reading/${parsed.data.passageSlug}`);

    return {
      ok: true,
      data: {
        deckId: deck.id,
        cardId: card.id,
        savedWord: card.frontText,
      },
    };
  } catch (err) {
    console.error('[saveReadingWordToFlashcardAction]', err);
    return {
      ok: false,
      error: 'Không thể lưu từ vào Flashcard lúc này. Vui lòng thử lại.',
    };
  }
}

export async function completeReadingPassageAction(input: {
  passageId: string;
  passageSlug: string;
  scorePercent: number;
  savedWordsCount?: number;
}): Promise<
  ActionResult<{
    status: 'completed';
    quizScore: number;
    currentStreak?: number;
  }>
> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }
  const { user, supabase } = auth;

  const parsed = CompleteReadingPassageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Dữ liệu hoàn thành bài đọc không hợp lệ.',
    };
  }

  const roundedScore = Math.round(parsed.data.scorePercent);

  try {
    try {
      const dbPassageId = await resolveDatabasePassageId(
        parsed.data.passageId,
        parsed.data.passageSlug
      );

      if (dbPassageId) {
        const { data: existing } = await supabase
          .from('user_reading_progress')
          .select('id, quiz_score, saved_words_count')
          .eq('user_id', user.id)
          .eq('passage_id', dbPassageId)
          .maybeSingle();

        const bestScore =
          existing?.quiz_score != null
            ? Math.max(existing.quiz_score, roundedScore)
            : roundedScore;

        const savedCount =
          parsed.data.savedWordsCount ?? existing?.saved_words_count ?? 0;

        if (existing) {
          await supabase
            .from('user_reading_progress')
            .update({
              status: 'completed',
              quiz_score: bestScore,
              saved_words_count: savedCount,
              completed_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
        } else {
          await supabase.from('user_reading_progress').insert({
            user_id: user.id,
            passage_id: dbPassageId,
            status: 'completed',
            quiz_score: bestScore,
            saved_words_count: savedCount,
            completed_at: new Date().toISOString(),
          });
        }
      }
    } catch {
      // Non-blocking if migration 0004_graded_reading_system hasn't been applied
    }

    const streakResult = await recordStudyActivity(user.id, 1, roundedScore);

    revalidatePath('/reading');
    revalidatePath(`/reading/${parsed.data.passageSlug}`);
    revalidatePath('/profile');
    revalidatePath('/dashboard');
    revalidatePath('/');

    return {
      ok: true,
      data: {
        status: 'completed',
        quizScore: roundedScore,
        currentStreak: streakResult?.currentStreak,
      },
    };
  } catch (err) {
    console.error('[completeReadingPassageAction]', err);
    return {
      ok: false,
      error: 'Không thể lưu kết quả bài đọc. Vui lòng thử lại.',
    };
  }
}

export async function markReadingInProgressAction(input: {
  passageId: string;
  passageSlug: string;
}): Promise<ActionResult<{ status: 'in_progress' | 'completed' }>> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }
  const { user, supabase } = auth;

  try {
    const dbPassageId = await resolveDatabasePassageId(
      input.passageId,
      input.passageSlug
    );
    if (!dbPassageId) {
      return { ok: true, data: { status: 'in_progress' } };
    }

    const { data: existing } = await supabase
      .from('user_reading_progress')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('passage_id', dbPassageId)
      .maybeSingle();

    if (existing) {
      return {
        ok: true,
        data: {
          status:
            existing.status === 'completed' ? 'completed' : 'in_progress',
        },
      };
    }

    await supabase.from('user_reading_progress').insert({
      user_id: user.id,
      passage_id: dbPassageId,
      status: 'in_progress',
      saved_words_count: 0,
    });

    return { ok: true, data: { status: 'in_progress' } };
  } catch {
    return { ok: true, data: { status: 'in_progress' } };
  }
}

'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const CompleteRoleplaySchema = z.object({
  scenarioId: z.string().trim().min(1).max(80),
  scorePercent: z.coerce.number().min(0).max(100),
  turnsCount: z.coerce.number().int().min(1).max(20),
});

const SaveRoleplayPhraseSchema = z.object({
  phrase: z.string().trim().min(1).max(220),
  meaningVi: z.string().trim().min(1).max(300),
  ipa: z.string().trim().max(220).optional().nullable(),
  usageNote: z.string().trim().max(400).optional().nullable(),
  exampleSentence: z.string().trim().max(400).optional().nullable(),
});

export async function completeRoleplaySessionAction(input: {
  scenarioId: string;
  scorePercent: number;
  turnsCount: number;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const parsed = CompleteRoleplaySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Dữ liệu phiên hội thoại không hợp lệ.' };
  }

  try {
    const stats = await recordStudyActivity(
      auth.user.id,
      Math.max(2, parsed.data.turnsCount),
      Math.round(parsed.data.scorePercent)
    );
    return {
      ok: true as const,
      currentStreak: stats?.currentStreak ?? null,
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể lưu tiến độ hội thoại lúc này.',
    };
  }
}

export async function saveRoleplayPhraseToFlashcardAction(input: {
  phrase: string;
  meaningVi: string;
  ipa?: string | null;
  usageNote?: string | null;
  exampleSentence?: string | null;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const parsed = SaveRoleplayPhraseSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Mẫu câu không hợp lệ.' };
  }

  try {
    const container = createServerContainer();
    const { supabase } = container;
    const userId = auth.user.id;
    const slug = `roleplay-phrases-${userId.slice(0, 8)}`;

    let deckId: string;
    const { data: existingDeck } = await supabase
      .from('decks')
      .select('id')
      .eq('created_by', userId)
      .eq('slug', slug)
      .maybeSingle();

    if (existingDeck) {
      deckId = existingDeck.id;
    } else {
      const { data: createdDeck, error: deckErr } = await supabase
        .from('decks')
        .insert({
          slug,
          title: 'Roleplay Phrases',
          description:
            'Các mẫu câu giao tiếp thực chiến lưu từ Hội thoại Phân nhánh (Roleplay).',
          goal: 'vocabulary',
          topic: 'Roleplay & Communication',
          cefr_level: 'ALL',
          is_public: false,
          created_by: userId,
          cards_count: 0,
        })
        .select('id')
        .single();

      if (deckErr || !createdDeck) {
        return {
          ok: false as const,
          error: deckErr?.message ?? 'Không thể tạo bộ thẻ Roleplay Phrases.',
        };
      }
      deckId = createdDeck.id;
    }

    const { data: existingCards } = await supabase
      .from('cards')
      .select('id, front_text')
      .eq('deck_id', deckId);

    const normalized = parsed.data.phrase.toLowerCase();
    const duplicate = (existingCards ?? []).find(
      (c) => c.front_text.trim().toLowerCase() === normalized
    );

    if (duplicate) {
      return { ok: true as const, alreadyExists: true, deckTitle: 'Roleplay Phrases' };
    }

    const { error: insertErr } = await supabase.from('cards').insert({
      deck_id: deckId,
      front_text: parsed.data.phrase,
      back_text: parsed.data.meaningVi,
      ipa: parsed.data.ipa ?? null,
      part_of_speech: 'phrase',
      example_sentence: parsed.data.exampleSentence ?? parsed.data.phrase,
      usage_note:
        parsed.data.usageNote ?? 'Lưu từ Hội thoại Phân nhánh Thực chiến',
      synonyms: [],
      position: (existingCards?.length ?? 0) + 1,
    });

    if (insertErr) {
      return { ok: false as const, error: insertErr.message };
    }

    await supabase
      .from('decks')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', deckId);

    revalidatePath('/flashcards');
    revalidatePath('/decks');

    return { ok: true as const, alreadyExists: false, deckTitle: 'Roleplay Phrases' };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể lưu mẫu câu vào Flashcard.',
    };
  }
}

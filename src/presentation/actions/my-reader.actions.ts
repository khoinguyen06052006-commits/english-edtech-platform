'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { AUTO_MY_READER_DECK_VALUE } from '@/domain/reading/custom-text-analyzer';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';

const ALLOWED_POS = new Set([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'interjection',
  'determiner',
  'phrase',
  'phrasal_verb',
  'collocation',
  'idiom',
]);

function normalizePosForDb(raw?: string | null): string | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase().replace(/\s+/g, '_');
  if (ALLOWED_POS.has(lower)) return lower;
  if (lower.startsWith('noun')) return 'noun';
  if (lower.startsWith('verb')) return 'verb';
  if (lower.startsWith('adj')) return 'adjective';
  if (lower.startsWith('adv')) return 'adverb';
  if (lower.startsWith('prep')) return 'preposition';
  if (lower.startsWith('conj')) return 'conjunction';
  if (lower.startsWith('pron')) return 'pronoun';
  if (lower.startsWith('interj')) return 'interjection';
  if (lower.startsWith('det')) return 'determiner';
  return 'phrase';
}

const SaveReaderWordSchema = z.object({
  word: z.string().trim().min(1, 'Thiếu từ vựng cần lưu.').max(120),
  meaningVi: z.string().trim().min(1, 'Vui lòng nhập nghĩa hoặc ghi chú cho từ.').max(300),
  ipa: z.string().trim().max(120).optional().nullable(),
  partOfSpeech: z.string().trim().max(40).optional().nullable(),
  exampleSentence: z.string().trim().max(500).optional().nullable(),
  synonyms: z.array(z.string().trim().max(60)).max(6).optional(),
  deckId: z.string().trim().optional(),
});

export async function saveReaderWordToPersonalDeckAction(input: {
  word: string;
  meaningVi: string;
  ipa?: string | null;
  partOfSpeech?: string | null;
  exampleSentence?: string | null;
  synonyms?: string[];
  deckId?: string;
}): Promise<{
  ok: boolean;
  deckId?: string;
  deckTitle?: string;
  alreadyExists?: boolean;
  createdNewDeck?: boolean;
  error?: string;
}> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const parsed = SaveReaderWordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Dữ liệu thẻ không hợp lệ.',
    };
  }

  const { word, meaningVi, ipa, partOfSpeech, exampleSentence, synonyms, deckId } =
    parsed.data;

  try {
    const container = createServerContainer();
    const { supabase } = container;
    const userId = auth.user.id;

    let targetDeckId: string | null = null;
    let targetDeckTitle = 'My Reader Vocab';
    let targetCardsCount = 0;
    let createdNewDeck = false;

    const wantsAutoDeck = !deckId || deckId === AUTO_MY_READER_DECK_VALUE;

    if (!wantsAutoDeck && deckId) {
      const { data: chosenDeck } = await supabase
        .from('decks')
        .select('id, title, cards_count, created_by')
        .eq('id', deckId)
        .maybeSingle();

      if (chosenDeck && chosenDeck.created_by === userId) {
        targetDeckId = chosenDeck.id;
        targetDeckTitle = chosenDeck.title;
        targetCardsCount = chosenDeck.cards_count;
      } else {
        return {
          ok: false,
          error: 'Bạn chỉ có thể lưu từ vào bộ thẻ cá nhân do mình tạo.',
        };
      }
    }

    if (!targetDeckId) {
      const autoSlug = `my-reader-vocab-${userId.slice(0, 8)}`;
      const { data: existingReaderDeck } = await supabase
        .from('decks')
        .select('id, title, cards_count')
        .eq('created_by', userId)
        .eq('slug', autoSlug)
        .maybeSingle();

      if (existingReaderDeck) {
        targetDeckId = existingReaderDeck.id;
        targetDeckTitle = existingReaderDeck.title;
        targetCardsCount = existingReaderDeck.cards_count;
      } else {
        const { data: createdDeck, error: createDeckError } = await supabase
          .from('decks')
          .insert({
            slug: autoSlug,
            title: 'My Reader Vocab',
            description:
              'Từ vựng lưu trực tiếp từ Phòng Đọc Văn Bản Tự Nhập (My Reader).',
            goal: 'vocabulary',
            topic: 'My Reader',
            cefr_level: 'ALL',
            is_public: false,
            created_by: userId,
            cards_count: 0,
          })
          .select('id, title, cards_count')
          .single();

        if (createDeckError || !createdDeck) {
          return {
            ok: false,
            error:
              createDeckError?.message ??
              'Không thể tự tạo bộ thẻ My Reader Vocab.',
          };
        }

        targetDeckId = createdDeck.id;
        targetDeckTitle = createdDeck.title;
        targetCardsCount = createdDeck.cards_count;
        createdNewDeck = true;
      }
    }

    // Deduplicate case-insensitively inside target deck
    const { data: existingCards } = await supabase
      .from('cards')
      .select('id, front_text')
      .eq('deck_id', targetDeckId);

    const normalizedWord = word.toLowerCase();
    const duplicate = (existingCards ?? []).find(
      (c) => c.front_text.trim().toLowerCase() === normalizedWord
    );

    if (duplicate) {
      return {
        ok: true,
        deckId: targetDeckId,
        deckTitle: targetDeckTitle,
        alreadyExists: true,
        createdNewDeck,
      };
    }

    const nextPosition = (existingCards?.length ?? targetCardsCount) + 1;

    const { error: insertCardError } = await supabase.from('cards').insert({
      deck_id: targetDeckId,
      front_text: word,
      back_text: meaningVi,
      ipa: ipa || null,
      part_of_speech: normalizePosForDb(partOfSpeech),
      example_sentence: exampleSentence || null,
      synonyms: synonyms ?? [],
      usage_note: 'Lưu từ Phòng Đọc Văn Bản Tự Nhập (My Reader)',
      position: nextPosition,
    });

    if (insertCardError) {
      return { ok: false, error: insertCardError.message };
    }

    await supabase
      .from('decks')
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetDeckId);

    revalidatePath('/flashcards');
    revalidatePath('/decks');
    revalidatePath('/my-reader');

    return {
      ok: true,
      deckId: targetDeckId,
      deckTitle: targetDeckTitle,
      alreadyExists: false,
      createdNewDeck,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể lưu thẻ vào Flashcard cá nhân.',
    };
  }
}

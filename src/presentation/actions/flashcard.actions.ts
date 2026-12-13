'use server';

import { revalidatePath } from 'next/cache';
import {
  AddCardToDeckSchema,
  BulkAddCardsSchema,
  CreateDeckSchema,
  DeckCategory,
  SubmitCardReviewSchema,
} from '@/application/dtos/flashcard.dto';
import { BatchCreateCardsResult } from '@/core/repositories/flashcard.repository';
import {
  Card,
  CEFRLevel,
  Deck,
  StudyRating,
  UserCardProgress,
} from '@/core/entities/flashcard.entity';
import { DomainError } from '@/core/errors/domain.error';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function submitCardReviewAction(input: {
  cardId: string;
  deckId: string;
  rating: StudyRating;
}): Promise<ActionResult<UserCardProgress>> {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'DEMO_MODE' };
    }

    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, error: 'DEMO_MODE' };
    }

    const parsed = SubmitCardReviewSchema.safeParse({
      userId: user.id,
      cardId: input.cardId,
      rating: input.rating,
    });

    if (!parsed.success) {
      return { ok: false, error: 'Dữ liệu đánh giá không hợp lệ.' };
    }

    const progress = await useCases.submitCardReview.execute(parsed.data);
    await recordStudyActivity(user.id, 1, null).catch((err) => {
      console.warn('[Streak Update Warning]', err);
    });

    revalidatePath(`/decks/${input.deckId}/study`);
    revalidatePath(`/flashcards/${input.deckId}/study`);
    revalidatePath('/decks');
    revalidatePath('/flashcards');
    revalidatePath('/profile');

    return { ok: true, data: progress };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : 'Không thể cập nhật tiến độ thẻ.';
    return { ok: false, error: message };
  }
}

export async function createDeckAction(input: {
  title: string;
  description?: string;
  cefrLevel: CEFRLevel;
  category: DeckCategory;
  isPublic: boolean;
}): Promise<ActionResult<Deck>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        ok: false,
        error: 'Chưa cấu hình kết nối Supabase trong .env.local.',
      };
    }

    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: 'Vui lòng đăng nhập để tạo bộ thẻ mới.',
      };
    }

    const parsed = CreateDeckSchema.safeParse({
      userId: user.id,
      ...input,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? 'Thông tin bộ thẻ không hợp lệ.',
      };
    }

    const deck = await useCases.createDeck.execute(parsed.data);

    revalidatePath('/flashcards');
    revalidatePath('/decks');
    revalidatePath('/profile');

    return { ok: true, data: deck };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : err instanceof Error
        ? err.message
        : 'Không thể tạo bộ thẻ mới.';
    return { ok: false, error: message };
  }
}

export async function addCardToDeckAction(input: {
  deckId: string;
  word: string;
  ipa?: string;
  partOfSpeech?: string;
  meaningVi: string;
  exampleEn?: string;
  exampleVi?: string;
  synonyms?: string[];
  usageNote?: string;
}): Promise<ActionResult<Card>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        ok: false,
        error: 'Chưa cấu hình kết nối Supabase trong .env.local.',
      };
    }

    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: 'Vui lòng đăng nhập để thêm từ vựng mới.',
      };
    }

    const parsed = AddCardToDeckSchema.safeParse({
      userId: user.id,
      ...input,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? 'Dữ liệu thẻ từ vựng không hợp lệ.',
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const card = await useCases.addCardToDeck.execute({
      ...parsed.data,
      isAdmin: profile?.role === 'admin',
    });

    revalidatePath(`/flashcards/${input.deckId}`);
    revalidatePath(`/decks/${input.deckId}`);
    revalidatePath(`/flashcards/${input.deckId}/study`);
    revalidatePath(`/decks/${input.deckId}/study`);
    revalidatePath('/flashcards');
    revalidatePath('/decks');

    return { ok: true, data: card };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : err instanceof Error
        ? err.message
        : 'Không thể lưu thẻ từ vựng mới.';
    return { ok: false, error: message };
  }
}

export async function deleteCardFromDeckAction(input: {
  cardId: string;
  deckId: string;
}): Promise<ActionResult<{ cardId: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'Chưa cấu hình Supabase.' };
    }

    const { supabase, repositories } = createServerContainer();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { ok: false, error: 'Vui lòng đăng nhập.' };
    }

    await repositories.cardRepository.deleteCard(input.cardId);

    revalidatePath(`/flashcards/${input.deckId}`);
    revalidatePath(`/decks/${input.deckId}`);
    revalidatePath('/flashcards');
    revalidatePath('/decks');

    return { ok: true, data: { cardId: input.cardId } };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Không thể xóa thẻ từ vựng.';
    return { ok: false, error: message };
  }
}

export async function bulkAddCardsToDeckAction(input: {
  deckId: string;
  cards: Array<{
    word: string;
    ipa?: string;
    partOfSpeech?: string;
    meaningVi: string;
    exampleEn?: string;
    exampleVi?: string;
    synonyms?: string[];
  }>;
}): Promise<ActionResult<BatchCreateCardsResult>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        ok: false,
        error: 'Chưa cấu hình kết nối Supabase trong .env.local.',
      };
    }

    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: 'Vui lòng đăng nhập để nhập thẻ hàng loạt.',
      };
    }

    const parsed = BulkAddCardsSchema.safeParse({
      userId: user.id,
      deckId: input.deckId,
      cards: input.cards,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          'Danh sách thẻ nhập hàng loạt không hợp lệ.',
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const result = await useCases.bulkAddCards.execute({
      ...parsed.data,
      isAdmin: profile?.role === 'admin',
    });

    revalidatePath(`/flashcards/${input.deckId}`);
    revalidatePath(`/decks/${input.deckId}`);
    revalidatePath(`/flashcards/${input.deckId}/study`);
    revalidatePath(`/decks/${input.deckId}/study`);
    revalidatePath('/flashcards');
    revalidatePath('/decks');

    return { ok: true, data: result };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : err instanceof Error
        ? err.message
        : 'Không thể lưu danh sách thẻ vào Supabase.';
    return { ok: false, error: message };
  }
}

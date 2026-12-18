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
import {
  clampRequestRetention,
  scheduleFsrsReview,
  SchedulerMode,
} from '@/domain/srs/fsrs-engine';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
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
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }
    const { user } = auth;
    const { useCases } = createServerContainer();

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

export interface SubmitCardReviewFsrsInput {
  cardId: string;
  deckId: string;
  rating: StudyRating;
  schedulerMode?: SchedulerMode;
  requestRetention?: number;
  clientUpdatedAt?: string;
}

export interface SubmitCardReviewFsrsResult {
  progress: UserCardProgress;
  schedulerModeUsed: SchedulerMode;
  fsrsStability?: number;
  fsrsDifficulty?: number;
  fsrsScheduledDays?: number;
  fsrsColumnsPendingMigration?: boolean;
  skippedAsStale?: boolean;
}

/**
 * Dual-mode SM-2 / FSRS card review action with:
 * - Last-write-wins check via `clientUpdatedAt` for offline sync queue replays.
 * - Graceful fallback to core SM-2 columns if migration `0007_fsrs_and_offline_sync.sql`
 *   has not yet been run on Supabase (never throws or crashes the learning UI).
 */
export async function submitCardReviewWithFsrsAction(
  input: SubmitCardReviewFsrsInput
): Promise<ActionResult<SubmitCardReviewFsrsResult>> {
  try {
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }

    const mode: SchedulerMode = input.schedulerMode === 'fsrs' ? 'fsrs' : 'sm2';
    const retention = clampRequestRetention(input.requestRetention ?? 0.9);
    const clientTs = input.clientUpdatedAt
      ? new Date(input.clientUpdatedAt)
      : new Date();
    const effectiveNow = Number.isNaN(clientTs.getTime())
      ? new Date()
      : clientTs;

    const { supabase, useCases, repositories } = createServerContainer();
    const userId = auth.user.id;

    // Fetch existing row to check last-write-wins & hydrate FSRS state
    const existing = await repositories.progressRepository.findByUserAndCard(
      userId,
      input.cardId
    );

    if (
      existing?.lastReviewedAt &&
      input.clientUpdatedAt &&
      existing.lastReviewedAt.getTime() > effectiveNow.getTime() + 1000
    ) {
      return {
        ok: true,
        data: {
          progress: existing,
          schedulerModeUsed: mode,
          skippedAsStale: true,
        },
      };
    }

    if (mode === 'sm2') {
      const progress = await useCases.submitCardReview.execute({
        userId,
        cardId: input.cardId,
        rating: input.rating,
      });

      await recordStudyActivity(userId, 1, null).catch(() => {});

      revalidatePath(`/decks/${input.deckId}/study`);
      revalidatePath(`/flashcards/${input.deckId}/study`);
      revalidatePath('/profile');

      return {
        ok: true,
        data: {
          progress,
          schedulerModeUsed: 'sm2',
        },
      };
    }

    // FSRS mode: read optional FSRS columns defensively (safe even pre-migration 0007)
    interface DbFsrsColumnsRow {
      fsrs_stability?: number | null;
      fsrs_difficulty?: number | null;
      fsrs_elapsed_days?: number | null;
      fsrs_scheduled_days?: number | null;
      fsrs_lapses?: number | null;
      fsrs_state?: number | null;
      fsrs_last_review?: string | null;
    }

    let dbFsrsRow: DbFsrsColumnsRow | null = null;
    let fsrsColumnsPendingMigration = false;

    const untypedProgressTable = supabase.from(
      'user_card_progress'
    ) as unknown as {
      select: (cols: string) => {
        eq: (
          col: string,
          val: string
        ) => {
          eq: (
            col2: string,
            val2: string
          ) => {
            maybeSingle: () => Promise<{
              data: DbFsrsColumnsRow | null;
              error: { message?: string } | null;
            }>;
          };
        };
      };
      update: (payload: Record<string, unknown>) => {
        eq: (
          col: string,
          val: string
        ) => Promise<{ error: { message?: string } | null }>;
      };
    };

    const { data: fsrsSelectData, error: fsrsSelectErr } =
      await untypedProgressTable
        .select(
          'fsrs_stability, fsrs_difficulty, fsrs_elapsed_days, fsrs_scheduled_days, fsrs_lapses, fsrs_state, fsrs_last_review'
        )
        .eq('user_id', userId)
        .eq('card_id', input.cardId)
        .maybeSingle();

    if (fsrsSelectErr) {
      fsrsColumnsPendingMigration = true;
    } else if (fsrsSelectData) {
      dbFsrsRow = fsrsSelectData;
    }

    const fsrsOutcome = scheduleFsrsReview(
      existing
        ? {
            repetitions: existing.repetitions,
            easeFactor: existing.easeFactor,
            intervalDays: existing.intervalDays,
            totalReviews: existing.totalReviews,
            lapseCount: existing.lapseCount,
            status: existing.status,
            nextReviewAt: existing.nextReviewAt,
            lastReviewedAt: existing.lastReviewedAt,
            fsrsStability: dbFsrsRow?.fsrs_stability ?? null,
            fsrsDifficulty: dbFsrsRow?.fsrs_difficulty ?? null,
            fsrsElapsedDays: dbFsrsRow?.fsrs_elapsed_days ?? null,
            fsrsScheduledDays: dbFsrsRow?.fsrs_scheduled_days ?? null,
            fsrsLapses: dbFsrsRow?.fsrs_lapses ?? null,
            fsrsState: dbFsrsRow?.fsrs_state ?? null,
            fsrsLastReview: dbFsrsRow?.fsrs_last_review ?? null,
          }
        : null,
      input.rating,
      retention,
      effectiveNow
    );

    const ratingQuality =
      input.rating === 'again'
        ? 1
        : input.rating === 'hard'
          ? 3
          : input.rating === 'good'
            ? 4
            : 5;

    // Persist core SM-2-compatible progress columns first (always succeeds)
    const corePayload = {
      user_id: userId,
      card_id: input.cardId,
      deck_id: input.deckId,
      status: fsrsOutcome.status,
      repetitions: fsrsOutcome.reps,
      ease_factor: existing?.easeFactor ?? 2.5,
      interval_days: Math.max(0, Math.round(fsrsOutcome.intervalDays)),
      last_quality: ratingQuality,
      next_review_at: fsrsOutcome.nextReviewAt.toISOString(),
      last_reviewed_at: effectiveNow.toISOString(),
      total_reviews: (existing?.totalReviews ?? 0) + 1,
      lapse_count: fsrsOutcome.lapses,
      updated_at: new Date().toISOString(),
    };

    const { data: upsertedCore, error: upsertCoreErr } = await supabase
      .from('user_card_progress')
      .upsert(corePayload, { onConflict: 'user_id,card_id' })
      .select('*')
      .single();

    if (upsertCoreErr || !upsertedCore) {
      return {
        ok: false,
        error: upsertCoreErr?.message ?? 'Không thể lưu tiến độ FSRS.',
      };
    }

    // Attempt to persist FSRS metadata columns if migration 0007 is applied
    if (!fsrsColumnsPendingMigration) {
      const { error: fsrsUpdateErr } = await untypedProgressTable
        .update({
          scheduler_mode: 'fsrs',
          fsrs_stability: fsrsOutcome.stability,
          fsrs_difficulty: fsrsOutcome.difficulty,
          fsrs_elapsed_days: fsrsOutcome.elapsedDays,
          fsrs_scheduled_days: fsrsOutcome.scheduledDays,
          fsrs_lapses: fsrsOutcome.lapses,
          fsrs_state: fsrsOutcome.state,
          fsrs_last_review: effectiveNow.toISOString(),
          client_updated_at: effectiveNow.toISOString(),
        })
        .eq('id', upsertedCore.id);

      if (fsrsUpdateErr) {
        fsrsColumnsPendingMigration = true;
      }
    }

    await recordStudyActivity(userId, 1, null).catch(() => {});

    revalidatePath(`/decks/${input.deckId}/study`);
    revalidatePath(`/flashcards/${input.deckId}/study`);
    revalidatePath('/profile');

    const progress: UserCardProgress = {
      id: upsertedCore.id,
      userId: upsertedCore.user_id,
      cardId: upsertedCore.card_id,
      deckId: upsertedCore.deck_id,
      status: upsertedCore.status,
      repetitions: upsertedCore.repetitions,
      easeFactor: upsertedCore.ease_factor,
      intervalDays: upsertedCore.interval_days,
      lastQuality: (upsertedCore.last_quality ?? null) as UserCardProgress['lastQuality'],
      nextReviewAt: new Date(upsertedCore.next_review_at),
      lastReviewedAt: upsertedCore.last_reviewed_at
        ? new Date(upsertedCore.last_reviewed_at)
        : null,
      totalReviews: upsertedCore.total_reviews,
      lapseCount: upsertedCore.lapse_count,
      createdAt: new Date(upsertedCore.created_at),
      updatedAt: new Date(upsertedCore.updated_at),
    };

    return {
      ok: true,
      data: {
        progress,
        schedulerModeUsed: 'fsrs',
        fsrsStability: fsrsOutcome.stability,
        fsrsDifficulty: fsrsOutcome.difficulty,
        fsrsScheduledDays: fsrsOutcome.scheduledDays,
        fsrsColumnsPendingMigration,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật tiến độ thẻ FSRS.',
    };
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

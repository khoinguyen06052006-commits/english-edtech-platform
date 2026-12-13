'use server';

import { revalidatePath } from 'next/cache';
import { SaveMistakeToFlashcardSchema } from '@/application/dtos/mistake-flashcard.dto';
import { SubmitQuizAttemptSchema } from '@/application/dtos/quiz.dto';
import { GenerateVocabQuizRequestSchema } from '@/application/dtos/vocab-quiz.dto';
import { SaveMistakeResult } from '@/application/use-cases/quizzes/save-mistake-to-flashcard.use-case';
import {
  seedSampleVocabQuizzes,
  SeedSampleVocabQuizzesResult,
} from '@/application/use-cases/quiz/seed-sample-vocab-quizzes.use-case';
import {
  QuizAttempt,
  SubmittedQuestionAnswer,
} from '@/core/entities/quiz.entity';
import { DomainError } from '@/core/errors/domain.error';
import {
  buildVocabQuizSessionFromRequest,
  VocabQuizSessionResponse,
} from '@/infrastructure/services/vocab-quiz-session.service';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { createServerContainer } from '@/infrastructure/di/container';
import { ActionResult } from './flashcard.actions';

export async function submitQuizAttemptAction(input: {
  quizId: string;
  startedAt: string;
  timeSpentSeconds: number;
  answers: SubmittedQuestionAnswer[];
}): Promise<ActionResult<QuizAttempt>> {
  try {
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }
    const { user } = auth;
    const { useCases } = createServerContainer();

    const parsed = SubmitQuizAttemptSchema.safeParse({
      userId: user.id,
      quizId: input.quizId,
      startedAt: input.startedAt,
      timeSpentSeconds: input.timeSpentSeconds,
      answers: input.answers,
    });

    if (!parsed.success) {
      return { ok: false, error: 'Dữ liệu bài làm không hợp lệ.' };
    }

    const attempt = await useCases.submitQuizAttempt.execute(parsed.data);
    revalidatePath(`/quizzes/${input.quizId}`);
    revalidatePath('/review-mistakes');

    return { ok: true, data: attempt };
  } catch (err) {
    const message =
      err instanceof DomainError ? err.message : 'Không thể chấm bài kiểm tra.';
    return { ok: false, error: message };
  }
}

export async function toggleMistakeReviewedAction(input: {
  attemptId: string;
  questionId: string;
  reviewed: boolean;
}): Promise<ActionResult<QuizAttempt>> {
  try {
    const { supabase, repositories } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, error: 'Vui lòng đăng nhập.' };
    }

    const updated = await repositories.attemptRepository.markWrongAnswerReviewed(
      input.attemptId,
      user.id,
      input.questionId,
      input.reviewed
    );

    revalidatePath('/review-mistakes');
    return { ok: true, data: updated };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : 'Không thể cập nhật trạng thái ôn tập lỗi sai.';
    return { ok: false, error: message };
  }
}

export async function saveMistakeToFlashcardAction(input: {
  frontText: string;
  backText: string;
  ipa?: string | null;
  exampleSentence?: string | null;
  exampleTranslation?: string | null;
  usageNote?: string | null;
  topic?: string;
}): Promise<ActionResult<SaveMistakeResult>> {
  try {
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }
    const { user } = auth;
    const { useCases } = createServerContainer();

    const parsed = SaveMistakeToFlashcardSchema.safeParse({
      userId: user.id,
      ...input,
    });

    if (!parsed.success) {
      return { ok: false, error: 'Nội dung thẻ lỗi sai không hợp lệ.' };
    }

    const result = await useCases.saveMistakeToFlashcard.execute(parsed.data);
    revalidatePath('/decks');
    revalidatePath(`/decks/${result.deck.id}/study`);

    return { ok: true, data: result };
  } catch (err) {
    const message =
      err instanceof DomainError
        ? err.message
        : 'Không thể lưu câu sai vào bộ Flashcard.';
    return { ok: false, error: message };
  }
}

export async function generateVocabQuizAction(
  input: unknown
): Promise<ActionResult<VocabQuizSessionResponse>> {
  try {
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }

    const parsed = GenerateVocabQuizRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: 'Cấu hình đề thi từ vựng không hợp lệ.',
      };
    }

    const session = await buildVocabQuizSessionFromRequest(parsed.data);
    return { ok: true, data: session };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Không thể tạo bài kiểm tra từ kho từ vựng.';
    return { ok: false, error: message };
  }
}

export async function seedSampleVocabQuizzesAction(): Promise<
  ActionResult<SeedSampleVocabQuizzesResult>
> {
  try {
    const auth = await requireActionUser();
    if (!auth.ok) {
      return { ok: false, error: auth.error };
    }

    if (!isSupabaseAdminConfigured()) {
      return {
        ok: false,
        error:
          'Thiếu SUPABASE_SERVICE_ROLE_KEY để tạo đề công khai mẫu trong Supabase.',
      };
    }

    const admin = createSupabaseAdminClient();
    const result = await seedSampleVocabQuizzes(admin, {
      maxDecks: 15,
      questionCount: 10,
    });

    revalidatePath('/quizzes');
    revalidatePath('/quiz');
    revalidatePath('/');

    return { ok: true, data: result };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Không thể khởi tạo các bộ đề mẫu.';
    return { ok: false, error: message };
  }
}

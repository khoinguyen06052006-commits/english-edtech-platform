import {
  GenerateVocabQuizRequestDTO,
  VocabQuizSessionResponse,
} from '@/application/dtos/vocab-quiz.dto';
import {
  GeneratedVocabQuizOutput,
  GenerateVocabQuizUseCase,
} from '@/application/use-cases/quiz/generate-vocab-quiz.use-case';
import {
  ICardRepository,
  IDeckRepository,
  IUserCardProgressRepository,
} from '@/core/repositories/flashcard.repository';
import { IQuizAttemptRepository } from '@/core/repositories/quiz.repository';
import { createServerContainer } from '@/infrastructure/di/container';
import {
  mapQuestionEntityToInsertRow,
  toPublicQuestionView,
} from '@/infrastructure/repositories/mappers/quiz.mapper';
import {
  SupabaseCardRepository,
  SupabaseDeckRepository,
  SupabaseUserCardProgressRepository,
} from '@/infrastructure/repositories/supabase-flashcard.repository';
import { SupabaseQuizAttemptRepository } from '@/infrastructure/repositories/supabase-quiz.repository';
import { signGradingPayload } from '@/infrastructure/security/grading-token';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';

export type { VocabQuizSessionResponse };

function createOfflineVocabQuizUseCase(): GenerateVocabQuizUseCase {
  const emptyDeckRepo: IDeckRepository = {
    async findAccessibleDecks() {
      return [];
    },
    async findById() {
      return null;
    },
    async createDeck() {
      throw new Error('Offline mode');
    },
    async findOrCreatePersonalDeck() {
      throw new Error('Offline mode');
    },
  };

  const emptyCardRepo: ICardRepository = {
    async findById() {
      return null;
    },
    async findByDeckId() {
      return [];
    },
    async findByDeckIds() {
      return [];
    },
    async findByIds() {
      return [];
    },
    async findPublicByLevels() {
      return [];
    },
    async findByFrontTexts() {
      return [];
    },
    async findDistractorPool() {
      return [];
    },
    async createCardIfNotExists() {
      throw new Error('Offline mode');
    },
    async createCardsBatch() {
      return { inserted: [], skippedCount: 0 };
    },
    async deleteCard() {},
  };

  const emptyProgressRepo: IUserCardProgressRepository = {
    async findByUserAndCard() {
      return null;
    },
    async findWeakOrStudiedProgress() {
      return [];
    },
    async findDueQueueForDeck() {
      return [];
    },
    async findAllDeckStudyItems() {
      return { dueQueue: [], allCardsQueue: [] };
    },
    async upsertProgress() {
      throw new Error('Offline mode');
    },
  };

  const emptyAttemptRepo: IQuizAttemptRepository = {
    async createCompletedAttempt() {
      throw new Error('Offline mode');
    },
    async findByIdForUser() {
      return null;
    },
    async findAttemptsWithMistakes() {
      return [];
    },
    async markWrongAnswerReviewed() {
      throw new Error('Offline mode');
    },
  };

  return new GenerateVocabQuizUseCase(
    emptyDeckRepo,
    emptyCardRepo,
    emptyProgressRepo,
    emptyAttemptRepo
  );
}

export async function buildVocabQuizSessionFromRequest(
  input: GenerateVocabQuizRequestDTO
): Promise<VocabQuizSessionResponse> {
  let userId: string | null = null;
  let useCase: GenerateVocabQuizUseCase;

  if (isSupabaseConfigured()) {
    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
    useCase = useCases.generateVocabQuiz;
  } else if (isSupabaseAdminConfigured()) {
    const admin = createSupabaseAdminClient();
    useCase = new GenerateVocabQuizUseCase(
      new SupabaseDeckRepository(admin),
      new SupabaseCardRepository(admin),
      new SupabaseUserCardProgressRepository(admin),
      new SupabaseQuizAttemptRepository(admin)
    );
  } else {
    useCase = createOfflineVocabQuizUseCase();
  }

  const generated = await useCase.execute({
    userId,
    ...input,
  });

  return persistOrSignVocabQuiz(generated, {
    createdBy: userId,
  });
}

export async function persistOrSignVocabQuiz(
  generated: GeneratedVocabQuizOutput,
  options?: {
    createdBy?: string | null;
    slug?: string;
    isPublished?: boolean;
  }
): Promise<VocabQuizSessionResponse> {
  const publicQuestions = generated.questions.map(toPublicQuestionView);

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createSupabaseAdminClient();
      const slug =
        options?.slug ??
        `vocab-${generated.cefrLevel.toLowerCase()}-${Date.now()}-${generated.quizId.slice(0, 6)}`;

      const { error: quizInsertErr } = await admin.from('quizzes').insert({
        id: generated.quizId,
        slug,
        title: generated.title,
        description: generated.description,
        goal: generated.goal,
        skill: 'vocabulary',
        cefr_level: generated.cefrLevel,
        topic: generated.topic,
        deck_id: generated.deckId,
        time_limit_seconds: generated.timeLimitSeconds,
        pass_score_percent: generated.passScorePercent,
        is_published: options?.isPublished ?? true,
        created_by: options?.createdBy ?? null,
      });

      if (quizInsertErr) {
        throw new Error(quizInsertErr.message);
      }

      const questionRows = generated.questions.map((q) =>
        mapQuestionEntityToInsertRow(q, generated.quizId)
      );

      const { error: qInsertErr } = await admin
        .from('questions')
        .insert(questionRows);

      if (qInsertErr) {
        await admin.from('quizzes').delete().eq('id', generated.quizId);
        throw new Error(qInsertErr.message);
      }

      return {
        quizId: generated.quizId,
        title: generated.title,
        description: generated.description,
        timeLimitSeconds: generated.timeLimitSeconds,
        passScorePercent: generated.passScorePercent,
        source: 'vocab_generator',
        persistedToDb: true,
        questions: publicQuestions,
      };
    } catch (err) {
      console.warn(
        '[Vocab Quiz Persist Fallback to Signed Token]',
        err instanceof Error ? err.message : err
      );
    }
  }

  const ephemeralId = `vocab-local-${generated.quizId}`;
  const gradingToken = signGradingPayload({
    quizId: ephemeralId,
    quizTitle: generated.title,
    passScorePercent: generated.passScorePercent,
    questions: generated.questions,
  });

  return {
    quizId: ephemeralId,
    title: generated.title,
    description: generated.description,
    timeLimitSeconds: generated.timeLimitSeconds,
    passScorePercent: generated.passScorePercent,
    source: 'vocab_generator',
    persistedToDb: false,
    gradingToken,
    questions: publicQuestions,
  };
}

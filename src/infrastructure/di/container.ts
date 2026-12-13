import { AddCardToDeckUseCase } from '@/application/use-cases/flashcards/add-card-to-deck.use-case';
import { BulkAddCardsUseCase } from '@/application/use-cases/flashcards/bulk-add-cards.use-case';
import { CreateDeckUseCase } from '@/application/use-cases/flashcards/create-deck.use-case';
import { GetDueCardsUseCase } from '@/application/use-cases/flashcards/get-due-cards.use-case';
import { SubmitCardReviewUseCase } from '@/application/use-cases/flashcards/submit-card-review.use-case';
import { GenerateVocabQuizUseCase } from '@/application/use-cases/quiz/generate-vocab-quiz.use-case';
import { GetWrongAnswersReviewUseCase } from '@/application/use-cases/quizzes/get-wrong-answers-review.use-case';
import { SaveMistakeToFlashcardUseCase } from '@/application/use-cases/quizzes/save-mistake-to-flashcard.use-case';
import { SubmitQuizAttemptUseCase } from '@/application/use-cases/quizzes/submit-quiz-attempt.use-case';
import { QuizGraderService } from '@/core/services/quiz-grader.service';
import { SM2AlgorithmService } from '@/core/services/sm2-algorithm.service';
import {
  SupabaseCardRepository,
  SupabaseDeckRepository,
  SupabaseUserCardProgressRepository,
} from '@/infrastructure/repositories/supabase-flashcard.repository';
import { SupabaseProfileRepository } from '@/infrastructure/repositories/supabase-profile.repository';
import {
  SupabaseQuestionRepository,
  SupabaseQuizAttemptRepository,
  SupabaseQuizRepository,
} from '@/infrastructure/repositories/supabase-quiz.repository';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

/**
 * Composition Root for server-side request execution (Server Components & Server Actions).
 */
export function createServerContainer() {
  const supabase = createSupabaseServerClient();

  const deckRepository = new SupabaseDeckRepository(supabase);
  const cardRepository = new SupabaseCardRepository(supabase);
  const progressRepository = new SupabaseUserCardProgressRepository(supabase);

  const quizRepository = new SupabaseQuizRepository(supabase);
  const questionRepository = new SupabaseQuestionRepository(supabase);
  const attemptRepository = new SupabaseQuizAttemptRepository(supabase);
  const profileRepository = new SupabaseProfileRepository(supabase);

  const sm2Service = new SM2AlgorithmService();
  const graderService = new QuizGraderService();

  return {
    supabase,
    repositories: {
      deckRepository,
      cardRepository,
      progressRepository,
      quizRepository,
      questionRepository,
      attemptRepository,
      profileRepository,
    },
    useCases: {
      getDueCards: new GetDueCardsUseCase(deckRepository, progressRepository),
      createDeck: new CreateDeckUseCase(deckRepository),
      addCardToDeck: new AddCardToDeckUseCase(deckRepository, cardRepository),
      bulkAddCards: new BulkAddCardsUseCase(deckRepository, cardRepository),
      submitCardReview: new SubmitCardReviewUseCase(
        cardRepository,
        progressRepository,
        sm2Service
      ),
      submitQuizAttempt: new SubmitQuizAttemptUseCase(
        quizRepository,
        questionRepository,
        attemptRepository,
        graderService
      ),
      getWrongAnswersReview: new GetWrongAnswersReviewUseCase(attemptRepository),
      generateVocabQuiz: new GenerateVocabQuizUseCase(
        deckRepository,
        cardRepository,
        progressRepository,
        attemptRepository
      ),
      saveMistakeToFlashcard: new SaveMistakeToFlashcardUseCase(
        deckRepository,
        cardRepository
      ),
    },
  };
}

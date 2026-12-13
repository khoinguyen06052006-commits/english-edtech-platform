import { notFound } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { toPublicQuestionView } from '@/infrastructure/repositories/mappers/quiz.mapper';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { DirectQuizClient } from '@/presentation/components/features/quizzes/DirectQuizClient';
import {
  DEMO_QUIZ,
  DEMO_QUIZ_QUESTIONS,
} from '@/shared/data/demo-learning-data';

export const dynamic = 'force-dynamic';

export default async function QuizAttemptPage({
  params,
}: {
  params: { quizId: string };
}) {
  if (params.quizId === DEMO_QUIZ.id) {
    const publicViews = DEMO_QUIZ_QUESTIONS.map(toPublicQuestionView);
    return (
      <DirectQuizClient
        quizId={DEMO_QUIZ.id}
        quizTitle={DEMO_QUIZ.title}
        timeLimitSeconds={DEMO_QUIZ.timeLimitSeconds}
        passScorePercent={DEMO_QUIZ.passScorePercent}
        questions={publicViews}
        demoSolutions={DEMO_QUIZ_QUESTIONS}
      />
    );
  }

  if (params.quizId.startsWith('vocab-local-')) {
    return (
      <DirectQuizClient
        quizId={params.quizId}
        ephemeralQuizId={params.quizId}
      />
    );
  }

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { repositories } = createServerContainer();
  const quiz = await repositories.quizRepository.findById(params.quizId);

  if (!quiz) {
    notFound();
  }

  const questions = await repositories.questionRepository.findPublicByQuizId(
    quiz.id
  );

  return (
    <DirectQuizClient
      quizId={quiz.id}
      quizTitle={quiz.title}
      timeLimitSeconds={quiz.timeLimitSeconds}
      passScorePercent={quiz.passScorePercent}
      questions={questions}
    />
  );
}

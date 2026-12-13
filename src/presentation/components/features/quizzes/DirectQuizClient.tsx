'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import {
  Question,
  QuestionPublicView,
  QuizSubmissionResult,
} from '@/core/entities/quiz.entity';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import {
  EphemeralVocabQuizPayload,
  loadEphemeralVocabQuiz,
} from '@/shared/data/demo-learning-data';
import { QuizResult } from './QuizResult';
import { QuizRoom } from './QuizRoom';

interface DirectQuizClientProps {
  quizId: string;
  quizTitle?: string;
  timeLimitSeconds?: number | null;
  passScorePercent?: number;
  questions?: QuestionPublicView[];
  demoSolutions?: Question[];
  ephemeralQuizId?: string;
}

export function DirectQuizClient({
  quizId,
  quizTitle = 'Bài kiểm tra Từ vựng',
  timeLimitSeconds = null,
  passScorePercent = 70,
  questions = [],
  demoSolutions,
  ephemeralQuizId,
}: DirectQuizClientProps) {
  const router = useRouter();
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);
  const [ephemeralSession, setEphemeralSession] =
    useState<EphemeralVocabQuizPayload | null>(null);
  const [ephemeralChecked, setEphemeralChecked] = useState(!ephemeralQuizId);

  useEffect(() => {
    if (!ephemeralQuizId) return;
    setEphemeralSession(loadEphemeralVocabQuiz(ephemeralQuizId));
    setEphemeralChecked(true);
  }, [ephemeralQuizId]);

  if (!ephemeralChecked) {
    return (
      <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-sm font-semibold text-slate-600">
          Đang tải đề kiểm tra...
        </p>
      </Card>
    );
  }

  if (ephemeralQuizId && !ephemeralSession) {
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-8 text-center">
        <h1 className="text-lg font-extrabold text-slate-900">
          Phiên đề kiểm tra đã hết hạn
        </h1>
        <p className="text-sm text-slate-600">
          Đề kiểm tra tạm thời không còn trong phiên trình duyệt. Bạn có thể tạo lại đề mới từ trang Bài Test hoặc Bộ thẻ.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild>
            <Link href="/quizzes">Tạo đề mới</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/flashcards">Về Kho Flashcard</Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (result) {
    return (
      <QuizResult
        result={result}
        onRetake={() => setResult(null)}
        onNewTest={() => router.push('/quizzes')}
      />
    );
  }

  const activeTitle = ephemeralSession?.title ?? quizTitle;
  const activeTime = ephemeralSession?.timeLimitSeconds ?? timeLimitSeconds;
  const activePass = ephemeralSession?.passScorePercent ?? passScorePercent;
  const activeQuestions = ephemeralSession?.questions ?? questions;
  const activeToken = ephemeralSession?.gradingToken;

  return (
    <QuizRoom
      quizId={ephemeralSession?.quizId ?? quizId}
      quizTitle={activeTitle}
      timeLimitSeconds={activeTime}
      passScorePercent={activePass}
      gradingToken={activeToken}
      questions={activeQuestions}
      demoSolutions={demoSolutions}
      onExit={() => router.push('/quizzes')}
      onSubmitted={(res) => setResult(res)}
    />
  );
}

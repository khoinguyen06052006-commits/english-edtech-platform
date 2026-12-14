'use client';

import { useState } from 'react';
import { GeneratedQuizSession } from '@/application/dtos/vocab-quiz.dto';
import { Deck } from '@/core/entities/flashcard.entity';
import { QuizSubmissionResult } from '@/core/entities/quiz.entity';
import { QuizResult } from './QuizResult';
import { QuizRoom } from './QuizRoom';
import { VocabQuizConfigurator } from './VocabQuizConfigurator';

interface SmartQuizWorkspaceProps {
  decks?: Deck[];
  isAuthenticated?: boolean;
}

export function SmartQuizWorkspace({
  decks = [],
  isAuthenticated = false,
}: SmartQuizWorkspaceProps) {
  const [activeSession, setActiveSession] =
    useState<GeneratedQuizSession | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<QuizSubmissionResult | null>(null);

  if (submissionResult) {
    return (
      <QuizResult
        result={submissionResult}
        onRetake={() => setSubmissionResult(null)}
        onNewTest={() => {
          setSubmissionResult(null);
          setActiveSession(null);
        }}
      />
    );
  }

  if (activeSession) {
    return (
      <QuizRoom
        quizId={activeSession.quizId}
        quizTitle={activeSession.title}
        questions={activeSession.questions}
        timeLimitSeconds={activeSession.timeLimitSeconds}
        passScorePercent={activeSession.passScorePercent}
        gradingToken={activeSession.gradingToken}
        onExit={() => setActiveSession(null)}
        onSubmitted={(res) => setSubmissionResult(res)}
      />
    );
  }

  return (
    <VocabQuizConfigurator
      decks={decks}
      isAuthenticated={isAuthenticated}
      onQuizGenerated={(session) => {
        setSubmissionResult(null);
        setActiveSession(session);
      }}
    />
  );
}

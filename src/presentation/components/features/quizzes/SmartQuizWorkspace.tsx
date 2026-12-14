'use client';

import { useState } from 'react';
import { BookOpen, Wand2 } from 'lucide-react';
import { Deck } from '@/core/entities/flashcard.entity';
import { QuizSubmissionResult } from '@/core/entities/quiz.entity';
import { Tabs, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { QuizResult } from './QuizResult';
import { QuizRoom } from './QuizRoom';
import { GeneratedQuizSession, TestConfigurator } from './TestConfigurator';
import { VocabQuizConfigurator } from './VocabQuizConfigurator';

interface SmartQuizWorkspaceProps {
  decks?: Deck[];
  isAuthenticated?: boolean;
  initialMode?: 'vocab' | 'ai';
}

export function SmartQuizWorkspace({
  decks = [],
  isAuthenticated = false,
  initialMode = 'vocab',
}: SmartQuizWorkspaceProps) {
  const [configMode, setConfigMode] = useState<'vocab' | 'ai'>(initialMode);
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
    <div className="space-y-5">
      <div className="mx-auto flex max-w-4xl justify-center sm:justify-start">
        <Tabs
          value={configMode}
          onValueChange={(val) => setConfigMode(val as 'vocab' | 'ai')}
        >
          <TabsList className="h-11 rounded-2xl bg-slate-100 p-1 dark:border dark:border-white/10 dark:bg-slate-900/80">
            <TabsTrigger
              value="vocab"
              className="gap-2 rounded-xl px-4 text-xs font-bold sm:text-sm"
            >
              <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Tạo đề từ Kho Từ Vựng
            </TabsTrigger>
            <TabsTrigger
              value="ai"
              className="gap-2 rounded-xl px-4 text-xs font-bold sm:text-sm"
            >
              <Wand2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Tạo đề AI theo Chủ đề
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {configMode === 'vocab' ? (
        <VocabQuizConfigurator
          decks={decks}
          isAuthenticated={isAuthenticated}
          onQuizGenerated={(session) => {
            setSubmissionResult(null);
            setActiveSession(session);
          }}
        />
      ) : (
        <TestConfigurator
          onQuizGenerated={(session) => {
            setSubmissionResult(null);
            setActiveSession(session);
          }}
        />
      )}
    </div>
  );
}

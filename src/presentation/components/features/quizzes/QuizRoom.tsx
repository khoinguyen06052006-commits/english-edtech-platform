'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  HelpCircle,
  Send,
} from 'lucide-react';
import {
  Question,
  QuestionPublicView,
  QuizSubmissionResult,
  SubmittedQuestionAnswer,
} from '@/core/entities/quiz.entity';
import { QuizGraderService } from '@/core/services/quiz-grader.service';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Progress } from '@/presentation/components/ui/progress';
import { persistLocalQuizAttempt } from '@/shared/data/demo-learning-data';

interface QuizRoomProps {
  quizId: string;
  quizTitle: string;
  questions: QuestionPublicView[];
  /** Default 45 seconds per question if omitted */
  timeLimitSeconds?: number | null;
  passScorePercent?: number;
  gradingToken?: string;
  /** Optional local solutions for offline static demo routes */
  demoSolutions?: Question[];
  onExit?: () => void;
  onSubmitted: (result: QuizSubmissionResult) => void;
}

const localGrader = new QuizGraderService();

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizRoom({
  quizId,
  quizTitle,
  questions,
  timeLimitSeconds,
  passScorePercent = 70,
  gradingToken,
  demoSolutions,
  onExit,
  onSubmitted,
}: QuizRoomProps) {
  const effectiveTimeLimit =
    timeLimitSeconds ?? Math.max(45, questions.length * 45);

  const [startedAt] = useState(() => new Date().toISOString());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [showHintIds, setShowHintIds] = useState<Record<string, boolean>>({});

  const [mcAnswers, setMcAnswers] = useState<Record<string, string>>({});
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string[]>>({});
  const [orderAnswers, setOrderAnswers] = useState<Record<string, string[]>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasAutoSubmittedRef = useRef(false);

  const remainingSeconds = Math.max(0, effectiveTimeLimit - elapsedSeconds);
  const currentQuestion = questions[currentIdx];

  const isQuestionAnswered = useCallback(
    (q: QuestionPublicView): boolean => {
      if (q.questionType === 'multiple_choice') {
        return Boolean(mcAnswers[q.id]);
      }
      if (q.questionType === 'fill_in_blank') {
        return (blankAnswers[q.id] ?? []).some((v) => v.trim().length > 0);
      }
      return (orderAnswers[q.id] ?? []).length > 0;
    },
    [blankAnswers, mcAnswers, orderAnswers]
  );

  const answeredCount = useMemo(
    () => questions.filter(isQuestionAnswered).length,
    [isQuestionAnswered, questions]
  );
  const flaggedCount = useMemo(
    () => Object.values(flaggedIds).filter(Boolean).length,
    [flaggedIds]
  );
  const progressPercent =
    questions.length > 0
      ? Math.round((answeredCount / questions.length) * 100)
      : 0;

  const buildSubmittedAnswers = useCallback((): SubmittedQuestionAnswer[] => {
    return questions.map((q) => {
      switch (q.questionType) {
        case 'multiple_choice':
          return {
            questionId: q.id,
            questionType: 'multiple_choice',
            selectedOptionId: mcAnswers[q.id] ?? null,
          };
        case 'fill_in_blank':
          return {
            questionId: q.id,
            questionType: 'fill_in_blank',
            blanks:
              blankAnswers[q.id] ??
              Array(q.questionData.blanksCount).fill(''),
          };
        case 'sentence_order':
          return {
            questionId: q.id,
            questionType: 'sentence_order',
            orderedTokenIds: orderAnswers[q.id] ?? [],
          };
      }
    });
  }, [blankAnswers, mcAnswers, orderAnswers, questions]);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    const answers = buildSubmittedAnswers();

    if (demoSolutions && demoSolutions.length > 0) {
      const graded = localGrader.gradeQuiz(
        demoSolutions,
        answers,
        passScorePercent
      );

      const questionReviews = demoSolutions.map((q, idx) => {
        const gradedItem = graded.answers[idx];
        const submittedItem = answers[idx];
        let userAnswerText = 'Chưa trả lời';
        let correctAnswerText = '';
        let rawTerm = '';

        if (q.questionType === 'multiple_choice') {
          const correctOpt = q.questionData.options.find(
            (o) => o.id === q.correctAnswer.optionId
          );
          rawTerm = correctOpt?.text ?? q.correctAnswer.optionId;
          correctAnswerText = correctOpt
            ? `${correctOpt.id}. ${correctOpt.text}`
            : q.correctAnswer.optionId;
          if (
            submittedItem?.questionType === 'multiple_choice' &&
            submittedItem.selectedOptionId
          ) {
            const chosen = q.questionData.options.find(
              (o) => o.id === submittedItem.selectedOptionId
            );
            userAnswerText = chosen
              ? `${chosen.id}. ${chosen.text}`
              : submittedItem.selectedOptionId;
          }
        } else if (q.questionType === 'fill_in_blank') {
          rawTerm = q.correctAnswer.blanks[0]?.[0] ?? '';
          correctAnswerText = q.correctAnswer.blanks
            .map((v) => v[0] ?? '')
            .join(' / ');
          if (submittedItem?.questionType === 'fill_in_blank') {
            userAnswerText =
              submittedItem.blanks.map((b) => b.trim()).filter(Boolean).join(' / ') ||
              'Chưa điền từ';
          }
        }

        return {
          questionId: q.id,
          questionType: q.questionType,
          prompt: q.prompt,
          passage: q.passage,
          grammarTopic: q.grammarTopic,
          isCorrect: gradedItem?.isCorrect ?? false,
          pointsEarned: gradedItem?.pointsEarned ?? 0,
          maxPoints: q.points,
          userAnswerText,
          correctAnswerText,
          explanation: q.explanation,
          flashcardSuggestion: {
            frontText:
              rawTerm.split(/\s+/).length <= 3
                ? `${rawTerm}${q.grammarTopic ? ` (${q.grammarTopic})` : ''}`
                : q.prompt,
            backText: q.explanation
              ? `${correctAnswerText} — ${q.explanation}`
              : `Đáp án đúng: ${correctAnswerText}`,
            exampleSentence: q.prompt.includes('_')
              ? q.prompt.replace(/_+/g, rawTerm)
              : null,
            usageNote: q.explanation,
            topic: q.grammarTopic ?? 'Ôn tập bài Test',
          },
        };
      });

      const localResult: QuizSubmissionResult = {
        attemptId: `demo-attempt-${Date.now()}`,
        quizId,
        quizTitle,
        earnedPoints: graded.earnedPoints,
        maxPoints: graded.maxPoints,
        scorePercent: graded.scorePercent,
        isPassed: graded.isPassed,
        correctCount: graded.correctCount,
        wrongCount: graded.wrongCount,
        timeSpentSeconds: elapsedSeconds,
        persistedToDb: false,
        questionReviews,
      };

      persistLocalQuizAttempt({
        attemptId: localResult.attemptId,
        quizId: localResult.quizId,
        quizTitle: localResult.quizTitle,
        scorePercent: localResult.scorePercent,
        correctCount: localResult.correctCount,
        wrongCount: localResult.wrongCount,
        timeSpentSeconds: localResult.timeSpentSeconds,
        completedAt: new Date().toISOString(),
        wrongReviews: questionReviews.filter((r) => !r.isCorrect),
      });

      onSubmitted(localResult);
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quizId,
          quizTitle,
          passScorePercent,
          startedAt,
          timeSpentSeconds: elapsedSeconds,
          answers,
          gradingToken,
        }),
      });

      const payload = (await response.json()) as QuizSubmissionResult & {
        error?: string;
      };

      if (!response.ok || !payload.questionReviews) {
        setErrorMessage(
          payload.error ?? 'Không thể nộp bài. Vui lòng thử lại.'
        );
        setIsSubmitting(false);
        return;
      }

      if (!payload.persistedToDb) {
        persistLocalQuizAttempt({
          attemptId: payload.attemptId,
          quizId: payload.quizId,
          quizTitle: payload.quizTitle,
          scorePercent: payload.scorePercent,
          correctCount: payload.correctCount,
          wrongCount: payload.wrongCount,
          timeSpentSeconds: payload.timeSpentSeconds,
          completedAt: new Date().toISOString(),
          wrongReviews: payload.questionReviews.filter((r) => !r.isCorrect),
        });
      }

      onSubmitted(payload);
    } catch {
      setErrorMessage('Lỗi kết nối khi nộp bài.');
      setIsSubmitting(false);
    }
  }, [
    buildSubmittedAnswers,
    demoSolutions,
    elapsedSeconds,
    gradingToken,
    isSubmitting,
    onSubmitted,
    passScorePercent,
    quizId,
    quizTitle,
    startedAt,
  ]);

  // Countdown tick
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-submit once when timer hits 00:00
  useEffect(() => {
    if (remainingSeconds === 0 && !hasAutoSubmittedRef.current && !isSubmitting) {
      hasAutoSubmittedRef.current = true;
      void handleSubmit();
    }
  }, [handleSubmit, isSubmitting, remainingSeconds]);

  // Keyboard shortcuts: A/B/C/D for Multiple Choice, ArrowLeft/Right for navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;

      const isTyping =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      if (isTyping) {
        if (e.key === 'Enter' && currentIdx < questions.length - 1) {
          e.preventDefault();
          setCurrentIdx((prev) => prev + 1);
        }
        return;
      }

      const keyUpper = e.key.toUpperCase();
      if (
        currentQuestion.questionType === 'multiple_choice' &&
        ['A', 'B', 'C', 'D'].includes(keyUpper)
      ) {
        const matched = currentQuestion.questionData.options.find(
          (o) => o.id === keyUpper
        );
        if (matched) {
          e.preventDefault();
          setMcAnswers((prev) => ({
            ...prev,
            [currentQuestion.id]: matched.id,
          }));
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIdx, currentQuestion, questions.length]);

  const handleToggleOrderToken = (questionId: string, tokenId: string) => {
    setOrderAnswers((prev) => {
      const current = prev[questionId] ?? [];
      const next = current.includes(tokenId)
        ? current.filter((id) => id !== tokenId)
        : [...current, tokenId];
      return { ...prev, [questionId]: next };
    });
  };

  if (!currentQuestion) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-sm text-slate-600">Chưa có câu hỏi nào.</p>
      </Card>
    );
  }

  const isLowTime = remainingSeconds <= 60;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Focus Bar */}
      <Card className="p-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {onExit && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onExit}
                title="Quay lại cấu hình"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div>
              <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
                {quizTitle}
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Đã làm {answeredCount}/{questions.length} câu ({progressPercent}%)
                {flaggedCount > 0 ? ` · ${flaggedCount} câu cần xem lại` : ''}
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 font-mono text-sm font-extrabold ${
              isLowTime
                ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-slate-50 text-slate-800'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatClock(remainingSeconds)}</span>
          </div>
        </div>

        <Progress value={progressPercent} className="mt-4 h-2.5" />
      </Card>

      {/* Split Workspace: Navigator Sidebar + Active Question Canvas */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Question Navigator */}
        <aside className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Question Navigator
              </h2>
              <span className="text-xs font-bold text-slate-600">
                {answeredCount}/{questions.length}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = isQuestionAnswered(q);
                const isFlagged = Boolean(flaggedIds[q.id]);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`relative flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                      isCurrent
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : isAnswered
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span
                        title="Cần xem lại"
                        className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Đã làm ({answeredCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-slate-300 bg-white" />
                Chưa làm ({questions.length - answeredCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Flag ({flaggedCount})
              </span>
            </div>
          </Card>

          {currentQuestion.passage && (
            <Card className="p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Đoạn đọc / Ngữ cảnh
              </span>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {currentQuestion.passage}
              </p>
            </Card>
          )}
        </aside>

        {/* Active Question Area */}
        <Card className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50">
                  Câu {currentIdx + 1} / {questions.length}
                </Badge>
                <Badge variant="outline">
                  {currentQuestion.questionType === 'multiple_choice'
                    ? 'Trắc nghiệm (Phím A–D)'
                    : currentQuestion.questionType === 'fill_in_blank'
                    ? 'Điền từ vào chỗ trống'
                    : 'Sắp xếp câu'}
                </Badge>
                {currentQuestion.grammarTopic && (
                  <Badge
                    variant="secondary"
                    className="bg-amber-50 text-amber-800"
                  >
                    {currentQuestion.grammarTopic}
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setFlaggedIds((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={
                  flaggedIds[currentQuestion.id]
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : ''
                }
              >
                <Flag className="h-3.5 w-3.5" />
                {flaggedIds[currentQuestion.id]
                  ? 'Đã gắn cờ'
                  : 'Đánh dấu xem lại'}
              </Button>
            </div>

            <h2 className="text-xl font-bold leading-snug text-slate-900">
              {currentQuestion.prompt}
            </h2>

            {/* Interaction 1: Multiple Choice (A/B/C/D) */}
            {currentQuestion.questionType === 'multiple_choice' && (
              <div className="grid gap-3">
                {currentQuestion.questionData.options.map((opt) => {
                  const selected = mcAnswers[currentQuestion.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setMcAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: opt.id,
                        }))
                      }
                      className={`flex items-center gap-4 rounded-2xl border-2 px-4 py-3.5 text-left transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/75 text-indigo-950 shadow-sm'
                          : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${
                          selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="text-sm font-semibold">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Interaction 2: Fill in the blank */}
            {currentQuestion.questionType === 'fill_in_blank' && (
              <div className="space-y-4">
                {Array.from({
                  length: currentQuestion.questionData.blanksCount,
                }).map((_, blankIdx) => {
                  const values = blankAnswers[currentQuestion.id] ?? [];
                  return (
                    <div key={blankIdx} className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500">
                        Nhập đáp án vào chỗ trống #{blankIdx + 1} (tự động chuẩn hóa chữ hoa/thường &amp; khoảng trắng):
                      </label>
                      <Input
                        type="text"
                        value={values[blankIdx] ?? ''}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Gõ từ hoặc cụm từ tiếng Anh..."
                        onChange={(e) => {
                          const nextValues = Array.from(
                            {
                              length:
                                currentQuestion.questionData.blanksCount,
                            },
                            (__, i) =>
                              i === blankIdx
                                ? e.target.value
                                : values[i] ?? ''
                          );
                          setBlankAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: nextValues,
                          }));
                        }}
                        className="h-12 text-base font-semibold"
                      />
                    </div>
                  );
                })}

                {currentQuestion.questionData.hint && (
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setShowHintIds((prev) => ({
                          ...prev,
                          [currentQuestion.id]: !prev[currentQuestion.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showHintIds[currentQuestion.id]
                        ? 'Ẩn gợi ý'
                        : 'Xem gợi ý ngữ pháp'}
                    </button>
                    {showHintIds[currentQuestion.id] && (
                      <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                        {currentQuestion.questionData.hint}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Interaction 3: Sentence Order (if loaded from DB) */}
            {currentQuestion.questionType === 'sentence_order' && (
              <div className="space-y-4">
                <div className="min-h-[60px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-3.5">
                  <div className="flex flex-wrap gap-2">
                    {(orderAnswers[currentQuestion.id] ?? []).length === 0 ? (
                      <span className="text-xs font-medium text-slate-400">
                        Nhấn vào các cụm từ bên dưới theo đúng thứ tự câu...
                      </span>
                    ) : (
                      (orderAnswers[currentQuestion.id] ?? []).map(
                        (tokenId) => {
                          const token =
                            currentQuestion.questionData.tokens.find(
                              (t) => t.id === tokenId
                            );
                          return (
                            <button
                              key={tokenId}
                              type="button"
                              onClick={() =>
                                handleToggleOrderToken(
                                  currentQuestion.id,
                                  tokenId
                                )
                              }
                              className="rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3.5 py-2 text-sm font-bold text-white"
                            >
                              {token?.text}
                            </button>
                          );
                        }
                      )
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {currentQuestion.questionData.tokens.map((token) => {
                    const used = (
                      orderAnswers[currentQuestion.id] ?? []
                    ).includes(token.id);
                    return (
                      <button
                        key={token.id}
                        type="button"
                        disabled={used}
                        onClick={() =>
                          handleToggleOrderToken(currentQuestion.id, token.id)
                        }
                        className="rounded-xl border border-slate-200 border-b-2 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35"
                      >
                        {token.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 space-y-3 border-t border-slate-100 pt-5">
            {errorMessage && (
              <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Câu trước
                </Button>
                {currentIdx < questions.length - 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setCurrentIdx((prev) =>
                        Math.min(questions.length - 1, prev + 1)
                      )
                    }
                  >
                    Câu tiếp
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              <Button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmit()}
                className="border-b-4 border-emerald-700 bg-emerald-500 px-6 font-extrabold text-white hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Đang chấm điểm...' : 'Nộp bài'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

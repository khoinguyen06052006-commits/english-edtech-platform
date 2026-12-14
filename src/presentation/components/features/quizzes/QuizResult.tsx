'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookmarkCheck,
  BookmarkPlus,
  Bot,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  QuestionReviewDetail,
  QuizSubmissionResult,
} from '@/core/entities/quiz.entity';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

interface QuizResultProps {
  result: QuizSubmissionResult;
  onRetake?: () => void;
  onNewTest?: () => void;
}

interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_TUTOR_PROMPTS = [
  'Tại sao chỗ này không dùng thì khác?',
  'Phân tích vì sao đáp án của mình sai?',
  'Cho mình thêm 2 ví dụ tương tự để nhớ',
];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizResult({ result, onRetake, onNewTest }: QuizResultProps) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'correct'>('all');

  // Flashcard save state per questionId
  const [savedCards, setSavedCards] = useState<Record<string, boolean>>({});
  const [savingCards, setSavingCards] = useState<Record<string, boolean>>({});

  // Inline AI Tutor chat state per questionId
  const [openTutorIds, setOpenTutorIds] = useState<Record<string, boolean>>({});
  const [tutorChats, setTutorChats] = useState<Record<string, TutorMessage[]>>(
    {}
  );
  const [tutorInputs, setTutorInputs] = useState<Record<string, string>>({});
  const [tutorLoading, setTutorLoading] = useState<Record<string, boolean>>({});
  const scoreMeme = useMemo(
    () => getMemeForQuizScore(result.scorePercent),
    [result.quizId, result.scorePercent]
  );

  const filteredReviews = result.questionReviews.filter((item) => {
    if (filter === 'wrong') return !item.isCorrect;
    if (filter === 'correct') return item.isCorrect;
    return true;
  });

  const handleSaveToFlashcard = async (item: QuestionReviewDetail) => {
    if (savedCards[item.questionId] || savingCards[item.questionId]) return;
    setSavingCards((prev) => ({ ...prev, [item.questionId]: true }));

    const actionRes = await saveMistakeToFlashcardAction(
      item.flashcardSuggestion
    );

    setSavingCards((prev) => ({ ...prev, [item.questionId]: false }));
    if (actionRes.ok) {
      setSavedCards((prev) => ({ ...prev, [item.questionId]: true }));
    }
  };

  const sendTutorQuestion = async (
    item: QuestionReviewDetail,
    questionText: string
  ) => {
    const trimmed = questionText.trim();
    if (!trimmed || tutorLoading[item.questionId]) return;

    const currentHistory = tutorChats[item.questionId] ?? [];
    const nextHistory: TutorMessage[] = [
      ...currentHistory,
      { role: 'user', content: trimmed },
    ];

    setTutorChats((prev) => ({ ...prev, [item.questionId]: nextHistory }));
    setTutorInputs((prev) => ({ ...prev, [item.questionId]: '' }));
    setTutorLoading((prev) => ({ ...prev, [item.questionId]: true }));

    try {
      const response = await fetch('/api/quiz/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: item.prompt,
          userAnswerText: item.userAnswerText,
          correctAnswerText: item.correctAnswerText,
          baseExplanation: item.explanation,
          grammarTopic: item.grammarTopic,
          userQuestion: trimmed,
          history: currentHistory,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      const replyText =
        data.reply ??
        data.error ??
        'Gia sư AI chưa thể phản hồi lúc này. Vui lòng thử lại.';

      setTutorChats((prev) => ({
        ...prev,
        [item.questionId]: [
          ...nextHistory,
          { role: 'assistant', content: replyText },
        ],
      }));
    } catch {
      setTutorChats((prev) => ({
        ...prev,
        [item.questionId]: [
          ...nextHistory,
          {
            role: 'assistant',
            content: 'Lỗi kết nối khi gọi Gia sư AI. Vui lòng thử lại.',
          },
        ],
      }));
    } finally {
      setTutorLoading((prev) => ({ ...prev, [item.questionId]: false }));
    }
  };

  const handleTutorFormSubmit = (
    e: FormEvent,
    item: QuestionReviewDetail
  ) => {
    e.preventDefault();
    void sendTutorQuestion(item, tutorInputs[item.questionId] ?? '');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Scoreboard Summary */}
      <Card className="p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={
                  result.isPassed
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-50 dark:border dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200'
                }
              >
                <Trophy className="mr-1.5 h-3.5 w-3.5" />
                {result.isPassed ? 'Đạt yêu cầu' : 'Cần ôn tập thêm'}
              </Badge>
              {result.persistedToDb ? (
                <Badge variant="outline" className="text-slate-600">
                  Đã lưu vào Supabase quiz_attempts
                </Badge>
              ) : (
                <Badge variant="outline" className="text-slate-600">
                  Đã lưu kết quả cục bộ trên trình duyệt
                </Badge>
              )}
              {(result.syncedWrongCardsCount ?? 0) > 0 && (
                <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 dark:border dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                  Đã đồng bộ {result.syncedWrongCardsCount} từ sai vào SM-2
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {result.quizTitle}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Thời gian làm bài: {formatDuration(result.timeSpentSeconds)} ·{' '}
              {result.earnedPoints}/{result.maxPoints} điểm
            </p>
          </div>

          <div className="flex items-center gap-5 rounded-2xl border border-slate-100 bg-slate-50 px-6 py-4 dark:border-white/10 dark:bg-slate-800/75">
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Điểm số
              </p>
              <p className="text-4xl font-extrabold text-indigo-600 dark:text-indigo-300">
                {result.scorePercent}%
              </p>
            </div>
            <div className="h-11 w-px bg-slate-200 dark:bg-white/15" />
            <div className="space-y-1 text-xs font-bold">
              <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {result.correctCount} câu đúng
              </p>
              <p className="flex items-center gap-1.5 text-rose-600 dark:text-rose-300">
                <XCircle className="h-4 w-4" />
                {result.wrongCount} câu sai
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {onRetake && (
              <Button type="button" variant="outline" onClick={onRetake}>
                <RotateCcw className="h-4 w-4" />
                Làm lại đề này
              </Button>
            )}
            {onNewTest && (
              <Button type="button" variant="outline" onClick={onNewTest}>
                <Sparkles className="h-4 w-4" />
                Cấu hình đề mới
              </Button>
            )}
            <Button
              className="border-b-2 border-emerald-700 bg-emerald-500 text-white hover:bg-emerald-600"
              asChild
            >
              <Link href="/decks/demo-deck-mistakes/study">
                Ôn Flashcard đã lưu
              </Link>
            </Button>
            {result.wrongCount > 0 && (
              <Button
                variant="outline"
                className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30"
                asChild
              >
                <Link href="/review-mistakes">Trang Ôn lỗi sai</Link>
              </Button>
            )}
          </div>

          <Tabs
            value={filter}
            onValueChange={(val) =>
              setFilter(val as 'all' | 'wrong' | 'correct')
            }
          >
            <TabsList>
              <TabsTrigger value="all">
                Tất cả ({result.questionReviews.length})
              </TabsTrigger>
              <TabsTrigger value="wrong">
                Câu sai ({result.wrongCount})
              </TabsTrigger>
              <TabsTrigger value="correct">
                Câu đúng ({result.correctCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </Card>

      {/* Score Reaction Meme */}
      <MemeCard meme={scoreMeme} heading="Phản ứng với kết quả" />

      {/* Detailed Question-by-Question Review */}
      <div className="space-y-4">
        {filteredReviews.map((item, idx) => {
          const isSaved = Boolean(savedCards[item.questionId]);
          const isSaving = Boolean(savingCards[item.questionId]);
          const isTutorOpen = Boolean(openTutorIds[item.questionId]);
          const messages = tutorChats[item.questionId] ?? [];
          const isTutorBusy = Boolean(tutorLoading[item.questionId]);

          return (
            <Card
              key={item.questionId}
              className={`space-y-4 border-2 p-6 ${
                item.isCorrect
                  ? 'border-emerald-200 bg-emerald-50/25 dark:border-emerald-400/35 dark:bg-emerald-500/10'
                  : 'border-rose-200 bg-rose-50/25 dark:border-rose-400/35 dark:bg-rose-500/10'
              }`}
            >
              {/* Question Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className={
                        item.isCorrect
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-100 dark:border dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                      }
                    >
                      {item.isCorrect ? (
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="mr-1 h-3.5 w-3.5" />
                      )}
                      Câu {idx + 1} · {item.isCorrect ? 'Đúng' : 'Sai'}
                    </Badge>
                    {item.grammarTopic && (
                      <Badge variant="outline">{item.grammarTopic}</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.prompt}
                  </h3>
                </div>

                {/* 2 Special Actions for Wrong Answers */}
                {!item.isCorrect && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setOpenTutorIds((prev) => ({
                          ...prev,
                          [item.questionId]: !prev[item.questionId],
                        }))
                      }
                      className={
                        isTutorOpen
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : ''
                      }
                    >
                      <Bot className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
                      Hỏi gia sư AI thêm
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      disabled={isSaved || isSaving}
                      onClick={() => void handleSaveToFlashcard(item)}
                      className={
                        isSaved
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-b-2 border-indigo-800 bg-indigo-600 text-white hover:bg-indigo-700'
                      }
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="h-4 w-4" />
                          Đã lưu vào Flashcard
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-4 w-4" />
                          {isSaving ? 'Đang lưu...' : 'Lưu vào Flashcard'}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              {/* Answer Comparison */}
              <div
                className={`grid gap-3 ${
                  item.isCorrect ? 'sm:grid-cols-1' : 'sm:grid-cols-2'
                }`}
              >
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs ${
                    item.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-400/35 dark:bg-emerald-500/15'
                      : 'border-rose-200 bg-rose-50/70 dark:border-rose-400/35 dark:bg-rose-500/15'
                  }`}
                >
                  <span
                    className={`block font-bold ${
                      item.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    Câu trả lời của bạn
                  </span>
                  <span
                    className={`mt-1 block text-sm font-bold ${
                      item.isCorrect
                        ? 'text-emerald-950 dark:text-emerald-100'
                        : 'text-rose-900 line-through dark:text-rose-200'
                    }`}
                  >
                    {item.userAnswerText}
                  </span>
                </div>

                {!item.isCorrect && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-400/35 dark:bg-emerald-500/15">
                    <span className="block font-bold text-emerald-700 dark:text-emerald-300">
                      Đáp án đúng
                    </span>
                    <span className="mt-1 block text-sm font-bold text-emerald-950 dark:text-emerald-100">
                      {item.correctAnswerText}
                    </span>
                  </div>
                )}
              </div>

              {item.explanation && (
                <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200">
                  <strong className="text-slate-900 dark:text-slate-100">Giải thích:</strong>{' '}
                  {item.explanation}
                </div>
              )}

              {/* Inline AI Tutor Mini Chat Box */}
              {!item.isCorrect && isTutorOpen && (
                <div className="space-y-3 rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-400/40 dark:bg-slate-900/85">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <Bot className="h-4 w-4" />
                    Gia sư AI · Giải đáp chuyên sâu cho câu hỏi này
                  </div>

                  {messages.length === 0 && (
                    <div className="flex flex-wrap gap-2">
                      {QUICK_TUTOR_PROMPTS.map((qPrompt) => (
                        <button
                          key={qPrompt}
                          type="button"
                          onClick={() => void sendTutorQuestion(item, qPrompt)}
                          className="rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
                        >
                          {qPrompt}
                        </button>
                      ))}
                    </div>
                  )}

                  {messages.length > 0 && (
                    <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                      {messages.map((msg, mIdx) => (
                        <div
                          key={mIdx}
                          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                            msg.role === 'user'
                              ? 'ml-8 bg-indigo-600 font-medium text-white'
                              : 'mr-8 border border-slate-100 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200'
                          }`}
                        >
                          {msg.content}
                        </div>
                      ))}
                      {isTutorBusy && (
                        <div className="mr-8 inline-flex items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-500 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Gia sư AI đang suy nghĩ...
                        </div>
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => handleTutorFormSubmit(e, item)}
                    className="flex gap-2"
                  >
                    <Input
                      value={tutorInputs[item.questionId] ?? ''}
                      onChange={(e) =>
                        setTutorInputs((prev) => ({
                          ...prev,
                          [item.questionId]: e.target.value,
                        }))
                      }
                      placeholder="Đặt câu hỏi thêm cho Gia sư AI (VD: Tại sao không dùng thì HTHT?)..."
                      className="h-10 flex-1 text-xs"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isTutorBusy}
                      className="h-10 px-4"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Gửi
                    </Button>
                  </form>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buildWeaknessDiagnosticReport } from '@/domain/diagnostics/weakness-analyzer';
import { WeaknessDiagnosticsPanel } from '@/presentation/components/features/diagnostics/WeaknessDiagnosticsPanel';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import type { VocabQuizSessionResponse } from '@/application/dtos/vocab-quiz.dto';
import type { QuestionSourceCard } from '@/core/entities/quiz.entity';
import {
  saveMistakeToFlashcardAction,
  toggleMistakeReviewedAction,
} from '@/presentation/actions/quiz.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  loadLocalQuizAttempts,
  loadSavedMistakeCards,
  LocalQuizAttemptRecord,
  saveEphemeralVocabQuiz,
  SavedMistakeCard,
} from '@/shared/data/demo-learning-data';

export interface WeakVocabReviewItem {
  cardId: string;
  deckId: string;
  deckTitle: string;
  frontText: string;
  backText: string;
  ipa: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  status: string;
  lapseCount: number;
  lastQuality: number | null;
}

export interface SerializedAttemptMistakeItem {
  questionId: string;
  prompt: string;
  grammarTopic: string | null;
  explanation: string | null;
  reviewed: boolean;
  sourceCard?: QuestionSourceCard;
}

export interface SerializedAttemptMistakeGroup {
  attemptId: string;
  quizTitle: string;
  scorePercent: number;
  wrongCount: number;
  completedAtIso: string;
  wrongAnswers: SerializedAttemptMistakeItem[];
}

interface ReviewMistakesClientProps {
  isAuthenticated: boolean;
  weakCards: WeakVocabReviewItem[];
  attemptGroups: SerializedAttemptMistakeGroup[];
}

export function ReviewMistakesClient({
  isAuthenticated,
  weakCards,
  attemptGroups,
}: ReviewMistakesClientProps) {
  const router = useRouter();
  const { speak } = useSpeech({ lang: 'en-US', rate: 0.92 });

  const [groups, setGroups] =
    useState<SerializedAttemptMistakeGroup[]>(attemptGroups);
  const [localAttempts, setLocalAttempts] = useState<LocalQuizAttemptRecord[]>(
    []
  );
  const [localSavedCards, setLocalSavedCards] = useState<SavedMistakeCard[]>(
    []
  );

  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [savingKeys, setSavingKeys] = useState<Record<string, boolean>>({});

  const [isGeneratingTest, setIsGeneratingTest] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  useEffect(() => {
    setLocalAttempts(loadLocalQuizAttempts());
    setLocalSavedCards(loadSavedMistakeCards());
  }, []);

  const hasAnyReviewableVocab =
    weakCards.length > 0 ||
    groups.some((g) => g.wrongAnswers.some((w) => Boolean(w.sourceCard))) ||
    localSavedCards.length > 0 ||
    localAttempts.some((a) => a.wrongReviews.length > 0);

  const handleStartMistakeTest = async () => {
    if (isGeneratingTest) return;
    setIsGeneratingTest(true);
    setTestError(null);

    try {
      // Combine saved mistakes + wrong cards from local attempts so guests can also re-test mistakes immediately
      const localFromAttempts: SavedMistakeCard[] = localAttempts.flatMap(
        (att) =>
          att.wrongReviews.map((rev) => ({
            id: rev.questionId,
            frontText: rev.flashcardSuggestion.frontText,
            backText: rev.flashcardSuggestion.backText,
            ipa: rev.flashcardSuggestion.ipa ?? null,
            exampleSentence: rev.flashcardSuggestion.exampleSentence,
            exampleTranslation:
              rev.flashcardSuggestion.exampleTranslation ?? null,
            usageNote: rev.flashcardSuggestion.usageNote,
            topic: rev.flashcardSuggestion.topic,
            savedAt: att.completedAt,
          }))
      );

      const response = await fetch('/api/quiz/vocab-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceMode: 'learned_and_mistakes',
          questionMode: 'mixed',
          questionCount: 10,
          localMistakes: [...localSavedCards, ...localFromAttempts],
        }),
      });

      const payload = (await response.json()) as VocabQuizSessionResponse & {
        error?: string;
      };

      if (!response.ok || !payload.quizId || !payload.questions) {
        setTestError(
          payload.error ?? 'Chưa thể tạo bài Test ôn các từ hay sai.'
        );
        setIsGeneratingTest(false);
        return;
      }

      if (!payload.persistedToDb) {
        saveEphemeralVocabQuiz({
          quizId: payload.quizId,
          title: payload.title,
          description: payload.description,
          timeLimitSeconds: payload.timeLimitSeconds,
          passScorePercent: payload.passScorePercent,
          gradingToken: payload.gradingToken,
          questions: payload.questions,
        });
      }

      router.push(`/quizzes/${payload.quizId}`);
    } catch {
      setTestError('Lỗi kết nối khi tạo bài Test ôn lỗi sai.');
      setIsGeneratingTest(false);
    }
  };

  const handleToggleReviewed = async (
    attemptId: string,
    questionId: string,
    currentReviewed: boolean
  ) => {
    const key = `${attemptId}:${questionId}`;
    setTogglingKey(key);
    const res = await toggleMistakeReviewedAction({
      attemptId,
      questionId,
      reviewed: !currentReviewed,
    });
    setTogglingKey(null);

    if (res.ok) {
      setGroups((prev) =>
        prev.map((g) =>
          g.attemptId !== attemptId
            ? g
            : {
                ...g,
                wrongAnswers: g.wrongAnswers.map((w) =>
                  w.questionId === questionId
                    ? { ...w, reviewed: !currentReviewed }
                    : w
                ),
              }
        )
      );
    }
  };

  const handleSaveMistake = async (
    key: string,
    mistake: SerializedAttemptMistakeItem
  ) => {
    if (savedKeys[key] || savingKeys[key]) return;
    setSavingKeys((prev) => ({ ...prev, [key]: true }));

    const suggestion = mistake.sourceCard
      ? {
          frontText: mistake.sourceCard.frontText,
          backText: mistake.sourceCard.backText,
          ipa: mistake.sourceCard.ipa ?? null,
          exampleSentence: mistake.sourceCard.exampleSentence ?? null,
          exampleTranslation: mistake.sourceCard.exampleTranslation ?? null,
          usageNote:
            mistake.sourceCard.usageNote ?? mistake.explanation ?? null,
          topic: mistake.grammarTopic ?? 'Ôn lỗi sai',
        }
      : {
          frontText: mistake.prompt.slice(0, 120),
          backText: mistake.explanation ?? 'Xem lại kiến thức câu hỏi này',
          usageNote: mistake.explanation,
          topic: mistake.grammarTopic ?? 'Ôn lỗi sai',
        };

    const actionRes = await saveMistakeToFlashcardAction(suggestion);

    setSavingKeys((prev) => ({ ...prev, [key]: false }));
    if (actionRes.ok) {
      setSavedKeys((prev) => ({ ...prev, [key]: true }));
    }
  };

  const weaknessReport = useMemo(() => {
    const posCounts: Record<string, number> = {};
    const levelCounts: Record<string, number> = {};
    const grammarCounts: Record<string, number> = {};

    weakCards.forEach((card) => {
      const weight = Math.max(1, card.lapseCount || 1);
      if (card.partOfSpeech) {
        posCounts[card.partOfSpeech] =
          (posCounts[card.partOfSpeech] ?? 0) + weight;
      }
      const lvlMatch = card.deckTitle.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
      if (lvlMatch) {
        const lvl = lvlMatch[1].toUpperCase();
        levelCounts[lvl] = (levelCounts[lvl] ?? 0) + weight;
      }
    });

    groups.forEach((g) => {
      g.wrongAnswers.forEach((w) => {
        if (w.grammarTopic) {
          grammarCounts[w.grammarTopic] =
            (grammarCounts[w.grammarTopic] ?? 0) + 1;
        }
        if (w.sourceCard?.partOfSpeech) {
          posCounts[w.sourceCard.partOfSpeech] =
            (posCounts[w.sourceCard.partOfSpeech] ?? 0) + 1;
        }
      });
    });

    localAttempts.forEach((att) => {
      att.wrongReviews.forEach((wr) => {
        if (wr.grammarTopic) {
          grammarCounts[wr.grammarTopic] =
            (grammarCounts[wr.grammarTopic] ?? 0) + 1;
        }
      });
    });

    return buildWeaknessDiagnosticReport({
      partOfSpeechCounts: posCounts,
      levelCounts,
      grammarTopicCounts: grammarCounts,
    });
  }, [weakCards, groups, localAttempts]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <Card className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 dark:border dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
            <RotateCcw className="h-3.5 w-3.5" />
            Smart Mistake Review &amp; SM-2 Sync
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Ôn Tập Lỗi Sai &amp; Từ Vựng Hay Quên
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tổng hợp các từ vựng làm sai trong bài Test (đã đồng bộ SM-2) và lịch sử câu sai để ôn luyện trúng điểm yếu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            disabled={isGeneratingTest || !hasAnyReviewableVocab}
            onClick={() => void handleStartMistakeTest()}
            className="border-b-4 border-indigo-800 bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
          >
            {isGeneratingTest ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tạo bài Test...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Làm Test ôn các từ yếu
              </>
            )}
          </Button>
          <Button
            variant="outline"
            className="border-emerald-200 bg-emerald-50 font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
            asChild
          >
            <Link href="/decks/demo-deck-mistakes/study">
              <Zap className="h-4 w-4" />
              Ôn Flashcard đã lưu ({localSavedCards.length})
            </Link>
          </Button>
        </div>
      </Card>

      {/* Personal Weakness Diagnostics Panel */}
      <WeaknessDiagnosticsPanel report={weaknessReport} />

      {testError && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{testError}</span>
        </div>
      )}

      {!isAuthenticated && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-900 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
          <span>
            Bạn đang xem lỗi sai lưu tạm trên trình duyệt. Đăng nhập để đồng bộ lịch sử làm bài và lịch ôn tập SM-2 trên Supabase.
          </span>
          <Link
            href="/login?next=/review-mistakes"
            className="font-bold text-indigo-700 underline underline-offset-2 dark:text-indigo-300"
          >
            Đăng nhập ngay →
          </Link>
        </div>
      )}

      {/* 1. Weak Vocabulary Cards Synced with SM-2 */}
      {weakCards.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                Từ vựng cần ôn tập lại (SM-2) ({weakCards.length})
              </h2>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {weakCards.map((card) => (
              <Card
                key={card.cardId}
                className="flex flex-col justify-between gap-3 border-rose-200/80 bg-rose-50/20 p-5 dark:border-rose-400/35 dark:bg-slate-800/75"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                        {card.frontText}
                      </h3>
                      {card.ipa && (
                        <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                          {card.ipa}
                        </span>
                      )}
                      {card.partOfSpeech && (
                        <Badge variant="outline" className="text-[11px]">
                          {card.partOfSpeech}
                        </Badge>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => speak(card.frontText)}
                      title="Nghe phát âm"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    {card.backText}
                  </p>

                  {card.exampleSentence && (
                    <p className="rounded-xl bg-white px-3 py-2 text-xs text-slate-600 dark:border dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300">
                      &ldquo;{card.exampleSentence}&rdquo;
                      {card.exampleTranslation
                        ? ` (${card.exampleTranslation})`
                        : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-100 pt-3 text-xs dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 dark:border dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                      Sai / Quên {Math.max(1, card.lapseCount)} lần
                    </Badge>
                    <span className="line-clamp-1 max-w-[160px] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {card.deckTitle}
                    </span>
                  </div>

                  <Link
                    href={`/flashcards/${card.deckId}/study`}
                    className="font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-300 dark:hover:text-indigo-200"
                  >
                    Ôn SRS bộ này →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* 2. Database Quiz Attempts Wrong Answers */}
      {groups.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            Lịch sử câu làm sai trong bài Test ({groups.length} lượt thi)
          </h2>

          <div className="space-y-4">
            {groups.map((attempt) => (
              <Card key={attempt.attemptId} className="space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {attempt.quizTitle}
                  </span>
                  <div className="flex items-center gap-3">
                    <span>Điểm: {attempt.scorePercent}%</span>
                    <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 dark:border dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                      {attempt.wrongCount} câu sai
                    </Badge>
                    <span>
                      {new Date(attempt.completedAtIso).toLocaleDateString(
                        'vi-VN'
                      )}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {attempt.wrongAnswers.map((mistake) => {
                    const itemKey = `${attempt.attemptId}:${mistake.questionId}`;
                    const isSaved = Boolean(savedKeys[itemKey]);
                    const isSaving = Boolean(savingKeys[itemKey]);

                    return (
                      <div
                        key={mistake.questionId}
                        className={`space-y-2.5 rounded-2xl border p-4 text-sm ${
                          mistake.reviewed
                            ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-400/35 dark:bg-emerald-500/10'
                            : 'border-rose-100 bg-rose-50/40 dark:border-rose-400/35 dark:bg-rose-500/10'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            {mistake.sourceCard && (
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className="bg-indigo-100 text-indigo-800 hover:bg-indigo-100 dark:border dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                                  Từ gốc: {mistake.sourceCard.frontText}
                                  {mistake.sourceCard.ipa
                                    ? ` ${mistake.sourceCard.ipa}`
                                    : ''}
                                </Badge>
                                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                  → {mistake.sourceCard.backText}
                                </span>
                              </div>
                            )}
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {mistake.prompt}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={togglingKey === itemKey}
                              onClick={() =>
                                void handleToggleReviewed(
                                  attempt.attemptId,
                                  mistake.questionId,
                                  mistake.reviewed
                                )
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              {mistake.reviewed
                                ? 'Đã ôn xong'
                                : 'Đánh dấu đã ôn'}
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isSaved || isSaving}
                              onClick={() =>
                                void handleSaveMistake(itemKey, mistake)
                              }
                            >
                              {isSaved ? (
                                <>
                                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
                                  Đã lưu
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="h-3.5 w-3.5 text-indigo-600" />
                                  Lưu Flashcard
                                </>
                              )}
                            </Button>
                          </div>
                        </div>

                        {mistake.explanation && (
                          <p className="rounded-xl bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200">
                            {mistake.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* 3. LocalStorage Quiz Mistakes (Guest / Non-DB Fallback) */}
      {localAttempts.some((a) => a.wrongReviews.length > 0) && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            Lỗi sai đã lưu trên trình duyệt này
          </h2>
          <div className="space-y-4">
            {localAttempts
              .filter((a) => a.wrongReviews.length > 0)
              .map((att) => (
                <Card key={att.attemptId} className="space-y-3 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {att.quizTitle}
                    </span>
                    <span>
                      Điểm: {att.scorePercent}% · {att.wrongCount} câu sai
                    </span>
                  </div>

                  {att.wrongReviews.map((rev) => (
                    <div
                      key={rev.questionId}
                      className="space-y-1.5 rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-xs dark:border-rose-400/35 dark:bg-rose-500/10"
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {rev.prompt}
                      </p>
                      <p className="text-rose-700 dark:text-rose-300">
                        Bạn chọn: <strong>{rev.userAnswerText}</strong> · Đáp án đúng:{' '}
                        <strong className="text-emerald-700 dark:text-emerald-300">
                          {rev.correctAnswerText}
                        </strong>
                      </p>
                      {rev.explanation && (
                        <p className="text-slate-700 dark:text-slate-300">{rev.explanation}</p>
                      )}
                    </div>
                  ))}
                </Card>
              ))}
          </div>
        </section>
      )}

      {/* Empty State */}
      {weakCards.length === 0 &&
        groups.length === 0 &&
        localAttempts.every((a) => a.wrongReviews.length === 0) && (
          <Card className="border-dashed p-10 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Chưa có lỗi sai nào cần ôn tập!
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Hãy làm một bài Test từ Kho Từ Vựng để hệ thống tự động theo dõi tiến độ SM-2 của bạn.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button asChild>
                <Link href="/quizzes">Làm bài Test ngay</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/flashcards">Xem Kho Flashcard</Link>
              </Button>
            </div>
          </Card>
        )}
    </div>
  );
}

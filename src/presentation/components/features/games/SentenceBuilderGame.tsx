'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Eraser,
  Flame,
  Gamepad2,
  GripVertical,
  Lightbulb,
  Loader2,
  Puzzle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  BuiltSentenceQuestion,
  SentenceChallengeSource,
  SentenceChunk,
  buildSentenceQuestions,
  gradeSentenceChunks,
} from '@/domain/games/sentence-builder-engine';
import { targetRangeAudio } from '@/infrastructure/audio/target-range-audio';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { persistSavedMistakeCard } from '@/shared/data/demo-learning-data';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

export interface SentenceBuilderGameProps {
  userId: string;
  userDisplayName: string;
  sentencePool: SentenceChallengeSource[];
}

type BuilderStage = 'lobby' | 'playing' | 'summary';
type SourceFilter = 'all' | 'cards' | 'reading';

function isEditableTarget(target: EventTarget | null): boolean {
  const candidates = [
    target as HTMLElement | null,
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null,
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el) continue;
    if (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    ) {
      return true;
    }
  }
  return false;
}

export function SentenceBuilderGame({
  userId,
  userDisplayName,
  sentencePool,
}: SentenceBuilderGameProps) {
  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.92,
  });

  const highScoreKey = `linguacore_sentence_builder_best_${userId}`;

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [questionCount, setQuestionCount] = useState<10 | 15 | 20>(10);

  const [stage, setStage] = useState<BuilderStage>('lobby');
  const [bestScore, setBestScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  // Round state
  const [questions, setQuestions] = useState<BuiltSentenceQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerChunks, setAnswerChunks] = useState<SentenceChunk[]>([]);
  const [bankChunks, setBankChunks] = useState<SentenceChunk[]>([]);
  const [gradedResult, setGradedResult] = useState<'correct' | 'wrong' | null>(
    null
  );
  const [hintUsedThisQuestion, setHintUsedThisQuestion] = useState(false);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedQuestions, setMissedQuestions] = useState<
    BuiltSentenceQuestion[]
  >([]);

  const [dragInfo, setDragInfo] = useState<{
    from: 'bank' | 'answer';
    chunkId: string;
  } | null>(null);
  const [dragOverChunkId, setDragOverChunkId] = useState<string | null>(null);
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [streakSavedMsg, setStreakSavedMsg] = useState<string | null>(null);
  const [isSavingMistakes, setIsSavingMistakes] = useState(false);
  const [mistakesSavedCount, setMistakesSavedCount] = useState<number | null>(
    null
  );
  const sessionSavedRef = useRef(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(highScoreKey);
      if (stored) {
        const parsed = Number.parseInt(stored, 10);
        if (Number.isFinite(parsed) && parsed > 0) setBestScore(parsed);
      }
    } catch {
      // Ignore storage errors cleanly
    }

    return () => {
      stopSpeech();
    };
  }, [highScoreKey, stopSpeech]);

  const filteredPool = useMemo(() => {
    if (sourceFilter === 'cards') {
      return sentencePool.filter((s) => s.id.startsWith('card-'));
    }
    if (sourceFilter === 'reading') {
      return sentencePool.filter((s) => s.id.startsWith('read-'));
    }
    return sentencePool;
  }, [sentencePool, sourceFilter]);

  const cardCount = useMemo(
    () => sentencePool.filter((s) => s.id.startsWith('card-')).length,
    [sentencePool]
  );
  const readingCount = useMemo(
    () => sentencePool.filter((s) => s.id.startsWith('read-')).length,
    [sentencePool]
  );

  const launchRound = useCallback(
    (poolToUse: SentenceChallengeSource[], targetCount: number) => {
      const built = buildSentenceQuestions(poolToUse, targetCount);
      if (built.length === 0) return;

      setQuestions(built);
      setCurrentIdx(0);
      setAnswerChunks([]);
      setBankChunks(built[0].shuffledChunks);
      setGradedResult(null);
      setHintUsedThisQuestion(false);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setCorrectCount(0);
      setMissedQuestions([]);
      setIsNewBest(false);
      setStreakSavedMsg(null);
      setMistakesSavedCount(null);
      setIsSavingMistakes(false);
      sessionSavedRef.current = false;
      setStage('playing');
    },
    []
  );

  const currentQuestion = questions[currentIdx] ?? null;

  const moveFromBankToAnswer = useCallback(
    (chunkId: string, insertBeforeId?: string) => {
      if (gradedResult !== null) return;
      setBankChunks((prevBank) => {
        const target = prevBank.find((c) => c.id === chunkId);
        if (!target) return prevBank;
        setAnswerChunks((prevAns) => {
          if (prevAns.some((c) => c.id === chunkId)) return prevAns;
          if (insertBeforeId) {
            const idx = prevAns.findIndex((c) => c.id === insertBeforeId);
            if (idx >= 0) {
              const copy = prevAns.slice();
              copy.splice(idx, 0, target);
              return copy;
            }
          }
          return [...prevAns, target];
        });
        return prevBank.filter((c) => c.id !== chunkId);
      });
    },
    [gradedResult]
  );

  const moveFromAnswerToBank = useCallback(
    (chunkId: string) => {
      if (gradedResult !== null) return;
      setAnswerChunks((prevAns) => {
        const target = prevAns.find((c) => c.id === chunkId);
        if (!target) return prevAns;
        setBankChunks((prevBank) =>
          prevBank.some((c) => c.id === chunkId)
            ? prevBank
            : [...prevBank, target]
        );
        return prevAns.filter((c) => c.id !== chunkId);
      });
    },
    [gradedResult]
  );

  const reorderAnswerChunks = useCallback(
    (draggedId: string, targetId: string) => {
      if (gradedResult !== null || draggedId === targetId) return;
      setAnswerChunks((prev) => {
        const fromIdx = prev.findIndex((c) => c.id === draggedId);
        const toIdx = prev.findIndex((c) => c.id === targetId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const copy = prev.slice();
        const [moved] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, moved);
        return copy;
      });
    },
    [gradedResult]
  );

  const handleResetTray = useCallback(() => {
    if (!currentQuestion || gradedResult !== null) return;
    setAnswerChunks([]);
    setBankChunks(currentQuestion.shuffledChunks);
  }, [currentQuestion, gradedResult]);

  const handleHintNextChunk = useCallback(() => {
    if (!currentQuestion || gradedResult !== null || hintUsedThisQuestion) {
      return;
    }

    // Find the first prefix index where answerChunks deviates or stops
    const ordered = currentQuestion.orderedChunks;
    let firstMismatchIdx = 0;
    while (
      firstMismatchIdx < answerChunks.length &&
      firstMismatchIdx < ordered.length &&
      answerChunks[firstMismatchIdx].text === ordered[firstMismatchIdx].text
    ) {
      firstMismatchIdx += 1;
    }

    if (firstMismatchIdx >= ordered.length) return;
    const neededChunkText = ordered[firstMismatchIdx].text;

    const validPrefix = answerChunks.slice(0, firstMismatchIdx);
    const displacedFromAnswer = answerChunks.slice(firstMismatchIdx);
    const candidateInBank = bankChunks.find((c) => c.text === neededChunkText);

    if (candidateInBank) {
      setAnswerChunks([...validPrefix, candidateInBank]);
      setBankChunks([
        ...bankChunks.filter((c) => c.id !== candidateInBank.id),
        ...displacedFromAnswer,
      ]);
      setHintUsedThisQuestion(true);
    } else {
      const candidateInDisplaced = displacedFromAnswer.find(
        (c) => c.text === neededChunkText
      );
      if (candidateInDisplaced) {
        setAnswerChunks([...validPrefix, candidateInDisplaced]);
        setBankChunks([
          ...bankChunks,
          ...displacedFromAnswer.filter(
            (c) => c.id !== candidateInDisplaced.id
          ),
        ]);
        setHintUsedThisQuestion(true);
      }
    }
  }, [currentQuestion, gradedResult, hintUsedThisQuestion, answerChunks, bankChunks]);

  const handleCheckAnswer = useCallback(() => {
    if (!currentQuestion || gradedResult !== null || bankChunks.length > 0) {
      return;
    }
    targetRangeAudio.unlock();

    const isCorrect = gradeSentenceChunks(
      answerChunks,
      currentQuestion.englishSentence
    );

    if (isCorrect) {
      const nextStreak = streak + 1;
      const multiplier =
        nextStreak >= 7
          ? 1.75
          : nextStreak >= 5
          ? 1.5
          : nextStreak >= 3
          ? 1.25
          : 1;
      const rawPoints = Math.round(100 * multiplier);
      const earned = hintUsedThisQuestion
        ? Math.max(50, rawPoints - 25)
        : rawPoints;

      targetRangeAudio.playHit(nextStreak, currentIdx === questions.length - 1);
      setGradedResult('correct');
      setScore((prev) => prev + earned);
      setStreak(nextStreak);
      setMaxStreak((prev) => Math.max(prev, nextStreak));
      setCorrectCount((prev) => prev + 1);
    } else {
      targetRangeAudio.playMiss();
      setGradedResult('wrong');
      setStreak(0);
      setMissedQuestions((prev) => [...prev, currentQuestion]);
    }
  }, [
    currentQuestion,
    gradedResult,
    bankChunks.length,
    answerChunks,
    streak,
    hintUsedThisQuestion,
    currentIdx,
    questions.length,
  ]);

  const finishRound = useCallback(
    async (finalScore: number, finalCorrect: number, total: number) => {
      stopSpeech();
      setStage('summary');

      if (finalScore > bestScore && finalScore > 0) {
        setBestScore(finalScore);
        setIsNewBest(true);
        try {
          window.localStorage.setItem(highScoreKey, String(finalScore));
        } catch {
          // Ignore storage errors
        }
      }

      if (!sessionSavedRef.current && total > 0) {
        sessionSavedRef.current = true;
        setIsSavingProgress(true);
        const accuracyPercent = Math.round((finalCorrect / total) * 100);
        const res = await recordTargetRangeSessionAction({
          correctCount: finalCorrect,
          totalCount: total,
          accuracyPercent,
          totalScore: finalScore,
        });
        setIsSavingProgress(false);
        if (res.ok && res.streakStats) {
          setStreakSavedMsg(
            `Đã đồng bộ chuỗi học: ${res.streakStats.currentStreak} ngày liên tiếp`
          );
        }
      }
    },
    [bestScore, highScoreKey, stopSpeech]
  );

  const handleNext = useCallback(() => {
    if (!currentQuestion || gradedResult === null) return;
    stopSpeech();
    if (currentIdx + 1 >= questions.length) {
      void finishRound(score, correctCount, questions.length);
    } else {
      const nextQ = questions[currentIdx + 1];
      setCurrentIdx((prev) => prev + 1);
      setAnswerChunks([]);
      setBankChunks(nextQ.shuffledChunks);
      setGradedResult(null);
      setHintUsedThisQuestion(false);
    }
  }, [
    currentQuestion,
    gradedResult,
    currentIdx,
    questions,
    score,
    correctCount,
    finishRound,
    stopSpeech,
  ]);

  // Keyboard shortcuts (`Enter` to check/next, `R` to speak) blocked cleanly in inputs
  useEffect(() => {
    if (stage !== 'playing' || !currentQuestion) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        speak(currentQuestion.englishSentence);
        return;
      }
      if (event.key === 'Enter') {
        if (gradedResult !== null) {
          event.preventDefault();
          handleNext();
        } else if (bankChunks.length === 0) {
          event.preventDefault();
          handleCheckAnswer();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stage,
    currentQuestion,
    gradedResult,
    bankChunks.length,
    speak,
    handleCheckAnswer,
    handleNext,
  ]);

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: LOBBY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'lobby') {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Puzzle className="h-3.5 w-3.5 text-amber-300" />
                SENTENCE BUILDER • GHÉP CÂU TỪ KHO BÀI HỌC
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                🧩 Ghép Câu Tốc Độ
              </h1>
              <p className="max-w-2xl text-sm text-emerald-50 sm:text-base">
                Chào {userDisplayName} — Chạm chọn hoặc kéo thả các cụm từ bị xáo
                trộn để ráp lại câu tiếng Anh chuẩn ngữ pháp từ kho Flashcards
                &amp; Bài Đọc.
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-1.5 rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 backdrop-blur-sm sm:items-end">
              <span className="text-xs font-medium text-emerald-100">
                Kỷ lục cá nhân
              </span>
              <div className="flex items-center gap-2 text-2xl font-black text-amber-300">
                <Trophy className="h-6 w-6" />
                {bestScore.toLocaleString('vi-VN')} điểm
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                1. Nguồn câu luyện tập
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      id: 'all',
                      label: `Tổng hợp tất cả (${sentencePool.length + 15}+)`,
                      count: sentencePool.length + 15,
                    },
                    {
                      id: 'cards',
                      label: `Ví dụ Flashcard (${cardCount})`,
                      count: cardCount,
                    },
                    {
                      id: 'reading',
                      label: `Câu trong Bài Đọc (${readingCount})`,
                      count: readingCount,
                    },
                  ] as const
                ).map((item) => {
                  const isDisabled = item.id !== 'all' && item.count === 0;
                  const isActive = sourceFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setSourceFilter(item.id)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                        isDisabled
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-white/10 dark:bg-slate-800/40 dark:text-slate-500'
                          : isActive
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2. Số lượng câu mỗi ván
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {([10, 15, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all ${
                      questionCount === cnt
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button variant="outline" asChild className="rounded-xl">
              <Link href="/games">
                <ArrowLeft className="h-4 w-4" />
                Kho trò chơi
              </Link>
            </Button>

            <Button
              type="button"
              onClick={() => launchRound(filteredPool, questionCount)}
              className="h-12 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-6 text-base font-extrabold text-white shadow-lg transition-all hover:scale-[1.02]"
            >
              <Gamepad2 className="h-5 w-5" />
              Bắt đầu ghép câu ({questionCount} câu)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: SUMMARY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'summary') {
    const total = questions.length;
    const accuracyPercent =
      total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const summaryMeme = getMemeForQuizScore(accuracyPercent);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
          <div className="flex flex-col items-center text-center">
            {isNewBest && (
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-1 text-xs font-black text-slate-950 shadow">
                <Trophy className="h-3.5 w-3.5" />
                KỶ LỤC GHÉP CÂU MỚI!
              </span>
            )}
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              Tổng Kết Phiên Ghép Câu Tốc Độ
            </h1>

            <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-500/30 dark:bg-amber-950/30">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Tổng điểm
                </p>
                <p className="mt-1 text-2xl font-black text-amber-900 dark:text-amber-100">
                  {score.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 dark:border-sky-500/30 dark:bg-sky-950/30">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                  Kỷ lục cá nhân
                </p>
                <p className="mt-1 text-2xl font-black text-sky-900 dark:text-sky-100">
                  {bestScore.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-4 dark:border-orange-500/30 dark:bg-orange-950/30">
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                  Chuỗi dài nhất
                </p>
                <p className="mt-1 text-2xl font-black text-orange-900 dark:text-orange-100">
                  {maxStreak}x
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Độ chính xác
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  {accuracyPercent}% ({correctCount}/{total})
                </p>
              </div>
            </div>

            <div className="mt-4">
              {isSavingProgress ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang lưu tiến độ...
                </span>
              ) : streakSavedMsg ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {streakSavedMsg}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-6">
            <MemeCard
              meme={summaryMeme}
              heading="Mèo đánh giá kỹ năng sắp xếp câu"
              compact
            />
          </div>

          {missedQuestions.length > 0 && (
            <div className="mt-6 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-500/30 dark:bg-rose-950/25">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-rose-800 dark:text-rose-200">
                  <XCircle className="h-4 w-4" />
                  Các câu vừa ghép sai ({missedQuestions.length} câu)
                </h3>
                {mistakesSavedCount !== null ? (
                  <Link
                    href="/mistakes"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã lưu {mistakesSavedCount} câu · Mở Ôn lỗi sai →
                  </Link>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isSavingMistakes}
                    onClick={async () => {
                      if (isSavingMistakes || mistakesSavedCount !== null) return;
                      setIsSavingMistakes(true);
                      let saved = 0;
                      for (let i = 0; i < missedQuestions.length; i += 1) {
                        const mq = missedQuestions[i];
                        persistSavedMistakeCard({
                          frontText: mq.englishSentence,
                          backText: mq.vietnameseMeaning,
                          topic: 'Ghép Câu Tốc Độ',
                        });
                        const res = await saveMistakeToFlashcardAction({
                          frontText: mq.englishSentence,
                          backText: mq.vietnameseMeaning,
                          topic: 'Ghép Câu Tốc Độ',
                        });
                        if (res.ok) saved += 1;
                      }
                      setMistakesSavedCount(saved > 0 ? saved : missedQuestions.length);
                      setIsSavingMistakes(false);
                    }}
                    className="rounded-xl border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
                  >
                    {isSavingMistakes ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BookmarkPlus className="h-3.5 w-3.5" />
                    )}
                    Lưu câu sai vào Ôn lỗi sai / SM-2
                  </Button>
                )}
              </div>
              <div className="space-y-2.5">
                {missedQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-rose-100 bg-white/90 p-3 dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {q.englishSentence}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {q.vietnameseMeaning}
                      </p>
                    </div>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(q.englishSentence)}
                        aria-label="Nghe câu chuẩn"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-sky-700 dark:bg-slate-900/70 dark:text-slate-200"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStage('lobby')}
                className="rounded-xl"
              >
                <ArrowLeft className="h-4 w-4" />
                Đổi cấu hình
              </Button>
              <Button variant="outline" asChild className="rounded-xl">
                <Link href="/games">Kho trò chơi</Link>
              </Button>
            </div>

            <Button
              type="button"
              onClick={() => launchRound(filteredPool, questionCount)}
              className="rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" />
              Chơi ván mới
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: ACTIVE SENTENCE BUILDER ARENA
  // ───────────────────────────────────────────────────────────────────────────
  if (!currentQuestion) return null;

  const progressPercent = Math.round(
    ((currentIdx + (gradedResult !== null ? 1 : 0)) / questions.length) * 100
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setStage('lobby');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Thoát
          </button>

          <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Câu{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              {currentIdx + 1}
            </span>{' '}
            / {questions.length}
          </div>

          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200">
            {currentQuestion.cefrLevel} · {currentQuestion.orderedChunks.length} cụm
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              streak >= 3
                ? 'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-500/50 dark:bg-orange-500/20 dark:text-orange-200'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            Chuỗi: {streak}x
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-black text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            {score.toLocaleString('vi-VN')}đ
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Play Workspace */}
      <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
        {/* Vietnamese Meaning Prompt + Sample Audio */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <BookOpen className="h-3.5 w-3.5" />
              {currentQuestion.sourceLabel}
            </span>
            {speechSupported && (
              <button
                type="button"
                onClick={() => speak(currentQuestion.englishSentence)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-200"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe câu mẫu (R)
              </button>
            )}
          </div>
          <p className="mt-2.5 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
            “{currentQuestion.vietnameseMeaning}”
          </p>
        </div>

        {/* Dropzone Answer Tray (Supports Click-Remove & HTML5 Drag Reorder) */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Khung câu của bạn (kéo thả để đổi vị trí hoặc bấm để trả về):
            </span>
            <div className="flex items-center gap-2">
              {gradedResult === null && (
                <>
                  <button
                    type="button"
                    disabled={hintUsedThisQuestion}
                    onClick={handleHintNextChunk}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-45 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
                  >
                    <Lightbulb className="h-3 w-3" />
                    Gợi ý 1 cụm
                  </button>
                  <button
                    type="button"
                    disabled={answerChunks.length === 0}
                    onClick={handleResetTray}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-45 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
                  >
                    <Eraser className="h-3 w-3" />
                    Xếp lại
                  </button>
                </>
              )}
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragInfo && dragInfo.from === 'bank') {
                moveFromBankToAnswer(dragInfo.chunkId);
              }
              setDragInfo(null);
              setDragOverChunkId(null);
            }}
            className={`flex min-h-[88px] flex-wrap items-center gap-2.5 rounded-2xl border-2 border-dashed p-4 transition-colors ${
              gradedResult === 'correct'
                ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-400 dark:bg-emerald-950/35'
                : gradedResult === 'wrong'
                ? 'border-rose-500 bg-rose-50/70 dark:border-rose-400 dark:bg-rose-950/35'
                : 'border-slate-300 bg-slate-50/60 dark:border-white/20 dark:bg-slate-900/80'
            }`}
          >
            {answerChunks.length === 0 ? (
              <span className="text-sm text-slate-400 dark:text-slate-500">
                Chạm hoặc kéo các cụm từ bên dưới lên đây để ghép thành câu hoàn
                chỉnh...
              </span>
            ) : (
              answerChunks.map((chunk) => (
                <button
                  key={chunk.id}
                  type="button"
                  draggable={gradedResult === null}
                  onDragStart={() =>
                    setDragInfo({ from: 'answer', chunkId: chunk.id })
                  }
                  onDragEnd={() => {
                    setDragInfo(null);
                    setDragOverChunkId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragInfo?.chunkId !== chunk.id) {
                      setDragOverChunkId(chunk.id);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragInfo) {
                      if (dragInfo.from === 'answer') {
                        reorderAnswerChunks(dragInfo.chunkId, chunk.id);
                      } else {
                        moveFromBankToAnswer(dragInfo.chunkId, chunk.id);
                      }
                    }
                    setDragInfo(null);
                    setDragOverChunkId(null);
                  }}
                  onClick={() => moveFromAnswerToBank(chunk.id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-sm font-bold shadow-sm transition-all ${
                    dragOverChunkId === chunk.id
                      ? 'border-indigo-500 ring-2 ring-indigo-400/50'
                      : 'border-emerald-300 bg-white text-slate-900 hover:border-rose-300 dark:border-emerald-500/40 dark:bg-slate-800/85 dark:text-white dark:hover:border-rose-400'
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 opacity-40" />
                  {chunk.text}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Available Chunks Bank */}
        <div>
          <p className="mb-2 text-xs font-bold text-slate-500 dark:text-slate-400">
            Kho cụm từ ({bankChunks.length} cụm còn lại):
          </p>
          <div className="flex min-h-[68px] flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-900/80">
            {bankChunks.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Đã xếp hết tất cả cụm từ — Bấm Kiểm tra đáp án bên dưới!
              </span>
            ) : (
              bankChunks.map((chunk) => (
                <button
                  key={chunk.id}
                  type="button"
                  draggable={gradedResult === null}
                  onDragStart={() =>
                    setDragInfo({ from: 'bank', chunkId: chunk.id })
                  }
                  onDragEnd={() => {
                    setDragInfo(null);
                    setDragOverChunkId(null);
                  }}
                  onClick={() => moveFromBankToAnswer(chunk.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50/50 active:scale-95 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-emerald-400/60"
                >
                  {chunk.text}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Feedback Banner */}
        {gradedResult !== null && (
          <div
            className={`rounded-2xl border p-4 ${
              gradedResult === 'correct'
                ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-500/40 dark:bg-emerald-950/35'
                : 'border-rose-300 bg-rose-50/80 dark:border-rose-500/40 dark:bg-rose-950/35'
            }`}
          >
            {gradedResult === 'correct' ? (
              <div className="flex items-center gap-2 text-sm font-black text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                Tuyệt vời! Bạn ghép chuẩn xác 100%.
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-black text-rose-800 dark:text-rose-200">
                  <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  Chưa đúng thứ tự rồi! Câu chuẩn là:
                </div>
                <p className="rounded-xl border border-rose-200/80 bg-white/90 px-3.5 py-2 text-sm font-bold text-slate-900 dark:border-white/10 dark:bg-slate-900/70 dark:text-white">
                  {currentQuestion.englishSentence}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Bottom Check / Next Footer */}
        <div className="flex justify-end">
          {gradedResult === null ? (
            <Button
              type="button"
              disabled={bankChunks.length > 0}
              onClick={handleCheckAnswer}
              className="h-11 rounded-xl bg-emerald-600 px-6 font-bold text-white hover:bg-emerald-700 disabled:opacity-45"
            >
              Kiểm tra đáp án (Enter)
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleNext}
              className="h-11 rounded-xl bg-indigo-600 px-6 font-bold text-white hover:bg-indigo-700"
            >
              {currentIdx + 1 >= questions.length
                ? 'Xem kết quả'
                : 'Câu tiếp theo (Enter)'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

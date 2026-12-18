'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Flame,
  Laugh,
  Newspaper,
  RotateCcw,
  Scissors,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveRoleplayPhraseToFlashcardAction } from '@/presentation/actions/roleplay.actions';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  HEADLINE_PUZZLES,
  HEADLINE_SECTION_META,
  HeadlinePuzzle,
  HeadlineSection,
} from '@/shared/constants/headline-puzzles';

type HeadlinesMode = 'decode' | 'editor';

interface HeadlinesLabClientProps {
  userId: string;
  userDisplayName: string;
}

const ROUND_LENGTH = 8;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function HeadlinesLabClient({
  userId,
  userDisplayName,
}: HeadlinesLabClientProps) {
  const highScoreKey = `linguacore_headlines_best_${userId}`;
  const solvedKey = `linguacore_headlines_solved_${userId}`;

  const { accent, setAccent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [mode, setMode] = useState<HeadlinesMode>('decode');
  const [sectionFilter, setSectionFilter] = useState<'ALL' | HeadlineSection>('ALL');
  const [roundItems, setRoundItems] = useState<HeadlinePuzzle[]>(() =>
    HEADLINE_PUZZLES.slice(0, ROUND_LENGTH)
  );
  const [currentIdx, setCurrentIdx] = useState(0);

  // Mode 1: Decode state
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);

  // Mode 2: Editor compression state
  const [keptTokenIndices, setKeptTokenIndices] = useState<number[]>([]);
  const [editorSubmitted, setEditorSubmitted] = useState(false);
  const [editorMatchScore, setEditorMatchScore] = useState(0);

  // Scoring & stats
  const [roundScore, setRoundScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundFinished, setRoundFinished] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Flashcard save status
  const [savingKeyword, setSavingKeyword] = useState(false);
  const [savedKeywords, setSavedKeywords] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const rawBest = window.localStorage.getItem(highScoreKey);
      if (rawBest) {
        const parsed = Number.parseInt(rawBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
      const rawSolved = window.localStorage.getItem(solvedKey);
      if (rawSolved) {
        const parsed = JSON.parse(rawSolved) as unknown;
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [highScoreKey, solvedKey, stop]);

  const currentPuzzle = roundItems[currentIdx] ?? HEADLINE_PUZZLES[0]!;

  // Reset editor tokens whenever puzzle changes
  useEffect(() => {
    setKeptTokenIndices(currentPuzzle.editorTokens.map((_, idx) => idx));
    setEditorSubmitted(false);
    setEditorMatchScore(0);
    setSelectedChoiceIdx(null);
  }, [currentPuzzle]);

  const startNewRound = useCallback(
    (nextMode: HeadlinesMode, nextSection: 'ALL' | HeadlineSection) => {
      const pool =
        nextSection === 'ALL'
          ? HEADLINE_PUZZLES
          : HEADLINE_PUZZLES.filter((p) => p.section === nextSection);
      const picked = shuffleArray(pool).slice(
        0,
        Math.min(ROUND_LENGTH, pool.length)
      );
      setMode(nextMode);
      setSectionFilter(nextSection);
      setRoundItems(picked.length > 0 ? picked : HEADLINE_PUZZLES.slice(0, ROUND_LENGTH));
      setCurrentIdx(0);
      setSelectedChoiceIdx(null);
      setEditorSubmitted(false);
      setEditorMatchScore(0);
      setRoundScore(0);
      setCorrectCount(0);
      setStreak(0);
      setRoundFinished(false);
      setSyncMessage(null);
    },
    []
  );

  const persistProgress = useCallback(
    (puzzleId: string, nextScore: number) => {
      setSolvedIds((prev) => {
        if (prev.includes(puzzleId)) return prev;
        const next = [...prev, puzzleId];
        try {
          window.localStorage.setItem(solvedKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });

      setHighScore((prevBest) => {
        const best = Math.max(prevBest, nextScore);
        try {
          window.localStorage.setItem(highScoreKey, String(best));
        } catch {
          // Ignore quota errors
        }
        return best;
      });
    },
    [highScoreKey, solvedKey]
  );

  const finishRound = useCallback(
    async (finalCorrect: number, finalScore: number, totalQuestions: number) => {
      setRoundFinished(true);
      const accuracyPercent =
        totalQuestions > 0
          ? Math.round((finalCorrect / totalQuestions) * 100)
          : 0;
      try {
        const res = await recordTargetRangeSessionAction({
          correctCount: Math.max(1, finalCorrect),
          totalCount: totalQuestions,
          accuracyPercent,
          totalScore: finalScore,
        });
        if (res.ok) {
          const streakText =
            res.streakStats?.currentStreak && res.streakStats.currentStreak > 0
              ? ` · Chuỗi ${res.streakStats.currentStreak} ngày`
              : '';
          setSyncMessage(
            `Đã cộng phiên luyện tiêu đề báo vào nhật ký học hôm nay${streakText}!`
          );
        }
      } catch {
        // Non-blocking sync
      }
    },
    []
  );

  const handleDecodeChoice = (choiceIdx: number) => {
    if (selectedChoiceIdx !== null) return;
    setSelectedChoiceIdx(choiceIdx);
    const chosen = currentPuzzle.choices[choiceIdx];
    const isRight = Boolean(chosen?.isCorrect);
    const nextStreak = isRight ? streak + 1 : 0;
    const pointsEarned = isRight ? 100 + Math.min(50, (nextStreak - 1) * 15) : 0;
    const nextScore = roundScore + pointsEarned;

    setStreak(nextStreak);
    setRoundScore(nextScore);
    if (isRight) {
      setCorrectCount((c) => c + 1);
      persistProgress(currentPuzzle.id, nextScore);
    } else {
      persistProgress(currentPuzzle.id, nextScore);
    }
  };

  const toggleEditorToken = (tokenIdx: number) => {
    if (editorSubmitted) return;
    setKeptTokenIndices((prev) =>
      prev.includes(tokenIdx)
        ? prev.filter((i) => i !== tokenIdx)
        : [...prev, tokenIdx].sort((a, b) => a - b)
    );
  };

  const handleSubmitEditor = () => {
    if (editorSubmitted) return;
    const tokens = currentPuzzle.editorTokens;
    let exactMatches = 0;
    tokens.forEach((tok, idx) => {
      const userKept = keptTokenIndices.includes(idx);
      if (userKept === tok.keep) {
        exactMatches += 1;
      }
    });
    const matchPercent = Math.round((exactMatches / Math.max(1, tokens.length)) * 100);
    const passed = matchPercent >= 75;
    const nextStreak = passed ? streak + 1 : 0;
    const pointsEarned = Math.round(matchPercent * 1.2) + (passed ? Math.min(30, nextStreak * 10) : 0);
    const nextScore = roundScore + pointsEarned;

    setEditorSubmitted(true);
    setEditorMatchScore(matchPercent);
    setStreak(nextStreak);
    setRoundScore(nextScore);
    if (passed) {
      setCorrectCount((c) => c + 1);
    }
    persistProgress(currentPuzzle.id, nextScore);
  };

  const handleNext = () => {
    if (currentIdx + 1 >= roundItems.length) {
      void finishRound(correctCount, roundScore, roundItems.length);
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const handleSaveKeyword = async (puzzle: HeadlinePuzzle) => {
    if (savingKeyword || savedKeywords[puzzle.id]) return;
    setSavingKeyword(true);
    try {
      const res = await saveRoleplayPhraseToFlashcardAction({
        phrase: puzzle.newsroomKeyword.word,
        meaningVi: `[Báo chí] ${puzzle.newsroomKeyword.meaningVi}`,
        usageNote: `Tiêu đề mẫu: "${puzzle.headline}" → ${puzzle.realMeaningVi}`,
        exampleSentence: puzzle.expandedEnglish,
      });
      if (res.ok) {
        setSavedKeywords((prev) => ({
          ...prev,
          [puzzle.id]: res.alreadyExists ? 'Đã có trong thẻ' : 'Đã lưu vào Flashcard!',
        }));
      }
    } finally {
      setSavingKeyword(false);
    }
  };

  const editedPreviewText = useMemo(() => {
    return currentPuzzle.editorTokens
      .filter((_, idx) => keptTokenIndices.includes(idx))
      .map((t) => t.text)
      .join(' ');
  }, [currentPuzzle.editorTokens, keptTokenIndices]);

  const targetKeepCount = useMemo(
    () => currentPuzzle.editorTokens.filter((t) => t.keep).length,
    [currentPuzzle.editorTokens]
  );

  const accuracyPct =
    roundItems.length > 0
      ? Math.round((correctCount / roundItems.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Breadcrumb & Accent Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white/85 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={() => setAccent('en-GB')}
              className={`rounded-lg px-2.5 py-1 transition ${
                accent === 'en-GB'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇬🇧 UK
            </button>
            <button
              type="button"
              onClick={() => setAccent('en-US')}
              className={`rounded-lg px-2.5 py-1 transition ${
                accent === 'en-US'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇺🇸 US
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục: {highScore.toLocaleString('vi-VN')} đ
          </span>
        </div>
      </div>

      {/* Newspaper Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-200 uppercase">
              <Newspaper className="h-3.5 w-3.5" />
              THE LINGUACORE CHRONICLE · HEADLINESE DECODER
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              📰 Giải Mã Tiêu Đề Báo Chí Anh–Mỹ
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Chào {userDisplayName} — Đọc báo BBC, Reuters, NYT không còn hoa mắt trước ngôn ngữ nén{' '}
              <strong className="text-amber-300">Headlinese</strong> (bỏ mạo từ, hiện tại đơn chỉ quá khứ,{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-xs">to-V</code> chỉ tương lai &amp; từ nóng tòa soạn).
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1 rounded-2xl border border-white/15 bg-slate-950/45 px-4 py-3 sm:items-end">
            <span className="text-[11px] font-semibold text-slate-300">
              Đã chinh phục
            </span>
            <p className="text-xl font-black text-emerald-300">
              {solvedIds.length} / {HEADLINE_PUZZLES.length} tiêu đề
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switcher + Section Filter */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:inline-flex">
          <button
            type="button"
            onClick={() => startNewRound('decode', sectionFilter)}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition ${
              mode === 'decode'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-white/80 text-slate-600 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <Newspaper className="h-4 w-4" />
            1. Đoán Nghĩa Tiêu Đề
          </button>
          <button
            type="button"
            onClick={() => startNewRound('editor', sectionFilter)}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition ${
              mode === 'editor'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-white/80 text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <Scissors className="h-4 w-4" />
            2. Thử Thách Biên Tập Viên
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Economy', 'World', 'Tech', 'Climate', 'Society', 'Culture'] as const).map(
            (sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startNewRound(mode, sec)}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                  sectionFilter === sec
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-slate-200 bg-white/75 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {sec === 'ALL' ? `Tất cả (${HEADLINE_PUZZLES.length})` : HEADLINE_SECTION_META[sec].labelVi}
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Round Surface */}
      {roundFinished ? (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-8">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Hoàn thành số báo hôm nay!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              {roundScore.toLocaleString('vi-VN')} điểm · Độ chuẩn {accuracyPct}%
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Bạn đã xử lý chuẩn {correctCount} / {roundItems.length} tiêu đề ở chế độ{' '}
              <strong>{mode === 'decode' ? 'Đoán nghĩa tiêu đề' : 'Biên tập viên nén chữ'}</strong>.
            </p>
            {syncMessage && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                ✓ {syncMessage}
              </p>
            )}
          </div>

          <div className="mx-auto max-w-xl">
            <MemeCard
              meme={getMemeForQuizScore(accuracyPct)}
              heading="Phản ứng của Tổng biên tập Mèo"
              compact
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startNewRound(mode, sectionFilter)}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" />
              Chơi lượt mới (xáo đề)
            </button>
            <button
              type="button"
              onClick={() =>
                startNewRound(mode === 'decode' ? 'editor' : 'decode', sectionFilter)
              }
              className="inline-flex items-center gap-2 rounded-2xl border border-indigo-300 bg-indigo-50 px-5 py-3 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              Đổi sang {mode === 'decode' ? 'Thử thách Biên tập viên' : 'Đoán nghĩa tiêu đề'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* Progress & Live Stats Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-emerald-300">
                Bài {currentIdx + 1} / {roundItems.length}
              </span>
              <span
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${HEADLINE_SECTION_META[currentPuzzle.section].badgeClass}`}
              >
                {HEADLINE_SECTION_META[currentPuzzle.section].labelVi}
              </span>
              <span className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-black text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                {currentPuzzle.cefrLevel}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                <Flame className="h-4 w-4" />
                Chuỗi: {streak}
              </span>
              <span className="rounded-xl bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                {roundScore} điểm
              </span>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-300"
              style={{
                width: `${Math.round(((currentIdx + 1) / roundItems.length) * 100)}%`,
              }}
            />
          </div>

          {/* MODE 1: DECODE HEADLINESE */}
          {mode === 'decode' ? (
            <div className="space-y-5">
              {/* Dark Aurora Newspaper Card */}
              <div className="relative overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                  <span className="font-serif text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
                    BREAKING EDITION · FRONT PAGE
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                      Từ khóa báo chí: {currentPuzzle.newsroomKeyword.word}
                    </span>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(currentPuzzle.headline)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
                        title="Nghe đọc tiêu đề"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-5 font-serif text-2xl font-black leading-snug tracking-tight text-white sm:text-4xl">
                  “{currentPuzzle.headline}”
                </h2>
                <p className="mt-3 text-xs text-slate-300">
                  Chọn cách hiểu ĐÚNG NHẤT của tiêu đề báo chí nén gọn phía trên:
                </p>
              </div>

              {/* 3 Meaning Choices */}
              <div className="grid grid-cols-1 gap-3">
                {currentPuzzle.choices.map((choice, cIdx) => {
                  const isRevealed = selectedChoiceIdx !== null;
                  const isSelected = selectedChoiceIdx === cIdx;
                  let cardClass =
                    'border-slate-200 bg-white/85 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-indigo-400/50';
                  if (isRevealed) {
                    if (choice.isCorrect) {
                      cardClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                    } else if (isSelected) {
                      cardClass =
                        'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                    } else {
                      cardClass =
                        'border-slate-200/70 bg-slate-50/60 text-slate-400 opacity-65 dark:border-white/5 dark:bg-slate-900/55 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={cIdx}
                      type="button"
                      disabled={isRevealed}
                      onClick={() => handleDecodeChoice(cIdx)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition ${cardClass}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/20 text-xs font-black">
                          {String.fromCharCode(65 + cIdx)}
                        </span>
                        <span>{choice.textVi}</span>
                      </span>
                      {isRevealed && choice.isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {isRevealed && isSelected && !choice.isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Reveal Breakdown Panel */}
              {selectedChoiceIdx !== null && (
                <div className="space-y-4 rounded-3xl border border-indigo-200/80 bg-indigo-50/60 p-5 dark:border-indigo-400/35 dark:bg-slate-900/80">
                  {/* Hilarious Literal Joke Box */}
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-100">
                    <Laugh className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                    <div>
                      <p className="font-extrabold uppercase tracking-wide text-[11px] text-amber-700 dark:text-amber-300">
                        Bẫy dịch nghĩa đen buồn cười
                      </p>
                      <p className="mt-0.5 text-sm font-medium leading-relaxed">
                        {currentPuzzle.literalJokeVi}
                      </p>
                    </div>
                  </div>

                  {/* Expanded Full English Sentence */}
                  <div className="rounded-2xl border border-emerald-200/80 bg-white/90 p-4 dark:border-emerald-400/30 dark:bg-slate-800/75">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Câu đầy đủ chuẩn ngữ pháp
                      </span>
                      <div className="flex items-center gap-2">
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={() => speak(currentPuzzle.expandedEnglish)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Nghe câu đầy đủ
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingKeyword || Boolean(savedKeywords[currentPuzzle.id])}
                          onClick={() => void handleSaveKeyword(currentPuzzle)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-70 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                        >
                          {savedKeywords[currentPuzzle.id] ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              {savedKeywords[currentPuzzle.id]}
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              + Lưu “{currentPuzzle.newsroomKeyword.word}”
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                      {currentPuzzle.expandedEnglish}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      → {currentPuzzle.realMeaningVi}
                    </p>
                  </div>

                  {/* Compression Rules */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      🔎 Quy tắc nén tiêu đề tòa soạn đã dùng:
                    </p>
                    <ul className="space-y-1.5">
                      {currentPuzzle.compressedRules.map((rule, rIdx) => (
                        <li
                          key={rIdx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                        >
                          <span className="mt-0.5 text-emerald-500">•</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700"
                    >
                      {currentIdx + 1 >= roundItems.length
                        ? 'Xem tổng kết số báo'
                        : 'Tiêu đề tiếp theo'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* MODE 2: NEWSROOM EDITOR COMPRESSION CHALLENGE */
            <div className="space-y-5">
              <div className="rounded-3xl border border-indigo-300/70 bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950 p-6 text-white shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-widest text-purple-300 uppercase">
                    ✂️ CHẾ ĐỘ BIÊN TẬP VIÊN · NÉN CÂU THÀNH TIÊU ĐỀ
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                      keptTokenIndices.length >= 4 && keptTokenIndices.length <= 7
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                        : 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                    }`}
                  >
                    Đang giữ: {keptTokenIndices.length} từ (Mục tiêu chuẩn: {targetKeepCount} từ)
                  </span>
                </div>

                <p className="mt-3 text-xs text-slate-300">
                  Ý nghĩa bản tin: <strong className="text-white">{currentPuzzle.realMeaningVi}</strong>
                </p>

                <div className="mt-4 rounded-2xl border border-white/15 bg-slate-950/60 p-4">
                  <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Bản xem trước trang nhất của bạn:
                  </span>
                  <p className="mt-1 font-serif text-xl font-black text-amber-200 sm:text-2xl">
                    {editedPreviewText || '(Hãy giữ lại ít nhất vài từ khóa chính!)'}
                  </p>
                </div>
              </div>

              {/* Interactive Word Chips */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/80 p-5 dark:border-white/10 dark:bg-slate-900/80">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Bấm vào từng từ bên dưới để <strong className="text-emerald-600 dark:text-emerald-300">GIỮ</strong> hoặc{' '}
                  <strong className="text-rose-500">GẠCH BỎ</strong> các từ thừa (mạo từ, trợ động từ, trạng từ không cần thiết):
                </p>

                <div className="flex flex-wrap gap-2">
                  {currentPuzzle.editorTokens.map((tok, tIdx) => {
                    const isKept = keptTokenIndices.includes(tIdx);
                    let chipStyle = isKept
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-xs dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : 'border-slate-200 bg-slate-50/70 text-slate-400 line-through opacity-75 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-500';

                    if (editorSubmitted) {
                      const matched = isKept === tok.keep;
                      chipStyle = matched
                        ? 'border-emerald-500 bg-emerald-100/80 text-emerald-900 dark:border-emerald-400/70 dark:bg-emerald-500/25 dark:text-emerald-100'
                        : 'border-rose-500 bg-rose-100/80 text-rose-900 dark:border-rose-400/70 dark:bg-rose-500/25 dark:text-rose-100';
                    }

                    return (
                      <button
                        key={tIdx}
                        type="button"
                        disabled={editorSubmitted}
                        onClick={() => toggleEditorToken(tIdx)}
                        className={`rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition ${chipStyle}`}
                      >
                        {tok.text}
                        {editorSubmitted && (
                          <span className="ml-1.5 text-[10px] font-black opacity-80">
                            {tok.keep ? '✓giữ' : '×bỏ'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {!editorSubmitted ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setKeptTokenIndices(
                          currentPuzzle.editorTokens.map((_, i) => i)
                        )
                      }
                      className="text-xs font-bold text-slate-500 underline hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Khôi phục toàn bộ từ
                    </button>
                    <button
                      type="button"
                      disabled={keptTokenIndices.length === 0}
                      onClick={handleSubmitEditor}
                      className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Scissors className="h-4 w-4" />
                      Gửi lên trang nhất &amp; Chấm độ khớp
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-800/75">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-black text-indigo-900 dark:text-indigo-200">
                        Độ khớp chuẩn tòa soạn: {editorMatchScore}%{' '}
                        {editorMatchScore >= 85
                          ? '🏆 Xuất sắc!'
                          : editorMatchScore >= 70
                            ? '👏 Rất chuẩn chất báo!'
                            : '💡 Gần chuẩn rồi!'}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-white/85 p-3 dark:border-white/10 dark:bg-slate-900/70">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Bản nén của bạn
                        </span>
                        <p className="mt-1 font-serif text-sm font-extrabold text-slate-900 dark:text-white">
                          {editedPreviewText}
                        </p>
                      </div>
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3 dark:border-emerald-400/40 dark:bg-emerald-500/15">
                        <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                          Bản chuẩn tòa soạn
                        </span>
                        <p className="mt-1 font-serif text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                          {currentPuzzle.headline}
                        </p>
                      </div>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {currentPuzzle.compressedRules.map((r, idx) => (
                        <li key={idx}>• {r}</li>
                      ))}
                    </ul>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-700"
                      >
                        {currentIdx + 1 >= roundItems.length
                          ? 'Xem tổng kết lượt biên tập'
                          : 'Bản tin tiếp theo'}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

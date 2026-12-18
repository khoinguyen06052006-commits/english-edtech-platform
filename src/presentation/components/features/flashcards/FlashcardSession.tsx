'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Ear,
  HelpCircle,
  Keyboard,
  Layers,
  ListChecks,
  RotateCcw,
  RotateCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  DueFlashcardItem,
  formatPartOfSpeechLabel,
  SM2Quality,
  StudyRating,
} from '@/core/entities/flashcard.entity';
import { calculateSM2 } from '@/core/services/sm2-algorithm.service';
import {
  SchedulerMode,
  SRS_PREFS_EVENT,
  SrsPreferences,
  loadLocalFsrsShadowMap,
  loadSrsPreferences,
  previewFsrsRatings,
  saveLocalFsrsShadowRecord,
  saveSrsPreferences,
  scheduleFsrsReview,
} from '@/domain/srs/fsrs-engine';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { enqueueOfflineCardReview } from '@/lib/offline/offline-vault';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { getMemeForFlashcardResult } from '@/shared/constants/english-memes';
import { submitCardReviewWithFsrsAction } from '@/presentation/actions/flashcard.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Progress } from '@/presentation/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { DeckQuickQuizTrigger } from '@/presentation/components/features/quizzes/DeckQuickQuizTrigger';
import {
  loadSavedMistakeCards,
  toDemoDueItemsFromSaved,
} from '@/shared/data/demo-learning-data';

export type StudyMode = 'flip' | 'dictation' | 'quiz';
export type StudyQueueScope = 'due' | 'all';

interface FlashcardSessionProps {
  deckId: string;
  deckTitle: string;
  initialQueue: DueFlashcardItem[];
  allDeckQueue?: DueFlashcardItem[];
  initialScope?: StudyQueueScope;
  isDemoMode?: boolean;
}

interface SpellingDiffChar {
  char: string;
  status: 'correct' | 'wrong' | 'missing';
}

const FALLBACK_DISTRACTORS = [
  'sự trì hoãn không cần thiết',
  'tăng cường tốc độ xử lý thông tin',
  'mang tính tạm thời, dễ thay đổi',
  'phân tích chi tiết cấu trúc câu',
];

const RATING_BUTTONS: Array<{
  rating: StudyRating;
  quality: SM2Quality;
  shortcut: string;
  label: string;
  className: string;
}> = [
  {
    rating: 'again',
    quality: 1,
    shortcut: '1',
    label: 'Quên',
    className:
      'border-rose-200 border-b-4 border-b-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-400/45 dark:border-b-rose-500/60 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30',
  },
  {
    rating: 'hard',
    quality: 3,
    shortcut: '2',
    label: 'Khó',
    className:
      'border-amber-200 border-b-4 border-b-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/45 dark:border-b-amber-500/60 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30',
  },
  {
    rating: 'good',
    quality: 4,
    shortcut: '3',
    label: 'Tốt',
    className:
      'border-emerald-200 border-b-4 border-b-emerald-400 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/45 dark:border-b-emerald-500/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30',
  },
  {
    rating: 'easy',
    quality: 5,
    shortcut: '4',
    label: 'Dễ',
    className:
      'border-sky-200 border-b-4 border-b-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/45 dark:border-b-sky-500/60 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30',
  },
];

function normalizeAnswer(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function buildSpellingDiff(
  attempt: string,
  target: string
): SpellingDiffChar[] {
  const normalizedAttempt = attempt.trim().replace(/\s+/g, ' ');
  const normalizedTarget = target.trim().replace(/\s+/g, ' ');
  const maxLen = Math.max(normalizedAttempt.length, normalizedTarget.length);
  const diff: SpellingDiffChar[] = [];

  for (let i = 0; i < maxLen; i++) {
    const typedChar = normalizedAttempt[i];
    const targetChar = normalizedTarget[i];

    if (typedChar === undefined) {
      diff.push({ char: '_', status: 'missing' });
    } else if (
      targetChar !== undefined &&
      typedChar.toLowerCase() === targetChar.toLowerCase()
    ) {
      diff.push({ char: typedChar, status: 'correct' });
    } else {
      diff.push({ char: typedChar, status: 'wrong' });
    }
  }

  return diff;
}

export function FlashcardSession({
  deckId,
  deckTitle,
  initialQueue,
  allDeckQueue,
  initialScope = 'due',
  isDemoMode = false,
}: FlashcardSessionProps) {
  const resolvedAllInitial = allDeckQueue ?? initialQueue;
  const shouldAutoOpenAll =
    initialScope === 'all' ||
    (initialQueue.length === 0 && resolvedAllInitial.length > 0);

  const [dueItems, setDueItems] = useState<DueFlashcardItem[]>(initialQueue);
  const [allItems, setAllItems] =
    useState<DueFlashcardItem[]>(resolvedAllInitial);
  const [queueScope, setQueueScope] = useState<StudyQueueScope>(
    shouldAutoOpenAll ? 'all' : 'due'
  );
  const [queue, setQueue] = useState<DueFlashcardItem[]>(() =>
    shouldAutoOpenAll ? resolvedAllInitial : initialQueue
  );
  const [autoAllBanner, setAutoAllBanner] = useState<boolean>(
    initialScope !== 'all' &&
      initialQueue.length === 0 &&
      resolvedAllInitial.length > 0
  );
  const [forgottenItems, setForgottenItems] = useState<DueFlashcardItem[]>([]);
  const [studyMode, setStudyMode] = useState<StudyMode>('flip');
  const [currentIndex, setCurrentIndex] = useState(0);

  // Classic Flip state
  const [isFlipped, setIsFlipped] = useState(false);

  // Dictation Mode state
  const [dictationInput, setDictationInput] = useState('');
  const [dictationDiff, setDictationDiff] = useState<SpellingDiffChar[] | null>(
    null
  );
  const [dictationSolved, setDictationSolved] = useState(false);
  const [showDictationMeaningHint, setShowDictationMeaningHint] =
    useState(false);
  const dictationInputRef = useRef<HTMLInputElement | null>(null);

  // Quick Quiz Mode state
  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(
    null
  );

  // Session stats & submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [recalledCount, setRecalledCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [offlineInfo, setOfflineInfo] = useState<string | null>(null);
  const [srsPrefs, setSrsPrefs] = useState<SrsPreferences>({
    schedulerMode: 'sm2',
    requestRetention: 0.9,
  });

  useEffect(() => {
    const syncPrefs = () => setSrsPrefs(loadSrsPreferences());
    syncPrefs();
    window.addEventListener(SRS_PREFS_EVENT, syncPrefs);
    return () => window.removeEventListener(SRS_PREFS_EVENT, syncPrefs);
  }, []);

  const handleToggleSchedulerMode = () => {
    const nextMode: SchedulerMode =
      srsPrefs.schedulerMode === 'fsrs' ? 'sm2' : 'fsrs';
    const nextPrefs = saveSrsPreferences({
      ...srsPrefs,
      schedulerMode: nextMode,
    });
    setSrsPrefs(nextPrefs);
  };

  const sessionAccuracy =
    reviewedCount > 0 ? Math.round((recalledCount / reviewedCount) * 100) : 100;
  const completionMeme = useMemo(
    () => getMemeForFlashcardResult(sessionAccuracy),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentIndex >= queue.length, sessionAccuracy >= 80]
  );

  const { accent, toggleAccent } = useAccentPreference();
  const { setFocusCalmOverride } = useBackgroundStudio();
  const { isSupported: speechSupported, isSpeaking, speak, stop } = useSpeech({
    rate: 0.92,
  });

  // Auto-Calm on Focus while user is typing in Dictation mode
  useEffect(() => {
    setFocusCalmOverride(studyMode === 'dictation');
    return () => setFocusCalmOverride(false);
  }, [studyMode, setFocusCalmOverride]);

  // Subtle Reactive Sky Pulse when completing a Flashcard session
  const sessionCompleted = queue.length > 0 && currentIndex >= queue.length;
  useEffect(() => {
    if (sessionCompleted && reviewedCount > 0) {
      triggerSkyPulse(sessionAccuracy >= 80 ? 'emerald' : 'violet');
    }
  }, [sessionCompleted, reviewedCount, sessionAccuracy]);

  // Load saved mistake cards when visiting personal mistake deck in demo mode
  useEffect(() => {
    if (deckId === 'demo-deck-mistakes' && initialQueue.length === 0) {
      const saved = loadSavedMistakeCards();
      const items = toDemoDueItemsFromSaved(saved);
      setDueItems(items);
      setAllItems(items);
      setQueue(items);
    }
  }, [deckId, initialQueue.length]);

  const currentItem = queue[currentIndex];

  const resetCardInteractionState = useCallback(() => {
    setIsFlipped(false);
    setDictationInput('');
    setDictationDiff(null);
    setDictationSolved(false);
    setShowDictationMeaningHint(false);
    setSelectedQuizOption(null);
    setNotice(null);
  }, []);

  const handleScopeChange = useCallback(
    (nextScope: StudyQueueScope) => {
      stop();
      setQueueScope(nextScope);
      setQueue(nextScope === 'all' ? allItems : dueItems);
      setCurrentIndex(0);
      setReviewedCount(0);
      setRecalledCount(0);
      setForgottenItems([]);
      setAutoAllBanner(false);
      resetCardInteractionState();
    },
    [allItems, dueItems, resetCardInteractionState, stop]
  );

  const handleModeChange = (nextMode: string) => {
    stop();
    setStudyMode(nextMode as StudyMode);
    resetCardInteractionState();
  };

  const handlePronounce = useCallback(
    (text: string, rateOverride?: number) => {
      if (speechSupported) {
        speak(text, rateOverride ? { rate: rateOverride } : undefined);
        return;
      }
      if (currentItem?.card.audioUrl) {
        const audio = new Audio(currentItem.card.audioUrl);
        void audio.play();
      }
    },
    [currentItem, speak, speechSupported]
  );

  // Auto-play pronunciation when entering Dictation mode on a new card
  useEffect(() => {
    if (!currentItem || studyMode !== 'dictation') return;
    const timer = setTimeout(() => {
      handlePronounce(currentItem.card.frontText);
      dictationInputRef.current?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [currentIndex, currentItem, handlePronounce, studyMode]);

  // Calculate SM-2 or FSRS next-review previews dynamically for the 4 buttons
  const sm2Previews = useMemo(() => {
    if (!currentItem) {
      return {
        again: '<1 phút',
        hard: '12 giờ',
        good: '1 ngày',
        easy: '4 ngày',
      };
    }

    const reps = currentItem.progress?.repetitions ?? 0;
    const prevInterval = currentItem.progress?.intervalDays ?? 0;
    const prevEF = currentItem.progress?.easeFactor ?? 2.5;

    if (srsPrefs.schedulerMode === 'fsrs') {
      const shadow = loadLocalFsrsShadowMap()[currentItem.card.id];
      const fsrsPreview = previewFsrsRatings(
        {
          repetitions: reps,
          easeFactor: prevEF,
          intervalDays: prevInterval,
          totalReviews: currentItem.progress?.totalReviews ?? 0,
          lapseCount: currentItem.progress?.lapseCount ?? 0,
          status: currentItem.progress?.status ?? 'new',
          nextReviewAt: currentItem.progress?.nextReviewAt ?? null,
          lastReviewedAt: currentItem.progress?.lastReviewedAt ?? null,
          fsrsStability: shadow?.stability ?? null,
          fsrsDifficulty: shadow?.difficulty ?? null,
          fsrsElapsedDays: shadow?.elapsedDays ?? null,
          fsrsScheduledDays: shadow?.scheduledDays ?? null,
          fsrsLapses: shadow?.lapses ?? null,
          fsrsState: shadow?.state ?? null,
          fsrsLastReview: shadow?.lastReviewIso ?? null,
        },
        srsPrefs.requestRetention
      );
      return {
        again: fsrsPreview.again.intervalLabel,
        hard: fsrsPreview.hard.intervalLabel,
        good: fsrsPreview.good.intervalLabel,
        easy: fsrsPreview.easy.intervalLabel,
      };
    }

    return {
      again: calculateSM2(1, reps, prevInterval, prevEF).intervalLabel,
      hard: calculateSM2(3, reps, prevInterval, prevEF).intervalLabel,
      good: calculateSM2(4, reps, prevInterval, prevEF).intervalLabel,
      easy: calculateSM2(5, reps, prevInterval, prevEF).intervalLabel,
    };
  }, [currentItem, srsPrefs.requestRetention, srsPrefs.schedulerMode]);

  // Build deterministic 4 options for Quick Recall Quiz mode
  const quizOptions = useMemo(() => {
    if (!currentItem) return [];
    const correctMeaning = currentItem.card.backText;
    const distractorSource = allItems.length > 1 ? allItems : queue;
    const otherMeanings = distractorSource
      .filter((item) => item.card.id !== currentItem.card.id)
      .map((item) => item.card.backText);

    const distractors = [...otherMeanings, ...FALLBACK_DISTRACTORS]
      .filter((m) => m !== correctMeaning)
      .slice(0, 3);

    const allOptions = [correctMeaning, ...distractors];
    // Deterministic rotation based on card index so options don't jump on re-render
    const shift = currentIndex % allOptions.length;
    return [...allOptions.slice(shift), ...allOptions.slice(0, shift)];
  }, [currentIndex, currentItem, queue]);

  const isAnswerRevealed =
    (studyMode === 'flip' && isFlipped) ||
    (studyMode === 'dictation' && dictationSolved) ||
    (studyMode === 'quiz' && selectedQuizOption !== null);

  const handleCheckDictation = (e: FormEvent) => {
    e.preventDefault();
    if (!currentItem || dictationSolved) return;

    const isExactMatch =
      normalizeAnswer(dictationInput) ===
      normalizeAnswer(currentItem.card.frontText);

    if (isExactMatch) {
      setDictationDiff(null);
      setDictationSolved(true);
      setNotice(null);
      return;
    }

    // Highlight wrong characters in red and keep user on this card until fixed
    setDictationDiff(
      buildSpellingDiff(dictationInput, currentItem.card.frontText)
    );
    dictationInputRef.current?.focus();
  };

  const handleRate = useCallback(
    async (rating: StudyRating) => {
      if (!currentItem || !isAnswerRevealed || isSubmitting) return;
      stop();
      setIsSubmitting(true);
      setNotice(null);
      setOfflineInfo(null);

      // Compute SM-2 & FSRS scheduling immediately for feedback & local state consistency
      const qualityMap: Record<StudyRating, SM2Quality> = {
        again: 1,
        hard: 3,
        good: 4,
        easy: 5,
      };
      const reps = currentItem.progress?.repetitions ?? 0;
      const prevInterval = currentItem.progress?.intervalDays ?? 0;
      const prevEF = currentItem.progress?.easeFactor ?? 2.5;
      const now = new Date();
      const clientUpdatedAt = now.toISOString();
      const nextSM2 = calculateSM2(
        qualityMap[rating],
        reps,
        prevInterval,
        prevEF,
        now
      );

      const shadow = loadLocalFsrsShadowMap()[currentItem.card.id];
      const nextFsrs =
        srsPrefs.schedulerMode === 'fsrs'
          ? scheduleFsrsReview(
              {
                repetitions: reps,
                easeFactor: prevEF,
                intervalDays: prevInterval,
                totalReviews: currentItem.progress?.totalReviews ?? 0,
                lapseCount: currentItem.progress?.lapseCount ?? 0,
                status: currentItem.progress?.status ?? 'new',
                nextReviewAt: currentItem.progress?.nextReviewAt ?? null,
                lastReviewedAt: currentItem.progress?.lastReviewedAt ?? null,
                fsrsStability: shadow?.stability ?? null,
                fsrsDifficulty: shadow?.difficulty ?? null,
                fsrsElapsedDays: shadow?.elapsedDays ?? null,
                fsrsScheduledDays: shadow?.scheduledDays ?? null,
                fsrsLapses: shadow?.lapses ?? null,
                fsrsState: shadow?.state ?? null,
                fsrsLastReview: shadow?.lastReviewIso ?? null,
              },
              rating,
              srsPrefs.requestRetention,
              now
            )
          : null;

      if (nextFsrs) {
        saveLocalFsrsShadowRecord({
          cardId: currentItem.card.id,
          stability: nextFsrs.stability,
          difficulty: nextFsrs.difficulty,
          elapsedDays: nextFsrs.elapsedDays,
          scheduledDays: nextFsrs.scheduledDays,
          lapses: nextFsrs.lapses,
          state: nextFsrs.state,
          reps: nextFsrs.reps,
          lastReviewIso: clientUpdatedAt,
          nextReviewIso: nextFsrs.nextReviewAt.toISOString(),
          updatedAtIso: clientUpdatedAt,
        });
      }

      const isBrowserOffline =
        typeof navigator !== 'undefined' && navigator.onLine === false;

      if (isBrowserOffline && !isDemoMode) {
        await enqueueOfflineCardReview({
          cardId: currentItem.card.id,
          deckId,
          rating,
          schedulerMode: srsPrefs.schedulerMode,
          requestRetention: srsPrefs.requestRetention,
          clientUpdatedAt,
        });
        setOfflineInfo(
          '✈️ Đang ngoại tuyến: đã lưu lượt ôn vào Két sắt IndexedDB, sẽ tự đồng bộ khi có mạng.'
        );
      } else {
        try {
          const result = await submitCardReviewWithFsrsAction({
            cardId: currentItem.card.id,
            deckId,
            rating,
            schedulerMode: srsPrefs.schedulerMode,
            requestRetention: srsPrefs.requestRetention,
            clientUpdatedAt,
          });

          if (!result.ok) {
            setNotice(result.error);
            setIsSubmitting(false);
            return;
          }
        } catch {
          // Network failure mid-session -> queue safely to IndexedDB Offline Vault!
          await enqueueOfflineCardReview({
            cardId: currentItem.card.id,
            deckId,
            rating,
            schedulerMode: srsPrefs.schedulerMode,
            requestRetention: srsPrefs.requestRetention,
            clientUpdatedAt,
          });
          setOfflineInfo(
            '✈️ Mất kết nối tạm thời: đã lưu lượt ôn vào Két sắt ngoại tuyến và sẽ tự đồng bộ lại.'
          );
        }
      }

      const updatedStatus = nextFsrs
        ? nextFsrs.status
        : nextSM2.quality < 3
          ? 'learning'
          : nextSM2.repetitions >= 3 && nextSM2.interval >= 21
            ? 'mastered'
            : nextSM2.repetitions >= 2
              ? 'review'
              : 'learning';

      const updatedItem: DueFlashcardItem = {
        ...currentItem,
        progress: {
          id: currentItem.progress?.id ?? `local-${currentItem.card.id}`,
          userId: currentItem.progress?.userId ?? 'local-user',
          cardId: currentItem.card.id,
          deckId,
          status: updatedStatus,
          repetitions: nextFsrs ? nextFsrs.reps : nextSM2.repetitions,
          easeFactor: nextSM2.easeFactor,
          intervalDays: nextFsrs ? nextFsrs.intervalDays : nextSM2.interval,
          lastQuality: nextSM2.quality,
          nextReviewAt: nextFsrs ? nextFsrs.nextReviewAt : nextSM2.nextReviewAt,
          lastReviewedAt: now,
          totalReviews: (currentItem.progress?.totalReviews ?? 0) + 1,
          lapseCount: nextFsrs
            ? nextFsrs.lapses
            : (currentItem.progress?.lapseCount ?? 0) +
              (nextSM2.quality < 3 && (currentItem.progress?.repetitions ?? 0) > 0
                ? 1
                : 0),
          createdAt: currentItem.progress?.createdAt ?? now,
          updatedAt: now,
        },
      };

      const replaceItem = (items: DueFlashcardItem[]) =>
        items.map((item) =>
          item.card.id === currentItem.card.id ? updatedItem : item
        );

      setQueue(replaceItem);
      setDueItems(replaceItem);
      setAllItems(replaceItem);

      setReviewedCount((prev) => prev + 1);
      if (rating === 'again') {
        setForgottenItems((prev) =>
          prev.some((item) => item.card.id === updatedItem.card.id)
            ? prev
            : [...prev, updatedItem]
        );
      } else {
        setRecalledCount((prev) => prev + 1);
      }

      setIsSubmitting(false);
      resetCardInteractionState();
      setCurrentIndex((prev) => prev + 1);
    },
    [
      currentItem,
      deckId,
      isAnswerRevealed,
      isDemoMode,
      isSubmitting,
      resetCardInteractionState,
      srsPrefs.requestRetention,
      srsPrefs.schedulerMode,
      stop,
    ]
  );

  // Keyboard shortcuts: Space to flip, R (or Alt+R in input) to replay speech, 1-4 to rate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentItem) return;

      const isTyping =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      if (isTyping) {
        if (e.altKey && e.key.toLowerCase() === 'r') {
          e.preventDefault();
          handlePronounce(currentItem.card.frontText);
        }
        return;
      }

      if (e.code === 'Space' && studyMode === 'flip') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handlePronounce(currentItem.card.frontText);
      } else if (isAnswerRevealed) {
        if (e.key === '1') void handleRate('again');
        if (e.key === '2') void handleRate('hard');
        if (e.key === '3') void handleRate('good');
        if (e.key === '4') void handleRate('easy');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentItem,
    handlePronounce,
    handleRate,
    isAnswerRevealed,
    studyMode,
  ]);

  const progressPercent =
    queue.length > 0
      ? Math.round((Math.min(currentIndex, queue.length) / queue.length) * 100)
      : 100;

  // Empty deck view (only when deck truly has 0 cards)
  if (queue.length === 0) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <Sparkles className="mx-auto mb-3 h-12 w-12 text-amber-500" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Chưa có thẻ nào trong bộ này
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {deckId === 'demo-deck-mistakes' ? (
            <>
              Hãy làm thử một bài Test và bấm{' '}
              <strong>&ldquo;Lưu từ/câu sai vào Flashcard&rdquo;</strong> để tự động tạo thẻ ôn tập.
            </>
          ) : (
            'Bộ thẻ này hiện chưa có từ vựng nào. Hãy thêm từ vựng mới vào bộ thẻ để bắt đầu học.'
          )}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {deckId === 'demo-deck-mistakes' ? (
            <Button asChild>
              <Link href="/quizzes">Làm bài Test ngay</Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href={`/flashcards/${deckId}`}>Mở chi tiết bộ thẻ</Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link href="/flashcards">Kho Flashcard</Link>
          </Button>
        </div>
      </Card>
    );
  }

  // Session completion view
  if (!currentItem) {
    const accuracy =
      reviewedCount > 0 ? Math.round((recalledCount / reviewedCount) * 100) : 100;

    return (
      <Card className="mx-auto max-w-xl border-emerald-200 p-8 text-center dark:border-emerald-400/35">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Hoàn thành phiên học!
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Bạn đã ôn xong <strong>{queue.length} thẻ</strong> trong bộ{' '}
          <strong>{deckTitle}</strong>
          {allItems.length > 0 ? ` (tổng bộ thẻ: ${allItems.length} từ)` : ''}. Lịch SM-2 đã được cập nhật.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <div className="rounded-2xl bg-slate-50 p-4 dark:border dark:border-white/10 dark:bg-slate-800/75">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Số thẻ đã ôn</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {reviewedCount}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-4 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/15">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Tỉ lệ ghi nhớ</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-200">
              {accuracy}%
            </p>
          </div>
        </div>

        <div className="mt-5 text-left">
          <MemeCard
            meme={completionMeme}
            heading={accuracy >= 80 ? 'Native Speaker Mindset' : 'Cố lên nhé!'}
            compact
          />
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {forgottenItems.length > 0 && (
            <Button
              type="button"
              onClick={() => {
                setQueue(forgottenItems);
                setForgottenItems([]);
                setCurrentIndex(0);
                setReviewedCount(0);
                setRecalledCount(0);
                resetCardInteractionState();
              }}
              className="border-b-4 border-rose-700 bg-rose-500 font-extrabold text-white hover:bg-rose-600"
            >
              <RotateCcw className="h-4 w-4" />
              Ôn lại {forgottenItems.length} thẻ vừa quên
            </Button>
          )}

          {queueScope === 'due' && allItems.length > dueItems.length && (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleScopeChange('all')}
              className="border-indigo-200 bg-indigo-50 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
            >
              <Layers className="h-4 w-4" />
              Học trọn bộ ({allItems.length} thẻ)
            </Button>
          )}

          <Button
            variant="outline"
            onClick={() => {
              setCurrentIndex(0);
              resetCardInteractionState();
              setReviewedCount(0);
              setRecalledCount(0);
              setForgottenItems([]);
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Ôn lại lượt này
          </Button>
          <DeckQuickQuizTrigger
            deckId={deckId}
            deckTitle={deckTitle}
            cardsCount={allItems.length || queue.length}
          />
          <Button
            size="lg"
            className="border-b-4 border-emerald-700 bg-emerald-500 hover:bg-emerald-600"
            asChild
          >
            <Link
              href={
                deckId === 'demo-deck-mistakes'
                  ? '/flashcards'
                  : `/flashcards/${deckId}`
              }
            >
              {deckId === 'demo-deck-mistakes'
                ? 'Về Kho Flashcard'
                : 'Về chi tiết bộ thẻ'}
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  const { card, progress } = currentItem;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Top Progress Bar & Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={
              deckId === 'demo-deck-mistakes'
                ? '/flashcards'
                : `/flashcards/${deckId}`
            }
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/75 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            {deckId === 'demo-deck-mistakes' ? 'Kho Flashcard' : 'Bộ thẻ'}
          </Link>

          <div className="text-center">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{deckTitle}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Thẻ {currentIndex + 1} / {queue.length} · EF:{' '}
              {(progress?.easeFactor ?? 2.5).toFixed(2)}
              {isDemoMode ? ' · Demo' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSchedulerMode}
              title={
                srsPrefs.schedulerMode === 'fsrs'
                  ? `Đang dùng lõi FSRS (mục tiêu giữ trí nhớ ${Math.round(srsPrefs.requestRetention * 100)}%) — bấm để chuyển về SM-2`
                  : 'Đang dùng SM-2 cổ điển — bấm để bật lõi FSRS thế hệ mới'
              }
              className={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition ${
                srsPrefs.schedulerMode === 'fsrs'
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-white/90 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200'
              }`}
            >
              {srsPrefs.schedulerMode === 'fsrs'
                ? `⚡ FSRS ${Math.round(srsPrefs.requestRetention * 100)}%`
                : 'SM-2'}
            </button>
            <button
              type="button"
              onClick={toggleAccent}
              title="Chuyển nhanh giọng đọc Anh–Mỹ (US) / Anh–Anh (UK)"
              className="rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
            >
              {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
            </button>
            <Badge variant="outline" className="bg-indigo-50 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
              {progressPercent}%
            </Badge>
          </div>
        </div>

        <Progress value={progressPercent} className="h-2.5" />

        {autoAllBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <span>
              Tất cả thẻ trong bộ này đã ôn đúng hạn hôm nay — đang mở chế độ{' '}
              <strong>Học trọn bộ ({allItems.length} thẻ)</strong> để bạn ôn tập thêm bất cứ lúc nào.
            </span>
          </div>
        )}

        {allItems.length > dueItems.length &&
          dueItems.length > 0 &&
          deckId !== 'demo-deck-mistakes' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                Phạm vi phiên học:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleScopeChange('due')}
                  className={`rounded-xl border px-3 py-1.5 font-bold transition ${
                    queueScope === 'due'
                      ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Cần ôn &amp; Mới ({dueItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleScopeChange('all')}
                  className={`rounded-xl border px-3 py-1.5 font-bold transition ${
                    queueScope === 'all'
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Trọn bộ ({allItems.length} thẻ)
                </button>
              </div>
            </div>
          )}
      </div>

      {/* Study Mode Switcher (3 Modes) */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <Tabs value={studyMode} onValueChange={handleModeChange}>
          <TabsList className="grid w-full grid-cols-3 sm:w-auto">
            <TabsTrigger value="flip">
              <Layers className="h-3.5 w-3.5" />
              Lật thẻ 3D
            </TabsTrigger>
            <TabsTrigger value="dictation">
              <Keyboard className="h-3.5 w-3.5" />
              Nghe &amp; Gõ lại
            </TabsTrigger>
            <TabsTrigger value="quiz">
              <ListChecks className="h-3.5 w-3.5" />
              Trắc nghiệm
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {studyMode === 'flip' && (
            <span className="rounded-lg bg-slate-100 px-2 py-1 dark:border dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300">
              <kbd className="font-mono font-bold">Space</kbd> Lật thẻ
            </span>
          )}
          <span className="rounded-lg bg-slate-100 px-2 py-1 dark:border dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300">
            <kbd className="font-mono font-bold">
              {studyMode === 'dictation' ? 'Alt+R' : 'R'}
            </kbd>{' '}
            Nghe lại
          </span>
        </div>
      </div>

      {/* ==================== MODE 1: CLASSIC 3D FLIP ==================== */}
      {studyMode === 'flip' && (
        <div className="perspective-1200">
          <div
            role="button"
            tabIndex={0}
            aria-label="Lật thẻ Flashcard"
            onClick={() => setIsFlipped((prev) => !prev)}
            className={`preserve-3d relative h-[420px] w-full cursor-pointer transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[440px] ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* FRONT FACE */}
            <Card
              className={`backface-hidden absolute inset-0 flex flex-col justify-between p-7 shadow-md sm:p-9 ${
                isFlipped ? 'pointer-events-none' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <Badge
                  variant="outline"
                  className="bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  {card.partOfSpeech
                    ? formatPartOfSpeechLabel(card.partOfSpeech)
                    : 'Vocabulary'}
                </Badge>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePronounce(card.frontText);
                  }}
                  className={
                    isSpeaking
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : ''
                  }
                >
                  <Volume2
                    className={`h-4 w-4 ${
                      isSpeaking ? 'animate-pulse text-indigo-600 dark:text-indigo-300' : ''
                    }`}
                  />
                  {isSpeaking ? 'Đang phát âm...' : 'Phát âm (R)'}
                </Button>
              </div>

              <div className="my-auto text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Mặt trước · Từ vựng
                </p>
                <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-slate-100">
                  {card.frontText}
                </h2>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
                <RotateCw className="h-3.5 w-3.5" />
                <span>Nhấn thẻ hoặc phím Space để lật xem đáp án</span>
              </div>
            </Card>

            {/* BACK FACE */}
            <Card
              className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto border-2 border-emerald-200 p-7 shadow-md sm:p-9 dark:border-emerald-400/35 ${
                !isFlipped ? 'pointer-events-none' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                    Đáp án &amp; Ngữ cảnh
                  </Badge>
                  {card.ipa && (
                    <Badge
                      variant="outline"
                      className="border-indigo-200 bg-indigo-50 font-mono text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                    >
                      {card.ipa}
                    </Badge>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePronounce(card.frontText);
                  }}
                  title="Nghe lại từ vựng"
                >
                  <Volume2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="my-auto space-y-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    {card.frontText}{' '}
                    {card.partOfSpeech
                      ? `(${formatPartOfSpeechLabel(card.partOfSpeech)})`
                      : ''}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700 sm:text-3xl dark:text-emerald-300">
                    {card.backText}
                  </p>
                </div>

                {card.exampleSentence && (
                  <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-4 dark:border-white/10 dark:bg-slate-800/75">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                        &ldquo;{card.exampleSentence}&rdquo;
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePronounce(card.exampleSentence ?? '');
                        }}
                        className="shrink-0"
                        title="Nghe cả câu ví dụ"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe câu
                      </Button>
                    </div>
                    {card.exampleTranslation && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {card.exampleTranslation}
                      </p>
                    )}
                  </div>
                )}

                {card.synonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      Từ đồng nghĩa:
                    </span>
                    {card.synonyms.map((syn) => (
                      <Badge
                        key={syn}
                        variant="secondary"
                        className="bg-slate-100 text-slate-700 dark:border dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {syn}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
                <RotateCw className="h-3.5 w-3.5" />
                <span>Chọn mức độ nhớ bên dưới (phím 1–4)</span>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== MODE 2: SPELLING / DICTATION ==================== */}
      {studyMode === 'dictation' && (
        <Card className="space-y-6 p-7 shadow-md sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 dark:border dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Ear className="mr-1.5 h-3.5 w-3.5" />
              Nghe &amp; Gõ lại chính xác
            </Badge>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handlePronounce(card.frontText, 0.72)}
              >
                Nghe chậm (0.7x)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handlePronounce(card.frontText)}
                className={
                  isSpeaking
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : ''
                }
              >
                <Volume2 className="h-4 w-4" />
                Nghe lại
              </Button>
            </div>
          </div>

          {!dictationSolved ? (
            <form onSubmit={handleCheckDictation} className="space-y-5">
              <div className="rounded-2xl border border-dashed border-slate-300 bg-[#FAF9F7] p-5 text-center dark:border-white/15 dark:bg-slate-800/75">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Mặt chữ đã được ẩn. Hãy lắng nghe và gõ chính xác từ tiếng Anh:
                </p>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Gồm {card.frontText.trim().length} ký tự
                  {card.partOfSpeech
                    ? ` · Từ loại: ${formatPartOfSpeechLabel(card.partOfSpeech)}`
                    : ''}
                </p>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setShowDictationMeaningHint((prev) => !prev)
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-300 dark:hover:text-indigo-200"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    {showDictationMeaningHint
                      ? 'Ẩn gợi ý nghĩa'
                      : 'Xem gợi ý nghĩa tiếng Việt'}
                  </button>
                  {showDictationMeaningHint && (
                    <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                      Nghĩa: {card.backText}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  ref={dictationInputRef}
                  value={dictationInput}
                  onChange={(e) => setDictationInput(e.target.value)}
                  placeholder="Gõ từ bạn vừa nghe được..."
                  autoComplete="off"
                  spellCheck={false}
                  className="h-12 flex-1 font-mono text-base font-semibold"
                />
                <Button
                  type="submit"
                  className="h-12 border-b-4 border-indigo-800 px-6 font-bold"
                >
                  Kiểm tra
                </Button>
              </div>

              {dictationDiff && (
                <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-400/40 dark:bg-rose-500/15">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-200">
                    <XCircle className="h-4 w-4" />
                    Chưa chính xác! Hãy sửa các ký tự được bôi đỏ trước khi qua thẻ tiếp theo:
                  </p>
                  <div className="flex flex-wrap gap-1 font-mono text-lg">
                    {dictationDiff.map((item, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex min-w-[1.5rem] items-center justify-center rounded-md px-1.5 py-0.5 ${
                          item.status === 'correct'
                            ? 'bg-emerald-100/80 font-semibold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200'
                            : 'bg-rose-200/80 font-extrabold text-rose-700 underline decoration-rose-500 decoration-2 dark:bg-rose-500/30 dark:text-rose-200'
                        }`}
                      >
                        {item.char === ' ' ? '␣' : item.char}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-400/40 dark:bg-emerald-500/15">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  Chính xác: <span className="font-mono">{card.frontText}</span>
                </div>
                {card.ipa && (
                  <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    {card.ipa}
                  </span>
                )}
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-4 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                  {card.backText}
                </p>
                {card.exampleSentence && (
                  <div className="flex items-start justify-between gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <div>
                      <p className="font-semibold">&ldquo;{card.exampleSentence}&rdquo;</p>
                      {card.exampleTranslation && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {card.exampleTranslation}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handlePronounce(card.exampleSentence ?? '')
                      }
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
                {card.synonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      Đồng nghĩa:
                    </span>
                    {card.synonyms.map((syn) => (
                      <Badge key={syn} variant="secondary">
                        {syn}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ==================== MODE 3: QUICK RECALL QUIZ ==================== */}
      {studyMode === 'quiz' && (
        <Card className="space-y-6 p-7 shadow-md sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-amber-50 text-amber-800 hover:bg-amber-50 dark:border dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
                Chọn nghĩa đúng
              </Badge>
              {card.partOfSpeech && (
                <Badge variant="outline">
                  {formatPartOfSpeechLabel(card.partOfSpeech)}
                </Badge>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handlePronounce(card.frontText)}
            >
              <Volume2 className="h-4 w-4" />
              Phát âm (R)
            </Button>
          </div>

          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-slate-100">
              {card.frontText}
            </h2>
            {card.ipa && (
              <p className="mt-2 font-mono text-sm text-indigo-600 dark:text-indigo-300">
                {card.ipa}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {quizOptions.map((option, idx) => {
              const isSelected = selectedQuizOption === option;
              const isCorrect = option === card.backText;
              const revealed = selectedQuizOption !== null;

              let stateClass =
                'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-indigo-400/50 dark:hover:bg-slate-800';
              if (revealed) {
                if (isCorrect) {
                  stateClass =
                    'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100';
                } else if (isSelected) {
                  stateClass =
                    'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-100';
                } else {
                  stateClass =
                    'border-slate-100 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-slate-900/40 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={`${card.id}-opt-${idx}`}
                  type="button"
                  disabled={revealed}
                  onClick={() => setSelectedQuizOption(option)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition ${stateClass}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700 dark:border dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-300">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>

          {selectedQuizOption !== null && card.exampleSentence && (
            <div className="rounded-2xl border border-slate-200/80 bg-[#FAF9F7] p-4 text-sm dark:border-white/10 dark:bg-slate-800/75">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  &ldquo;{card.exampleSentence}&rdquo;
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handlePronounce(card.exampleSentence ?? '')}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {card.synonyms.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {card.synonyms.map((syn) => (
                    <Badge key={syn} variant="secondary">
                      {syn}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {offlineInfo && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
          {offlineInfo}
        </p>
      )}

      {notice && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-center text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
          {notice}
        </p>
      )}

      {/* 4 SM-2 Review Buttons with Scheduled Next-Review Intervals */}
      <div
        className={`transition-all duration-300 ${
          isAnswerRevealed
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-40'
        }`}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATING_BUTTONS.map((btn) => (
            <button
              key={btn.rating}
              type="button"
              disabled={!isAnswerRevealed || isSubmitting}
              onClick={() => void handleRate(btn.rating)}
              className={`rounded-2xl border px-3 py-3.5 text-center transition active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed ${btn.className}`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span className="rounded bg-white/75 px-1.5 py-0.5 font-mono text-[10px] font-bold dark:bg-slate-900/60 dark:text-slate-200">
                  {btn.shortcut}
                </span>
                <span className="text-sm font-extrabold">{btn.label}</span>
              </div>
              <div className="mt-1 text-[11px] font-semibold opacity-85">
                {sm2Previews[btn.rating]}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

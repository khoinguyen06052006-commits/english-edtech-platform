'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  Crown,
  Flame,
  Layers,
  Loader2,
  RotateCcw,
  Scissors,
  Skull,
  Snowflake,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { Card, DeckLevel } from '@/core/entities/flashcard.entity';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import {
  BASE_SCORE,
  BOSS_WAVE_BONUS,
  MAX_QUESTIONS_PER_ROUND,
  QUESTION_TIME_LIMIT,
  SUDDEN_DEATH_TIME_LIMIT,
  TIMEOUT_REVEAL_MS,
  TargetRangeMode,
  TargetRangePlayRule,
  TargetRangeQuestion,
  buildTargetRangeQuestions,
  calculateTargetRangeScore,
  getTimeLimitForRule,
  getTimerPhase,
} from '@/domain/games/target-range-engine';
import {
  DEFAULT_AUDIO_PREFERENCES,
  MusicThemeId,
  TargetRangeAudioPreferences,
  loadAudioPreferences,
  resolveAdaptiveBgmLevel,
  saveAudioPreferences,
  targetRangeAudio,
} from '@/infrastructure/audio/target-range-audio';
import {
  fetchTargetRangeCardsAction,
  recordTargetRangeSessionAction,
} from '@/presentation/actions/game.actions';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { DeckSearchCombobox } from '@/presentation/components/features/games/DeckSearchCombobox';
import { TargetRangeAudioBar } from '@/presentation/components/features/games/TargetRangeAudioBar';
import {
  TargetObjectIllustration,
  TargetVisualState,
} from '@/presentation/components/features/games/TargetObjectIllustration';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import { persistSavedMistakeCard } from '@/shared/data/demo-learning-data';

export interface TargetRangeDeckSummary {
  id: string;
  slug: string;
  title: string;
  cefrLevel?: string | null;
  topic?: string | null;
  cardsCount: number;
}

export interface VocabTargetRangeGameProps {
  userId: string;
  userDisplayName: string;
  dueCards: Card[];
  weakCards: Card[];
  masteredCardIds?: string[];
  allDecks: TargetRangeDeckSummary[];
  distractorPool: Card[];
  preloadedDeck?: {
    id: string;
    slug: string;
    title: string;
    cards: Card[];
  } | null;
  initialCount?: number | 'all';
  initialMode?: TargetRangeMode;
  autoStart?: boolean;
}

type SourceType = 'due' | 'weak' | 'deck' | 'level';
type GameStage = 'lobby' | 'playing' | 'summary';

interface TracerLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isCorrect: boolean;
  key: number;
}

interface FloatingPopupState {
  optionId: string;
  text: string;
  calloutLabel?: string;
  isCorrect: boolean;
  key: number;
}

interface ShotFeedbackState {
  chosenOptionId: string | null;
  correctOptionId: string;
  timedOut: boolean;
  isCorrect: boolean;
  bannerText: string;
}

const CUSTOM_CROSSHAIR_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Ccircle cx='18' cy='18' r='11' fill='none' stroke='%23ef4444' stroke-width='2'/%3E%3Ccircle cx='18' cy='18' r='2.4' fill='%23ef4444'/%3E%3Cline x1='18' y1='2' x2='18' y2='9' stroke='%23ef4444' stroke-width='2'/%3E%3Cline x1='18' y1='27' x2='18' y2='34' stroke='%23ef4444' stroke-width='2'/%3E%3Cline x1='2' y1='18' x2='9' y2='18' stroke='%23ef4444' stroke-width='2'/%3E%3Cline x1='27' y1='18' x2='34' y2='18' stroke='%23ef4444' stroke-width='2'/%3E%3C/svg%3E\") 18 18, crosshair";

const CEFR_LEVELS: DeckLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const STICKY_PREFS_STORAGE_KEY = 'linguacore_target_range_prefs';

const ACTIVE_CORAL_CLASSES =
  'border-orange-500 bg-orange-50/80 ring-2 ring-orange-500/20 text-orange-950 dark:border-orange-400 dark:bg-orange-950/40 dark:text-orange-100';

const INACTIVE_CARD_CLASSES =
  'border-slate-200 bg-white/80 text-slate-900 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:border-orange-400/70';

const DISABLED_SOURCE_CLASSES =
  'opacity-60 cursor-not-allowed border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400';

interface StickyTargetRangePrefs {
  sourceType: SourceType;
  selectedDeckSlug: string;
  selectedLevel: DeckLevel;
  questionCount: number | 'all';
  gameMode: TargetRangeMode;
  playRule?: TargetRangePlayRule;
}

function isEditableElementFocused(target: EventTarget | null): boolean {
  const candidates = [
    target as HTMLElement | null,
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null,
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el) continue;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    if (el.isContentEditable) {
      return true;
    }
  }
  return false;
}

const PART_OF_SPEECH_SHORT_VI: Record<string, string> = {
  noun: 'n.',
  verb: 'v.',
  adjective: 'adj.',
  adverb: 'adv.',
  preposition: 'prep.',
  conjunction: 'conj.',
  pronoun: 'pron.',
  interjection: 'interj.',
  determiner: 'det.',
  phrase: 'cụm từ',
  phrasal_verb: 'cụm ĐT',
  collocation: 'colloc.',
  idiom: 'thành ngữ',
};

const BOB_TIMINGS = [
  { delay: 0, duration: 3.1 },
  { delay: 0.45, duration: 3.4 },
  { delay: 0.9, duration: 2.9 },
  { delay: 0.25, duration: 3.3 },
];

export function VocabTargetRangeGame({
  userId,
  userDisplayName,
  dueCards,
  weakCards,
  masteredCardIds = [],
  allDecks,
  distractorPool,
  preloadedDeck = null,
  initialCount = 10,
  initialMode = 'en_to_vi',
  autoStart = false,
}: VocabTargetRangeGameProps) {
  const {
    speak,
    stop: stopSpeech,
    isSupported: speechSupported,
    isSpeaking,
  } = useSpeech({
    lang: 'en-US',
    rate: 0.92,
  });

  // Lobby configuration state: pick first valid non-empty source by default
  const defaultSource: SourceType = preloadedDeck
    ? 'deck'
    : dueCards.length > 0
    ? 'due'
    : weakCards.length > 0
    ? 'weak'
    : 'deck';

  const [sourceType, setSourceType] = useState<SourceType>(defaultSource);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    preloadedDeck?.id ?? allDecks[0]?.id ?? ''
  );
  const [selectedLevel, setSelectedLevel] = useState<DeckLevel>('A1');
  const [mode, setMode] = useState<TargetRangeMode>(initialMode);
  const [playRule, setPlayRule] = useState<TargetRangePlayRule>('standard');
  const [questionCountChoice, setQuestionCountChoice] = useState<number | 'all'>(
    initialCount
  );
  const [stickyPrefsReady, setStickyPrefsReady] = useState(false);
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isLoadingSource, setIsLoadingSource] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  // Adaptive BGM, SFX & High Scores
  const [audioPrefs, setAudioPrefs] = useState<TargetRangeAudioPreferences>(
    DEFAULT_AUDIO_PREFERENCES
  );
  const [audioPrefsLoaded, setAudioPrefsLoaded] = useState(false);
  const [bestScore, setBestScore] = useState<number>(0);
  const [suddenDeathBestScore, setSuddenDeathBestScore] = useState<number>(0);
  const [highScoresByKey, setHighScoresByKey] = useState<Record<string, number>>(
    {}
  );
  const [isNewBest, setIsNewBest] = useState(false);

  // Active game state
  const [stage, setStage] = useState<GameStage>('lobby');
  const [questions, setQuestions] = useState<TargetRangeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_LIMIT);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedCards, setMissedCards] = useState<Card[]>([]);
  const [roundTitle, setRoundTitle] = useState<string>('Luyện tập tự do');
  const [activeRule, setActiveRule] = useState<TargetRangePlayRule>('standard');
  const [suddenDeathEliminated, setSuddenDeathEliminated] = useState(false);
  const [summaryTotalCount, setSummaryTotalCount] = useState(0);

  // Arcade Pro Power-ups (1 charge each per round)
  const [usedFreeze, setUsedFreeze] = useState(false);
  const [freezeSecondsLeft, setFreezeSecondsLeft] = useState(0);
  const [usedFiftyFifty, setUsedFiftyFifty] = useState(false);
  const [eliminatedOptionIds, setEliminatedOptionIds] = useState<string[]>([]);
  const [usedDoubleNext, setUsedDoubleNext] = useState(false);
  const [isDoubleArmed, setIsDoubleArmed] = useState(false);

  // Shooting animation & lock state
  const [isLocked, setIsLocked] = useState(false);
  const [feedback, setFeedback] = useState<ShotFeedbackState | null>(null);
  const [tracerLine, setTracerLine] = useState<TracerLine | null>(null);
  const [popup, setPopup] = useState<FloatingPopupState | null>(null);
  const [confettiOptionId, setConfettiOptionId] = useState<string | null>(null);

  // Summary persistence state
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [streakSavedMsg, setStreakSavedMsg] = useState<string | null>(null);
  const [isSavingMistakes, setIsSavingMistakes] = useState(false);
  const [mistakesSavedCount, setMistakesSavedCount] = useState<number | null>(
    null
  );

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const shotLockRef = useRef(false);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tracerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionSavedRef = useRef(false);
  const autoStartedRef = useRef(false);
  const activeRoundScoreKeyRef = useRef<string | null>(null);
  const activeRuleRef = useRef<TargetRangePlayRule>('standard');

  const highScoreKey = `linguacore_target_range_best_${userId}`;
  const suddenDeathHighScoreKey = `linguacore_target_range_sudden_death_best_${userId}`;
  const highScoresMapKey = `linguacore_target_range_highscores_${userId}`;

  useEffect(() => {
    setAudioPrefs(loadAudioPreferences());
    setAudioPrefsLoaded(true);

    try {
      const storedBest = window.localStorage.getItem(highScoreKey);
      if (storedBest) {
        const parsed = Number.parseInt(storedBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          setBestScore(parsed);
        }
      }

      const storedSuddenBest = window.localStorage.getItem(
        suddenDeathHighScoreKey
      );
      if (storedSuddenBest) {
        const parsedSudden = Number.parseInt(storedSuddenBest, 10);
        if (Number.isFinite(parsedSudden) && parsedSudden > 0) {
          setSuddenDeathBestScore(parsedSudden);
        }
      }

      const storedMapRaw = window.localStorage.getItem(highScoresMapKey);
      if (storedMapRaw) {
        const parsedMap = JSON.parse(storedMapRaw) as Record<string, number>;
        if (parsedMap && typeof parsedMap === 'object') {
          setHighScoresByKey(parsedMap);
        }
      }

      // Restore sticky preferences unless opened via explicit ?deckId= link
      if (!preloadedDeck) {
        const rawPrefs = window.localStorage.getItem(STICKY_PREFS_STORAGE_KEY);
        if (rawPrefs) {
          const saved = JSON.parse(rawPrefs) as Partial<StickyTargetRangePrefs>;
          let resolvedSource: SourceType | null = null;

          if (saved.sourceType === 'due' && dueCards.length > 0) {
            resolvedSource = 'due';
          } else if (saved.sourceType === 'weak' && weakCards.length > 0) {
            resolvedSource = 'weak';
          } else if (saved.sourceType === 'deck') {
            const matched = allDecks.find(
              (d) => d.slug === saved.selectedDeckSlug
            );
            if (matched) {
              resolvedSource = 'deck';
              setSelectedDeckId(matched.id);
            }
          } else if (saved.sourceType === 'level' && saved.selectedLevel) {
            const hasLevelDecks = allDecks.some(
              (d) => (d.cefrLevel ?? 'A1').toUpperCase() === saved.selectedLevel
            );
            if (hasLevelDecks) {
              resolvedSource = 'level';
              setSelectedLevel(saved.selectedLevel);
            }
          }

          if (resolvedSource) {
            setSourceType(resolvedSource);
          } else {
            const firstValid: SourceType =
              dueCards.length > 0
                ? 'due'
                : weakCards.length > 0
                ? 'weak'
                : 'deck';
            setSourceType(firstValid);
          }

          if (
            saved.selectedDeckSlug &&
            (!saved.sourceType || saved.sourceType !== 'deck')
          ) {
            const matched = allDecks.find(
              (d) => d.slug === saved.selectedDeckSlug
            );
            if (matched) {
              setSelectedDeckId(matched.id);
            }
          }

          if (
            saved.questionCount === 'all' ||
            saved.questionCount === 10 ||
            saved.questionCount === 15 ||
            saved.questionCount === 20
          ) {
            setQuestionCountChoice(saved.questionCount);
          }

          if (
            saved.gameMode === 'en_to_vi' ||
            saved.gameMode === 'vi_listen_to_en'
          ) {
            setMode(saved.gameMode);
          }

          if (
            saved.playRule === 'standard' ||
            saved.playRule === 'sudden_death'
          ) {
            setPlayRule(saved.playRule);
          }
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setStickyPrefsReady(true);
    }
  }, [
    highScoreKey,
    suddenDeathHighScoreKey,
    highScoresMapKey,
    preloadedDeck,
    dueCards.length,
    weakCards.length,
    allDecks,
  ]);

  const selectedDeckMeta = useMemo(() => {
    if (preloadedDeck && preloadedDeck.id === selectedDeckId) {
      return {
        id: preloadedDeck.id,
        slug: preloadedDeck.slug,
        title: preloadedDeck.title,
        cardsCount: preloadedDeck.cards.length,
      };
    }
    return allDecks.find((d) => d.id === selectedDeckId) ?? null;
  }, [allDecks, selectedDeckId, preloadedDeck]);

  const levelCardsCount = useMemo(
    () =>
      allDecks
        .filter((d) => (d.cefrLevel ?? 'A1').toUpperCase() === selectedLevel)
        .reduce((sum, d) => sum + d.cardsCount, 0),
    [allDecks, selectedLevel]
  );

  const availableCount = useMemo(() => {
    if (sourceType === 'due') return dueCards.length;
    if (sourceType === 'weak') return weakCards.length;
    if (sourceType === 'deck') return selectedDeckMeta?.cardsCount ?? 0;
    return levelCardsCount;
  }, [sourceType, dueCards.length, weakCards.length, selectedDeckMeta, levelCardsCount]);

  const activeSourceScoreKey = useMemo(() => {
    if (sourceType === 'due') return 'source:due';
    if (sourceType === 'weak') return 'source:weak';
    if (sourceType === 'deck') {
      return selectedDeckMeta ? `deck:${selectedDeckMeta.slug}` : 'source:deck';
    }
    return `level:${selectedLevel}`;
  }, [sourceType, selectedDeckMeta, selectedLevel]);

  const activeSourceHighScore = highScoresByKey[activeSourceScoreKey] ?? 0;

  // Persist sticky preferences on any Lobby option change
  useEffect(() => {
    if (!stickyPrefsReady || preloadedDeck || autoStart) return;
    try {
      const payload: StickyTargetRangePrefs = {
        sourceType,
        selectedDeckSlug: selectedDeckMeta?.slug ?? '',
        selectedLevel,
        questionCount: questionCountChoice,
        gameMode: mode,
        playRule,
      };
      window.localStorage.setItem(
        STICKY_PREFS_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    stickyPrefsReady,
    preloadedDeck,
    autoStart,
    sourceType,
    selectedDeckMeta?.slug,
    selectedLevel,
    questionCountChoice,
    mode,
    playRule,
  ]);

  const updateAudioPrefs = useCallback(
    (
      updater: (
        prev: TargetRangeAudioPreferences
      ) => TargetRangeAudioPreferences
    ) => {
      targetRangeAudio.unlock();
      setAudioPrefs((prev) => {
        const next = updater(prev);
        saveAudioPreferences(next);
        targetRangeAudio.setPreferences(next);
        return next;
      });
    },
    []
  );

  const handleToggleBgm = useCallback(() => {
    updateAudioPrefs((prev) => ({
      ...prev,
      bgmEnabled: !prev.bgmEnabled,
    }));
  }, [updateAudioPrefs]);

  const handleChangeTheme = useCallback(
    (theme: MusicThemeId) => {
      updateAudioPrefs((prev) => ({
        ...prev,
        theme,
      }));
    },
    [updateAudioPrefs]
  );

  const handleChangeBgmVolume = useCallback(
    (bgmVolume: number) => {
      updateAudioPrefs((prev) => ({
        ...prev,
        bgmVolume,
      }));
    },
    [updateAudioPrefs]
  );

  const handleToggleSfx = useCallback(() => {
    updateAudioPrefs((prev) => ({
      ...prev,
      sfxEnabled: !prev.sfxEnabled,
    }));
  }, [updateAudioPrefs]);

  const handleChangeSfxVolume = useCallback(
    (sfxVolume: number) => {
      updateAudioPrefs((prev) => ({
        ...prev,
        sfxVolume,
      }));
    },
    [updateAudioPrefs]
  );

  const speakWithDucking = useCallback(
    (word: string) => {
      targetRangeAudio.unlock();
      targetRangeAudio.duckForSpeech(1600);
      speak(word);
    },
    [speak]
  );

  useEffect(() => {
    targetRangeAudio.setSpeechActive(isSpeaking);
  }, [isSpeaking]);

  const clearTimers = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (tracerTimerRef.current) {
      clearTimeout(tracerTimerRef.current);
      tracerTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
      targetRangeAudio.stopAll();
    };
  }, [clearTimers, stopSpeech]);

  const currentQuestion = questions[currentIdx] ?? null;

  const adaptiveStatus = useMemo(
    () =>
      resolveAdaptiveBgmLevel({
        stage,
        timeLeft,
        streak,
        isFinalQuestion: Boolean(currentQuestion?.isFinalQuestion),
      }),
    [stage, timeLeft, streak, currentQuestion?.isFinalQuestion]
  );

  // Keep adaptive Web Audio synthesizer synced seamlessly across Lobby / Standard / Combo / 10s Rush
  useEffect(() => {
    if (!audioPrefsLoaded) return;
    targetRangeAudio.setPreferences(audioPrefs);
    targetRangeAudio.updateAdaptiveState({
      stage,
      timeLeft,
      streak,
      isFinalQuestion: Boolean(currentQuestion?.isFinalQuestion),
      isSuddenDeath: activeRule === 'sudden_death',
    });
  }, [
    audioPrefsLoaded,
    audioPrefs,
    stage,
    timeLeft,
    streak,
    currentQuestion?.isFinalQuestion,
    activeRule,
  ]);

  // Unlock browser AudioContext smoothly on first user interaction
  useEffect(() => {
    if (!audioPrefsLoaded) return;

    const unlockOnce = () => {
      targetRangeAudio.unlock();
      targetRangeAudio.updateAdaptiveState({
        stage,
        timeLeft,
        streak,
        isFinalQuestion: Boolean(currentQuestion?.isFinalQuestion),
        isSuddenDeath: activeRule === 'sudden_death',
      });
    };

    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, [
    audioPrefsLoaded,
    stage,
    timeLeft,
    streak,
    currentQuestion?.isFinalQuestion,
    activeRule,
  ]);

  const launchGameWithCards = useCallback(
    (
      cardsToPlay: Card[],
      title: string,
      selectedMode: TargetRangeMode,
      countChoice: number | 'all',
      scoreKey: string | null = null,
      ruleOverride?: TargetRangePlayRule
    ) => {
      targetRangeAudio.unlock();
      clearTimers();
      const resolvedRule = ruleOverride ?? playRule;
      const ruleTimeLimit = getTimeLimitForRule(resolvedRule);

      const rawCount =
        countChoice === 'all' ? cardsToPlay.length : countChoice;
      const cappedCount = Math.min(rawCount, MAX_QUESTIONS_PER_ROUND);
      const built = buildTargetRangeQuestions({
        cards: cardsToPlay,
        distractorPool,
        mode: selectedMode,
        count: cappedCount,
        masteredCardIds,
      });

      if (built.length === 0) {
        setSourceError('Chưa có đủ từ vựng hợp lệ để bắt đầu ván bắn.');
        return;
      }

      activeRoundScoreKeyRef.current = scoreKey;
      activeRuleRef.current = resolvedRule;
      setActiveRule(resolvedRule);
      setSuddenDeathEliminated(false);
      setSummaryTotalCount(built.length);
      setSourceError(null);
      setRoundTitle(title);
      setQuestions(built);
      setCurrentIdx(0);
      setTimeLeft(ruleTimeLimit);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setCorrectCount(0);
      setMissedCards([]);
      setIsNewBest(false);
      setStreakSavedMsg(null);
      setMistakesSavedCount(null);
      setIsSavingMistakes(false);

      // Reset Power-ups for the new round
      setUsedFreeze(false);
      setFreezeSecondsLeft(0);
      setUsedFiftyFifty(false);
      setEliminatedOptionIds([]);
      setUsedDoubleNext(false);
      setIsDoubleArmed(false);

      setFeedback(null);
      setTracerLine(null);
      setPopup(null);
      setConfettiOptionId(null);
      setIsLocked(false);
      shotLockRef.current = false;
      sessionSavedRef.current = false;
      setStage('playing');
    },
    [clearTimers, distractorPool, masteredCardIds, playRule]
  );

  // Auto-start if user clicked straight from a Deck launch action
  useEffect(() => {
    if (
      autoStart &&
      !autoStartedRef.current &&
      preloadedDeck &&
      preloadedDeck.cards.length > 0
    ) {
      autoStartedRef.current = true;
      launchGameWithCards(
        preloadedDeck.cards,
        preloadedDeck.title,
        initialMode,
        initialCount,
        `deck:${preloadedDeck.slug}`
      );
    }
  }, [
    autoStart,
    preloadedDeck,
    initialMode,
    initialCount,
    launchGameWithCards,
  ]);

  const handleStartFromLobby = async () => {
    targetRangeAudio.unlock();
    setSourceError(null);

    if (availableCount === 0) {
      setSourceError('Nguồn từ vựng này hiện có 0 từ. Hãy chọn nguồn khác!');
      return;
    }

    if (sourceType === 'due') {
      if (dueCards.length === 0) {
        setSourceError(
          'Bạn chưa có từ nào đến hạn ôn hôm nay. Hãy học thêm thẻ mới hoặc chọn theo bộ thẻ!'
        );
        return;
      }
      launchGameWithCards(
        dueCards,
        'Ôn từ đến hạn hôm nay',
        mode,
        questionCountChoice,
        'source:due'
      );
      return;
    }

    if (sourceType === 'weak') {
      if (weakCards.length === 0) {
        setSourceError(
          'Kho từ hay sai hiện đang trống — tuyệt vời! Hãy chọn bộ thẻ theo chủ đề hoặc cấp độ để luyện thêm.'
        );
        return;
      }
      launchGameWithCards(
        weakCards,
        'Bắn hạ các từ hay sai',
        mode,
        questionCountChoice,
        'source:weak'
      );
      return;
    }

    if (sourceType === 'deck') {
      if (preloadedDeck && selectedDeckId === preloadedDeck.id) {
        launchGameWithCards(
          preloadedDeck.cards,
          preloadedDeck.title,
          mode,
          questionCountChoice,
          `deck:${preloadedDeck.slug}`
        );
        return;
      }
      if (!selectedDeckId) {
        setSourceError('Vui lòng chọn một bộ thẻ từ vựng.');
        return;
      }

      setIsLoadingSource(true);
      const res = await fetchTargetRangeCardsAction({
        source: 'deck',
        deckId: selectedDeckId,
      });
      setIsLoadingSource(false);

      if (!res.ok || res.cards.length === 0) {
        setSourceError(res.error ?? 'Bộ thẻ này chưa có thẻ từ vựng nào.');
        return;
      }
      const deckMeta = allDecks.find((d) => d.id === selectedDeckId);
      launchGameWithCards(
        res.cards,
        deckMeta?.title ?? 'Bộ thẻ đã chọn',
        mode,
        questionCountChoice,
        deckMeta ? `deck:${deckMeta.slug}` : 'source:deck'
      );
      return;
    }

    // CEFR Level fetch
    setIsLoadingSource(true);
    const res = await fetchTargetRangeCardsAction({
      source: 'level',
      cefrLevel: selectedLevel,
      limit: 100,
    });
    setIsLoadingSource(false);

    if (!res.ok || res.cards.length === 0) {
      setSourceError(
        res.error ?? `Chưa có từ vựng công khai thuộc trình độ ${selectedLevel}.`
      );
      return;
    }
    launchGameWithCards(
      res.cards,
      `Tổng hợp trình độ ${selectedLevel}`,
      mode,
      questionCountChoice,
      `level:${selectedLevel}`
    );
  };

  const finishGameSession = useCallback(
    async (
      finalScore: number,
      finalCorrect: number,
      totalCount: number,
      wasEliminated = false
    ) => {
      clearTimers();
      targetRangeAudio.setBgmPlaying(false);
      setFreezeSecondsLeft(0);
      setEliminatedOptionIds([]);
      setIsDoubleArmed(false);
      setSummaryTotalCount(totalCount);
      setSuddenDeathEliminated(wasEliminated);
      setStage('summary');

      const roundRule = activeRuleRef.current;
      let brokenBest = false;

      if (roundRule === 'sudden_death') {
        if (finalScore > suddenDeathBestScore && finalScore > 0) {
          brokenBest = true;
          triggerSkyPulse('gold');
          setSuddenDeathBestScore(finalScore);
          setIsNewBest(true);
          try {
            window.localStorage.setItem(
              suddenDeathHighScoreKey,
              String(finalScore)
            );
          } catch {
            // Ignore storage error
          }
        }
      } else {
        if (finalScore > bestScore && finalScore > 0) {
          brokenBest = true;
          triggerSkyPulse('gold');
          setBestScore(finalScore);
          setIsNewBest(true);
          try {
            window.localStorage.setItem(highScoreKey, String(finalScore));
          } catch {
            // Ignore storage error
          }
        }

        // Persist per-deck / per-source personal high score in standard mode
        const roundScoreKey = activeRoundScoreKeyRef.current;
        if (roundScoreKey && finalScore > 0) {
          setHighScoresByKey((prev) => {
            const prevForSource = prev[roundScoreKey] ?? 0;
            if (finalScore <= prevForSource) return prev;
            const nextMap = { ...prev, [roundScoreKey]: finalScore };
            try {
              window.localStorage.setItem(
                highScoresMapKey,
                JSON.stringify(nextMap)
              );
            } catch {
              // Ignore storage errors
            }
            return nextMap;
          });
        }
      }

      const accuracyPercent =
        totalCount > 0 ? Math.round((finalCorrect / totalCount) * 100) : 0;

      if (!wasEliminated && (brokenBest || accuracyPercent >= 60)) {
        targetRangeAudio.playVictoryFanfare(brokenBest);
      } else {
        targetRangeAudio.playLowScoreOutro();
      }

      if (!sessionSavedRef.current && totalCount > 0) {
        sessionSavedRef.current = true;
        setIsSavingProgress(true);
        const res = await recordTargetRangeSessionAction({
          correctCount: finalCorrect,
          totalCount,
          accuracyPercent,
          totalScore: finalScore,
        });
        setIsSavingProgress(false);

        if (res.ok && res.streakStats) {
          setStreakSavedMsg(
            `Đã lưu tiến độ • Chuỗi học: ${res.streakStats.currentStreak} ngày liên tiếp`
          );
        }
      }
    },
    [
      bestScore,
      suddenDeathBestScore,
      clearTimers,
      highScoreKey,
      suddenDeathHighScoreKey,
      highScoresMapKey,
    ]
  );

  // Auto-play TTS when entering a new question in Listening mode (Mode 2)
  useEffect(() => {
    if (
      stage === 'playing' &&
      currentQuestion &&
      currentQuestion.mode === 'vi_listen_to_en' &&
      speechSupported
    ) {
      const speakTimer = setTimeout(() => {
        speakWithDucking(currentQuestion.audioWord);
      }, 160);
      return () => clearTimeout(speakTimer);
    }
  }, [stage, currentQuestion, speechSupported, speakWithDucking]);

  // Subtle Boss Wave banner fanfare when entering every 5th Boss question
  useEffect(() => {
    if (stage === 'playing' && currentQuestion?.isBossWave) {
      targetRangeAudio.playBossBanner();
    }
  }, [stage, currentQuestion?.id, currentQuestion?.isBossWave]);

  // 10-second Freeze countdown ticker
  useEffect(() => {
    if (stage !== 'playing' || isLocked || freezeSecondsLeft <= 0) {
      return;
    }
    const freezeTimer = setInterval(() => {
      setFreezeSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(freezeTimer);
  }, [stage, isLocked, freezeSecondsLeft]);

  const advanceOrFinish = useCallback(
    (
      nextScore: number,
      nextCorrect: number,
      delayMs: number,
      forceEliminate = false
    ) => {
      const ruleTimeLimit = getTimeLimitForRule(activeRuleRef.current);
      advanceTimerRef.current = setTimeout(() => {
        if (forceEliminate) {
          void finishGameSession(nextScore, nextCorrect, currentIdx + 1, true);
        } else if (currentIdx + 1 >= questions.length) {
          void finishGameSession(nextScore, nextCorrect, questions.length, false);
        } else {
          setCurrentIdx((prev) => prev + 1);
          setTimeLeft(ruleTimeLimit);
          setFreezeSecondsLeft(0);
          setEliminatedOptionIds([]);
          setFeedback(null);
          setTracerLine(null);
          setPopup(null);
          setConfettiOptionId(null);
          setIsLocked(false);
          shotLockRef.current = false;
        }
      }, delayMs);
    },
    [currentIdx, questions.length, finishGameSession]
  );

  const handleTimeoutMiss = useCallback(() => {
    if (!currentQuestion || shotLockRef.current) return;
    shotLockRef.current = true;
    setIsLocked(true);
    setFreezeSecondsLeft(0);
    setIsDoubleArmed(false);

    const isSuddenDeath = activeRuleRef.current === 'sudden_death';
    targetRangeAudio.playMiss();
    setStreak(0);
    setMissedCards((prev) => [...prev, currentQuestion.card]);
    setFeedback({
      chosenOptionId: null,
      correctOptionId: currentQuestion.correctOptionId,
      timedOut: true,
      isCorrect: false,
      bannerText: isSuddenDeath
        ? `💀 HẾT ${SUDDEN_DEATH_TIME_LIMIT} GIÂY TỬ THẦN! Ván kết thúc — Đáp án đúng đã tô xanh.`
        : `HẾT GIỜ ${QUESTION_TIME_LIMIT} GIÂY! Đáp án đúng đã được tô xanh.`,
    });

    advanceOrFinish(score, correctCount, TIMEOUT_REVEAL_MS, isSuddenDeath);
  }, [currentQuestion, score, correctCount, advanceOrFinish]);

  // Per-question countdown ticker (45s Standard or 15s Sudden Death, paused while frozen)
  useEffect(() => {
    if (
      stage !== 'playing' ||
      isLocked ||
      !currentQuestion ||
      freezeSecondsLeft > 0
    ) {
      return;
    }

    timerIntervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
          handleTimeoutMiss();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [stage, isLocked, currentQuestion, freezeSecondsLeft, handleTimeoutMiss]);

  // Tactical Power-Up Activators (max 1 use each per round)
  const handleActivateFreeze = useCallback(() => {
    if (
      stage !== 'playing' ||
      isLocked ||
      !currentQuestion ||
      usedFreeze ||
      freezeSecondsLeft > 0
    ) {
      return;
    }
    targetRangeAudio.unlock();
    targetRangeAudio.playFreeze();
    setUsedFreeze(true);
    setFreezeSecondsLeft(10);
  }, [stage, isLocked, currentQuestion, usedFreeze, freezeSecondsLeft]);

  const handleActivateFiftyFifty = useCallback(() => {
    if (
      stage !== 'playing' ||
      isLocked ||
      !currentQuestion ||
      usedFiftyFifty ||
      eliminatedOptionIds.length > 0
    ) {
      return;
    }
    const wrongOptions = currentQuestion.options.filter((o) => !o.isCorrect);
    if (wrongOptions.length < 2) return;
    const shuffledWrong = wrongOptions
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, 2)
      .map((o) => o.id);

    targetRangeAudio.unlock();
    targetRangeAudio.playFiftyFifty();
    setUsedFiftyFifty(true);
    setEliminatedOptionIds(shuffledWrong);
  }, [
    stage,
    isLocked,
    currentQuestion,
    usedFiftyFifty,
    eliminatedOptionIds.length,
  ]);

  const handleActivateDoubleShot = useCallback(() => {
    if (
      stage !== 'playing' ||
      isLocked ||
      !currentQuestion ||
      usedDoubleNext ||
      isDoubleArmed
    ) {
      return;
    }
    targetRangeAudio.unlock();
    targetRangeAudio.playDoubleCharge();
    setUsedDoubleNext(true);
    setIsDoubleArmed(true);
  }, [stage, isLocked, currentQuestion, usedDoubleNext, isDoubleArmed]);

  const handleShootOption = useCallback(
    (optionId: string) => {
      if (
        stage !== 'playing' ||
        !currentQuestion ||
        shotLockRef.current ||
        isLocked ||
        eliminatedOptionIds.includes(optionId)
      ) {
        return;
      }

      const chosen = currentQuestion.options.find((o) => o.id === optionId);
      if (!chosen) return;

      shotLockRef.current = true;
      setIsLocked(true);
      setFreezeSecondsLeft(0);

      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      const doubleWasArmed = isDoubleArmed;
      setIsDoubleArmed(false);
      const isSuddenDeath = activeRuleRef.current === 'sudden_death';

      // Compute laser tracer beam coordinates inside arena
      const arenaEl = arenaRef.current;
      const targetEl = optionRefs.current[optionId];
      if (arenaEl && targetEl) {
        const arenaRect = arenaEl.getBoundingClientRect();
        const cardRect = targetEl.getBoundingClientRect();
        setTracerLine({
          x1: arenaRect.width / 2,
          y1: arenaRect.height - 8,
          x2: cardRect.left - arenaRect.left + cardRect.width / 2,
          y2: cardRect.top - arenaRect.top + cardRect.height * 0.4,
          isCorrect: chosen.isCorrect,
          key: Date.now(),
        });
        tracerTimerRef.current = setTimeout(() => {
          setTracerLine(null);
        }, 380);
      }

      targetRangeAudio.unlock();
      targetRangeAudio.playShot();

      const calc = calculateTargetRangeScore({
        isCorrect: chosen.isCorrect,
        currentStreak: streak,
        questionIndex: currentQuestion.questionIndex,
        totalQuestions: currentQuestion.totalQuestions,
        isDoubleNextShot: doubleWasArmed,
        isBossWave: currentQuestion.isBossWave,
      });

      if (chosen.isCorrect) {
        if (calc.nextStreak >= 3 || calc.isBossWave || calc.isFinalQuestion) {
          triggerSkyPulse(calc.nextStreak >= 5 || calc.isBossWave ? 'gold' : 'emerald');
        }
        targetRangeAudio.playHit(
          calc.nextStreak,
          calc.isFinalQuestion || calc.isBossWave
        );
        const updatedScore = score + calc.pointsEarned;
        const updatedCorrect = correctCount + 1;

        setScore(updatedScore);
        setStreak(calc.nextStreak);
        setMaxStreak((prev) => Math.max(prev, calc.nextStreak));
        setCorrectCount(updatedCorrect);
        setConfettiOptionId(optionId);
        setPopup({
          optionId,
          text: `+${calc.pointsEarned}`,
          calloutLabel: calc.calloutLabel,
          isCorrect: true,
          key: Date.now(),
        });
        setFeedback({
          chosenOptionId: optionId,
          correctOptionId: currentQuestion.correctOptionId,
          timedOut: false,
          isCorrect: true,
          bannerText: calc.calloutLabel
            ? `${calc.calloutLabel} Bắn trúng +${calc.pointsEarned} điểm${
                calc.bossBonusPoints > 0
                  ? ` (gồm +${calc.bossBonusPoints} thưởng Boss)`
                  : ''
              }!`
            : `Chính xác! +${calc.pointsEarned} điểm`,
        });

        advanceOrFinish(updatedScore, updatedCorrect, 950, false);
      } else {
        targetRangeAudio.playMiss();
        setStreak(0);
        setMissedCards((prev) => [...prev, currentQuestion.card]);
        setPopup({
          optionId,
          text: isSuddenDeath ? 'TỬ THẦN!' : 'TRƯỢT!',
          isCorrect: false,
          key: Date.now(),
        });
        setFeedback({
          chosenOptionId: optionId,
          correctOptionId: currentQuestion.correctOptionId,
          timedOut: false,
          isCorrect: false,
          bannerText: isSuddenDeath
            ? `💀 Bắn trượt trong chế độ Tử Thần! Đáp án đúng là "${currentQuestion.correctAnswerText}".`
            : `Chưa đúng rồi! Đáp án đúng là "${currentQuestion.correctAnswerText}".`,
        });

        advanceOrFinish(score, correctCount, TIMEOUT_REVEAL_MS, isSuddenDeath);
      }
    },
    [
      stage,
      currentQuestion,
      isLocked,
      eliminatedOptionIds,
      isDoubleArmed,
      streak,
      score,
      correctCount,
      advanceOrFinish,
    ]
  );

  // Keyboard shortcuts: strictly active ONLY during 'playing', blocked while typing or Combobox open
  useEffect(() => {
    if (stage !== 'playing' || !currentQuestion) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isComboboxOpen || isEditableElementFocused(event.target)) {
        return;
      }

      if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        handleToggleBgm();
        return;
      }

      if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        handleActivateFreeze();
        return;
      }

      if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        handleActivateFiftyFifty();
        return;
      }

      if (event.key === 'd' || event.key === 'D') {
        event.preventDefault();
        handleActivateDoubleShot();
        return;
      }

      if (event.key >= '1' && event.key <= '4') {
        const index = Number.parseInt(event.key, 10) - 1;
        const targetOption = currentQuestion.options[index];
        if (targetOption && !eliminatedOptionIds.includes(targetOption.id)) {
          event.preventDefault();
          handleShootOption(targetOption.id);
        }
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        speakWithDucking(currentQuestion.audioWord);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    stage,
    currentQuestion,
    isComboboxOpen,
    eliminatedOptionIds,
    handleShootOption,
    speakWithDucking,
    handleToggleBgm,
    handleActivateFreeze,
    handleActivateFiftyFifty,
    handleActivateDoubleShot,
  ]);

  const uniqueMissedCards = useMemo(() => {
    const map = new Map<string, Card>();
    for (let i = 0; i < missedCards.length; i += 1) {
      const card = missedCards[i];
      if (!map.has(card.id)) {
        map.set(card.id, card);
      }
    }
    return Array.from(map.values());
  }, [missedCards]);

  const handleSaveMissedToMistakes = useCallback(async () => {
    if (uniqueMissedCards.length === 0 || isSavingMistakes || mistakesSavedCount !== null) {
      return;
    }
    setIsSavingMistakes(true);
    let savedTotal = 0;

    for (let i = 0; i < uniqueMissedCards.length; i += 1) {
      const card = uniqueMissedCards[i];
      persistSavedMistakeCard({
        frontText: card.frontText,
        backText: card.backText,
        ipa: card.ipa,
        exampleSentence: card.exampleSentence,
        exampleTranslation: card.exampleTranslation,
        usageNote: card.usageNote,
        topic: `Target Range: ${roundTitle}`,
      });

      const res = await saveMistakeToFlashcardAction({
        frontText: card.frontText,
        backText: card.backText,
        ipa: card.ipa,
        exampleSentence: card.exampleSentence,
        exampleTranslation: card.exampleTranslation,
        usageNote: card.usageNote,
        topic: `Target Range: ${roundTitle}`,
      });
      if (res.ok) {
        savedTotal += 1;
      }
    }

    setMistakesSavedCount(savedTotal > 0 ? savedTotal : uniqueMissedCards.length);
    setIsSavingMistakes(false);
  }, [uniqueMissedCards, isSavingMistakes, mistakesSavedCount, roundTitle]);

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: LOBBY SCREEN
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'lobby') {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header Hero */}
        <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-600 via-sky-600 to-emerald-600 p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Crosshair className="h-3.5 w-3.5 text-amber-300" />
                VOCAB TARGET RANGE • MINI-GAME TỪ VỰNG
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                🎯 Bắn Mục Tiêu Từ Vựng
              </h1>
              <p className="max-w-2xl text-sm text-sky-100 sm:text-base">
                Chào {userDisplayName} — Ngắm chuẩn nghĩa từ vựng, giữ chuỗi
                Combo và săn Rương Kho Báu 2X ở câu cuối!
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-1.5 rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 backdrop-blur-sm sm:items-end">
              <span className="text-xs font-medium text-sky-100">
                {playRule === 'sudden_death'
                  ? '💀 Kỷ lục Tử Thần 15s'
                  : '🏆 Kỷ lục Tiêu chuẩn 45s'}
              </span>
              <div className="flex items-center gap-2 text-2xl font-black text-amber-300">
                <Trophy className="h-6 w-6" />
                {(playRule === 'sudden_death'
                  ? suddenDeathBestScore
                  : bestScore
                ).toLocaleString('vi-VN')}{' '}
                điểm
              </div>
              <span className="text-[11px] text-sky-100/80">
                {playRule === 'sudden_death'
                  ? `Tiêu chuẩn: ${bestScore.toLocaleString('vi-VN')} điểm`
                  : `Tử Thần 15s: ${suddenDeathBestScore.toLocaleString('vi-VN')} điểm`}
              </span>
            </div>
          </div>
        </div>

        {/* Adaptive Audio Control Bar (Lobby) */}
        <TargetRangeAudioBar
          prefs={audioPrefs}
          adaptiveStatus={adaptiveStatus}
          onToggleBgm={handleToggleBgm}
          onChangeTheme={handleChangeTheme}
          onChangeBgmVolume={handleChangeBgmVolume}
          onToggleSfx={handleToggleSfx}
          onChangeSfxVolume={handleChangeSfxVolume}
        />

        {/* Game Rules Pill Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                45s Tiêu chuẩn · 15s Tử Thần
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                3 vật phẩm: Đóng băng (F), 50/50 (H), Đạn 2X (D)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Thưởng chuỗi lên tới +75%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chuỗi 3 (+25%), chuỗi 5 (+50%), chuỗi 7+ (+75%)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-100 text-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-300">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Wave Boss #5, #10... &amp; Rương 2X
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Giữ chuỗi qua Rương Boss nhận +{BOSS_WAVE_BONUS}đ thưởng!
              </p>
            </div>
          </div>
        </div>

        {/* Main Configurator Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 space-y-6">
          {/* 1. Card Source Picker */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <Layers className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                1. Chọn nguồn từ vựng mục tiêu
              </h2>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                🏆 Kỷ lục của tôi: {activeSourceHighScore.toLocaleString('vi-VN')} điểm
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Due Today Source Card */}
              {(() => {
                const isDueEmpty = dueCards.length === 0;
                const isDueActive = !isDueEmpty && sourceType === 'due';
                return (
                  <button
                    type="button"
                    disabled={isDueEmpty}
                    onClick={() => setSourceType('due')}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      isDueEmpty
                        ? DISABLED_SOURCE_CLASSES
                        : isDueActive
                        ? ACTIVE_CORAL_CLASSES
                        : INACTIVE_CARD_CLASSES
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">
                        Từ đến hạn hôm nay
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          isDueEmpty
                            ? 'bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200'
                        }`}
                      >
                        {dueCards.length} từ
                      </span>
                    </div>
                    <p className="mt-1 text-xs opacity-80">
                      {isDueEmpty
                        ? 'Học thêm thẻ mới để mở khóa'
                        : 'Lấy tự động theo lịch ôn tập thông minh'}
                    </p>
                  </button>
                );
              })()}

              {/* Weak / Mistake Source Card */}
              {(() => {
                const isWeakEmpty = weakCards.length === 0;
                const isWeakActive = !isWeakEmpty && sourceType === 'weak';
                return (
                  <button
                    type="button"
                    disabled={isWeakEmpty}
                    onClick={() => setSourceType('weak')}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      isWeakEmpty
                        ? DISABLED_SOURCE_CLASSES
                        : isWeakActive
                        ? ACTIVE_CORAL_CLASSES
                        : INACTIVE_CARD_CLASSES
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">
                        Từ hay làm sai
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          isWeakEmpty
                            ? 'bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200'
                        }`}
                      >
                        {weakCards.length} từ
                      </span>
                    </div>
                    <p className="mt-1 text-xs opacity-80">
                      {isWeakEmpty
                        ? 'Chưa có lỗi sai cần ôn'
                        : 'Bắn hạ các từ dễ quên & câu làm sai'}
                    </p>
                  </button>
                );
              })()}

              {/* Deck Combobox Source Card */}
              <button
                type="button"
                disabled={allDecks.length === 0 && !preloadedDeck}
                onClick={() => setSourceType('deck')}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  allDecks.length === 0 && !preloadedDeck
                    ? DISABLED_SOURCE_CLASSES
                    : sourceType === 'deck'
                    ? ACTIVE_CORAL_CLASSES
                    : INACTIVE_CARD_CLASSES
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Theo bộ thẻ chủ đề</span>
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800 dark:bg-orange-900/60 dark:text-orange-200">
                    {allDecks.length} bộ
                  </span>
                </div>
                <p className="mt-1 text-xs opacity-80">
                  Tìm &amp; chọn trong {allDecks.length} bộ Flashcard
                </p>
              </button>

              {/* CEFR Level Source Card */}
              <button
                type="button"
                onClick={() => setSourceType('level')}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  sourceType === 'level'
                    ? ACTIVE_CORAL_CLASSES
                    : INACTIVE_CARD_CLASSES
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Theo cấp độ A1–C2</span>
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800 dark:bg-orange-900/60 dark:text-orange-200">
                    {selectedLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs opacity-80">
                  Trộn ngẫu nhiên từ vựng chuẩn CEFR
                </p>
              </button>
            </div>

            {/* Sub-selector for Searchable Deck Combobox or CEFR Level */}
            {sourceType === 'deck' && (
              <div className="rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4 dark:border-orange-900/50 dark:bg-orange-950/20">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Chọn bộ Flashcard muốn bắn mục tiêu:
                  </label>
                  {selectedDeckMeta && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                      <Trophy className="h-3.5 w-3.5" />
                      🏆 Kỷ lục bộ này: {activeSourceHighScore.toLocaleString('vi-VN')} điểm
                    </span>
                  )}
                </div>
                <DeckSearchCombobox
                  decks={allDecks}
                  selectedDeckId={selectedDeckId}
                  onSelectDeck={(deck) => setSelectedDeckId(deck.id)}
                  highScoresByKey={highScoresByKey}
                  onOpenChange={setIsComboboxOpen}
                />
              </div>
            )}

            {sourceType === 'level' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4 dark:border-orange-900/50 dark:bg-orange-950/20">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Cấp độ CEFR:
                  </span>
                  {CEFR_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-all ${
                        selectedLevel === lvl
                          ? ACTIVE_CORAL_CLASSES
                          : INACTIVE_CARD_CLASSES
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {levelCardsCount.toLocaleString('vi-VN')} từ khả dụng
                </span>
              </div>
            )}
          </div>

          {/* 2. Mode & Count Picker (Unified Orange / Coral Palette) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <Target className="h-4 w-4 text-orange-500" />
                2. Chế độ chơi &amp; Luật Arcade
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('en_to_vi')}
                  className={`rounded-2xl border p-3.5 text-left transition-all ${
                    mode === 'en_to_vi'
                      ? ACTIVE_CORAL_CLASSES
                      : INACTIVE_CARD_CLASSES
                  }`}
                >
                  <p className="text-sm font-bold">Anh → Việt</p>
                  <p className="mt-0.5 text-xs opacity-80">
                    Nhìn từ tiếng Anh &amp; IPA, bắn nghĩa Việt đúng
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('vi_listen_to_en')}
                  className={`rounded-2xl border p-3.5 text-left transition-all ${
                    mode === 'vi_listen_to_en'
                      ? ACTIVE_CORAL_CLASSES
                      : INACTIVE_CARD_CLASSES
                  }`}
                >
                  <p className="text-sm font-bold">Việt / Nghe → Anh</p>
                  <p className="mt-0.5 text-xs opacity-80">
                    Nghe phát âm &amp; nghĩa Việt, bắn đúng từ tiếng Anh
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPlayRule('standard')}
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    playRule === 'standard'
                      ? 'border-emerald-500 bg-emerald-50/85 ring-2 ring-emerald-500/20 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : INACTIVE_CARD_CLASSES
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                      <Clock className="h-3.5 w-3.5 text-emerald-500" />
                      Tiêu chuẩn (45s/câu)
                    </span>
                    <span className="text-[10px] font-semibold opacity-75">
                      Bắn hết vòng
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-80">
                    45 giây suy nghĩ, có Wave Boss &amp; 3 Vật phẩm hỗ trợ.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayRule('sudden_death')}
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    playRule === 'sudden_death'
                      ? 'border-rose-500 bg-rose-50/90 ring-2 ring-rose-500/25 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100'
                      : INACTIVE_CARD_CLASSES
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                      <Skull className="h-3.5 w-3.5 text-rose-500" />
                      Tử Thần (15s · 1 mạng)
                    </span>
                    <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                      Pro
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-80">
                    Trượt hoặc hết 15s kết thúc ngay · Kỷ lục riêng!
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <Zap className="h-4 w-4 text-orange-500" />
                3. Số lượng mục tiêu mỗi ván
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {([10, 15, 20, 'all'] as const).map((cnt) => {
                  const isAllOverCap =
                    cnt === 'all' && availableCount > MAX_QUESTIONS_PER_ROUND;
                  const label =
                    cnt === 'all'
                      ? isAllOverCap
                        ? `Tối đa (${MAX_QUESTIONS_PER_ROUND} câu)`
                        : `Tất cả (${availableCount} câu)`
                      : `${cnt} câu`;
                  return (
                    <button
                      key={String(cnt)}
                      type="button"
                      onClick={() => setQuestionCountChoice(cnt)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition-all ${
                        questionCountChoice === cnt
                          ? ACTIVE_CORAL_CLASSES
                          : INACTIVE_CARD_CLASSES
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {availableCount > MAX_QUESTIONS_PER_ROUND
                  ? `Giới hạn an toàn tối đa ${MAX_QUESTIONS_PER_ROUND} câu/ván (ưu tiên các từ bạn chưa thuộc).`
                  : 'Mẹo: Tự động hạ nhỏ nhạc khi đọc từ vựng. Trong trận nhấn 1–4 bắn, R nghe lại, M tắt/bật nhạc.'}
              </p>
            </div>
          </div>

          {sourceError && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{sourceError}</span>
            </div>
          )}

          {/* Start Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" asChild className="rounded-xl">
                <Link href="/games">
                  <ArrowLeft className="h-4 w-4" />
                  Kho Mini-Games
                </Link>
              </Button>
              <Button variant="outline" asChild className="rounded-xl">
                <Link href="/flashcards">Flashcards</Link>
              </Button>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <Button
                type="button"
                onClick={handleStartFromLobby}
                disabled={isLoadingSource || availableCount === 0}
                className="h-12 rounded-2xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 px-6 text-base font-extrabold text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoadingSource ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Đang chuẩn bị bia ngắm...
                  </>
                ) : (
                  <>
                    <Crosshair className="h-5 w-5" />
                    Bắt đầu bắn mục tiêu!
                  </>
                )}
              </Button>
              {availableCount === 0 && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  Nguồn hiện tại có 0 từ — hãy chọn nguồn có từ vựng để bắt đầu.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: END-OF-GAME SUMMARY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'summary') {
    const totalCount = summaryTotalCount || questions.length;
    const accuracyPercent =
      totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const isSuddenDeathRound = activeRule === 'sudden_death';
    const summaryBestScore = isSuddenDeathRound
      ? suddenDeathBestScore
      : bestScore;
    const summaryMeme = getMemeForQuizScore(
      suddenDeathEliminated ? 0 : accuracyPercent
    );
    const memeHeading = isSuddenDeathRound
      ? suddenDeathEliminated
        ? `💀 Mèo giật mình pha Tử Thần (dừng ở câu ${totalCount})`
        : '🏆 Mèo nể phục — Sống sót toàn bộ Tử Thần 15s!'
      : 'Mèo bình luận kết quả bắn mục tiêu';

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/85 sm:p-8">
          <div className="flex flex-col items-center text-center">
            {isNewBest && (
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-1 text-xs font-black tracking-wide text-slate-950 shadow-md">
                <Trophy className="h-3.5 w-3.5" />
                {isSuddenDeathRound
                  ? 'KỶ LỤC TỬ THẦN MỚI ĐƯỢC THIẾT LẬP!'
                  : 'KỶ LỤC MỚI ĐƯỢC THIẾT LẬP!'}
              </span>
            )}
            {isSuddenDeathRound && (
              <span
                className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  suddenDeathEliminated
                    ? 'border border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-700/60 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'border border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                }`}
              >
                <Skull className="h-3.5 w-3.5" />
                {suddenDeathEliminated
                  ? `Chế độ Tử Thần 15s · Dừng bước tại câu ${totalCount}`
                  : 'Chế độ Tử Thần 15s · Toàn thắng không trượt phát nào!'}
              </span>
            )}
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              Tổng Kết Phiên Bắn Mục Tiêu
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {roundTitle} •{' '}
              {mode === 'en_to_vi' ? 'Anh → Việt' : 'Việt / Nghe → Anh'} •{' '}
              {isSuddenDeathRound ? 'Tử Thần 15s' : 'Tiêu chuẩn 45s'}
            </p>

            {/* Primary Stats Grid */}
            <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Tổng điểm
                </p>
                <p className="mt-1 text-2xl font-black text-amber-900 dark:text-amber-100">
                  {score.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 dark:border-sky-900/60 dark:bg-sky-950/30">
                <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                  {isSuddenDeathRound ? 'Kỷ lục Tử Thần' : 'Kỷ lục cá nhân'}
                </p>
                <p className="mt-1 text-2xl font-black text-sky-900 dark:text-sky-100">
                  {summaryBestScore.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-4 dark:border-orange-900/60 dark:bg-orange-950/30">
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                  Chuỗi dài nhất
                </p>
                <p className="mt-1 text-2xl font-black text-orange-900 dark:text-orange-100">
                  {maxStreak}x
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Độ chính xác
                </p>
                <p className="mt-1 text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  {accuracyPercent}% ({correctCount}/{totalCount})
                </p>
              </div>
            </div>

            {/* Progress save notice */}
            <div className="mt-4">
              {isSavingProgress ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang đồng bộ nhật ký học & chuỗi ngày...
                </span>
              ) : streakSavedMsg ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {streakSavedMsg}
                </span>
              ) : null}
            </div>
          </div>

          {/* Celebratory Cat Meme */}
          <div className="mt-6">
            <MemeCard
              meme={summaryMeme}
              heading={memeHeading}
              compact
            />
          </div>

          {/* Missed Words Review & Instant Rematch + Quick Save to Mistakes */}
          {uniqueMissedCards.length > 0 && (
            <div className="mt-6 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/25">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-rose-800 dark:text-rose-200">
                  <XCircle className="h-4 w-4" />
                  Các từ vừa bắn trượt ({uniqueMissedCards.length} từ)
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {mistakesSavedCount !== null ? (
                    <Link
                      href="/mistakes"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã lưu {mistakesSavedCount} từ · Mở Ôn lỗi sai →
                    </Link>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSavingMistakes}
                      onClick={handleSaveMissedToMistakes}
                      className="rounded-xl border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
                    >
                      {isSavingMistakes ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      Lưu từ vừa trượt vào Ôn lỗi sai / SM-2
                    </Button>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      launchGameWithCards(
                        uniqueMissedCards,
                        `Ôn lại ${uniqueMissedCards.length} từ vừa trượt`,
                        mode,
                        'all'
                      )
                    }
                    className="rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Bắn lại các từ vừa trượt ({uniqueMissedCards.length})
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {uniqueMissedCards.map((card) => (
                  <div
                    key={card.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-rose-100 bg-white/90 px-3.5 py-2.5 dark:border-rose-900/40 dark:bg-slate-900/80"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-bold text-slate-900 dark:text-slate-100">
                          {card.frontText}
                        </span>
                        {card.ipa && (
                          <span className="text-xs font-mono text-slate-500">
                            {card.ipa}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                        {card.backText}
                      </p>
                    </div>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speakWithDucking(card.frontText)}
                        aria-label={`Nghe phát âm ${card.frontText}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-sky-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage('lobby')}
              className="rounded-xl"
            >
              <ArrowLeft className="h-4 w-4" />
              Đổi chủ đề / chế độ
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              {uniqueMissedCards.length > 0 && (
                <Button
                  type="button"
                  onClick={() =>
                    launchGameWithCards(
                      uniqueMissedCards,
                      `Ôn lại ${uniqueMissedCards.length} từ vừa trượt`,
                      mode,
                      'all'
                    )
                  }
                  className="rounded-xl bg-rose-600 font-bold text-white hover:bg-rose-700"
                >
                  <Target className="h-4 w-4" />
                  Bắn lại các từ vừa trượt
                </Button>
              )}

              <Button
                type="button"
                onClick={handleStartFromLobby}
                className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
              >
                <RotateCcw className="h-4 w-4" />
                Chơi ván mới
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: ACTIVE SHOOTING ARENA
  // ───────────────────────────────────────────────────────────────────────────
  if (!currentQuestion) return null;

  const roundTimeLimit = getTimeLimitForRule(activeRule);
  const timerPhase = getTimerPhase(timeLeft, roundTimeLimit);
  const timerPercent = Math.max(
    0,
    Math.min(100, (timeLeft / roundTimeLimit) * 100)
  );
  const timerBarColor =
    freezeSecondsLeft > 0
      ? 'bg-cyan-400'
      : timerPhase === 'critical'
      ? 'bg-rose-500 animate-pulse'
      : timerPhase === 'warning'
      ? 'bg-amber-500'
      : 'bg-emerald-500';
  const timerBadgeColor =
    freezeSecondsLeft > 0
      ? 'border-cyan-300 bg-cyan-100 text-cyan-800 dark:border-cyan-500/50 dark:bg-cyan-500/20 dark:text-cyan-200'
      : timerPhase === 'critical'
      ? 'border-rose-300 bg-rose-100 text-rose-700 animate-pulse dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
      : timerPhase === 'warning'
      ? 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200'
      : 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200';

  const comboBonusDisplay =
    streak >= 7
      ? '+75%'
      : streak >= 5
      ? '+50%'
      : streak >= 3
      ? '+25%'
      : '';

  const posShortLabel = currentQuestion.partOfSpeech
    ? PART_OF_SPEECH_SHORT_VI[currentQuestion.partOfSpeech] ??
      currentQuestion.partOfSpeech
    : null;

  const isSpecialRound =
    currentQuestion.isFinalQuestion || currentQuestion.isBossWave;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              clearTimers();
              stopSpeech();
              setStage('lobby');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Thoát
          </button>

          <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Câu{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              {currentQuestion.questionIndex + 1}
            </span>{' '}
            / {currentQuestion.totalQuestions}
          </div>

          {activeRule === 'sudden_death' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
              <Skull className="h-3 w-3" />
              TỬ THẦN 15s
            </span>
          )}

          {currentQuestion.isBossWave && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-400 px-3 py-0.5 text-xs font-black text-slate-950 shadow-sm ring-2 ring-amber-300/60">
              <Crown className="h-3.5 w-3.5" />
              VÒNG BOSS · TỪ KHÓ (+{BOSS_WAVE_BONUS}đ)
            </span>
          )}

          {currentQuestion.isFinalQuestion && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 px-3 py-0.5 text-xs font-black text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" />
              VÒNG CUỐI 2X ĐIỂM
            </span>
          )}

          {freezeSecondsLeft > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300 bg-cyan-100 px-2.5 py-0.5 text-xs font-black text-cyan-800 dark:border-cyan-500/50 dark:bg-cyan-500/20 dark:text-cyan-200">
              <Snowflake className="h-3.5 w-3.5 animate-spin" />
              ĐÓNG BĂNG: {freezeSecondsLeft}s
            </span>
          )}

          {isDoubleArmed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-800 animate-pulse dark:border-amber-500/50 dark:bg-amber-500/25 dark:text-amber-200">
              <Zap className="h-3.5 w-3.5" />
              ĐẠN 2X ĐÃ NẠP
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Combo Streak Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              streak >= 3
                ? 'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-800 dark:bg-orange-950/70 dark:text-orange-200'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            Chuỗi: {streak}x {comboBonusDisplay ? `(${comboBonusDisplay})` : ''}
          </div>

          {/* Score Pill */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3.5 py-1 text-xs font-black text-amber-900 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            {score.toLocaleString('vi-VN')} điểm
          </div>

          {/* Timer Counter */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black tabular-nums ${timerBadgeColor}`}
          >
            {freezeSecondsLeft > 0 ? (
              <Snowflake className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            {timeLeft}s
          </div>
        </div>
      </div>

      {/* Adaptive BGM & SFX Control Bar */}
      <TargetRangeAudioBar
        prefs={audioPrefs}
        adaptiveStatus={adaptiveStatus}
        onToggleBgm={handleToggleBgm}
        onChangeTheme={handleChangeTheme}
        onChangeBgmVolume={handleChangeBgmVolume}
        onToggleSfx={handleToggleSfx}
        onChangeSfxVolume={handleChangeSfxVolume}
        compact
      />

      {/* Tactical Power-ups Strip (Max 1 use each per round) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/85 px-4 py-2.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          ⚡ Vật phẩm chiến thuật (1 lượt/ván):
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={usedFreeze || isLocked || freezeSecondsLeft > 0}
            onClick={handleActivateFreeze}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              freezeSecondsLeft > 0
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-700 ring-2 ring-cyan-400/40 dark:text-cyan-200'
                : usedFreeze
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-500'
                : 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-500/25'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5" />
            Đóng băng 10s (F)
          </button>

          <button
            type="button"
            disabled={
              usedFiftyFifty || isLocked || eliminatedOptionIds.length > 0
            }
            onClick={handleActivateFiftyFifty}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              eliminatedOptionIds.length > 0
                ? 'border-violet-400 bg-violet-500/20 text-violet-700 ring-2 ring-violet-400/40 dark:text-violet-200'
                : usedFiftyFifty
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-500'
                : 'border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/25'
            }`}
          >
            <Scissors className="h-3.5 w-3.5" />
            Loại 2 bia 50/50 (H)
          </button>

          <button
            type="button"
            disabled={usedDoubleNext || isDoubleArmed || isLocked}
            onClick={handleActivateDoubleShot}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              isDoubleArmed
                ? 'border-amber-400 bg-amber-500/25 text-amber-800 ring-2 ring-amber-400/50 dark:text-amber-200'
                : usedDoubleNext
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-500'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            Nhân đôi 2X (D)
          </button>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${timerBarColor}`}
          style={{ width: `${timerPercent}%` }}
        />
      </div>

      {/* Prompt Sighting Header */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-5 text-center shadow-md backdrop-blur-md transition-colors ${
          freezeSecondsLeft > 0
            ? 'border-cyan-400 bg-gradient-to-b from-cyan-50/90 via-white/90 to-sky-50/90 ring-2 ring-cyan-400/40 dark:border-cyan-500/70 dark:from-cyan-950/50 dark:via-slate-900/90 dark:to-sky-950/40'
            : isSpecialRound
            ? 'border-amber-400 bg-gradient-to-b from-amber-50/95 via-white/90 to-yellow-50/90 ring-2 ring-amber-400/35 dark:border-amber-500/70 dark:from-amber-950/50 dark:via-slate-900/90 dark:to-yellow-950/30'
            : 'border-slate-200/80 bg-white/90 dark:border-white/10 dark:bg-slate-900/85'
        }`}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {currentQuestion.mode === 'en_to_vi'
            ? 'Bắn vào vật dụng mang nghĩa tiếng Việt đúng của từ:'
            : 'Nghe & đọc nghĩa, bắn vào vật dụng mang từ tiếng Anh đúng:'}
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {currentQuestion.promptText}
          </h2>

          {posShortLabel && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {posShortLabel}
            </span>
          )}

          {currentQuestion.mode === 'en_to_vi' && currentQuestion.ipa && (
            <span className="rounded-full bg-slate-100 px-3 py-0.5 font-mono text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {currentQuestion.ipa}
            </span>
          )}

          {speechSupported && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => speakWithDucking(currentQuestion.audioWord)}
              className="rounded-full border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
            >
              <Volume2 className="h-4 w-4" />
              Nghe phát âm (R)
            </Button>
          )}
        </div>

        {/* Live Shot Feedback Banner */}
        {feedback && (
          <div
            className={`mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-bold shadow-sm ${
              feedback.isCorrect
                ? 'bg-emerald-500 text-white'
                : 'bg-rose-500 text-white'
            }`}
          >
            {feedback.isCorrect ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <span>{feedback.bannerText}</span>
            <ChevronRight className="h-3.5 w-3.5 opacity-80" />
          </div>
        )}
      </div>

      {/* Interactive Shooting Arena */}
      <div
        ref={arenaRef}
        style={{ cursor: CUSTOM_CROSSHAIR_CURSOR }}
        className={`relative overflow-hidden rounded-3xl border p-4 sm:p-6 shadow-inner transition-colors select-none ${
          freezeSecondsLeft > 0
            ? 'border-cyan-400 ring-4 ring-cyan-400/35 bg-gradient-to-b from-sky-100/90 via-cyan-50/80 to-indigo-100/80 dark:border-cyan-500/70 dark:from-slate-900 dark:via-cyan-950/60 dark:to-slate-900'
            : isSpecialRound
            ? 'border-amber-400 ring-2 ring-amber-400/40 bg-gradient-to-b from-slate-900 via-indigo-950 to-amber-950/90 shadow-[0_0_28px_rgba(251,191,36,0.22)]'
            : 'border-slate-300/70 bg-gradient-to-b from-sky-100/80 via-emerald-50/70 to-amber-50/75 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900/95 dark:to-indigo-950/80'
        }`}
      >
        {/* Shooting Range Shelf / Backdrop Lines */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-16 h-1 bg-slate-900/10 dark:bg-white/10"
          aria-hidden="true"
        />

        {/* Laser Tracer SVG Overlay */}
        {tracerLine && (
          <svg
            key={tracerLine.key}
            className="pointer-events-none absolute inset-0 z-30 h-full w-full"
            aria-hidden="true"
          >
            <line
              x1={tracerLine.x1}
              y1={tracerLine.y1}
              x2={tracerLine.x2}
              y2={tracerLine.y2}
              stroke={tracerLine.isCorrect ? '#34d399' : '#fb7185'}
              strokeLinecap="round"
              className="linguacore-laser-flash"
            />
          </svg>
        )}

        {/* 4 Target Lanes */}
        <div className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {currentQuestion.options.map((option, idx) => {
            let visualState: TargetVisualState = 'idle';
            if (feedback) {
              if (feedback.chosenOptionId === option.id) {
                visualState = feedback.isCorrect ? 'hit' : 'missed';
              } else if (option.id === feedback.correctOptionId) {
                visualState = 'revealed-correct';
              } else {
                visualState = 'dimmed';
              }
            }

            const isEliminated = eliminatedOptionIds.includes(option.id);
            const showPopupForOption = popup && popup.optionId === option.id;
            const showConfetti = confettiOptionId === option.id;
            const bob = BOB_TIMINGS[idx % BOB_TIMINGS.length];

            const cardHighlightClass = isEliminated
              ? 'opacity-30 grayscale scale-95 pointer-events-none border-slate-300 bg-slate-200/60 dark:border-slate-700 dark:bg-slate-900/50'
              : visualState === 'hit' || visualState === 'revealed-correct'
              ? 'border-emerald-400 bg-emerald-50/95 ring-4 ring-emerald-400/35 dark:bg-emerald-950/80'
              : visualState === 'missed'
              ? 'border-rose-400 bg-rose-50/95 ring-4 ring-rose-400/35 dark:bg-rose-950/80'
              : isSpecialRound
              ? 'border-amber-400/70 bg-slate-900/75 text-white shadow-[0_0_18px_rgba(251,191,36,0.2)] hover:border-amber-300 hover:bg-slate-800/85'
              : 'border-white/80 bg-white/85 hover:border-sky-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800/85 dark:hover:border-sky-400';

            return (
              <button
                key={option.id}
                ref={(el) => {
                  optionRefs.current[option.id] = el;
                }}
                type="button"
                disabled={isLocked || isEliminated}
                onClick={() => handleShootOption(option.id)}
                style={{
                  cursor:
                    isLocked || isEliminated ? 'default' : CUSTOM_CROSSHAIR_CURSOR,
                }}
                className={`group relative flex min-h-[215px] flex-col items-center justify-between rounded-2xl border-2 p-4 shadow-md backdrop-blur-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-95 disabled:hover:translate-y-0 ${cardHighlightClass}`}
              >
                {/* Key shortcut number badge */}
                <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/80 text-xs font-black text-white shadow-sm dark:bg-slate-700">
                  {option.keyNumber}
                </span>

                {isEliminated && (
                  <span className="absolute right-3 top-3 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                    Đã loại 50/50
                  </span>
                )}

                {/* Confetti Sparkle Dots on Hit */}
                {showConfetti && (
                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    aria-hidden="true"
                  >
                    <span className="absolute left-1/4 top-6 h-2.5 w-2.5 rounded-full bg-amber-400 animate-ping" />
                    <span className="absolute right-1/4 top-8 h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="absolute left-1/3 bottom-16 h-2 w-2 rounded-full bg-sky-400 animate-bounce" />
                    <span className="absolute right-1/3 bottom-14 h-2 w-2 rounded-full bg-rose-400 animate-bounce" />
                  </div>
                )}

                {/* Floating Score / Miss Popup */}
                {showPopupForOption && (
                  <div
                    key={popup.key}
                    className="linguacore-score-pop pointer-events-none absolute top-4 z-30 flex flex-col items-center"
                  >
                    {popup.calloutLabel && (
                      <span className="mb-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black tracking-wider text-slate-950 shadow">
                        {popup.calloutLabel}
                      </span>
                    )}
                    <span
                      className={`text-2xl font-black drop-shadow-md ${
                        popup.isCorrect ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {popup.text}
                    </span>
                  </div>
                )}

                {/* Animated Vector Target Object */}
                <div className="my-auto pt-2">
                  <TargetObjectIllustration
                    kind={option.objectKind}
                    visualState={visualState}
                    bobDelaySec={bob.delay}
                    bobDurationSec={bob.duration}
                  />
                </div>

                {/* Hanging Answer Plaque */}
                <div
                  className={`mt-2 w-full rounded-xl border px-3 py-2.5 text-center shadow-sm transition-colors ${
                    visualState === 'hit' || visualState === 'revealed-correct'
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : visualState === 'missed'
                      ? 'border-rose-500 bg-rose-600 text-white'
                      : isSpecialRound
                      ? 'border-amber-400/50 bg-slate-950/90 text-amber-50'
                      : 'border-slate-200 bg-white text-slate-900 group-hover:border-sky-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  <p
                    className={`line-clamp-2 text-sm font-extrabold leading-snug sm:text-base ${
                      isEliminated ? 'line-through' : ''
                    }`}
                  >
                    {option.label}
                  </p>
                  {option.subLabel && (
                    <p className="mt-0.5 text-[11px] font-mono opacity-75">
                      {option.subLabel}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer instruction hint */}
        <p
          className={`mt-4 text-center text-xs font-medium ${
            isSpecialRound
              ? 'text-amber-200/85'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Nhấp chuột hoặc phím <strong>1–4</strong> để bắn •{' '}
          <strong>F</strong> đóng băng • <strong>H</strong> 50/50 •{' '}
          <strong>D</strong> 2X • <strong>R</strong> nghe lại •{' '}
          <strong>M</strong> nhạc nền • Cơ bản:{' '}
          {currentQuestion.isFinalQuestion
            ? `${BASE_SCORE * 2} (2X)`
            : BASE_SCORE}
          {currentQuestion.isBossWave
            ? ` (+${BOSS_WAVE_BONUS}đ Boss)`
            : ''}
        </p>
      </div>
    </div>
  );
}

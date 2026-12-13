import { Card, PartOfSpeech } from '@/core/entities/flashcard.entity';

export const QUESTION_TIME_LIMIT = 45;
export const BASE_SCORE = 100;
export const TIMEOUT_REVEAL_MS = 1500;
export const MAX_QUESTIONS_PER_ROUND = 50;

export type TargetRangeMode = 'en_to_vi' | 'vi_listen_to_en';

export type TargetObjectKind =
  | 'water-bottle'
  | 'teddy-bear'
  | 'money-bag'
  | 'mystery-box'
  | 'bullseye'
  | 'golden-chest';

export type TimerPhase = 'safe' | 'warning' | 'critical';

export interface TargetRangeOption {
  id: string;
  keyNumber: 1 | 2 | 3 | 4;
  label: string;
  subLabel?: string;
  isCorrect: boolean;
  objectKind: TargetObjectKind;
}

export interface TargetRangeQuestion {
  id: string;
  questionIndex: number;
  totalQuestions: number;
  isFinalQuestion: boolean;
  mode: TargetRangeMode;
  card: Card;
  promptText: string;
  promptSubtext?: string;
  ipa?: string | null;
  partOfSpeech?: PartOfSpeech | string | null;
  audioWord: string;
  correctOptionId: string;
  correctAnswerText: string;
  options: TargetRangeOption[];
}

export interface ScoreCalculationInput {
  isCorrect: boolean;
  currentStreak: number;
  questionIndex: number;
  totalQuestions: number;
}

export interface ScoreCalculationResult {
  pointsEarned: number;
  basePoints: number;
  bonusRate: number;
  nextStreak: number;
  isFinalQuestion: boolean;
  calloutLabel: string;
}

const REGULAR_OBJECT_KINDS: TargetObjectKind[] = [
  'bullseye',
  'water-bottle',
  'teddy-bear',
  'money-bag',
  'mystery-box',
];

const BUILT_IN_FALLBACK_DISTRACTORS: Array<{ en: string; vi: string }> = [
  { en: 'resilient', vi: 'kiên cường, bền bỉ' },
  { en: 'momentum', vi: 'đà phát triển, động lực' },
  { en: 'clarity', vi: 'sự rõ ràng, minh bạch' },
  { en: 'strategy', vi: 'chiến lược' },
  { en: 'versatile', vi: 'đa năng, linh hoạt' },
  { en: 'accomplish', vi: 'hoàn thành xuất sắc' },
  { en: 'perspective', vi: 'góc nhìn, quan điểm' },
  { en: 'diligent', vi: 'siêng năng, cần cù' },
];

export function getTimerPhase(secondsLeft: number): TimerPhase {
  if (secondsLeft <= 10) return 'critical';
  if (secondsLeft <= 15) return 'warning';
  return 'safe';
}

export function getComboBonusRate(streakAfterHit: number): number {
  if (streakAfterHit >= 7) return 0.75;
  if (streakAfterHit >= 5) return 0.5;
  if (streakAfterHit >= 3) return 0.25;
  return 0;
}

export function getComboCalloutLabel(
  streakAfterHit: number,
  isFinalQuestion: boolean
): string {
  if (isFinalQuestion && streakAfterHit >= 7) return '2X JACKPOT!';
  if (isFinalQuestion && streakAfterHit >= 3) return '2X COMBO!';
  if (isFinalQuestion) return '2X CHỐT HẠ!';
  if (streakAfterHit >= 7) return 'UNSTOPPABLE!';
  if (streakAfterHit >= 5) return 'ON FIRE!';
  if (streakAfterHit >= 3) return 'COMBO!';
  return '';
}

/**
 * Computes points earned and next combo streak for a Vocab Target Range shot.
 * - Normal questions: BASE_SCORE = 100 (+0% for streak 1-2, +25% for 3-4, +50% for 5-6, +75% for >=7)
 * - Final question (questionIndex === totalQuestions - 1): BASE_SCORE * 2 = 200 with same streak multipliers (up to 350)
 * - Miss / timeout: 0 points and streak resets to 0
 */
export function calculateTargetRangeScore(
  input: ScoreCalculationInput
): ScoreCalculationResult {
  const isFinalQuestion =
    input.totalQuestions > 0 &&
    input.questionIndex === input.totalQuestions - 1;

  if (!input.isCorrect) {
    return {
      pointsEarned: 0,
      basePoints: 0,
      bonusRate: 0,
      nextStreak: 0,
      isFinalQuestion,
      calloutLabel: 'TRƯỢT!',
    };
  }

  const nextStreak = Math.max(1, input.currentStreak + 1);
  const bonusRate = getComboBonusRate(nextStreak);
  const basePoints = isFinalQuestion ? BASE_SCORE * 2 : BASE_SCORE;
  const pointsEarned = Math.round(basePoints * (1 + bonusRate));

  return {
    pointsEarned,
    basePoints,
    bonusRate,
    nextStreak,
    isFinalQuestion,
    calloutLabel: getComboCalloutLabel(nextStreak, isFinalQuestion),
  };
}

function normalizeAnswerKey(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function deduplicateCards(cards: Card[]): Card[] {
  const seenIds = new Set<string>();
  const seenWords = new Set<string>();
  const result: Card[] = [];

  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    const wordKey = normalizeAnswerKey(card.frontText);
    const meaningKey = normalizeAnswerKey(card.backText);
    if (!wordKey || !meaningKey) continue;
    if (seenIds.has(card.id) || seenWords.has(wordKey)) continue;
    seenIds.add(card.id);
    seenWords.add(wordKey);
    result.push(card);
  }

  return result;
}

function selectDistractorsForCard(
  targetCard: Card,
  allCandidates: Card[],
  mode: TargetRangeMode,
  rng: () => number
): Array<{ label: string; subLabel?: string }> {
  const correctValue =
    mode === 'en_to_vi' ? targetCard.backText : targetCard.frontText;
  const correctWordKey = normalizeAnswerKey(targetCard.frontText);
  const usedAnswerKeys = new Set<string>([normalizeAnswerKey(correctValue)]);
  const usedWordKeys = new Set<string>([correctWordKey]);

  const sameDeckSamePos: Card[] = [];
  const sameDeckOtherPos: Card[] = [];
  const samePosOtherDeck: Card[] = [];
  const remainingPool: Card[] = [];

  for (let i = 0; i < allCandidates.length; i += 1) {
    const candidate = allCandidates[i];
    if (candidate.id === targetCard.id) continue;
    if (normalizeAnswerKey(candidate.frontText) === correctWordKey) continue;

    if (
      candidate.deckId === targetCard.deckId &&
      candidate.partOfSpeech &&
      candidate.partOfSpeech === targetCard.partOfSpeech
    ) {
      sameDeckSamePos.push(candidate);
    } else if (candidate.deckId === targetCard.deckId) {
      sameDeckOtherPos.push(candidate);
    } else if (
      candidate.partOfSpeech &&
      candidate.partOfSpeech === targetCard.partOfSpeech
    ) {
      samePosOtherDeck.push(candidate);
    } else {
      remainingPool.push(candidate);
    }
  }

  const orderedBuckets = [
    ...shuffleArray(sameDeckSamePos, rng),
    ...shuffleArray(sameDeckOtherPos, rng),
    ...shuffleArray(samePosOtherDeck, rng),
    ...shuffleArray(remainingPool, rng),
  ];

  const picked: Array<{ label: string; subLabel?: string }> = [];

  for (let i = 0; i < orderedBuckets.length && picked.length < 3; i += 1) {
    const cand = orderedBuckets[i];
    const wordKey = normalizeAnswerKey(cand.frontText);
    const label = mode === 'en_to_vi' ? cand.backText.trim() : cand.frontText.trim();
    const labelKey = normalizeAnswerKey(label);

    if (!labelKey || usedAnswerKeys.has(labelKey) || usedWordKeys.has(wordKey)) {
      continue;
    }

    usedAnswerKeys.add(labelKey);
    usedWordKeys.add(wordKey);
    picked.push({
      label,
      subLabel:
        mode === 'vi_listen_to_en' ? cand.ipa ?? undefined : undefined,
    });
  }

  if (picked.length < 3) {
    const fallbackShuffled = shuffleArray(BUILT_IN_FALLBACK_DISTRACTORS, rng);
    for (let i = 0; i < fallbackShuffled.length && picked.length < 3; i += 1) {
      const fb = fallbackShuffled[i];
      const label = mode === 'en_to_vi' ? fb.vi : fb.en;
      const labelKey = normalizeAnswerKey(label);
      const wordKey = normalizeAnswerKey(fb.en);
      if (usedAnswerKeys.has(labelKey) || usedWordKeys.has(wordKey)) continue;
      usedAnswerKeys.add(labelKey);
      usedWordKeys.add(wordKey);
      picked.push({ label });
    }
  }

  return picked.slice(0, 3);
}

export interface BuildTargetRangeQuestionsInput {
  cards: Card[];
  distractorPool?: Card[];
  mode: TargetRangeMode;
  count?: number;
  masteredCardIds?: string[];
  rng?: () => number;
}

/**
 * Generates shooting range questions from Flashcard data.
 * Caps each round at MAX_QUESTIONS_PER_ROUND (50), prioritizes unmastered cards when sampling,
 * and includes 4 distinct targets per round.
 */
export function buildTargetRangeQuestions(
  input: BuildTargetRangeQuestionsInput
): TargetRangeQuestion[] {
  const rng = input.rng ?? Math.random;
  const uniquePrimaryCards = deduplicateCards(input.cards);
  if (uniquePrimaryCards.length === 0) return [];

  const requestedCount =
    input.count && input.count > 0
      ? Math.min(input.count, MAX_QUESTIONS_PER_ROUND)
      : MAX_QUESTIONS_PER_ROUND;
  const desiredCount = Math.min(requestedCount, uniquePrimaryCards.length);

  let selectedCards: Card[];
  if (input.masteredCardIds && input.masteredCardIds.length > 0) {
    const masteredSet = new Set(input.masteredCardIds);
    const unmastered: Card[] = [];
    const mastered: Card[] = [];
    for (let i = 0; i < uniquePrimaryCards.length; i += 1) {
      const card = uniquePrimaryCards[i];
      if (masteredSet.has(card.id)) {
        mastered.push(card);
      } else {
        unmastered.push(card);
      }
    }
    const prioritizedPool = [
      ...shuffleArray(unmastered, rng),
      ...shuffleArray(mastered, rng),
    ];
    selectedCards = shuffleArray(prioritizedPool.slice(0, desiredCount), rng);
  } else {
    selectedCards = shuffleArray(uniquePrimaryCards, rng).slice(
      0,
      desiredCount
    );
  }
  const candidatePool = deduplicateCards([
    ...uniquePrimaryCards,
    ...(input.distractorPool ?? []),
  ]);

  const totalQuestions = selectedCards.length;

  return selectedCards.map((card, questionIndex) => {
    const isFinalQuestion = questionIndex === totalQuestions - 1;
    const distractors = selectDistractorsForCard(
      card,
      candidatePool,
      input.mode,
      rng
    );

    const correctLabel =
      input.mode === 'en_to_vi'
        ? card.backText.trim()
        : card.frontText.trim();

    const rawOptions = shuffleArray(
      [
        {
          id: `${card.id}-correct`,
          label: correctLabel,
          subLabel:
            input.mode === 'vi_listen_to_en' ? card.ipa ?? undefined : undefined,
          isCorrect: true,
        },
        ...distractors.map((dist, idx) => ({
          id: `${card.id}-dist-${idx}`,
          label: dist.label,
          subLabel: dist.subLabel,
          isCorrect: false,
        })),
      ],
      rng
    );

    const regularKinds = shuffleArray(REGULAR_OBJECT_KINDS, rng);

    const options: TargetRangeOption[] = rawOptions.map((opt, idx) => ({
      id: opt.id,
      keyNumber: (idx + 1) as 1 | 2 | 3 | 4,
      label: opt.label,
      subLabel: opt.subLabel,
      isCorrect: opt.isCorrect,
      objectKind: isFinalQuestion ? 'golden-chest' : regularKinds[idx],
    }));

    const correctOpt = options.find((o) => o.isCorrect) ?? options[0];

    return {
      id: `trg-${questionIndex}-${card.id}`,
      questionIndex,
      totalQuestions,
      isFinalQuestion,
      mode: input.mode,
      card,
      promptText:
        input.mode === 'en_to_vi' ? card.frontText : card.backText,
      promptSubtext:
        input.mode === 'en_to_vi'
          ? card.exampleSentence ?? undefined
          : card.partOfSpeech ?? undefined,
      ipa: card.ipa,
      partOfSpeech: card.partOfSpeech,
      audioWord: card.frontText,
      correctOptionId: correctOpt.id,
      correctAnswerText: correctLabel,
      options,
    };
  });
}

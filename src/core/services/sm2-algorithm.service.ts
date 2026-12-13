import {
  CardLearningStatus,
  SM2Quality,
  StudyRating,
} from '../entities/flashcard.entity';

export interface SM2StateInput {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  totalReviews: number;
  lapseCount: number;
  status: CardLearningStatus;
}

export interface SM2CalculationOutput {
  quality: SM2Quality;
  repetitions: number;
  interval: number;
  easeFactor: number;
  nextReviewAt: Date;
  intervalLabel: string;
}

export interface SM2CalculationResult {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  lastQuality: SM2Quality;
  status: CardLearningStatus;
  nextReviewAt: Date;
  lastReviewedAt: Date;
  totalReviews: number;
  lapseCount: number;
}

const RATING_TO_QUALITY: Record<StudyRating, SM2Quality> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const AGAIN_RELEARN_MS = 45 * 1000; // <1 minute

export function formatSM2Interval(intervalDays: number): string {
  if (intervalDays <= 0) {
    return '<1 phút';
  }
  if (intervalDays < 1) {
    const hours = Math.max(1, Math.round(intervalDays * 24));
    return `${hours} giờ`;
  }
  const roundedDays = Math.round(intervalDays);
  if (roundedDays === 1) {
    return '1 ngày';
  }
  if (roundedDays < 30) {
    return `${roundedDays} ngày`;
  }
  const months = Math.round(roundedDays / 30);
  return `${months} tháng`;
}

/**
 * Pure SuperMemo SM-2 algorithm adapted for EdTech flashcard learning intervals:
 * - Initial card (repetitions = 0):
 *     Again (q < 3) -> <1 phút (interval = 0)
 *     Hard  (q = 3) -> 12 giờ  (interval = 0.5)
 *     Good  (q = 4) -> 1 ngày  (interval = 1)
 *     Easy  (q = 5) -> 4 ngày  (interval = 4)
 * - Subsequent reviews scale using EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)).
 */
export function calculateSM2(
  quality: SM2Quality,
  repetitions: number,
  previousInterval: number,
  previousEaseFactor: number,
  now: Date = new Date()
): SM2CalculationOutput {
  let nextRepetitions = repetitions;
  let nextInterval = previousInterval;

  if (quality < 3) {
    // Forgot -> reset streak & relearn within <1 minute
    nextRepetitions = 0;
    nextInterval = 0;
  } else if (quality === 3) {
    // Hard
    if (repetitions === 0) {
      nextInterval = 0.5; // 12 hours
    } else if (repetitions === 1) {
      nextInterval = Math.max(1, Math.round(Math.max(1, previousInterval) * 1.2));
    } else {
      nextInterval = Math.max(
        1,
        Math.round(previousInterval * previousEaseFactor * 0.8)
      );
    }
    nextRepetitions = repetitions + 1;
  } else if (quality === 4) {
    // Good
    if (repetitions === 0) {
      nextInterval = 1;
    } else if (repetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(
        1,
        Math.round(previousInterval * previousEaseFactor)
      );
    }
    nextRepetitions = repetitions + 1;
  } else {
    // Easy (quality === 5)
    if (repetitions === 0) {
      nextInterval = 4;
    } else if (repetitions === 1) {
      nextInterval = 8;
    } else {
      nextInterval = Math.max(
        4,
        Math.round(previousInterval * previousEaseFactor * 1.3)
      );
    }
    nextRepetitions = repetitions + 1;
  }

  const rawEaseFactor =
    previousEaseFactor +
    (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  const easeFactor = Math.max(
    MIN_EASE_FACTOR,
    Number(rawEaseFactor.toFixed(2))
  );

  const nextReviewAt =
    nextInterval === 0
      ? new Date(now.getTime() + AGAIN_RELEARN_MS)
      : new Date(now.getTime() + Math.round(nextInterval * MS_PER_DAY));

  return {
    quality,
    repetitions: nextRepetitions,
    interval: nextInterval,
    easeFactor,
    nextReviewAt,
    intervalLabel: formatSM2Interval(nextInterval),
  };
}

export class SM2AlgorithmService {
  ratingToQuality(rating: StudyRating): SM2Quality {
    return RATING_TO_QUALITY[rating];
  }

  createInitialState(): SM2StateInput {
    return {
      repetitions: 0,
      easeFactor: DEFAULT_EASE_FACTOR,
      intervalDays: 0,
      totalReviews: 0,
      lapseCount: 0,
      status: 'new',
    };
  }

  calculateNextReview(
    previous: SM2StateInput,
    quality: SM2Quality,
    now: Date = new Date()
  ): SM2CalculationResult {
    const sm2 = calculateSM2(
      quality,
      previous.repetitions,
      previous.intervalDays,
      previous.easeFactor,
      now
    );

    let lapseCount = previous.lapseCount;
    let status: CardLearningStatus;

    if (quality < 3) {
      const hadLearnedBefore = previous.totalReviews > 0 && previous.repetitions > 0;
      if (hadLearnedBefore) {
        lapseCount += 1;
        status = 'relearning';
      } else {
        status = 'learning';
      }
    } else if (sm2.repetitions >= 3 && sm2.interval >= 21) {
      status = 'mastered';
    } else if (sm2.repetitions >= 2) {
      status = 'review';
    } else {
      status = 'learning';
    }

    return {
      repetitions: sm2.repetitions,
      easeFactor: sm2.easeFactor,
      intervalDays: sm2.interval,
      lastQuality: quality,
      status,
      nextReviewAt: sm2.nextReviewAt,
      lastReviewedAt: now,
      totalReviews: previous.totalReviews + 1,
      lapseCount,
    };
  }
}

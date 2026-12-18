import {
  Card as FsrsCard,
  createEmptyCard,
  fsrs,
  Grade,
  Rating,
  State,
} from 'ts-fsrs';
import {
  CardLearningStatus,
  StudyRating,
} from '@/core/entities/flashcard.entity';

export type SchedulerMode = 'sm2' | 'fsrs';

export interface SrsPreferences {
  schedulerMode: SchedulerMode;
  /** Target recall probability in [0.80, 0.96], default 0.90 (90%) */
  requestRetention: number;
}

export const DEFAULT_SRS_PREFERENCES: SrsPreferences = {
  schedulerMode: 'sm2',
  requestRetention: 0.9,
};

export const SRS_PREFS_STORAGE_KEY = 'linguacore_srs_preferences_v1';
export const SRS_PREFS_EVENT = 'linguacore:srs-prefs-updated';
export const LOCAL_FSRS_SHADOW_KEY = 'linguacore_local_fsrs_shadow_v1';

export interface FsrsMemoryInput {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  totalReviews: number;
  lapseCount: number;
  status: CardLearningStatus;
  nextReviewAt?: Date | string | null;
  lastReviewedAt?: Date | string | null;
  // Optional persisted FSRS fields (from DB migration 0007 or local shadow)
  fsrsStability?: number | null;
  fsrsDifficulty?: number | null;
  fsrsElapsedDays?: number | null;
  fsrsScheduledDays?: number | null;
  fsrsLapses?: number | null;
  fsrsState?: number | null;
  fsrsLastReview?: Date | string | null;
}

export interface FsrsScheduleOutcome {
  rating: StudyRating;
  nextReviewAt: Date;
  intervalDays: number;
  intervalLabel: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  lapses: number;
  state: number;
  reps: number;
  retrievabilityNow: number;
  status: CardLearningStatus;
}

export interface LocalFsrsShadowRecord {
  cardId: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  lapses: number;
  state: number;
  reps: number;
  lastReviewIso: string;
  nextReviewIso: string;
  updatedAtIso: string;
}

export interface ForgettingCurvePoint {
  dayOffset: number;
  label: string;
  retentionPercent: number;
}

export interface ForgettingCurveReport {
  trackedCardsCount: number;
  points: ForgettingCurvePoint[];
  cardsDroppingBelow80In3Days: number;
  averageStabilityDays: number;
  requestRetentionPercent: number;
}

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function clampRequestRetention(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SRS_PREFERENCES.requestRetention;
  return Math.max(0.8, Math.min(0.96, Number(value.toFixed(2))));
}

export function loadSrsPreferences(): SrsPreferences {
  if (typeof window === 'undefined') return DEFAULT_SRS_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(SRS_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_SRS_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<SrsPreferences>;
    return {
      schedulerMode: parsed.schedulerMode === 'fsrs' ? 'fsrs' : 'sm2',
      requestRetention: clampRequestRetention(
        typeof parsed.requestRetention === 'number'
          ? parsed.requestRetention
          : DEFAULT_SRS_PREFERENCES.requestRetention
      ),
    };
  } catch {
    return DEFAULT_SRS_PREFERENCES;
  }
}

export function saveSrsPreferences(prefs: SrsPreferences): SrsPreferences {
  const safe: SrsPreferences = {
    schedulerMode: prefs.schedulerMode === 'fsrs' ? 'fsrs' : 'sm2',
    requestRetention: clampRequestRetention(prefs.requestRetention),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SRS_PREFS_STORAGE_KEY, JSON.stringify(safe));
      window.dispatchEvent(new CustomEvent(SRS_PREFS_EVENT, { detail: safe }));
    } catch {
      // Ignore storage quota errors
    }
  }
  return safe;
}

export function loadLocalFsrsShadowMap(): Record<string, LocalFsrsShadowRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_FSRS_SHADOW_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LocalFsrsShadowRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalFsrsShadowRecord(record: LocalFsrsShadowRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadLocalFsrsShadowMap();
    existing[record.cardId] = record;
    window.localStorage.setItem(LOCAL_FSRS_SHADOW_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
}

function toSafeDate(value?: Date | string | null): Date | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function formatFsrsDeltaLabel(due: Date, now: Date): string {
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  if (diffMs < MS_PER_MINUTE) {
    return '<1 phút';
  }
  if (diffMs < MS_PER_HOUR) {
    const mins = Math.max(1, Math.round(diffMs / MS_PER_MINUTE));
    return `${mins} phút`;
  }
  if (diffMs < MS_PER_DAY) {
    const hours = Math.max(1, Math.round(diffMs / MS_PER_HOUR));
    return `${hours} giờ`;
  }
  const days = Math.max(1, Math.round(diffMs / MS_PER_DAY));
  if (days === 1) return '1 ngày';
  if (days < 30) return `${days} ngày`;
  if (days < 365) {
    const months = Math.max(1, Math.round(days / 30));
    return `${months} tháng`;
  }
  const years = Number((days / 365).toFixed(1));
  return `${years} năm`;
}

function mapFsrsStateToLearningStatus(
  state: State,
  scheduledDays: number,
  reps: number
): CardLearningStatus {
  if (state === State.New) return 'new';
  if (state === State.Relearning) return 'relearning';
  if (state === State.Learning) return 'learning';
  if (scheduledDays >= 21 && reps >= 3) return 'mastered';
  return 'review';
}

const STUDY_RATING_TO_FSRS_GRADE: Record<StudyRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/**
 * Smoothly converts either an existing FSRS card OR a legacy SM-2 progress row
 * into a valid `ts-fsrs` Card so learners preserve their entire prior memory history.
 */
export function buildFsrsCardFromProgress(
  input: FsrsMemoryInput | null | undefined,
  now: Date = new Date()
): FsrsCard {
  if (!input) {
    return createEmptyCard(now);
  }

  // Case 1: Already has native FSRS stability/difficulty persisted
  if (
    typeof input.fsrsStability === 'number' &&
    input.fsrsStability > 0 &&
    typeof input.fsrsDifficulty === 'number' &&
    input.fsrsDifficulty > 0
  ) {
    const lastReview = toSafeDate(input.fsrsLastReview ?? input.lastReviewedAt);
    const due = toSafeDate(input.nextReviewAt) ?? now;
    const rawState = input.fsrsState ?? State.Review;
    const state: State =
      rawState === 0 || rawState === 1 || rawState === 2 || rawState === 3
        ? (rawState as State)
        : State.Review;

    return {
      due,
      stability: input.fsrsStability,
      difficulty: Math.max(1, Math.min(10, input.fsrsDifficulty)),
      scheduled_days: Math.max(0, input.fsrsScheduledDays ?? Math.round(input.intervalDays)),
      reps: Math.max(0, input.repetitions),
      lapses: Math.max(0, input.fsrsLapses ?? input.lapseCount),
      learning_steps: 0,
      state,
      last_review: lastReview,
    };
  }

  // Case 2: Brand-new card
  if (input.totalReviews <= 0 && input.repetitions <= 0 && input.intervalDays <= 0) {
    return createEmptyCard(now);
  }

  // Case 3: Smooth SM-2 -> FSRS migration mapping
  // Map SM-2 interval_days -> estimated stability (days until 90% recall)
  // Map SM-2 ease_factor [1.3..3.0] -> FSRS difficulty [9.5..2.0]
  const ef = Math.max(1.3, Math.min(3.2, input.easeFactor || 2.5));
  const estimatedStability = Math.max(
    0.6,
    input.intervalDays > 0
      ? Number((input.intervalDays * 0.95).toFixed(2))
      : input.repetitions > 0
        ? 1.8
        : 0.6
  );
  const estimatedDifficulty = Number(
    Math.max(1.5, Math.min(9.5, 10 - (ef - 1.3) * 3.8)).toFixed(2)
  );
  const lastReview =
    toSafeDate(input.lastReviewedAt) ??
    new Date(now.getTime() - Math.max(1, input.intervalDays) * MS_PER_DAY);
  const due = toSafeDate(input.nextReviewAt) ?? now;
  const state: State =
    input.status === 'relearning'
      ? State.Relearning
      : input.repetitions >= 2 || input.intervalDays >= 1
        ? State.Review
        : State.Learning;

  return {
    due,
    stability: estimatedStability,
    difficulty: estimatedDifficulty,
    scheduled_days: Math.max(0, Math.round(input.intervalDays)),
    reps: Math.max(1, input.repetitions),
    lapses: Math.max(0, input.lapseCount),
    learning_steps: 0,
    state,
    last_review: lastReview,
  };
}

function createScheduler(requestRetention: number) {
  return fsrs({
    request_retention: clampRequestRetention(requestRetention),
    enable_fuzz: false,
    enable_short_term: true,
  });
}

function toOutcome(
  rating: StudyRating,
  card: FsrsCard,
  previousLastReview: Date | undefined,
  now: Date,
  scheduler: ReturnType<typeof createScheduler>
): FsrsScheduleOutcome {
  const diffDays = Math.max(
    0,
    Number(((card.due.getTime() - now.getTime()) / MS_PER_DAY).toFixed(4))
  );
  const elapsedDays = previousLastReview
    ? Math.max(0, Math.round((now.getTime() - previousLastReview.getTime()) / MS_PER_DAY))
    : 0;
  const scheduledDays = Math.max(0, Math.round(card.scheduled_days || diffDays));
  const retrievabilityRaw = scheduler.retrievability(card, now);
  const retrievabilityNow =
    typeof retrievabilityRaw === 'number' && Number.isFinite(retrievabilityRaw)
      ? Math.max(0, Math.min(1, retrievabilityRaw))
      : 1;

  return {
    rating,
    nextReviewAt: card.due,
    intervalDays: diffDays < 1 ? Number(diffDays.toFixed(3)) : Math.round(diffDays),
    intervalLabel: formatFsrsDeltaLabel(card.due, now),
    stability: Number((card.stability || 0).toFixed(4)),
    difficulty: Number((card.difficulty || 5).toFixed(4)),
    elapsedDays,
    scheduledDays,
    lapses: card.lapses,
    state: card.state,
    reps: card.reps,
    retrievabilityNow,
    status: mapFsrsStateToLearningStatus(card.state, scheduledDays, card.reps),
  };
}

/**
 * Previews all 4 ratings (Again / Hard / Good / Easy) using ts-fsrs for display under rating buttons.
 */
export function previewFsrsRatings(
  input: FsrsMemoryInput | null | undefined,
  requestRetention = 0.9,
  now: Date = new Date()
): Record<StudyRating, FsrsScheduleOutcome> {
  const scheduler = createScheduler(requestRetention);
  const baseCard = buildFsrsCardFromProgress(input, now);
  const preview = scheduler.repeat(baseCard, now);

  return {
    again: toOutcome(
      'again',
      preview[Rating.Again].card,
      baseCard.last_review,
      now,
      scheduler
    ),
    hard: toOutcome(
      'hard',
      preview[Rating.Hard].card,
      baseCard.last_review,
      now,
      scheduler
    ),
    good: toOutcome(
      'good',
      preview[Rating.Good].card,
      baseCard.last_review,
      now,
      scheduler
    ),
    easy: toOutcome(
      'easy',
      preview[Rating.Easy].card,
      baseCard.last_review,
      now,
      scheduler
    ),
  };
}

export function scheduleFsrsReview(
  input: FsrsMemoryInput | null | undefined,
  rating: StudyRating,
  requestRetention = 0.9,
  now: Date = new Date()
): FsrsScheduleOutcome {
  const scheduler = createScheduler(requestRetention);
  const baseCard = buildFsrsCardFromProgress(input, now);
  const grade = STUDY_RATING_TO_FSRS_GRADE[rating];
  const next = scheduler.next(baseCard, now, grade);
  return toOutcome(rating, next.card, baseCard.last_review, now, scheduler);
}

/**
 * Computes predicted recall probability R(t) in [0, 1] at a future date.
 */
export function predictCardRetrievability(
  input: FsrsMemoryInput,
  targetDate: Date,
  requestRetention = 0.9
): number {
  const card = buildFsrsCardFromProgress(input, targetDate);
  if (card.state === State.New || card.stability <= 0) {
    return 0;
  }

  const scheduler = createScheduler(requestRetention);
  const raw = scheduler.retrievability(card, targetDate);
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.min(1, raw));
  }

  const last = card.last_review ?? targetDate;
  const elapsed = Math.max(0, (targetDate.getTime() - last.getTime()) / MS_PER_DAY);
  return Math.max(0, Math.min(1, Math.pow(1 + (19 / 81) * (elapsed / card.stability), -0.5)));
}

/**
 * Generates the aggregate Forgetting Curve (1 / 3 / 7 / 14 / 30 days)
 * and 3-day Memory Collapse Warning across all studied cards.
 */
export function computeForgettingCurveReport(
  cards: readonly FsrsMemoryInput[],
  requestRetention = 0.9,
  now: Date = new Date()
): ForgettingCurveReport {
  const studied = cards.filter(
    (c) =>
      c.totalReviews > 0 ||
      c.repetitions > 0 ||
      c.intervalDays > 0 ||
      (typeof c.fsrsStability === 'number' && c.fsrsStability > 0)
  );

  const horizons: Array<{ dayOffset: number; label: string }> = [
    { dayOffset: 0, label: 'Hôm nay' },
    { dayOffset: 1, label: '+1 ngày' },
    { dayOffset: 3, label: '+3 ngày' },
    { dayOffset: 7, label: '+7 ngày' },
    { dayOffset: 14, label: '+14 ngày' },
    { dayOffset: 30, label: '+30 ngày' },
  ];

  if (studied.length === 0) {
    // Baseline theoretical forgetting curve for a freshly reviewed card (S = 2.4 days)
    const demoCard: FsrsMemoryInput = {
      repetitions: 1,
      easeFactor: 2.5,
      intervalDays: 2.4,
      totalReviews: 1,
      lapseCount: 0,
      status: 'learning',
      lastReviewedAt: now,
      nextReviewAt: new Date(now.getTime() + 2.4 * MS_PER_DAY),
      fsrsStability: 2.4,
      fsrsDifficulty: 5.0,
      fsrsState: State.Review,
      fsrsLastReview: now,
    };
    return {
      trackedCardsCount: 0,
      points: horizons.map((h) => ({
        dayOffset: h.dayOffset,
        label: h.label,
        retentionPercent: Math.round(
          predictCardRetrievability(
            demoCard,
            new Date(now.getTime() + h.dayOffset * MS_PER_DAY),
            requestRetention
          ) * 100
        ),
      })),
      cardsDroppingBelow80In3Days: 0,
      averageStabilityDays: 0,
      requestRetentionPercent: Math.round(clampRequestRetention(requestRetention) * 100),
    };
  }

  let totalStability = 0;
  const fsrsCards = studied.map((item) => {
    const card = buildFsrsCardFromProgress(item, now);
    totalStability += Math.max(0.1, card.stability);
    return item;
  });

  const points: ForgettingCurvePoint[] = horizons.map((h) => {
    const target = new Date(now.getTime() + h.dayOffset * MS_PER_DAY);
    let sumR = 0;
    for (let i = 0; i < fsrsCards.length; i += 1) {
      sumR += predictCardRetrievability(fsrsCards[i], target, requestRetention);
    }
    return {
      dayOffset: h.dayOffset,
      label: h.label,
      retentionPercent: Math.round((sumR / fsrsCards.length) * 100),
    };
  });

  const day3Target = new Date(now.getTime() + 3 * MS_PER_DAY);
  let droppingBelow80 = 0;
  for (let i = 0; i < fsrsCards.length; i += 1) {
    const r3 = predictCardRetrievability(fsrsCards[i], day3Target, requestRetention);
    if (r3 < 0.8) {
      droppingBelow80 += 1;
    }
  }

  return {
    trackedCardsCount: fsrsCards.length,
    points,
    cardsDroppingBelow80In3Days: droppingBelow80,
    averageStabilityDays: Number((totalStability / fsrsCards.length).toFixed(1)),
    requestRetentionPercent: Math.round(clampRequestRetention(requestRetention) * 100),
  };
}

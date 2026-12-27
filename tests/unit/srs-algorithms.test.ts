import { describe, expect, it } from 'vitest';
import {
  calculateSM2,
  formatSM2Interval,
  SM2AlgorithmService,
} from '@/core/services/sm2-algorithm.service';
import {
  clampRequestRetention,
  FsrsMemoryInput,
  previewFsrsRatings,
  scheduleFsrsReview,
} from '@/domain/srs/fsrs-engine';

describe('SM-2 Spaced Repetition Algorithm', () => {
  const fixedNow = new Date('2026-12-24T09:00:00.000Z');
  const service = new SM2AlgorithmService();

  it('grows interval progressively on Good (q=4) and Easy (q=5) without NaN or negative dates', () => {
    const firstGood = calculateSM2(4, 0, 0, 2.5, fixedNow);
    expect(firstGood.repetitions).toBe(1);
    expect(firstGood.interval).toBe(1);
    expect(firstGood.intervalLabel).toBe('1 ngày');
    expect(firstGood.nextReviewAt.getTime()).toBeGreaterThan(fixedNow.getTime());

    const secondGood = calculateSM2(
      4,
      firstGood.repetitions,
      firstGood.interval,
      firstGood.easeFactor,
      fixedNow
    );
    expect(secondGood.repetitions).toBe(2);
    expect(secondGood.interval).toBe(6);

    const thirdGood = calculateSM2(
      4,
      secondGood.repetitions,
      secondGood.interval,
      secondGood.easeFactor,
      fixedNow
    );
    expect(thirdGood.repetitions).toBe(3);
    expect(thirdGood.interval).toBeGreaterThan(secondGood.interval);
    expect(Number.isFinite(thirdGood.easeFactor)).toBe(true);
    expect(Number.isNaN(thirdGood.nextReviewAt.getTime())).toBe(false);

    const firstEasy = calculateSM2(5, 0, 0, 2.5, fixedNow);
    expect(firstEasy.interval).toBeGreaterThan(firstGood.interval);
    expect(firstEasy.easeFactor).toBeGreaterThanOrEqual(2.5);
  });

  it('resets repetitions and interval on Again (q=1) and clamps easeFactor >= 1.3', () => {
    const forgot = calculateSM2(1, 5, 30, 1.35, fixedNow);
    expect(forgot.repetitions).toBe(0);
    expect(forgot.interval).toBe(0);
    expect(forgot.intervalLabel).toBe('<1 phút');
    expect(forgot.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(forgot.nextReviewAt.getTime()).toBeGreaterThan(fixedNow.getTime());

    const afterLapse = service.calculateNextReview(
      {
        repetitions: 4,
        easeFactor: 2.3,
        intervalDays: 18,
        totalReviews: 4,
        lapseCount: 0,
        status: 'review',
      },
      1,
      fixedNow
    );
    expect(afterLapse.repetitions).toBe(0);
    expect(afterLapse.intervalDays).toBe(0);
    expect(afterLapse.lapseCount).toBe(1);
    expect(afterLapse.status).toBe('relearning');
  });

  it('promotes card to mastered once repetitions >= 3 and interval >= 21 days', () => {
    const state = service.calculateNextReview(
      {
        repetitions: 2,
        easeFactor: 2.5,
        intervalDays: 10,
        totalReviews: 2,
        lapseCount: 0,
        status: 'review',
      },
      4,
      fixedNow
    );
    expect(state.repetitions).toBe(3);
    expect(state.intervalDays).toBeGreaterThanOrEqual(21);
    expect(state.status).toBe('mastered');
    expect(formatSM2Interval(0)).toBe('<1 phút');
    expect(formatSM2Interval(0.5)).toBe('12 giờ');
  });
});

describe('FSRS Spaced Repetition Engine', () => {
  const fixedNow = new Date('2026-12-24T09:00:00.000Z');

  it('clamps request retention safely within [0.80, 0.96]', () => {
    expect(clampRequestRetention(0.5)).toBe(0.8);
    expect(clampRequestRetention(0.99)).toBe(0.96);
    expect(clampRequestRetention(Number.NaN)).toBe(0.9);
    expect(clampRequestRetention(0.9)).toBe(0.9);
  });

  it('produces valid non-negative schedules for all 4 ratings on a new card', () => {
    const preview = previewFsrsRatings(null, 0.9, fixedNow);

    for (const rating of ['again', 'hard', 'good', 'easy'] as const) {
      const outcome = preview[rating];
      expect(Number.isFinite(outcome.intervalDays)).toBe(true);
      expect(outcome.intervalDays).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(outcome.stability)).toBe(true);
      expect(outcome.stability).toBeGreaterThan(0);
      expect(Number.isFinite(outcome.difficulty)).toBe(true);
      expect(outcome.nextReviewAt.getTime()).toBeGreaterThanOrEqual(
        fixedNow.getTime()
      );
      expect(outcome.intervalLabel.length).toBeGreaterThan(0);
    }

    expect(preview.easy.nextReviewAt.getTime()).toBeGreaterThanOrEqual(
      preview.good.nextReviewAt.getTime()
    );
    expect(preview.good.nextReviewAt.getTime()).toBeGreaterThanOrEqual(
      preview.again.nextReviewAt.getTime()
    );
  });

  it('migrates legacy SM-2 state smoothly and handles Again vs Good', () => {
    const legacyCard: FsrsMemoryInput = {
      repetitions: 3,
      easeFactor: 2.5,
      intervalDays: 12,
      totalReviews: 3,
      lapseCount: 0,
      status: 'review',
      lastReviewedAt: new Date('2026-12-12T09:00:00.000Z'),
      nextReviewAt: fixedNow,
    };

    const goodOutcome = scheduleFsrsReview(legacyCard, 'good', 0.9, fixedNow);
    const againOutcome = scheduleFsrsReview(legacyCard, 'again', 0.9, fixedNow);

    expect(goodOutcome.intervalDays).toBeGreaterThan(againOutcome.intervalDays);
    expect(againOutcome.lapses).toBeGreaterThanOrEqual(1);
    expect(Number.isNaN(goodOutcome.nextReviewAt.getTime())).toBe(false);
    expect(Number.isNaN(againOutcome.nextReviewAt.getTime())).toBe(false);
  });
});

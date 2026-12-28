import { describe, it, expect } from 'vitest';
import {
  CAT_GARDEN_ITEMS,
  CAT_GARDEN_STAGES,
  computeLearningRewards,
  createDefaultCatGardenState,
  purchaseGardenItem,
  resolveCatGardenStage,
  sanitizeCatGardenState,
  toggleEquipGardenItem,
} from '@/domain/gamification/cat-garden-state';
import {
  computePartyRoundScore,
  generatePartyRoomCode,
  isValidPartyRoomCode,
  normalizePartyRoomCode,
  sanitizePartyPlayerName,
  validatePartyBroadcastPayload,
} from '@/lib/realtime/party-quiz-channel';
import {
  ACCENT_ATLAS_QUIZ,
  ACCENT_REGIONS,
} from '@/shared/constants/accent-atlas-data';
import { isProtectedRoute } from '@/infrastructure/supabase/middleware';

describe('Gói U — Cat Garden economy & evolution (cat-garden-state.ts)', () => {
  it('evolves across all 6 CEFR stages A1 -> C2 at the exact card thresholds', () => {
    expect(CAT_GARDEN_STAGES.map((s) => s.cefr)).toEqual([
      'A1',
      'A2',
      'B1',
      'B2',
      'C1',
      'C2',
    ]);
    expect(resolveCatGardenStage(0).stage.cefr).toBe('A1');
    expect(resolveCatGardenStage(29).stage.cefr).toBe('A1');
    expect(resolveCatGardenStage(30).stage.cefr).toBe('A2');
    expect(resolveCatGardenStage(100).stage.cefr).toBe('B1');
    expect(resolveCatGardenStage(250).stage.cefr).toBe('B2');
    expect(resolveCatGardenStage(500).stage.cefr).toBe('C1');
    expect(resolveCatGardenStage(1000).stage.cefr).toBe('C2');
    expect(resolveCatGardenStage(1250).progressPercent).toBe(100);
  });

  it('includes >= 18 room decoration items across all 4 slots', () => {
    expect(CAT_GARDEN_ITEMS.length).toBeGreaterThanOrEqual(18);
    const slots = ['window', 'furniture', 'plant-lamp', 'cat-accessory'] as const;
    for (const slot of slots) {
      const count = CAT_GARDEN_ITEMS.filter((i) => i.slot === slot).length;
      expect(count).toBeGreaterThanOrEqual(4);
    }
  });

  it('computes rewards, validates purchases, prevents overspending, and toggles equip', () => {
    const rewards = computeLearningRewards(
      {
        totalMasteredCards: 50,
        currentStreak: 4,
        studyDaysCount: 6,
        totalCardsReviewed: 120,
        timeboxCompleted: 2,
        quizBestScoreSum: 36,
      },
      1
    );
    expect(rewards.totalEarnedFish).toBeGreaterThan(200);
    expect(rewards.seedsEarned).toBeGreaterThan(10);

    const initial = createDefaultCatGardenState();
    const buyGlasses = purchaseGardenItem(
      initial,
      'acc-round-glasses',
      rewards.totalEarnedFish
    );
    expect(buyGlasses.ok).toBe(true);
    if (!buyGlasses.ok) return;
    expect(buyGlasses.nextState.unlockedIds).toContain('acc-round-glasses');
    expect(buyGlasses.nextState.equipped['cat-accessory']).toBe(
      'acc-round-glasses'
    );
    expect(buyGlasses.nextState.spentFish).toBe(30);

    // Toggle off and back on
    const unequipped = toggleEquipGardenItem(
      buyGlasses.nextState,
      'acc-round-glasses'
    );
    expect(unequipped.equipped['cat-accessory']).toBeNull();

    // Insufficient fish should fail cleanly
    const tooExpensive = purchaseGardenItem(initial, 'acc-grad-cap', 50);
    expect(tooExpensive.ok).toBe(false);
  });

  it('sanitizes malformed saved state safely', () => {
    const clean = sanitizeCatGardenState({
      unlockedIds: ['invalid-id', 'acc-round-glasses', 123],
      equipped: {
        window: 'acc-round-glasses', // wrong slot -> ignored
        'cat-accessory': 'acc-round-glasses',
      },
      spentFish: -10,
      claimedCheckinDates: ['2026-12-27', 'bad-date'],
    });
    expect(clean.unlockedIds).toContain('acc-round-glasses');
    expect(clean.unlockedIds).not.toContain('invalid-id');
    expect(clean.equipped.window).toBe('win-sunny-sky');
    expect(clean.equipped['cat-accessory']).toBe('acc-round-glasses');
    expect(clean.spentFish).toBe(0);
    expect(clean.claimedCheckinDates).toEqual(['2026-12-27']);
  });
});

describe('Gói U — Party Quiz Realtime payload validator & scoring (party-quiz-channel.ts)', () => {
  it('generates and normalizes readable 4-char codes excluding 0, O, 1, I', () => {
    for (let i = 0; i < 25; i += 1) {
      const code = generatePartyRoomCode(4);
      expect(code).toHaveLength(4);
      expect(isValidPartyRoomCode(code)).toBe(true);
      expect(/[0O1I]/.test(code)).toBe(false);
    }
    expect(normalizePartyRoomCode('a0b1c2d')).toBe('ABCD'.slice(0, 2) === 'AB' ? 'ABC2' : 'ABC2');
    expect(normalizePartyRoomCode('k0i-o7m4')).toBe('K7M4');
  });

  it('sanitizes display names (caps length <= 24, strips angle brackets)', () => {
    expect(sanitizePartyPlayerName('<script>alert(1)</script>')).toBe(
      'scriptalert(1)/script'
    );
    expect(sanitizePartyPlayerName('   ')).toBe('Người chơi');
    expect(sanitizePartyPlayerName('A'.repeat(40))).toHaveLength(24);
  });

  it('validates valid broadcast payloads and rejects tampered/malformed payloads', () => {
    const validQuestion = validatePartyBroadcastPayload({
      type: 'QUESTION',
      roundIndex: 0,
      totalRounds: 8,
      prompt: 'Choose the right form',
      options: ['A', 'B', 'C', 'D'],
      secondsPerQuestion: 15,
      startedAt: Date.now(),
    });
    expect(validQuestion?.type).toBe('QUESTION');

    // Reject wrong options count
    expect(
      validatePartyBroadcastPayload({
        type: 'QUESTION',
        roundIndex: 0,
        totalRounds: 8,
        prompt: 'Bad',
        options: ['A', 'B'],
        secondsPerQuestion: 15,
        startedAt: Date.now(),
      })
    ).toBeNull();

    // Reject out-of-range optionIndex and non-finite elapsedMs
    expect(
      validatePartyBroadcastPayload({
        type: 'ANSWER',
        playerId: 'u1',
        playerName: 'Minh',
        roundIndex: 0,
        optionIndex: 5,
        elapsedMs: 1200,
      })
    ).toBeNull();

    expect(
      validatePartyBroadcastPayload({
        type: 'ANSWER',
        playerId: 'u1',
        playerName: 'Minh',
        roundIndex: 0,
        optionIndex: 1,
        elapsedMs: Number.NaN,
      })
    ).toBeNull();

    // Reject unknown event type
    expect(validatePartyBroadcastPayload({ type: 'HACK' })).toBeNull();
  });

  it('computes speed + streak score accurately and awards 0 for wrong answers', () => {
    const fast = computePartyRoundScore({
      isCorrect: true,
      elapsedMs: 1500,
      timeLimitMs: 15000,
      previousStreak: 2,
    });
    const slow = computePartyRoundScore({
      isCorrect: true,
      elapsedMs: 13500,
      timeLimitMs: 15000,
      previousStreak: 0,
    });
    const wrong = computePartyRoundScore({
      isCorrect: false,
      elapsedMs: 1000,
      timeLimitMs: 15000,
      previousStreak: 5,
    });

    expect(fast.points).toBeGreaterThan(slow.points);
    expect(fast.nextStreak).toBe(3);
    expect(wrong.points).toBe(0);
    expect(wrong.nextStreak).toBe(0);
  });
});

describe('Gói U — Accent Atlas data & Middleware protection', () => {
  it('covers 6 major English regions with 6-8 slang cards each and 10 valid quiz items', () => {
    expect(ACCENT_REGIONS.map((r) => r.code)).toEqual([
      'gb',
      'us',
      'au',
      'ie',
      'in',
      'ca',
    ]);
    const validCodes = new Set(ACCENT_REGIONS.map((r) => r.code));
    for (const r of ACCENT_REGIONS) {
      expect(r.slangCards.length).toBeGreaterThanOrEqual(6);
      expect(r.phoneticHighlightsVi.length).toBeGreaterThanOrEqual(3);
    }
    expect(ACCENT_ATLAS_QUIZ.length).toBe(10);
    for (const q of ACCENT_ATLAS_QUIZ) {
      expect(validCodes.has(q.correctCode)).toBe(true);
    }
  });

  it('protects all 3 Gói U routes in middleware', () => {
    expect(isProtectedRoute('/accent-atlas')).toBe(true);
    expect(isProtectedRoute('/cat-garden')).toBe(true);
    expect(isProtectedRoute('/party-quiz')).toBe(true);
  });
});

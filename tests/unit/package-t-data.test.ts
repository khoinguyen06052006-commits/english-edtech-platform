import { describe, it, expect } from 'vitest';
import {
  MEANING_SHIFT_VERBS,
  VIETNAMESE_VERB_TRAPS,
  VERB_PATTERN_REFERENCE_GROUPS,
  CAUSATIVE_PAIRS,
  CAUSATIVE_SPECIAL_RULES,
  VERB_PATTERNS_QUIZ,
} from '@/shared/constants/verb-patterns-data';
import {
  BACKSHIFT_SCENARIOS,
  REPORTING_PATTERN_META,
  REPORTING_VERBS_UPGRADE,
  UPGRADE_SAID_DEMOS,
  REPORTED_SPEECH_QUIZ,
  type ReportingVerbPatternId,
} from '@/shared/constants/reported-speech-data';
import {
  CONDITIONAL_UNIVERSES,
  NEEDNT_VS_DIDNT_NEED,
  WISH_AND_SUBJUNCTIVE_CARDS,
  WHAT_IF_QUIZ,
} from '@/shared/constants/what-if-data';

describe('Gói T — Verb Patterns (/verb-patterns) data integrity', () => {
  it('covers all 8 essential meaning-shift verbs with both to-V and V-ing sides', () => {
    const expectedVerbs = [
      'remember',
      'forget',
      'stop',
      'try',
      'regret',
      'go on',
      'mean',
      'need',
    ];
    const actualVerbs = MEANING_SHIFT_VERBS.map((item) => item.verb);
    expect(actualVerbs).toEqual(expectedVerbs);

    for (const pair of MEANING_SHIFT_VERBS) {
      expect(pair.toV.sentenceEn.length).toBeGreaterThan(10);
      expect(pair.vIng.sentenceEn.length).toBeGreaterThan(10);
      expect(pair.toV.sentenceEn).not.toBe(pair.vIng.sentenceEn);
      expect(pair.toV.meaningVi.length).toBeGreaterThan(5);
      expect(pair.vIng.meaningVi.length).toBeGreaterThan(5);
    }
  });

  it('provides Vietnamese verb traps, reference groups, causative pairs and special rules', () => {
    expect(VIETNAMESE_VERB_TRAPS.length).toBeGreaterThanOrEqual(6);
    expect(VERB_PATTERN_REFERENCE_GROUPS.length).toBe(4);
    expect(CAUSATIVE_PAIRS.length).toBeGreaterThanOrEqual(3);
    expect(CAUSATIVE_SPECIAL_RULES.length).toBeGreaterThanOrEqual(3);
  });

  it('has 12 valid quiz questions with unique option IDs and valid correctId', () => {
    expect(VERB_PATTERNS_QUIZ.length).toBe(12);
    const ids = new Set<string>();
    for (const q of VERB_PATTERNS_QUIZ) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      const optionIds = q.options.map((o) => o.id);
      expect(new Set(optionIds).size).toBe(optionIds.length);
      expect(optionIds).toContain(q.correctId);
      expect(q.explanationVi.length).toBeGreaterThan(10);
    }
  });
});

describe('Gói T — Reported Speech (/reported-studio) data integrity', () => {
  it('includes >= 18 backshift scenarios with per-token direct → reported mapping', () => {
    expect(BACKSHIFT_SCENARIOS.length).toBeGreaterThanOrEqual(18);
    for (const scenario of BACKSHIFT_SCENARIOS) {
      expect(scenario.tokens.length).toBeGreaterThanOrEqual(2);
      expect(scenario.directFullEn.length).toBeGreaterThan(8);
      expect(scenario.reportedFullEn.length).toBeGreaterThan(8);
      for (const token of scenario.tokens) {
        expect(token.directToken.trim().length).toBeGreaterThan(0);
        expect(token.reportedToken.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('includes >= 20 reporting verbs spanning all 6 grammatical patterns', () => {
    expect(REPORTING_VERBS_UPGRADE.length).toBeGreaterThanOrEqual(20);
    const requiredPatterns = Object.keys(
      REPORTING_PATTERN_META
    ) as ReportingVerbPatternId[];
    expect(requiredPatterns.length).toBe(6);

    for (const patternId of requiredPatterns) {
      const count = REPORTING_VERBS_UPGRADE.filter(
        (v) => v.patternId === patternId
      ).length;
      expect(count).toBeGreaterThanOrEqual(3);
    }
    expect(UPGRADE_SAID_DEMOS.length).toBeGreaterThanOrEqual(3);
  });

  it('has 12 valid reported-speech quiz items', () => {
    expect(REPORTED_SPEECH_QUIZ.length).toBe(12);
    for (const q of REPORTED_SPEECH_QUIZ) {
      const optionIds = q.options.map((o) => o.id);
      expect(new Set(optionIds).size).toBe(optionIds.length);
      expect(optionIds).toContain(q.correctId);
    }
  });
});

describe('Gói T — What-If Lab (/what-if-lab) data integrity', () => {
  it('covers Conditionals 0, 1, 2, 3 and 2 Mixed Conditionals with C1-C2 inversions', () => {
    expect(CONDITIONAL_UNIVERSES.length).toBe(6);

    const zero = CONDITIONAL_UNIVERSES.find((c) => c.id === 'cond-0');
    expect(zero?.invertedFormula).toBeNull();

    const invertible = CONDITIONAL_UNIVERSES.filter((c) => c.id !== 'cond-0');
    expect(invertible.length).toBe(5);
    for (const item of invertible) {
      expect(item.invertedFormula).toBeTruthy();
      expect(item.invertedSentenceEn).toBeTruthy();
      expect(['Should', 'Were', 'Had']).toContain(item.invertedLeadWord);
    }
  });

  it("distinguishes needn't have done vs didn't need to do and includes wish/subjunctive cards", () => {
    expect(NEEDNT_VS_DIDNT_NEED.length).toBe(2);
    const neednt = NEEDNT_VS_DIDNT_NEED.find((i) => i.mode === 'neednt-have');
    const didnt = NEEDNT_VS_DIDNT_NEED.find((i) => i.mode === 'didnt-need');
    expect(neednt?.didActionHappen).toBe(true);
    expect(didnt?.didActionHappen).toBe(false);
    expect(WISH_AND_SUBJUNCTIVE_CARDS.length).toBeGreaterThanOrEqual(5);
  });

  it('has 12 valid what-if sprint quiz questions', () => {
    expect(WHAT_IF_QUIZ.length).toBe(12);
    for (const q of WHAT_IF_QUIZ) {
      const optionIds = q.options.map((o) => o.id);
      expect(new Set(optionIds).size).toBe(optionIds.length);
      expect(optionIds).toContain(q.correctId);
    }
  });
});

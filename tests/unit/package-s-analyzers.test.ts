import { describe, expect, it } from 'vitest';
import {
  ACADEMIC_WORD_LIST,
  analyzeAcademicEssay,
  estimateEssayBandReadiness,
  isAcademicWord,
} from '@/domain/writing/academic-essay-analyzer';
import { analyzeInterviewSpeech } from '@/domain/speaking/interview-speech-metrics';
import {
  classifyEmailToneZone,
  diagnoseBusinessEmail,
} from '@/domain/writing/email-clinic-analyzer';
import {
  TASK1_ESSAY_PROMPTS,
  TASK2_ESSAY_PROMPTS,
} from '@/shared/constants/essay-studio-prompts';
import { INTERVIEW_QUESTIONS } from '@/shared/constants/interview-questions';
import { EMAIL_CLINIC_CASES } from '@/shared/constants/email-clinic-cases';

describe('Academic Essay Analyzer (academic-essay-analyzer.ts)', () => {
  it('contains >= 180 core AWL headwords and recognizes inflected academic forms', () => {
    expect(ACADEMIC_WORD_LIST.length).toBeGreaterThanOrEqual(180);
    expect(isAcademicWord('significant')).toBe(true);
    expect(isAcademicWord('analyzing')).toBe(true);
    expect(isAcademicWord('policies')).toBe(true);
    expect(isAcademicWord('sustainable')).toBe(true);
    expect(isAcademicWord('cat')).toBe(false);
  });

  it('computes wordCount, TTR/MATTR, AWL hits, repeated words (>4), stance balance, and connector spam', () => {
    const sampleEssay = [
      'Technology has transformed modern society, and technology plays a significant role in technology education while technology changes how technology affects daily policy.',
      'Moreover, this framework clearly proves that authorities undoubtedly must establish sustainable infrastructure. Furthermore, empirical evidence tends to suggest that investment facilitates economic growth. In addition, contemporary research highlights crucial factors across urban regions.',
    ].join('\n\n');

    const analysis = analyzeAcademicEssay(sampleEssay, 'task2');

    expect(analysis.wordCount).toBeGreaterThan(45);
    expect(analysis.paragraphCount).toBe(2);
    expect(analysis.ttrPercent).toBeGreaterThan(0);
    expect(analysis.mattrPercent).toBeGreaterThan(0);

    // "technology" appears 5 times (> 4) -> flagged
    expect(
      analysis.repeatedWords.some((r) => r.word === 'technology' && r.count === 5)
    ).toBe(true);

    // AWL words detected
    expect(analysis.awlUniqueWords.length).toBeGreaterThanOrEqual(6);
    expect(analysis.awlMatches.length).toBeGreaterThanOrEqual(6);

    // Boosting ("clearly proves", "undoubtedly") triggers too-strong stance warning
    expect(analysis.boostingCount).toBeGreaterThanOrEqual(2);
    expect(analysis.stanceStatus).toBe('too-strong');
    expect(analysis.stanceWarnings.length).toBeGreaterThanOrEqual(1);

    // 3 consecutive connector openers (Moreover -> Furthermore -> In addition) -> connector spam
    expect(analysis.connectorSpamClusters.length).toBe(1);
    expect(analysis.connectorSpamClusters[0]!.openers).toEqual([
      'moreover',
      'furthermore',
      'in addition',
    ]);
  });

  it('flags clumsy over-hedging clusters cleanly', () => {
    const overHedged =
      'It could perhaps possibly suggest that remote work might arguably seem helpful to some extent.';
    const analysis = analyzeAcademicEssay(overHedged, 'task2');
    expect(analysis.overHedgingMatches.length).toBeGreaterThanOrEqual(1);
    expect(analysis.stanceStatus).toBe('over-hedged');
  });

  it('estimates Band readiness without NaN and integrates Vietlish linter', () => {
    const draft =
      'I very like sustainable energy policies because renewable infrastructure significantly reduces emissions across regions.';
    const analysis = analyzeAcademicEssay(draft, 'task1');
    expect(analysis.vietlishReport.totalIssues).toBeGreaterThanOrEqual(1);

    const readiness = estimateEssayBandReadiness(analysis, {
      taskResponse: true,
      coherence: true,
      lexicalResource: false,
      grammarRange: false,
    });
    expect(Number.isFinite(readiness.scorePercent)).toBe(true);
    expect(readiness.scorePercent).toBeGreaterThanOrEqual(0);
    expect(readiness.scorePercent).toBeLessThanOrEqual(100);
  });

  it('verifies curated prompt banks meet exact counts (6 Task 1 + 10 Task 2)', () => {
    expect(TASK1_ESSAY_PROMPTS).toHaveLength(6);
    expect(TASK2_ESSAY_PROMPTS).toHaveLength(10);
    for (const p of TASK1_ESSAY_PROMPTS) {
      expect(p.chart).toBeDefined();
      expect(p.outlineSteps).toHaveLength(4);
    }
  });
});

describe('Interview Speech Metrics & Email Clinic Analyzers', () => {
  it('calculates WPM sweet spot (130-160) and detects filler words accurately', () => {
    // 72 words in 30s = 144 WPM (ideal zone) with 4 fillers ("um", "like", "basically", "you know")
    const speech =
      'Last quarter our checkout service faced a sudden timeout during a major promotion. Um as the lead engineer I quickly reviewed our logs and like isolated the root cause to an unindexed query. Basically I deployed a targeted index and added a lightweight cache, you know, to protect response times. Within twenty minutes latency returned to normal and we added automated regression tests to prevent future outages across all production environments.';
    const res = analyzeInterviewSpeech(speech, 30);

    expect(res.wpm).toBeGreaterThanOrEqual(130);
    expect(res.wpm).toBeLessThanOrEqual(160);
    expect(res.paceZone).toBe('ideal');
    expect(res.totalFillers).toBe(4);
    expect(res.fillerCounts.map((f) => f.filler)).toContain('you know');
    expect(INTERVIEW_QUESTIONS.length).toBeGreaterThanOrEqual(28);
  });

  it('classifies Email Clinic tone zones and diagnoses harsh/slang/Vietlish slips', () => {
    expect(classifyEmailToneZone(80, 90).zone).toBe('golden');
    expect(classifyEmailToneZone(92, 20).zone).toBe('too-harsh');
    expect(classifyEmailToneZone(28, 75).zone).toBe('too-vague');

    const badEmail = diagnoseBusinessEmail(
      'Urgent',
      'You must send me the file asap plz!! I am agree with the deadline.'
    );
    expect(badEmail.subjectOk).toBe(false);
    expect(badEmail.hasGreeting).toBe(false);
    expect(badEmail.hasSignOff).toBe(false);
    expect(badEmail.issues.some((i) => i.category === 'slang')).toBe(true);
    expect(badEmail.issues.some((i) => i.category === 'harsh-tone')).toBe(true);
    expect(badEmail.vietlishReport.totalIssues).toBeGreaterThanOrEqual(1);

    expect(EMAIL_CLINIC_CASES).toHaveLength(15);
  });
});

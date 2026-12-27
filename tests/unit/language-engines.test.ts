import { describe, expect, it } from 'vitest';
import { generateCrosswordPuzzle } from '@/domain/games/crossword-generator';
import {
  buildCueClozeChallenge,
  findActiveCueIndex,
  parseSubtitles,
  parseSubtitleTimestamp,
  SAMPLE_SHADOW_CINEMA_SRT,
} from '@/domain/media/subtitle-parser';
import {
  buildTimeboxPlan,
  TimeboxDuration,
  TimeboxLearnerContext,
  TimeboxMood,
} from '@/domain/study/timebox-builder';
import {
  applyAllVietlishFixes,
  lintVietlishText,
  VIETLISH_SAMPLE_PARAGRAPHS,
} from '@/domain/writing/vietlish-rules';
import {
  buildAuthHref,
  sanitizeInternalRedirectPath,
} from '@/shared/utils/auth-redirect';

describe('Vietlish Linter (vietlish-rules.ts)', () => {
  it('detects common Vietlish mistakes and applies non-overlapping fixes cleanly', () => {
    const sample =
      'I very like listen music, and I am agree that we discussed about this plan.';
    const report = lintVietlishText(sample);

    expect(report.totalIssues).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < report.matches.length; i += 1) {
      expect(report.matches[i]!.start).toBeGreaterThanOrEqual(
        report.matches[i - 1]!.end
      );
    }

    const fixed = applyAllVietlishFixes(sample, report.matches);
    expect(fixed).not.toBe(sample);
    expect(fixed.toLowerCase()).toContain('really like');
    expect(lintVietlishText(fixed).totalIssues).toBeLessThan(report.totalIssues);
  });

  it('finds issues in all curated sample paragraphs and returns 0 for empty input', () => {
    expect(lintVietlishText('   ').totalIssues).toBe(0);
    for (const para of VIETLISH_SAMPLE_PARAGRAPHS) {
      expect(lintVietlishText(para.text).totalIssues).toBeGreaterThan(3);
    }
  });
});

describe('Shadow Cinema Subtitle Parser (subtitle-parser.ts)', () => {
  it('parses SRT and VTT timestamps and strips HTML tags cleanly', () => {
    expect(parseSubtitleTimestamp('00:01:23,450')).toBe(83.45);
    expect(parseSubtitleTimestamp('01:05.250')).toBe(65.25);
    expect(parseSubtitleTimestamp('invalid')).toBeNull();

    const srt = parseSubtitles(SAMPLE_SHADOW_CINEMA_SRT);
    expect(srt.format).toBe('srt');
    expect(srt.cues.length).toBe(6);
    expect(srt.cues[0]!.text).not.toContain('<i>');
    expect(srt.cues[0]!.text).toContain('Welcome back');

    const vtt = parseSubtitles(`WEBVTT

NOTE Comment block should be skipped

00:00:01.000 --> 00:00:03.500
<b>Hello</b> &amp; welcome to <i>London</i>.

00:00:04.000 --> 00:00:06.200
Let's practice connected speech today.
`);
    expect(vtt.format).toBe('vtt');
    expect(vtt.cues).toHaveLength(2);
    expect(vtt.cues[0]!.text).toBe('Hello & welcome to London.');
  });

  it('finds active cue via binary search and creates dictation cloze challenges', () => {
    const srt = parseSubtitles(SAMPLE_SHADOW_CINEMA_SRT);
    expect(findActiveCueIndex(srt.cues, 1.5)).toBe(0);
    expect(findActiveCueIndex(srt.cues, 4.4)).toBe(-1); // silent gap
    expect(findActiveCueIndex(srt.cues, 10.0)).toBe(2);

    const cloze = buildCueClozeChallenge(srt.cues[0]!);
    expect(cloze.answers.length).toBeGreaterThanOrEqual(1);
    expect(cloze.segments.some((s) => s.type === 'blank')).toBe(true);
  });
});

describe('Crossword Puzzle Generator (crossword-generator.ts)', () => {
  const sampleWords = [
    { id: '1', word: 'airport', clueVi: 'sân bay' },
    { id: '2', word: 'ticket', clueVi: 'vé máy bay' },
    { id: '3', word: 'hotel', clueVi: 'khách sạn' },
    { id: '4', word: 'passport', clueVi: 'hộ chiếu' },
    { id: '5', word: 'luggage', clueVi: 'hành lý' },
    { id: '6', word: 'train', clueVi: 'tàu hỏa' },
    { id: '7', word: 'guide', clueVi: 'hướng dẫn viên' },
    { id: '8', word: 'route', clueVi: 'tuyến đường' },
  ];

  it('builds a valid intersecting crossword grid with matching intersection letters', () => {
    const res = generateCrosswordPuzzle(sampleWords, { seed: 1 });
    expect(res.ok).toBe(true);
    expect(res.puzzle).toBeDefined();

    const puzzle = res.puzzle!;
    expect(puzzle.words.length).toBeGreaterThanOrEqual(4);
    expect(puzzle.acrossClues.length + puzzle.downClues.length).toBe(
      puzzle.words.length
    );

    // Every character of every placed word must match the grid cell exactly
    for (const placed of puzzle.words) {
      for (let i = 0; i < placed.length; i += 1) {
        const r = placed.direction === 'across' ? placed.row : placed.row + i;
        const c = placed.direction === 'across' ? placed.col + i : placed.col;
        expect(puzzle.grid[r]?.[c]?.letter).toBe(placed.word[i]);
      }
    }
  });

  it('returns ok=false cleanly when fewer than minWords valid ASCII words exist', () => {
    const res = generateCrosswordPuzzle([
      { id: '1', word: 'a b c', clueVi: 'cụm từ có khoảng trắng' },
      { id: '2', word: 'hi', clueVi: 'quá ngắn' },
    ]);
    expect(res.ok).toBe(false);
    expect(res.reasonVi).toBeTruthy();
  });
});

describe('Timebox Session Builder (timebox-builder.ts)', () => {
  const newcomerContext: TimeboxLearnerContext = {
    dueCardsCount: 0,
    mistakesCount: 0,
    estimatedCefr: 'A2',
    foundationDeckId: 'deck-a1',
    foundationDeckTitle: 'Core A1',
    nextUnreadPassageSlug: 'morning-coffee',
    nextUnreadPassageTitle: 'Morning Coffee',
  };

  it('matches total minutes exactly for 5, 12, and 25 minute plans across all moods', () => {
    const durations: TimeboxDuration[] = [5, 12, 25];
    const moods: TimeboxMood[] = ['gentle', 'focused', 'reflex'];

    for (const duration of durations) {
      for (const mood of moods) {
        const plan = buildTimeboxPlan(duration, mood, newcomerContext);
        expect(plan.duration).toBe(duration);
        expect(plan.totalMinutes).toBe(duration);
        expect(plan.steps.length).toBeGreaterThanOrEqual(2);
        const sum = plan.steps.reduce((acc, s) => acc + s.minutes, 0);
        expect(sum).toBe(duration);
        expect(plan.steps.every((s) => s.href.startsWith('/'))).toBe(true);
      }
    }
  });
});

describe('Auth Open Redirect Guard (auth-redirect.ts)', () => {
  it('blocks external URLs, protocol-relative URLs, backslashes, and control chars', () => {
    expect(sanitizeInternalRedirectPath('https://evil.example/phish')).toBe('/');
    expect(sanitizeInternalRedirectPath('http://evil.example')).toBe('/');
    expect(sanitizeInternalRedirectPath('//evil.example/steal')).toBe('/');
    expect(sanitizeInternalRedirectPath('/\\evil.example')).toBe('/');
    expect(sanitizeInternalRedirectPath('/dashboard\r\nSet-Cookie: x=1')).toBe(
      '/'
    );
    expect(sanitizeInternalRedirectPath('javascript:alert(1)')).toBe('/');
  });

  it('preserves safe internal paths and builds valid auth links', () => {
    expect(sanitizeInternalRedirectPath('/flashcards?mode=due')).toBe(
      '/flashcards?mode=due'
    );
    expect(sanitizeInternalRedirectPath('/reset-password')).toBe(
      '/reset-password'
    );
    expect(buildAuthHref('/login', '/reading')).toBe(
      '/login?redirectTo=%2Freading'
    );
    expect(buildAuthHref('/register', 'https://evil.com')).toBe('/register');
  });
});

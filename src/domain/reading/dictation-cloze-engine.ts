import { ReadingParagraph } from '@/core/entities/reading.entity';

export interface DictationBlank {
  blankId: string;
  answer: string;
}

export type ClozeSegment =
  | { type: 'text'; value: string }
  | { type: 'blank'; blankId: string; answer: string };

export interface DictationClozeSentence {
  id: string;
  paragraphId: string;
  sentenceIndex: number;
  fullText: string;
  translationVi: string;
  segments: ClozeSegment[];
  blanks: DictationBlank[];
}

export interface ClozeCharDiff {
  char: string;
  expected: string;
  isMatch: boolean;
}

export interface ClozeWordGrade {
  blankId: string;
  expected: string;
  typed: string;
  isCorrect: boolean;
  charDiffs: ClozeCharDiff[];
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'from',
  'with',
  'into',
  'onto',
  'that',
  'this',
  'these',
  'those',
  'have',
  'has',
  'had',
  'will',
  'would',
  'can',
  'could',
  'shall',
  'should',
  'may',
  'might',
  'must',
  'they',
  'them',
  'their',
  'there',
  'here',
  'than',
  'then',
  'when',
  'what',
  'which',
  'while',
  'where',
  'who',
  'whom',
  'whose',
  'about',
  'after',
  'before',
  'very',
  'more',
  'most',
  'some',
  'many',
  'much',
  'such',
  'only',
  'just',
  'also',
  'even',
  'over',
  'under',
  'your',
  'ours',
  'hers',
  'its',
  'and',
  'but',
  'not',
  'nor',
  'yet',
  'because',
  'although',
  'though',
  'since',
  'until',
  'each',
  'every',
  'both',
  'other',
  'another',
]);

function splitIntoSentences(text: string): string[] {
  return text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Deterministic hash so a given passage produces stable, well-distributed blanks
 * without jarring shifts on re-render.
 */
function stableHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function buildDictationClozeSentences(
  paragraphs: ReadingParagraph[]
): DictationClozeSentence[] {
  const result: DictationClozeSentence[] = [];
  let globalIdx = 0;

  for (let p = 0; p < paragraphs.length; p += 1) {
    const para = paragraphs[p];
    const enSentences = splitIntoSentences(para.text);
    const viSentences = splitIntoSentences(para.translation_vi ?? '');

    for (let s = 0; s < enSentences.length; s += 1) {
      const sentence = enSentences[s];
      const matches: Array<{
        word: string;
        start: number;
        end: number;
        score: number;
      }> = [];

      const wordRegex = /\b[A-Za-z]{4,}\b/g;
      let match: RegExpExecArray | null = wordRegex.exec(sentence);
      while (match !== null) {
        const w = match[0];
        const lower = w.toLowerCase();
        if (!STOP_WORDS.has(lower)) {
          // Prefer rich content words (5-11 chars), slight deterministic spread
          const lengthScore = Math.min(10, w.length);
          const hashJitter = (stableHash(`${para.id}:${s}:${w}`) % 100) / 100;
          matches.push({
            word: w,
            start: match.index,
            end: match.index + w.length,
            score: lengthScore + hashJitter,
          });
        }
        match = wordRegex.exec(sentence);
      }

      if (matches.length === 0) {
        continue;
      }

      const wordCount = sentence.split(/\s+/).filter(Boolean).length;
      const desiredBlanks = wordCount >= 10 && matches.length >= 2 ? 2 : 1;

      const sortedByScore = matches.slice().sort((a, b) => b.score - a.score);
      const chosen: typeof matches = [];
      for (let i = 0; i < sortedByScore.length && chosen.length < desiredBlanks; i += 1) {
        const cand = sortedByScore[i];
        // Avoid two adjacent blanks right next to each other
        const tooClose = chosen.some(
          (prev) => Math.abs(prev.start - cand.start) < 12
        );
        if (!tooClose) {
          chosen.push(cand);
        }
      }
      if (chosen.length === 0) {
        chosen.push(sortedByScore[0]);
      }
      chosen.sort((a, b) => a.start - b.start);

      const segments: ClozeSegment[] = [];
      const blanks: DictationBlank[] = [];
      let cursor = 0;

      chosen.forEach((item, bIdx) => {
        if (item.start > cursor) {
          segments.push({
            type: 'text',
            value: sentence.slice(cursor, item.start),
          });
        }
        const blankId = `cloze-${globalIdx}-${bIdx}`;
        segments.push({
          type: 'blank',
          blankId,
          answer: item.word,
        });
        blanks.push({
          blankId,
          answer: item.word,
        });
        cursor = item.end;
      });

      if (cursor < sentence.length) {
        segments.push({
          type: 'text',
          value: sentence.slice(cursor),
        });
      }

      result.push({
        id: `dict-${para.id}-${s}`,
        paragraphId: para.id,
        sentenceIndex: globalIdx,
        fullText: sentence,
        translationVi:
          enSentences.length === viSentences.length
            ? viSentences[s] ?? para.translation_vi
            : para.translation_vi,
        segments,
        blanks,
      });
      globalIdx += 1;
    }
  }

  return result;
}

export function gradeClozeWordChars(
  blankId: string,
  rawTyped: string,
  expectedWord: string
): ClozeWordGrade {
  const typed = rawTyped.trim();
  const expected = expectedWord.trim();
  const typedLower = typed.toLowerCase();
  const expectedLower = expected.toLowerCase();
  const isCorrect = typedLower === expectedLower;

  const maxLen = Math.max(typed.length, expected.length);
  const charDiffs: ClozeCharDiff[] = [];

  for (let i = 0; i < maxLen; i += 1) {
    const tChar = typed[i] ?? '';
    const eChar = expected[i] ?? '';
    const isMatch =
      tChar.length > 0 &&
      eChar.length > 0 &&
      tChar.toLowerCase() === eChar.toLowerCase();
    charDiffs.push({
      char: tChar || '_',
      expected: eChar,
      isMatch,
    });
  }

  return {
    blankId,
    expected,
    typed,
    isCorrect,
    charDiffs,
  };
}

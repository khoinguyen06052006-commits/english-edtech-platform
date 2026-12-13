import {
  ReadingGrammarHighlight,
  ReadingVocabularyNote,
} from '@/core/entities/reading.entity';

export interface SentenceSpan {
  index: number;
  start: number;
  end: number;
  text: string;
}

export interface WordSegmentToken {
  type: 'word' | 'punctuation';
  text: string;
  normalizedWord: string;
  start: number;
  end: number;
  sentenceIndex: number;
}

export interface ParagraphSegment {
  type: 'text' | 'grammar';
  start: number;
  end: number;
  text: string;
  grammarHighlight?: ReadingGrammarHighlight;
  tokens: WordSegmentToken[];
}

const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'e.g',
  'i.e',
  'u.s',
  'u.k',
  'a.m',
  'p.m',
  'no',
  'fig',
  'approx',
  'jan',
  'feb',
  'mar',
  'apr',
  'jun',
  'jul',
  'aug',
  'sep',
  'sept',
  'oct',
  'nov',
  'dec',
]);

/**
 * Normalizes a clicked token for dictionary lookup (lowercase, trims smart apostrophes/hyphens).
 */
export function normalizeLookupWord(raw: string): string {
  return raw
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
    .toLowerCase();
}

/**
 * Splits a paragraph into exact character-offset sentence spans without breaking on common abbreviations or decimals.
 */
export function splitParagraphIntoSentences(text: string): SentenceSpan[] {
  if (!text.trim()) return [];

  const spans: SentenceSpan[] = [];
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;

    // Skip ellipsis continuation
    if (ch === '.' && (text[i + 1] === '.' || text[i - 1] === '.')) {
      continue;
    }

    // Skip decimal numbers like 3.5 or 19.2%
    if (
      ch === '.' &&
      i > 0 &&
      i + 1 < text.length &&
      /\d/.test(text[i - 1]!) &&
      /\d/.test(text[i + 1]!)
    ) {
      continue;
    }

    // Skip abbreviations before '.'
    if (ch === '.') {
      const before = text.slice(Math.max(0, i - 12), i);
      const abbrevMatch = before.match(/([A-Za-z]+(?:\.[A-Za-z]+)*)$/);
      if (abbrevMatch) {
        const candidate = abbrevMatch[1]!.toLowerCase();
        if (ABBREVIATIONS.has(candidate)) {
          continue;
        }
        // Single uppercase letter like "U.S." or "J.K."
        if (
          candidate.length === 1 &&
          i + 2 < text.length &&
          /[A-Za-z]\./.test(text.slice(i + 1, i + 3))
        ) {
          continue;
        }
      }
    }

    // Include trailing closing quotes / parens attached to ending punctuation
    let end = i + 1;
    while (end < text.length && /["'”’\)]/.test(text[end]!)) {
      end++;
    }

    // Must be at end of text OR followed by whitespace
    if (end < text.length && !/\s/.test(text[end]!)) {
      continue;
    }

    const sentenceText = text.slice(start, end).trim();
    if (sentenceText) {
      // Advance start over leading whitespace so span matches readable slice
      while (start < end && /\s/.test(text[start]!)) {
        start++;
      }
      spans.push({
        index: spans.length,
        start,
        end,
        text: text.slice(start, end),
      });
    }

    // Move past trailing whitespace for next sentence
    let nextStart = end;
    while (nextStart < text.length && /\s/.test(text[nextStart]!)) {
      nextStart++;
    }
    start = nextStart;
    i = Math.max(i, end - 1);
  }

  if (start < text.length) {
    while (start < text.length && /\s/.test(text[start]!)) {
      start++;
    }
    if (start < text.length) {
      spans.push({
        index: spans.length,
        start,
        end: text.length,
        text: text.slice(start),
      });
    }
  }

  return spans;
}

function findSentenceIndex(offset: number, sentences: SentenceSpan[]): number {
  for (const s of sentences) {
    if (offset >= s.start && offset < s.end) {
      return s.index;
    }
  }
  return Math.max(0, sentences.length - 1);
}

/**
 * Tokenizes a substring into clickable word tokens and non-word punctuation/whitespace tokens,
 * preserving exact original characters.
 */
export function tokenizeRange(
  fullText: string,
  rangeStart: number,
  rangeEnd: number,
  sentences: SentenceSpan[]
): WordSegmentToken[] {
  const slice = fullText.slice(rangeStart, rangeEnd);
  const tokens: WordSegmentToken[] = [];
  const wordRegex = /[A-Za-z]+(?:['’\-][A-Za-z]+)*/g;

  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = wordRegex.exec(slice)) !== null) {
    if (match.index > cursor) {
      const gap = slice.slice(cursor, match.index);
      tokens.push({
        type: 'punctuation',
        text: gap,
        normalizedWord: '',
        start: rangeStart + cursor,
        end: rangeStart + match.index,
        sentenceIndex: findSentenceIndex(rangeStart + cursor, sentences),
      });
    }

    const wordText = match[0];
    const absStart = rangeStart + match.index;
    tokens.push({
      type: 'word',
      text: wordText,
      normalizedWord: normalizeLookupWord(wordText),
      start: absStart,
      end: absStart + wordText.length,
      sentenceIndex: findSentenceIndex(absStart, sentences),
    });

    cursor = match.index + wordText.length;
  }

  if (cursor < slice.length) {
    tokens.push({
      type: 'punctuation',
      text: slice.slice(cursor),
      normalizedWord: '',
      start: rangeStart + cursor,
      end: rangeStart + slice.length,
      sentenceIndex: findSentenceIndex(rangeStart + cursor, sentences),
    });
  }

  return tokens;
}

/**
 * Splits a paragraph into non-overlapping grammar segments and plain text segments,
 * each subdivided into exact word/punctuation tokens with sentence indices.
 */
export function parseParagraphSegments(
  text: string,
  grammarHighlights: ReadingGrammarHighlight[]
): {
  sentences: SentenceSpan[];
  segments: ParagraphSegment[];
} {
  const sentences = splitParagraphIntoSentences(text);

  interface MatchedHighlight {
    start: number;
    end: number;
    highlight: ReadingGrammarHighlight;
  }

  const rawMatches: MatchedHighlight[] = [];
  const lowerText = text.toLowerCase();

  for (const gh of grammarHighlights) {
    const phrase = gh.phrase.trim();
    if (!phrase) continue;

    let idx = text.indexOf(phrase);
    if (idx === -1) {
      idx = lowerText.indexOf(phrase.toLowerCase());
    }
    if (idx !== -1) {
      rawMatches.push({
        start: idx,
        end: idx + phrase.length,
        highlight: gh,
      });
    }
  }

  // Sort by earliest start, then longest span first
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  const selectedHighlights: MatchedHighlight[] = [];
  let lastEnd = 0;
  for (const m of rawMatches) {
    if (m.start >= lastEnd) {
      selectedHighlights.push(m);
      lastEnd = m.end;
    }
  }

  const segments: ParagraphSegment[] = [];
  let cursor = 0;

  for (const span of selectedHighlights) {
    if (span.start > cursor) {
      segments.push({
        type: 'text',
        start: cursor,
        end: span.start,
        text: text.slice(cursor, span.start),
        tokens: tokenizeRange(text, cursor, span.start, sentences),
      });
    }

    segments.push({
      type: 'grammar',
      start: span.start,
      end: span.end,
      text: text.slice(span.start, span.end),
      grammarHighlight: span.highlight,
      tokens: tokenizeRange(text, span.start, span.end, sentences),
    });

    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({
      type: 'text',
      start: cursor,
      end: text.length,
      text: text.slice(cursor),
      tokens: tokenizeRange(text, cursor, text.length, sentences),
    });
  }

  return { sentences, segments };
}

/**
 * Matches a clicked word against curated `vocabularyNotes` first (exact word, lemma, or simple inflection),
 * returning a lookup key if found or null if generic fallback is needed.
 */
export function findVocabularyNoteForWord(
  rawWord: string,
  vocabularyNotes: ReadingVocabularyNote[]
): ReadingVocabularyNote | null {
  const norm = normalizeLookupWord(rawWord);
  if (!norm) return null;

  // 1. Exact match on word or lemma
  for (const note of vocabularyNotes) {
    if (
      note.word.toLowerCase() === norm ||
      note.lemma.toLowerCase() === norm
    ) {
      return note;
    }
  }

  // 2. Simple inflectional match (plural -s/-es, past -ed, gerund -ing)
  const candidates = new Set<string>([norm]);
  if (norm.endsWith('ies') && norm.length > 4) {
    candidates.add(`${norm.slice(0, -3)}y`);
  }
  if (norm.endsWith('es') && norm.length > 3) {
    candidates.add(norm.slice(0, -2));
  }
  if (norm.endsWith('s') && norm.length > 3) {
    candidates.add(norm.slice(0, -1));
  }
  if (norm.endsWith('ied') && norm.length > 4) {
    candidates.add(`${norm.slice(0, -3)}y`);
  }
  if (norm.endsWith('ed') && norm.length > 4) {
    candidates.add(norm.slice(0, -2));
    candidates.add(norm.slice(0, -1));
  }
  if (norm.endsWith('ing') && norm.length > 5) {
    candidates.add(norm.slice(0, -3));
    candidates.add(`${norm.slice(0, -3)}e`);
  }

  for (const note of vocabularyNotes) {
    const noteWord = note.word.toLowerCase();
    const noteLemma = note.lemma.toLowerCase();
    if (candidates.has(noteWord) || candidates.has(noteLemma)) {
      return note;
    }
  }

  return null;
}

/**
 * Builds the effective lemma key used to lightly highlight all occurrences of the same root word in the passage.
 */
export function resolveLemmaKey(
  rawWord: string,
  matchedNote: ReadingVocabularyNote | null
): string {
  if (matchedNote) {
    return matchedNote.lemma.toLowerCase();
  }
  return normalizeLookupWord(rawWord);
}

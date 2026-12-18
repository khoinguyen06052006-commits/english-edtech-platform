function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildInflectedSingleWordPattern(rawWord: string): string {
  const w = rawWord.trim().toLowerCase();
  if (!w) return '';

  const variants = new Set<string>([
    escapeRegex(w),
    `${escapeRegex(w)}(?:s|es|ed|d|ing|er|ers)`,
  ]);

  // Drop silent trailing 'e': e.g. improve -> improving, improved
  if (w.length >= 4 && w.endsWith('e') && !w.endsWith('ee')) {
    const stem = escapeRegex(w.slice(0, -1));
    variants.add(`${stem}(?:ing|ed|er|ers)`);
  }

  // Consonant + y -> ies / ied / ying: e.g. clarify -> clarifies, clarified, clarifying
  if (w.length >= 3 && /[^aeiou]y$/.test(w)) {
    const stem = escapeRegex(w.slice(0, -1));
    variants.add(`${stem}(?:ies|ied|ier|iest)`);
  }

  // Short CVC doubled final consonant: e.g. plan -> planned / planning
  if (w.length >= 3 && /[aeiou][bcdfgklmnprstz]$/.test(w)) {
    const lastChar = w[w.length - 1];
    variants.add(`${escapeRegex(w)}${escapeRegex(lastChar)}(?:ed|ing|er)`);
  }

  return `(?:${Array.from(variants).join('|')})`;
}

/**
 * Matches a target vocabulary word or short phrase in user text in real time using
 * word boundaries and common English suffixes (-s, -es, -ed, -ing, -ies/-ied, silent-e).
 */
export function matchTargetWordInText(
  text: string,
  targetWord: string
): boolean {
  const trimmedTarget = targetWord.trim().toLowerCase();
  if (!trimmedTarget || !text.trim()) return false;

  const words = trimmedTarget.split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;

  const pattern =
    words.length === 1
      ? `\\b${buildInflectedSingleWordPattern(words[0])}\\b`
      : `\\b${buildInflectedSingleWordPattern(words[0])}\\s+${words
          .slice(1)
          .map(escapeRegex)
          .join('\\s+')}\\b`;

  try {
    const regex = new RegExp(pattern, 'i');
    return regex.test(text);
  } catch {
    return text.toLowerCase().includes(trimmedTarget);
  }
}

export function findMatchedTargetWords(
  text: string,
  targetWords: string[]
): string[] {
  return targetWords.filter((w) => matchTargetWordInText(text, w));
}

export function countJournalWordsAndSentences(text: string): {
  wordCount: number;
  sentenceCount: number;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { wordCount: 0, sentenceCount: 0 };
  }

  const words = trimmed
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9'’-]/g, ''))
    .filter((w) => w.length > 0);

  const sentenceChunks = trimmed
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).filter(Boolean).length >= 2);

  return {
    wordCount: words.length,
    sentenceCount:
      sentenceChunks.length > 0 ? sentenceChunks.length : words.length > 0 ? 1 : 0,
  };
}

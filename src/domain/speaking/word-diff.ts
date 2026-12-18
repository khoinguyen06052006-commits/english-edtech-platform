export type WordDiffStatus = 'correct' | 'mismatch' | 'missing';

export interface WordDiffToken {
  targetWord: string;
  spokenWord?: string;
  status: WordDiffStatus;
}

export interface WordDiffEvaluation {
  tokens: WordDiffToken[];
  matchedCount: number;
  totalCount: number;
  matchPercent: number;
  normalizedTranscript: string;
}

export function normalizeWordToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function tokenizeSentenceWords(sentence: string): string[] {
  return sentence
    .trim()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => normalizeWordToken(w).length > 0);
}

/**
 * Computes word-level diff between target English sentence and SpeechRecognition transcript.
 * Uses Longest Common Subsequence (LCS) alignment so inserting/skipping a word
 * does not cascade errors onto every remaining word.
 */
export function evaluateSpokenSentence(
  targetSentence: string,
  spokenTranscript: string
): WordDiffEvaluation {
  const targetRaw = tokenizeSentenceWords(targetSentence);
  const spokenRaw = tokenizeSentenceWords(spokenTranscript);

  const targetNorm = targetRaw.map(normalizeWordToken);
  const spokenNorm = spokenRaw.map(normalizeWordToken);

  const n = targetNorm.length;
  const m = spokenNorm.length;

  if (n === 0) {
    return {
      tokens: [],
      matchedCount: 0,
      totalCount: 0,
      matchPercent: 0,
      normalizedTranscript: spokenNorm.join(' '),
    };
  }

  // LCS DP table
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  );

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (targetNorm[i] === spokenNorm[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  // Backtrack LCS matched indices
  const matchedTargetToSpoken = new Map<number, number>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (targetNorm[i] === spokenNorm[j]) {
      matchedTargetToSpoken.set(i, j);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }

  // Identify spoken words that were not matched to distinguish 'mismatch' vs 'missing'
  const usedSpokenIndices = new Set<number>(matchedTargetToSpoken.values());

  // Build ordered tokens: between consecutive matched anchors, pair leftover spoken words as mismatches
  const tokens: WordDiffToken[] = [];
  let prevSpokenAnchor = -1;

  for (let tIdx = 0; tIdx < n; tIdx += 1) {
    const matchedSpokenIdx = matchedTargetToSpoken.get(tIdx);
    if (matchedSpokenIdx !== undefined) {
      tokens.push({
        targetWord: targetRaw[tIdx],
        spokenWord: spokenRaw[matchedSpokenIdx],
        status: 'correct',
      });
      prevSpokenAnchor = matchedSpokenIdx;
    } else {
      // Find next spoken anchor (if any) to see whether user said a different word in this gap
      let nextSpokenAnchor = m;
      for (let future = tIdx + 1; future < n; future += 1) {
        const sIdx = matchedTargetToSpoken.get(future);
        if (sIdx !== undefined) {
          nextSpokenAnchor = sIdx;
          break;
        }
      }

      let mismatchSpokenIdx: number | null = null;
      for (let cand = prevSpokenAnchor + 1; cand < nextSpokenAnchor; cand += 1) {
        if (!usedSpokenIndices.has(cand)) {
          mismatchSpokenIdx = cand;
          usedSpokenIndices.add(cand);
          break;
        }
      }

      if (mismatchSpokenIdx !== null) {
        tokens.push({
          targetWord: targetRaw[tIdx],
          spokenWord: spokenRaw[mismatchSpokenIdx],
          status: 'mismatch',
        });
      } else {
        tokens.push({
          targetWord: targetRaw[tIdx],
          status: 'missing',
        });
      }
    }
  }

  const matchedCount = matchedTargetToSpoken.size;
  const matchPercent = Math.round((matchedCount / n) * 100);

  return {
    tokens,
    matchedCount,
    totalCount: n,
    matchPercent,
    normalizedTranscript: spokenNorm.join(' '),
  };
}

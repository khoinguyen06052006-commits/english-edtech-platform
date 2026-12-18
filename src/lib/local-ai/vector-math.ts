export interface VectorCandidate {
  id: string;
  frontText: string;
  backText: string;
  partOfSpeech?: string | null;
  vector: Float32Array;
}

export interface RankedSemanticHit<T> {
  item: T;
  score: number;
}

export interface ParaphraseEvaluation {
  semanticPercent: number;
  overlapPercent: number;
  isTooSimilarVerbatim: boolean;
  passed: boolean;
  verdictLabelVi: string;
  feedbackVi: string;
}

export interface ParaphrasePromptItem {
  id: string;
  level: 'B1' | 'B2' | 'C1';
  topicVi: string;
  sourceEn: string;
  meaningVi: string;
  hintVi: string;
}

/**
 * Computes exact Cosine Similarity in [-1, 1] between two numeric vectors.
 */
export function cosineSimilarity(
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i += 1) {
    const va = a[i]!;
    const vb = b[i]!;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom <= 1e-12) return 0;
  return dot / denom;
}

/**
 * Ranks items by descending cosine similarity with `queryVector` and returns topK.
 */
export function rankByCosineSimilarity<T extends { vector: ArrayLike<number> }>(
  queryVector: ArrayLike<number>,
  items: readonly T[],
  topK = 10,
  minScore = 0.15
): Array<RankedSemanticHit<T>> {
  const scored: Array<RankedSemanticHit<T>> = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    const score = cosineSimilarity(queryVector, item.vector);
    if (score >= minScore) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/**
 * Selects up to `count` challenging distractors sharing the same `partOfSpeech`
 * whose Cosine Similarity falls in the optimal sweet-spot [0.45, 0.82] (related, not trivial, not exact duplicate).
 */
export function selectSmartSemanticDistractors(
  target: VectorCandidate,
  pool: readonly VectorCandidate[],
  options?: {
    count?: number;
    minCosine?: number;
    maxCosine?: number;
  }
): VectorCandidate[] {
  const count = options?.count ?? 3;
  const minCosine = options?.minCosine ?? 0.45;
  const maxCosine = options?.maxCosine ?? 0.82;

  const targetNormWord = target.frontText.trim().toLowerCase();
  const targetNormBack = target.backText.trim().toLowerCase();
  const targetPos = (target.partOfSpeech ?? '').trim().toLowerCase();

  const samePosSweetSpot: Array<{ item: VectorCandidate; score: number }> = [];
  const anyPosSweetSpot: Array<{ item: VectorCandidate; score: number }> = [];
  const samePosFallback: Array<{ item: VectorCandidate; score: number }> = [];

  for (const cand of pool) {
    if (cand.id === target.id) continue;
    const candWord = cand.frontText.trim().toLowerCase();
    const candBack = cand.backText.trim().toLowerCase();
    if (!candWord || candWord === targetNormWord || candBack === targetNormBack) {
      continue;
    }

    const score = cosineSimilarity(target.vector, cand.vector);
    const candPos = (cand.partOfSpeech ?? '').trim().toLowerCase();
    const posMatches = !targetPos || !candPos || candPos === targetPos;

    if (score >= minCosine && score <= maxCosine) {
      if (posMatches) {
        samePosSweetSpot.push({ item: cand, score });
      } else {
        anyPosSweetSpot.push({ item: cand, score });
      }
    } else if (posMatches && score < maxCosine) {
      samePosFallback.push({ item: cand, score });
    }
  }

  // Prefer mid-high sweet-spot candidates closest to 0.65 (challenging yet unambiguously distinct)
  const sortBySweetness = (
    a: { score: number },
    b: { score: number }
  ) => Math.abs(a.score - 0.65) - Math.abs(b.score - 0.65);

  samePosSweetSpot.sort(sortBySweetness);
  anyPosSweetSpot.sort(sortBySweetness);
  samePosFallback.sort((a, b) => b.score - a.score);

  const chosen: VectorCandidate[] = [];
  const seenWords = new Set<string>();

  const appendFrom = (list: Array<{ item: VectorCandidate }>) => {
    for (const entry of list) {
      if (chosen.length >= count) break;
      const w = entry.item.frontText.trim().toLowerCase();
      if (seenWords.has(w)) continue;
      seenWords.add(w);
      chosen.push(entry.item);
    }
  };

  appendFrom(samePosSweetSpot);
  appendFrom(samePosFallback);
  appendFrom(anyPosSweetSpot);

  return chosen;
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/**
 * Computes lexical overlap ratio in [0, 1] between source and paraphrase (Jaccard + recall blend)
 * to catch verbatim copying (> 0.75).
 */
export function computeWordOverlapRatio(
  sourceText: string,
  paraphraseText: string
): number {
  const srcTokens = tokenizeWords(sourceText);
  const paraTokens = tokenizeWords(paraphraseText);
  if (srcTokens.length === 0 || paraTokens.length === 0) return 0;

  const srcSet = new Set(srcTokens);
  const paraSet = new Set(paraTokens);

  let intersection = 0;
  paraSet.forEach((tok) => {
    if (srcSet.has(tok)) intersection += 1;
  });

  const union = new Set([...srcTokens, ...paraTokens]).size;
  const jaccard = union > 0 ? intersection / union : 0;
  const recallInPara = intersection / paraSet.size;
  return Number(Math.max(jaccard, recallInPara * 0.92).toFixed(3));
}

/**
 * Evaluates a user's paraphrase combining MiniLM cosine similarity with anti-verbatim filtering (> 75%).
 */
export function evaluateParaphraseChallenge(
  sourceText: string,
  userParaphrase: string,
  cosineScore: number
): ParaphraseEvaluation {
  const overlapRatio = computeWordOverlapRatio(sourceText, userParaphrase);
  const overlapPercent = Math.round(overlapRatio * 100);
  const clampedCosine = Math.max(0, Math.min(1, cosineScore));
  const semanticPercent = Math.round(clampedCosine * 100);
  const isTooSimilarVerbatim = overlapPercent > 75;

  if (isTooSimilarVerbatim) {
    return {
      semanticPercent,
      overlapPercent,
      isTooSimilarVerbatim: true,
      passed: false,
      verdictLabelVi: 'Chép quá giống câu gốc (>75% từ trùng)',
      feedbackVi: `Câu của bạn trùng tới ${overlapPercent}% từ vựng với câu gốc. Hãy thay từ đồng nghĩa, đổi chủ động ↔ bị động hoặc đảo cấu trúc câu nhé!`,
    };
  }

  if (semanticPercent >= 74) {
    return {
      semanticPercent,
      overlapPercent,
      isTooSimilarVerbatim: false,
      passed: true,
      verdictLabelVi: 'Paraphrase xuất sắc!',
      feedbackVi: `Độ sát nghĩa đạt ${semanticPercent}% trong khi chỉ trùng ${overlapPercent}% từ gốc — giữ trọn ý chính bằng cách diễn đạt mới rất tự nhiên!`,
    };
  }

  if (semanticPercent >= 56) {
    return {
      semanticPercent,
      overlapPercent,
      isTooSimilarVerbatim: false,
      passed: true,
      verdictLabelVi: 'Khá sát nghĩa — Có thể trau chuốt thêm',
      feedbackVi: `Độ tương đồng ngữ nghĩa đạt ${semanticPercent}% (trùng ${overlapPercent}% từ gốc). Kiểm tra xem bạn có bỏ sót ý phụ quan trọng nào của câu gốc không.`,
    };
  }

  return {
    semanticPercent,
    overlapPercent,
    isTooSimilarVerbatim: false,
    passed: false,
    verdictLabelVi: 'Hơi lệch nghĩa gốc',
    feedbackVi: `Độ sát nghĩa mới đạt ${semanticPercent}%. Hãy bám sát ý cốt lõi của câu gốc rồi thay từ vựng/cấu trúc tương đương nhé.`,
  };
}

export const PARAPHRASE_CHALLENGE_PROMPTS: ParaphrasePromptItem[] = [
  {
    id: 'pp-01',
    level: 'B1',
    topicVi: 'Thói quen học tập',
    sourceEn: 'Practicing English for fifteen minutes every day brings steady improvement.',
    meaningVi: 'Luyện tiếng Anh 15 phút mỗi ngày mang lại sự tiến bộ đều đặn.',
    hintVi: 'Thử đổi "Practicing" → "Studying / Reviewing", "brings" → "leads to / results in".',
  },
  {
    id: 'pp-02',
    level: 'B1',
    topicVi: 'Làm việc từ xa',
    sourceEn: 'Remote work allows employees to save a great deal of commuting time.',
    meaningVi: 'Làm việc từ xa giúp nhân viên tiết kiệm rất nhiều thời gian di chuyển.',
    hintVi: 'Thử dùng "Working from home enables staff to avoid daily travel".',
  },
  {
    id: 'pp-03',
    level: 'B2',
    topicVi: 'Môi trường & Năng lượng',
    sourceEn: 'Governments should invest heavily in renewable energy to cut carbon emissions.',
    meaningVi: 'Các chính phủ nên đầu tư mạnh vào năng lượng tái tạo để giảm khí thải carbon.',
    hintVi: 'Thử chuyển sang bị động hoặc dùng "clean energy / reduce greenhouse gases".',
  },
  {
    id: 'pp-04',
    level: 'B2',
    topicVi: 'Công nghệ & Tập trung',
    sourceEn: 'Constant smartphone notifications frequently interrupt deep concentration.',
    meaningVi: 'Các thông báo điện thoại liên tục thường xuyên làm gián đoạn sự tập trung sâu.',
    hintVi: 'Thử đổi sang bị động: "Deep focus is often disrupted by..."',
  },
  {
    id: 'pp-05',
    level: 'B2',
    topicVi: 'Đọc sách & Tư duy',
    sourceEn: 'Reading diverse books expands both your vocabulary and your perspective on life.',
    meaningVi: 'Đọc sách đa dạng giúp mở rộng cả vốn từ vựng lẫn góc nhìn cuộc sống.',
    hintVi: 'Thử dùng "Not only does reading ... broaden..."',
  },
  {
    id: 'pp-06',
    level: 'C1',
    topicVi: 'Kỹ năng giao tiếp',
    sourceEn: 'Effective leaders listen carefully to feedback before making major decisions.',
    meaningVi: 'Những nhà lãnh đạo hiệu quả lắng nghe kỹ phản hồi trước khi ra quyết định lớn.',
    hintVi: 'Thử dùng "pay close attention to input / prior to reaching key choices".',
  },
];

export type SentenceIntonationType =
  | 'yes_no_question'
  | 'wh_question'
  | 'statement';

export interface SentenceIntonationGuide {
  type: SentenceIntonationType;
  arrow: '↗' | '↘';
  shortBadge: string;
  labelVi: string;
  /** Normalized Y coordinates (0 = bottom/low pitch, 1 = top/high pitch) across 7 timeline points */
  guidePoints: number[];
}

export interface StressedSyllable {
  text: string;
  stressed: boolean;
}

export interface WordStressBubble {
  rawWord: string;
  cleanWord: string;
  isFunctionWord: boolean;
  syllables: StressedSyllable[];
}

export interface PitchDetectionResult {
  frequencyHz: number | null;
  rms: number;
  clarity: number;
}

const YES_NO_STARTERS = new Set([
  'am',
  'is',
  'are',
  'was',
  'were',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'can',
  'could',
  'will',
  'would',
  'shall',
  'should',
  'may',
  'might',
  'must',
  'isn',
  'aren',
  'don',
  'doesn',
  'didn',
  'won',
  'wouldn',
  'couldn',
  'shouldn',
  'haven',
  'hasn',
]);

const WH_STARTERS = new Set([
  'what',
  'where',
  'when',
  'why',
  'who',
  'whom',
  'whose',
  'which',
  'how',
]);

const FUNCTION_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'by',
  'with',
  'from',
  'as',
  'into',
  'and',
  'but',
  'or',
  'nor',
  'so',
  'yet',
  'is',
  'am',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'will',
  'would',
  'can',
  'could',
  'should',
  'shall',
  'may',
  'might',
  'must',
  'i',
  'you',
  'he',
  'she',
  'it',
  'we',
  'they',
  'me',
  'him',
  'her',
  'us',
  'them',
  'my',
  'your',
  'his',
  'its',
  'our',
  'their',
  'this',
  'that',
  'if',
  'than',
]);

/**
 * Curated syllable + primary stress dictionary (uppercase syllable = primary stress)
 * covering classic ESL / IELTS / TOEIC tricky stress patterns.
 */
export const CURATED_STRESS_DICTIONARY: Record<string, string[]> = {
  photography: ['pho', 'TO', 'gra', 'phy'],
  photograph: ['PHO', 'to', 'graph'],
  photographer: ['pho', 'TO', 'gra', 'pher'],
  development: ['de', 'VE', 'lop', 'ment'],
  develop: ['de', 'VE', 'lop'],
  economic: ['e', 'co', 'NO', 'mic'],
  economics: ['e', 'co', 'NO', 'mics'],
  economy: ['e', 'CO', 'no', 'my'],
  comfortable: ['COM', 'for', 'ta', 'ble'],
  uncomfortable: ['un', 'COM', 'for', 'ta', 'ble'],
  information: ['in', 'for', 'MA', 'tion'],
  pronunciation: ['pro', 'nun', 'ci', 'A', 'tion'],
  pronounce: ['pro', 'NOUNCE'],
  vocabulary: ['vo', 'CA', 'bu', 'la', 'ry'],
  university: ['u', 'ni', 'VER', 'si', 'ty'],
  opportunity: ['op', 'por', 'TU', 'ni', 'ty'],
  responsibility: ['re', 'spon', 'si', 'BI', 'li', 'ty'],
  responsible: ['re', 'SPON', 'si', 'ble'],
  communication: ['com', 'mu', 'ni', 'CA', 'tion'],
  communicate: ['com', 'MU', 'ni', 'cate'],
  technology: ['tech', 'NO', 'lo', 'gy'],
  technological: ['tech', 'no', 'LO', 'gi', 'cal'],
  environment: ['en', 'VI', 'ron', 'ment'],
  environmental: ['en', 'vi', 'ron', 'MEN', 'tal'],
  international: ['in', 'ter', 'NA', 'tion', 'al'],
  independent: ['in', 'de', 'PEN', 'dent'],
  recommendation: ['re', 'com', 'men', 'DA', 'tion'],
  recommend: ['re', 'com', 'MEND'],
  appreciate: ['ap', 'PRE', 'ci', 'ate'],
  necessary: ['NE', 'ces', 'sa', 'ry'],
  interesting: ['IN', 'tres', 'ting'],
  vegetable: ['VEG', 'ta', 'ble'],
  chocolate: ['CHOC', 'late'],
  restaurant: ['RES', 'tau', 'rant'],
  temperature: ['TEM', 'pe', 'ra', 'ture'],
  important: ['im', 'POR', 'tant'],
  different: ['DIF', 'fe', 'rent'],
  beautiful: ['BEAU', 'ti', 'ful'],
  experience: ['ex', 'PE', 'ri', 'ence'],
  education: ['e', 'du', 'CA', 'tion'],
  ability: ['a', 'BI', 'li', 'ty'],
  community: ['com', 'MU', 'ni', 'ty'],
  significant: ['sig', 'NI', 'fi', 'cant'],
  automatic: ['au', 'to', 'MA', 'tic'],
  psychology: ['psy', 'CHO', 'lo', 'gy'],
  philosophy: ['phi', 'LO', 'so', 'phy'],
  enthusiastic: ['en', 'thu', 'si', 'AS', 'tic'],
  characteristic: ['cha', 'rac', 'te', 'RIS', 'tic'],
  unforgettable: ['un', 'for', 'GET', 'ta', 'ble'],
  entrepreneur: ['en', 'tre', 'pre', 'NEUR'],
  negotiation: ['ne', 'go', 'ti', 'A', 'tion'],
  productivity: ['pro', 'duc', 'TI', 'vi', 'ty'],
  sustainable: ['sus', 'TAI', 'na', 'ble'],
  confidence: ['CON', 'fi', 'dence'],
  confident: ['CON', 'fi', 'dent'],
  achievement: ['a', 'CHIEVE', 'ment'],
  solution: ['so', 'LU', 'tion'],
  schedule: ['SCHE', 'dule'],
  colleague: ['COL', 'league'],
  strategy: ['STRA', 'te', 'gy'],
  quality: ['QUA', 'li', 'ty'],
  customer: ['CUS', 'to', 'mer'],
  financial: ['fi', 'NAN', 'cial'],
  decision: ['de', 'CI', 'sion'],
  interview: ['IN', 'ter', 'view'],
  remember: ['re', 'MEM', 'ber'],
  tomorrow: ['to', 'MOR', 'row'],
  together: ['to', 'GE', 'ther'],
  everyone: ['E', 've', 'ry', 'one'],
  everything: ['E', 've', 'ry', 'thing'],
  understand: ['un', 'der', 'STAND'],
  discover: ['dis', 'CO', 'ver'],
  celebrate: ['CE', 'le', 'brate'],
  imagine: ['i', 'MA', 'gine'],
  wonderful: ['WON', 'der', 'ful'],
  amazing: ['a', 'MA', 'zing'],
  fluency: ['FLU', 'en', 'cy'],
  intonation: ['in', 'to', 'NA', 'tion'],
  syllable: ['SYL', 'la', 'ble'],
  consistent: ['con', 'SIS', 'tent'],
  repetition: ['re', 'pe', 'TI', 'tion'],
  gradually: ['GRA', 'du', 'al', 'ly'],
  attention: ['at', 'TEN', 'tion'],
  yesterday: ['YES', 'ter', 'day'],
  afternoon: ['af', 'ter', 'NOON'],
  motivation: ['mo', 'ti', 'VA', 'tion'],
  organization: ['or', 'ga', 'ni', 'ZA', 'tion'],
  presentation: ['pre', 'sen', 'TA', 'tion'],
  competition: ['com', 'pe', 'TI', 'tion'],
  generation: ['ge', 'ne', 'RA', 'tion'],
  preparation: ['pre', 'pa', 'RA', 'tion'],
  conversation: ['con', 'ver', 'SA', 'tion'],
  imagination: ['i', 'ma', 'gi', 'NA', 'tion'],
  satisfaction: ['sa', 'tis', 'FAC', 'tion'],
  available: ['a', 'VAI', 'la', 'ble'],
  particular: ['par', 'TI', 'cu', 'lar'],
  commercial: ['com', 'MER', 'cial'],
  traditional: ['tra', 'DI', 'tion', 'al'],
  professional: ['pro', 'FES', 'sion', 'al'],
  individual: ['in', 'di', 'VI', 'du', 'al'],
};

/**
 * Classifies sentence intonation guide contour (Yes/No rising vs WH-/Statement falling).
 */
export function classifySentenceIntonation(
  sentence: string
): SentenceIntonationGuide {
  const trimmed = sentence.trim();
  const isQuestion = trimmed.endsWith('?');
  const firstWord =
    trimmed
      .replace(/^[^A-Za-z]+/, '')
      .split(/[\s',-]+/)[0]
      ?.toLowerCase() ?? '';

  if (isQuestion) {
    if (WH_STARTERS.has(firstWord)) {
      return {
        type: 'wh_question',
        arrow: '↘',
        shortBadge: 'WH-Question · Xuống giọng ↘',
        labelVi:
          'Câu hỏi WH- — Nhấn cao ở từ để hỏi & từ khóa, hạ giọng tự nhiên ở cuối câu ↘',
        guidePoints: [0.68, 0.72, 0.56, 0.62, 0.5, 0.36, 0.22],
      };
    }

    if (YES_NO_STARTERS.has(firstWord) || trimmed.includes(', ')) {
      return {
        type: 'yes_no_question',
        arrow: '↗',
        shortBadge: 'Yes/No · Lên giọng cuối câu ↗',
        labelVi:
          'Câu hỏi Yes/No — Giữ nhịp đều ở giữa và đẩy cao độ lên rõ ở âm tiết cuối ↗',
        guidePoints: [0.46, 0.44, 0.5, 0.48, 0.56, 0.72, 0.88],
      };
    }

    // Default open question rising guide
    return {
      type: 'yes_no_question',
      arrow: '↗',
      shortBadge: 'Câu hỏi · Lên giọng cuối ↗',
      labelVi: 'Câu hỏi ngắn — Nâng nhẹ ngữ điệu ở cuối câu để biểu đạt ý hỏi ↗',
      guidePoints: [0.45, 0.48, 0.52, 0.5, 0.6, 0.74, 0.86],
    };
  }

  return {
    type: 'statement',
    arrow: '↘',
    shortBadge: 'Câu trần thuật · Xuống giọng ↘',
    labelVi:
      'Câu trần thuật — Nhấn cao ở các từ mang nghĩa chính, hạ giọng dứt khoát ở cuối câu ↘',
    guidePoints: [0.52, 0.66, 0.54, 0.64, 0.52, 0.38, 0.22],
  };
}

/**
 * Splits an unknown English word into approximate syllables and estimates primary stress index.
 */
function heuristicSyllabify(word: string): StressedSyllable[] {
  const lower = word.toLowerCase();
  if (lower.length <= 3) {
    return [{ text: word, stressed: true }];
  }

  // Split by vowel clusters while preserving readable chunks
  const rawChunks = lower.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]))?/gi);
  if (!rawChunks || rawChunks.length <= 1) {
    return [{ text: word, stressed: true }];
  }

  // Merge trailing silent 'e' chunk or trailing consonant cluster cleanly
  const chunks = [...rawChunks];
  const consumedLen = chunks.join('').length;
  if (consumedLen < lower.length) {
    chunks[chunks.length - 1] += lower.slice(consumedLen);
  }
  if (
    chunks.length > 1 &&
    /^[^aeiouy]*e$/i.test(chunks[chunks.length - 1]!) &&
    !chunks[chunks.length - 1]!.endsWith('le')
  ) {
    const tail = chunks.pop()!;
    chunks[chunks.length - 1] += tail;
  }

  if (chunks.length <= 1) {
    return [{ text: word, stressed: true }];
  }

  // Heuristic primary stress rules for English suffixes
  let stressIndex = 0;
  if (/(?:tion|sion|ic|ical|ial|ian|ious)$/i.test(lower) && chunks.length >= 2) {
    stressIndex = chunks.length - 2;
  } else if (/(?:ity|ety|ogy|phy|graphy|meter|cy|ty)$/i.test(lower) && chunks.length >= 3) {
    stressIndex = chunks.length - 3;
  } else if (/^(?:re|un|in|im|dis|con|com|pre|pro|ex|de|be|a)/i.test(lower) && chunks.length >= 2) {
    stressIndex = 1;
  }

  return chunks.map((chunk, idx) => ({
    text: idx === stressIndex ? chunk.toUpperCase() : chunk,
    stressed: idx === stressIndex,
  }));
}

/**
 * Splits a single word into stressed/unstressed syllables using the curated dictionary first,
 * then graceful morphological & rule-based fallback.
 */
export function splitWordIntoStressedSyllables(
  rawWord: string
): StressedSyllable[] {
  const clean = rawWord.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (!clean) return [];
  const lower = clean.toLowerCase();

  const direct = CURATED_STRESS_DICTIONARY[lower];
  if (direct) {
    return direct.map((syl) => ({
      text: syl,
      stressed: syl === syl.toUpperCase() && /[A-Z]/.test(syl),
    }));
  }

  // Simple plural/past stem lookup
  if (lower.endsWith('s') && CURATED_STRESS_DICTIONARY[lower.slice(0, -1)]) {
    const base = CURATED_STRESS_DICTIONARY[lower.slice(0, -1)]!;
    return base.map((syl, idx) => {
      const text = idx === base.length - 1 ? `${syl}s` : syl;
      return {
        text,
        stressed: syl === syl.toUpperCase() && /[A-Z]/.test(syl),
      };
    });
  }

  return heuristicSyllabify(clean);
}

/**
 * Breaks a full English sentence into rhythmic stress bubbles.
 */
export function analyzeSentenceStressBubbles(
  sentence: string
): WordStressBubble[] {
  const tokens = sentence
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);

  return tokens
    .map((rawWord) => {
      const cleanWord = rawWord.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
      if (!cleanWord) return null;
      const lower = cleanWord.toLowerCase();
      const isFunctionWord = FUNCTION_WORDS.has(lower);
      const syllables = isFunctionWord
        ? [{ text: lower, stressed: false }]
        : splitWordIntoStressedSyllables(cleanWord);

      return {
        rawWord,
        cleanWord,
        isFunctionWord,
        syllables,
      };
    })
    .filter((item): item is WordStressBubble => item !== null);
}

/**
 * Lightweight time-domain autocorrelation pitch estimator bounded to human speech [75Hz..420Hz].
 * Intended as a responsive visual guide for relative intonation contour (not clinical phonetics).
 */
export function detectPitchAutocorrelation(
  samples: Float32Array,
  sampleRate: number
): PitchDetectionResult {
  const size = samples.length;
  if (size < 64 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return { frequencyHz: null, rms: 0, clarity: 0 };
  }

  // 1. Compute RMS energy & remove DC offset
  let mean = 0;
  for (let i = 0; i < size; i += 1) {
    mean += samples[i]!;
  }
  mean /= size;

  let sumSq = 0;
  for (let i = 0; i < size; i += 1) {
    const v = samples[i]! - mean;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / size);

  if (rms < 0.014) {
    return { frequencyHz: null, rms, clarity: 0 };
  }

  // 2. Search autocorrelation lag within human voice F0 range [75Hz..420Hz]
  const minLag = Math.max(16, Math.floor(sampleRate / 420));
  const maxLag = Math.min(Math.floor(size / 2), Math.floor(sampleRate / 75));
  if (maxLag <= minLag) {
    return { frequencyHz: null, rms, clarity: 0 };
  }

  let bestLag = -1;
  let bestCorr = 0;
  const correlations = new Float32Array(maxLag + 1);

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let cross = 0;
    let energyA = 0;
    let energyB = 0;
    const limit = size - lag;
    for (let i = 0; i < limit; i += 1) {
      const a = samples[i]! - mean;
      const b = samples[i + lag]! - mean;
      cross += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const denom = Math.sqrt(energyA * energyB);
    const corr = denom > 0 ? cross / denom : 0;
    correlations[lag] = corr;

    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag === -1 || bestCorr < 0.48) {
    return { frequencyHz: null, rms, clarity: bestCorr };
  }

  // 3. Parabolic interpolation around bestLag for smoother pitch contour
  let refinedLag = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const y0 = correlations[bestLag - 1]!;
    const y1 = correlations[bestLag]!;
    const y2 = correlations[bestLag + 1]!;
    const denom = 2 * (2 * y1 - y0 - y2);
    if (Math.abs(denom) > 1e-6) {
      refinedLag = bestLag + (y2 - y0) / denom;
    }
  }

  const frequencyHz = sampleRate / refinedLag;
  if (!Number.isFinite(frequencyHz) || frequencyHz < 70 || frequencyHz > 450) {
    return { frequencyHz: null, rms, clarity: bestCorr };
  }

  return {
    frequencyHz: Number(frequencyHz.toFixed(1)),
    rms,
    clarity: Number(bestCorr.toFixed(3)),
  };
}

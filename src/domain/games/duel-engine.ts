import { Card } from '@/core/entities/flashcard.entity';

export type DuelBotDifficulty = 'easy' | 'medium' | 'hard';

export interface DuelBotProfile {
  id: DuelBotDifficulty;
  labelVi: string;
  botName: string;
  /** Average seconds to answer/destroy one item */
  avgActionSec: number;
  accuracy: number;
  badgeClass: string;
}

export const DUEL_BOT_PROFILES: Record<DuelBotDifficulty, DuelBotProfile> = {
  easy: {
    id: 'easy',
    labelVi: 'Dễ (Khởi động)',
    botName: '🤖 Mèo Tập Sự (Bot)',
    avgActionSec: 4.8,
    accuracy: 0.72,
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  medium: {
    id: 'medium',
    labelVi: 'Trung bình (Cân sức)',
    botName: '🤖 Mèo Đeo Kính (Bot)',
    avgActionSec: 3.3,
    accuracy: 0.84,
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  hard: {
    id: 'hard',
    labelVi: 'Khó (Thử thách)',
    botName: '🤖 Mèo Bản Xứ (Bot)',
    avgActionSec: 2.35,
    accuracy: 0.93,
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
};

export interface DuelWordCard {
  id: string;
  frontText: string;
  backText: string;
  ipa: string | null;
  partOfSpeech: string | null;
}

export interface DuelTargetQuestion {
  index: number;
  cardId: string;
  promptWord: string;
  ipa: string | null;
  partOfSpeech: string | null;
  options: string[];
  correctIndex: number;
}

export interface FallingBombWord {
  uid: string;
  word: string;
  meaningVi: string;
  ipa: string | null;
  laneX: number; // 12..88 (%)
  y: number; // 0..100 (%)
  speed: number; // % per second (strictly capped)
  isGolden: boolean;
  isAttackBomb: boolean;
}

export const TUG_OF_WAR_WIN_THRESHOLD = 100;
export const WORD_BOMB_MAX_SPEED = 19.5; // Hard ceiling so incoming bombs never become impossible
export const WORD_BOMB_BASE_SPEED = 8.4;

/**
 * Deterministic Mulberry32 PRNG so both peers share identical word order & questions from a single seed.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: ReadonlyArray<T>, seed: number): T[] {
  const copy = [...items];
  const rng = createSeededRng(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function normalizeDuelCards(cards: Card[]): DuelWordCard[] {
  const seen = new Set<string>();
  const clean: DuelWordCard[] = [];
  for (const c of cards) {
    const front = c.frontText.trim();
    const back = c.backText.trim();
    if (!front || !back || front.length > 26) continue;
    const key = front.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      id: c.id,
      frontText: front,
      backText: back,
      ipa: c.ipa ?? null,
      partOfSpeech: c.partOfSpeech ?? null,
    });
  }
  return clean;
}

export const FALLBACK_DUEL_WORDS: DuelWordCard[] = [
  { id: 'fb-1', frontText: 'achieve', backText: 'đạt được, hoàn thành', ipa: '/əˈtʃiːv/', partOfSpeech: 'verb' },
  { id: 'fb-2', frontText: 'benefit', backText: 'lợi ích, mang lại lợi ích', ipa: '/ˈbenɪfɪt/', partOfSpeech: 'noun' },
  { id: 'fb-3', frontText: 'confident', backText: 'tự tin', ipa: '/ˈkɒnfɪdənt/', partOfSpeech: 'adjective' },
  { id: 'fb-4', frontText: 'deadline', backText: 'hạn chót', ipa: '/ˈdedlaɪn/', partOfSpeech: 'noun' },
  { id: 'fb-5', frontText: 'efficient', backText: 'hiệu quả, năng suất', ipa: '/ɪˈfɪʃənt/', partOfSpeech: 'adjective' },
  { id: 'fb-6', frontText: 'flexible', backText: 'linh hoạt', ipa: '/ˈfleksəbəl/', partOfSpeech: 'adjective' },
  { id: 'fb-7', frontText: 'generate', backText: 'tạo ra, phát sinh', ipa: '/ˈdʒenəreɪt/', partOfSpeech: 'verb' },
  { id: 'fb-8', frontText: 'habit', backText: 'thói quen', ipa: '/ˈhæbɪt/', partOfSpeech: 'noun' },
  { id: 'fb-9', frontText: 'improve', backText: 'cải thiện, nâng cao', ipa: '/ɪmˈpruːv/', partOfSpeech: 'verb' },
  { id: 'fb-10', frontText: 'journey', backText: 'hành trình, chuyến đi', ipa: '/ˈdʒɜːrni/', partOfSpeech: 'noun' },
  { id: 'fb-11', frontText: 'knowledge', backText: 'kiến thức, tri thức', ipa: '/ˈnɒlɪdʒ/', partOfSpeech: 'noun' },
  { id: 'fb-12', frontText: 'launch', backText: 'ra mắt, khởi chạy', ipa: '/lɔːntʃ/', partOfSpeech: 'verb' },
  { id: 'fb-13', frontText: 'maintain', backText: 'duy trì, bảo dưỡng', ipa: '/meɪnˈteɪn/', partOfSpeech: 'verb' },
  { id: 'fb-14', frontText: 'negotiate', backText: 'đàm phán, thương lượng', ipa: '/nɪˈɡoʊʃieɪt/', partOfSpeech: 'verb' },
  { id: 'fb-15', frontText: 'opportunity', backText: 'cơ hội', ipa: '/ˌɒpərˈtuːnəti/', partOfSpeech: 'noun' },
  { id: 'fb-16', frontText: 'priority', backText: 'sự ưu tiên', ipa: '/praɪˈɒrəti/', partOfSpeech: 'noun' },
  { id: 'fb-17', frontText: 'reliable', backText: 'đáng tin cậy', ipa: '/rɪˈlaɪəbəl/', partOfSpeech: 'adjective' },
  { id: 'fb-18', frontText: 'strategy', backText: 'chiến lược', ipa: '/ˈstrætədʒi/', partOfSpeech: 'noun' },
  { id: 'fb-19', frontText: 'translate', backText: 'dịch thuật', ipa: '/trænzˈleɪt/', partOfSpeech: 'verb' },
  { id: 'fb-20', frontText: 'upgrade', backText: 'nâng cấp', ipa: '/ʌpˈɡreɪd/', partOfSpeech: 'verb' },
];

/**
 * Generates an identical 10-question Target Range Duel quiz on both Host & Guest using shared `seed`.
 */
export function buildSeededTargetRangeQuestions(
  sourceCards: DuelWordCard[],
  seed: number,
  count = 10
): DuelTargetQuestion[] {
  const pool =
    sourceCards.length >= 4 ? sourceCards : [...sourceCards, ...FALLBACK_DUEL_WORDS];
  const shuffled = seededShuffle(pool, seed);
  const picked = shuffled.slice(0, Math.min(count, shuffled.length));

  return picked.map((target, idx) => {
    const others = seededShuffle(
      pool.filter((c) => c.id !== target.id && c.backText !== target.backText),
      seed + (idx + 1) * 7919
    ).slice(0, 3);

    const rawOptions = [target.backText, ...others.map((o) => o.backText)];
    const options = seededShuffle(rawOptions, seed + (idx + 1) * 104729);
    const correctIndex = options.indexOf(target.backText);

    return {
      index: idx,
      cardId: target.id,
      promptWord: target.frontText,
      ipa: target.ipa,
      partOfSpeech: target.partOfSpeech,
      options,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
    };
  });
}

/**
 * Generates a deterministic Word Bomb stream so both players face matching words.
 */
export function buildSeededWordBombQueue(
  sourceCards: DuelWordCard[],
  seed: number
): DuelWordCard[] {
  const singleOrShort = sourceCards.filter(
    (c) => /^[a-zA-Z][a-zA-Z\s'-]{1,18}$/.test(c.frontText)
  );
  const base =
    singleOrShort.length >= 12 ? singleOrShort : FALLBACK_DUEL_WORDS;
  return seededShuffle(base, seed ^ 0x5f3759df);
}

/**
 * Computes bounded falling speed for normal words vs incoming ATTACK_BOMB words.
 */
export function computeSafeWordBombSpeed(
  elapsedSec: number,
  isAttackBomb: boolean,
  intensity = 1
): number {
  const waveRamp = Math.min(5.2, elapsedSec * 0.055);
  const attackBoost = isAttackBomb ? Math.min(4.6, 2.2 + intensity * 0.8) : 0;
  return Math.min(
    WORD_BOMB_MAX_SPEED,
    Number((WORD_BOMB_BASE_SPEED + waveRamp + attackBoost).toFixed(2))
  );
}

/**
 * Clamps Tug-of-War meter to [-100, +100]. +100 = You win, -100 = Opponent wins.
 */
export function clampTugPosition(value: number): number {
  return Math.max(
    -TUG_OF_WAR_WIN_THRESHOLD,
    Math.min(TUG_OF_WAR_WIN_THRESHOLD, Math.round(value))
  );
}

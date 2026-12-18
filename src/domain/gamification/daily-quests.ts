export const MAX_STREAK_FREEZE_TICKETS = 3;

export type DailyQuestId =
  | 'flashcards_10'
  | 'reading_or_dictation_1'
  | 'active_practice_1';

export interface DailyQuestItem {
  id: DailyQuestId;
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
  href: string;
  ctaLabel: string;
  iconKey: 'flashcards' | 'reading' | 'practice';
}

export type LuckyChestRewardType =
  | 'streak_freeze'
  | 'cat_accessory'
  | 'rare_cat_meme';

export interface LuckyChestReward {
  id: string;
  type: LuckyChestRewardType;
  title: string;
  description: string;
  badgeEmoji: string;
  rewardKey: string;
}

export interface DailyActivitySnapshot {
  dateStr: string;
  cardsReviewedToday: number;
  readingCompletedToday: number;
  quizzesOrGamesToday: number;
  journalWrittenToday: number;
}

export interface StoredQuestState {
  questDate: string;
  chestClaimedDate: string | null;
  streakFreezeTickets: number;
  unlockedRewards: string[];
  lastReward: LuckyChestReward | null;
}

export const COLLECTIBLE_REWARDS_CATALOG: LuckyChestReward[] = [
  {
    id: 'reward-freeze-ticket',
    type: 'streak_freeze',
    title: '+1 Vé Đóng Băng Streak',
    description:
      'Tự động bảo vệ chuỗi ngày học của bạn nếu lỡ bận nghỉ đúng 1 ngày (tối đa tích trữ 3 vé).',
    badgeEmoji: '❄️',
    rewardKey: 'streak-freeze',
  },
  {
    id: 'reward-acc-crown',
    type: 'cat_accessory',
    title: 'Phụ kiện Mèo: Vương Miện Vàng',
    description: 'Mở khóa vương miện phát sáng cho Bạn Đồng Hành Mèo trên Dashboard & Hồ sơ.',
    badgeEmoji: '👑',
    rewardKey: 'golden-crown',
  },
  {
    id: 'reward-acc-halo',
    type: 'cat_accessory',
    title: 'Phụ kiện Mèo: Vòng Hào Quang Cực Quang',
    description: 'Vòng ánh sáng cực quang xanh ngọc bay phía trên Mèo Đồng Hành.',
    badgeEmoji: '✨',
    rewardKey: 'aurora-halo',
  },
  {
    id: 'reward-acc-bowtie',
    type: 'cat_accessory',
    title: 'Phụ kiện Mèo: Nơ Cổ Hoàng Gia',
    description: 'Mở khóa huy hiệu nơ cổ học giả hiếm trong bộ sưu tập Mèo Đồng Hành.',
    badgeEmoji: '🎀',
    rewardKey: 'royal-bowtie',
  },
  {
    id: 'reward-meme-galaxy',
    type: 'rare_cat_meme',
    title: 'Meme Mèo Hiếm: Galaxy Brain Cat',
    description: '“Khi bạn nhớ được từ vựng C1 ngay giữa lúc nói tiếng Anh!”',
    badgeEmoji: '🌌',
    rewardKey: 'meme:galaxy-cat',
  },
  {
    id: 'reward-meme-professor',
    type: 'rare_cat_meme',
    title: 'Meme Mèo Hiếm: Professor Whiskers',
    description: '“Phân biệt affect và effect chuẩn 100% không cần tra từ điển!”',
    badgeEmoji: '🎓',
    rewardKey: 'meme:professor-cat',
  },
  {
    id: 'reward-meme-polyglot',
    type: 'rare_cat_meme',
    title: 'Meme Mèo Hiếm: Polyglot Cool Cat',
    description: '“Học đều 3 nhiệm vụ mỗi ngày — tiếng Anh tự ngấm lúc nào không hay!”',
    badgeEmoji: '😎',
    rewardKey: 'meme:polyglot-cat',
  },
];

function dateHash(dateStr: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates 3 stable daily quests for YYYY-MM-DD backed by real learner activity.
 */
export function buildDailyQuestsForDate(
  snapshot: DailyActivitySnapshot
): DailyQuestItem[] {
  const seed = dateHash(snapshot.dateStr);
  const flashVariant = seed % 2 === 0;
  const practiceVariant = seed % 3;

  const cardsCurrent = Math.min(10, Math.max(0, snapshot.cardsReviewedToday));
  const readingCurrent = Math.min(
    1,
    Math.max(0, snapshot.readingCompletedToday)
  );
  const activePracticeRaw =
    snapshot.quizzesOrGamesToday + snapshot.journalWrittenToday;
  const practiceCurrent = Math.min(1, Math.max(0, activePracticeRaw));

  const quest1: DailyQuestItem = {
    id: 'flashcards_10',
    title: flashVariant ? 'Ôn 10 thẻ Flashcard' : 'Học 10 từ vựng mới',
    description: 'Giữ nhịp lặp lại ngắt quãng SM-2 trên bất kỳ bộ thẻ nào.',
    current: cardsCurrent,
    target: 10,
    completed: cardsCurrent >= 10,
    href: '/flashcards',
    ctaLabel: 'Ôn Flashcard',
    iconKey: 'flashcards',
  };

  const quest2: DailyQuestItem = {
    id: 'reading_or_dictation_1',
    title: 'Hoàn thành 1 Bài Đọc hoặc Nghe Điền Từ',
    description: 'Đọc bài phân cấp A1–C2 hoặc hoàn thành chế độ Nghe Điền Từ.',
    current: readingCurrent,
    target: 1,
    completed: readingCurrent >= 1,
    href: '/reading',
    ctaLabel: 'Mở Bài Đọc',
    iconKey: 'reading',
  };

  const quest3Meta =
    practiceVariant === 0
      ? {
          title: 'Chơi 1 ván Mini-Game hoặc lưu 1 bài Nhật Ký',
          description:
            'Bắn Mục Tiêu, Ghép Câu, Từ Dễ Nhầm hoặc viết 15+ từ trong Nhật Ký.',
          href: '/games',
          ctaLabel: 'Vào Mini-Game',
        }
      : practiceVariant === 1
      ? {
          title: 'Lưu 1 bài Nhật Ký viết ngắn hoặc hoàn thành 1 Mini-Game',
          description:
            'Viết đoạn 3–5 câu lồng ghép 3 từ SM-2 hoặc làm 1 bài test nhanh.',
          href: '/journal',
          ctaLabel: 'Viết Nhật Ký',
        }
      : {
          title: 'Sửa lỗi sai / Luyện phát âm hoặc chơi 1 Mini-Game',
          description:
            'Ôn lại thẻ sai, luyện đọc câu trong Phòng Phát Âm hoặc chơi 1 ván game.',
          href: '/speaking',
          ctaLabel: 'Luyện ngay',
        };

  const quest3: DailyQuestItem = {
    id: 'active_practice_1',
    title: quest3Meta.title,
    description: quest3Meta.description,
    current: practiceCurrent,
    target: 1,
    completed: practiceCurrent >= 1,
    href: quest3Meta.href,
    ctaLabel: quest3Meta.ctaLabel,
    iconKey: 'practice',
  };

  return [quest1, quest2, quest3];
}

export function rollLuckyChestReward(
  currentState: StoredQuestState,
  rng: () => number = Math.random
): {
  reward: LuckyChestReward;
  nextState: StoredQuestState;
} {
  const canGrantFreeze =
    currentState.streakFreezeTickets < MAX_STREAK_FREEZE_TICKETS;
  const lockedCollectibles = COLLECTIBLE_REWARDS_CATALOG.filter(
    (r) =>
      r.type !== 'streak_freeze' &&
      !currentState.unlockedRewards.includes(r.rewardKey)
  );

  const candidates: LuckyChestReward[] = [];
  const freezeReward = COLLECTIBLE_REWARDS_CATALOG[0];

  if (canGrantFreeze) {
    // Give Streak Freeze a generous 50% weight when user has < 3 tickets
    candidates.push(freezeReward, freezeReward);
  }
  if (lockedCollectibles.length > 0) {
    candidates.push(...lockedCollectibles);
  }
  if (candidates.length === 0) {
    candidates.push(freezeReward);
  }

  const picked = candidates[Math.floor(rng() * candidates.length)] ?? freezeReward;

  const nextTickets =
    picked.type === 'streak_freeze'
      ? Math.min(MAX_STREAK_FREEZE_TICKETS, currentState.streakFreezeTickets + 1)
      : currentState.streakFreezeTickets;

  const nextUnlocked =
    picked.type !== 'streak_freeze' &&
    !currentState.unlockedRewards.includes(picked.rewardKey)
      ? [...currentState.unlockedRewards, picked.rewardKey]
      : currentState.unlockedRewards;

  return {
    reward: picked,
    nextState: {
      questDate: currentState.questDate,
      chestClaimedDate: currentState.questDate,
      streakFreezeTickets: nextTickets,
      unlockedRewards: nextUnlocked,
      lastReward: picked,
    },
  };
}

export function getQuestStorageKey(userId: string): string {
  return `linguacore_daily_quests_v1_${userId}`;
}

export function loadLocalQuestState(
  userId: string,
  todayStr: string
): StoredQuestState {
  const empty: StoredQuestState = {
    questDate: todayStr,
    chestClaimedDate: null,
    streakFreezeTickets: 0,
    unlockedRewards: [],
    lastReward: null,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(getQuestStorageKey(userId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StoredQuestState>;
    return {
      questDate: todayStr,
      chestClaimedDate: parsed.chestClaimedDate ?? null,
      streakFreezeTickets: Math.min(
        MAX_STREAK_FREEZE_TICKETS,
        Math.max(0, Number(parsed.streakFreezeTickets ?? 0))
      ),
      unlockedRewards: Array.isArray(parsed.unlockedRewards)
        ? parsed.unlockedRewards.filter((x): x is string => typeof x === 'string')
        : [],
      lastReward: parsed.lastReward ?? null,
    };
  } catch {
    return empty;
  }
}

export function saveLocalQuestState(
  userId: string,
  state: StoredQuestState
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getQuestStorageKey(userId),
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function extractCompanionAccessories(unlockedRewards: string[]): string[] {
  return unlockedRewards.filter((k) => !k.startsWith('meme:'));
}

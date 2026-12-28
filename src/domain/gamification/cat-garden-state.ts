export type CatGardenCefr = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type GardenSlotId =
  | 'window'
  | 'furniture'
  | 'plant-lamp'
  | 'cat-accessory';

export interface CatGardenStage {
  cefr: CatGardenCefr;
  titleVi: string;
  subtitleVi: string;
  minCards: number;
  nextThreshold: number | null;
  furPrimary: string;
  furSecondary: string;
  auraColor: string;
}

export interface CatGardenItem {
  id: string;
  slot: GardenSlotId;
  nameVi: string;
  descriptionVi: string;
  costFish: number;
  starter?: boolean;
  requiredCefr?: CatGardenCefr;
}

export interface CatGardenLearningMetrics {
  totalMasteredCards: number;
  currentStreak: number;
  studyDaysCount: number;
  totalCardsReviewed: number;
  timeboxCompleted: number;
  quizBestScoreSum: number;
}

export interface CatGardenSavedState {
  unlockedIds: string[];
  equipped: Partial<Record<GardenSlotId, string | null>>;
  spentFish: number;
  claimedCheckinDates: string[];
}

export const CAT_GARDEN_STORAGE_KEY = 'linguacore_cat_garden_v1';

export const GARDEN_SLOT_LABELS: Record<GardenSlotId, string> = {
  window: 'Nền cửa sổ',
  furniture: 'Nội thất',
  'plant-lamp': 'Cây & Đèn',
  'cat-accessory': 'Phụ kiện cho Mèo',
};

export const CAT_GARDEN_STAGES: readonly CatGardenStage[] = [
  {
    cefr: 'A1',
    titleVi: 'Mèo Tập Sự',
    subtitleVi: 'Vừa đặt chân vào thế giới tiếng Anh, tò mò với từng từ mới.',
    minCards: 0,
    nextThreshold: 30,
    furPrimary: '#fdba74',
    furSecondary: '#ffedd5',
    auraColor: '#f59e0b',
  },
  {
    cefr: 'A2',
    titleVi: 'Mèo Chăm Chỉ',
    subtitleVi: 'Đã quen nhịp ôn thẻ hằng ngày và bắt đầu nối câu tự tin.',
    minCards: 30,
    nextThreshold: 100,
    furPrimary: '#fb923c',
    furSecondary: '#fff7ed',
    auraColor: '#0ea5e9',
  },
  {
    cefr: 'B1',
    titleVi: 'Mèo Đọc Sách',
    subtitleVi: 'Đọc hiểu truyện ngắn, báo chí và thảo luận mượt mà.',
    minCards: 100,
    nextThreshold: 250,
    furPrimary: '#cbd5e1',
    furSecondary: '#f8fafc',
    auraColor: '#10b981',
  },
  {
    cefr: 'B2',
    titleVi: 'Mèo Du Học',
    subtitleVi: 'Tự tin tranh luận học thuật, phỏng vấn và viết email chuyên nghiệp.',
    minCards: 250,
    nextThreshold: 500,
    furPrimary: '#a5b4fc',
    furSecondary: '#eef2ff',
    auraColor: '#6366f1',
  },
  {
    cefr: 'C1',
    titleVi: 'Mèo Thông Thái',
    subtitleVi: 'Nắm trọn sắc thái ẩn ý, thành ngữ và đảo ngữ nâng cao.',
    minCards: 500,
    nextThreshold: 1000,
    furPrimary: '#fde047',
    furSecondary: '#fefce8',
    auraColor: '#8b5cf6',
  },
  {
    cefr: 'C2',
    titleVi: 'Mèo Học Giả',
    subtitleVi: 'Đỉnh cao thông thạo — tư duy song ngữ tự nhiên như người bản xứ.',
    minCards: 1000,
    nextThreshold: null,
    furPrimary: '#6ee7b7',
    furSecondary: '#ecfdf5',
    auraColor: '#10b981',
  },
];

export const CAT_GARDEN_ITEMS: readonly CatGardenItem[] = [
  // Slot 1: Nền cửa sổ (5 items)
  {
    id: 'win-sunny-sky',
    slot: 'window',
    nameVi: 'Cửa sổ nắng sớm',
    descriptionVi: 'Bầu trời xanh dịu nhẹ cùng những đám mây trôi thanh bình.',
    costFish: 0,
    starter: true,
  },
  {
    id: 'win-rainy-glass',
    slot: 'window',
    nameVi: 'Cửa sổ ngắm mưa',
    descriptionVi: 'Từng giọt mưa rơi êm dịu trên kính — hợp học nghe & Lofi.',
    costFish: 45,
  },
  {
    id: 'win-winter-snow',
    slot: 'window',
    nameVi: 'Cửa sổ tuyết rơi',
    descriptionVi: 'Khung cảnh rừng thông phủ tuyết lấp lánh mùa đông.',
    costFish: 75,
  },
  {
    id: 'win-sakura-breeze',
    slot: 'window',
    nameVi: 'Khung cửa hoa anh đào',
    descriptionVi: 'Cánh hoa đào hồng bay nhẹ qua ban công mùa xuân.',
    costFish: 90,
  },
  {
    id: 'win-aurora-night',
    slot: 'window',
    nameVi: 'Đêm cực quang Bắc Cực',
    descriptionVi: 'Dải cực quang xanh ngọc uốn lượn giữa bầu trời sao.',
    costFish: 140,
  },

  // Slot 2: Nội thất (5 items)
  {
    id: 'furn-wood-bookshelf',
    slot: 'furniture',
    nameVi: 'Kệ sách gỗ sồi',
    descriptionVi: 'Kệ sách gọn gàng đầy từ điển Oxford và tiểu thuyết tiếng Anh.',
    costFish: 0,
    starter: true,
  },
  {
    id: 'furn-round-rug',
    slot: 'furniture',
    nameVi: 'Thảm tròn dệt ấm',
    descriptionVi: 'Chiếc thảm họa tiết tròn êm ái ngay dưới đệm ngồi của Mèo.',
    costFish: 40,
  },
  {
    id: 'furn-tea-table',
    slot: 'furniture',
    nameVi: 'Bàn trà & Cốc trà nóng',
    descriptionVi: 'Bàn gỗ thấp có cốc trà hoa cúc bốc khói ấm áp.',
    costFish: 65,
  },
  {
    id: 'furn-vinyl-player',
    slot: 'furniture',
    nameVi: 'Máy phát đĩa than cổ điển',
    descriptionVi: 'Xoay nhẹ đĩa vinyl phát nhạc jazz/lofi thư giãn.',
    costFish: 110,
  },
  {
    id: 'furn-cozy-cushion',
    slot: 'furniture',
    nameVi: 'Gối tựa nhung ngọc lục bảo',
    descriptionVi: 'Gối êm chuẩn phòng học Notion giúp ngồi tập trung lâu hơn.',
    costFish: 85,
  },

  // Slot 3: Cây & Đèn (5 items)
  {
    id: 'pl-warm-desk-lamp',
    slot: 'plant-lamp',
    nameVi: 'Đèn bàn ánh vàng ấm',
    descriptionVi: 'Ánh đèn học dịu mắt bảo vệ thị lực trong phiên học tối.',
    costFish: 0,
    starter: true,
  },
  {
    id: 'pl-pothos-pot',
    slot: 'plant-lamp',
    nameVi: 'Chậu trầu bà xanh mướt',
    descriptionVi: 'Dây lá xanh tươi mang cảm giác thiên nhiên vào góc học tập.',
    costFish: 35,
  },
  {
    id: 'pl-mini-cactus',
    slot: 'plant-lamp',
    nameVi: 'Chậu xương rồng nở hoa',
    descriptionVi: 'Bền bỉ vượt nắng gió như chuỗi Streak không đứt quãng của bạn.',
    costFish: 50,
  },
  {
    id: 'pl-fairy-lantern',
    slot: 'plant-lamp',
    nameVi: 'Đèn lồng giấy hổ phách',
    descriptionVi: 'Tỏa quầng sáng vàng mật ong thư thái khắp căn phòng.',
    costFish: 95,
  },
  {
    id: 'pl-bonsai-tree',
    slot: 'plant-lamp',
    nameVi: 'Cây Bonsai Thiền Định',
    descriptionVi: 'Biểu tượng của sự kiên nhẫn và chiều sâu ngôn ngữ.',
    costFish: 130,
  },

  // Slot 4: Phụ kiện cho Mèo (5 items)
  {
    id: 'acc-round-glasses',
    slot: 'cat-accessory',
    nameVi: 'Kính tròn học giả',
    descriptionVi: 'Gọng kính tròn cổ điển toát khí chất đọc hiểu chuẩn C1.',
    costFish: 30,
  },
  {
    id: 'acc-winter-scarf',
    slot: 'cat-accessory',
    nameVi: 'Khăn len mùa đông',
    descriptionVi: 'Chiếc khăn len sọc đỏ ấm áp giữ cổ trong ngày tuyết rơi.',
    costFish: 55,
  },
  {
    id: 'acc-lofi-headphones',
    slot: 'cat-accessory',
    nameVi: 'Tai nghe Lofi Studio',
    descriptionVi: 'Đeo tai nghe chống ồn luyện Shadowing & Audio Commute.',
    costFish: 80,
  },
  {
    id: 'acc-hot-tea-mug',
    slot: 'cat-accessory',
    nameVi: 'Cốc Matcha Latte cầm tay',
    descriptionVi: 'Cốc matcha bốc khói nhẹ giữ tỉnh táo cho mỗi phiên 25 phút.',
    costFish: 70,
  },
  {
    id: 'acc-grad-cap',
    slot: 'cat-accessory',
    nameVi: 'Mũ tốt nghiệp Học Giả',
    descriptionVi: 'Vương miện học thuật dành cho chú mèo chinh phục mọi kỳ thi.',
    costFish: 150,
  },
];

export const CAT_ENCOURAGEMENT_QUOTES: ReadonlyArray<{
  en: string;
  vi: string;
}> = [
  {
    en: 'Meow! Even five minutes of English today keeps your brain sharp!',
    vi: 'Meo! Chỉ 5 phút tiếng Anh hôm nay cũng giúp trí nhớ bạn sắc bén hơn!',
  },
  {
    en: 'Small daily habits build giant fluency — proud of you!',
    vi: 'Thói quen nhỏ mỗi ngày xây nên sự trôi chảy vượt bậc — tự hào về bạn!',
  },
  {
    en: 'Mistakes are just clues showing what to master next.',
    vi: 'Lỗi sai chỉ là manh mối chỉ ra điều bạn sắp làm chủ tiếp theo thôi.',
  },
  {
    en: 'Purr-fect pace! Take a sip of water and review three more cards.',
    vi: 'Nhịp học tuyệt hảo! Uống ngụm nước rồi ôn thêm ba thẻ nữa nhé.',
  },
  {
    en: 'Consistency beats perfection every single week!',
    vi: 'Sự đều đặn luôn đánh bại sự hoàn hảo mỗi tuần!',
  },
  {
    en: 'Your future fluent self is cheering for you right now!',
    vi: 'Phiên bản nói tiếng Anh lưu loát của bạn ở tương lai đang cổ vũ bạn đấy!',
  },
];

export function createDefaultCatGardenState(): CatGardenSavedState {
  const starterIds = CAT_GARDEN_ITEMS.filter((i) => i.starter).map((i) => i.id);
  return {
    unlockedIds: starterIds,
    equipped: {
      window: 'win-sunny-sky',
      furniture: 'furn-wood-bookshelf',
      'plant-lamp': 'pl-warm-desk-lamp',
      'cat-accessory': null,
    },
    spentFish: 0,
    claimedCheckinDates: [],
  };
}

export function resolveCatGardenStage(totalMasteredCards: number): {
  stage: CatGardenStage;
  stageIndex: number;
  progressPercent: number;
  cardsToNext: number;
} {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalMasteredCards) ? totalMasteredCards : 0));
  let idx = 0;
  for (let i = CAT_GARDEN_STAGES.length - 1; i >= 0; i -= 1) {
    if (safe >= CAT_GARDEN_STAGES[i]!.minCards) {
      idx = i;
      break;
    }
  }
  const stage = CAT_GARDEN_STAGES[idx]!;
  if (stage.nextThreshold === null) {
    return { stage, stageIndex: idx, progressPercent: 100, cardsToNext: 0 };
  }
  const span = Math.max(1, stage.nextThreshold - stage.minCards);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safe - stage.minCards) / span) * 100))
  );
  return {
    stage,
    stageIndex: idx,
    progressPercent,
    cardsToNext: Math.max(0, stage.nextThreshold - safe),
  };
}

export function computeLearningRewards(
  metrics: CatGardenLearningMetrics,
  claimedCheckinCount = 0
): {
  totalEarnedFish: number;
  seedsEarned: number;
  breakdown: {
    starterGift: number;
    fromMastered: number;
    fromStreak: number;
    fromStudyDays: number;
    fromPractice: number;
    fromCheckins: number;
  };
} {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

  const starterGift = 60; // Generous welcome fish so new learners can buy their first accessory immediately
  const fromMastered = safe(metrics.totalMasteredCards) * 3;
  const fromStreak = safe(metrics.currentStreak) * 15;
  const fromStudyDays = safe(metrics.studyDaysCount) * 10;
  const fromPractice =
    Math.min(300, Math.floor(safe(metrics.totalCardsReviewed) / 5)) +
    safe(metrics.timeboxCompleted) * 20 +
    Math.min(250, Math.floor(safe(metrics.quizBestScoreSum) / 4));
  const fromCheckins = safe(claimedCheckinCount) * 25;

  const totalEarnedFish =
    starterGift +
    fromMastered +
    fromStreak +
    fromStudyDays +
    fromPractice +
    fromCheckins;

  const seedsEarned =
    3 +
    Math.floor(safe(metrics.totalMasteredCards) / 10) +
    safe(metrics.studyDaysCount) +
    safe(metrics.currentStreak);

  return {
    totalEarnedFish,
    seedsEarned,
    breakdown: {
      starterGift,
      fromMastered,
      fromStreak,
      fromStudyDays,
      fromPractice,
      fromCheckins,
    },
  };
}

export function sanitizeCatGardenState(raw: unknown): CatGardenSavedState {
  const defaults = createDefaultCatGardenState();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const validIds = new Set(CAT_GARDEN_ITEMS.map((i) => i.id));
  const starterIds = defaults.unlockedIds;

  const unlockedSet = new Set<string>(starterIds);
  if (Array.isArray(obj.unlockedIds)) {
    for (const id of obj.unlockedIds) {
      if (typeof id === 'string' && validIds.has(id)) {
        unlockedSet.add(id);
      }
    }
  }

  const equipped: Partial<Record<GardenSlotId, string | null>> = {
    ...defaults.equipped,
  };
  if (obj.equipped && typeof obj.equipped === 'object') {
    const eqObj = obj.equipped as Record<string, unknown>;
    const slots: GardenSlotId[] = [
      'window',
      'furniture',
      'plant-lamp',
      'cat-accessory',
    ];
    for (const slot of slots) {
      const val = eqObj[slot];
      if (val === null) {
        equipped[slot] = null;
      } else if (typeof val === 'string' && unlockedSet.has(val)) {
        const item = CAT_GARDEN_ITEMS.find((i) => i.id === val);
        if (item && item.slot === slot) {
          equipped[slot] = val;
        }
      }
    }
  }

  const spentFish =
    typeof obj.spentFish === 'number' &&
    Number.isFinite(obj.spentFish) &&
    obj.spentFish >= 0
      ? Math.floor(obj.spentFish)
      : 0;

  const claimedCheckinDates = Array.isArray(obj.claimedCheckinDates)
    ? obj.claimedCheckinDates
        .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
        .slice(-90)
    : [];

  return {
    unlockedIds: Array.from(unlockedSet),
    equipped,
    spentFish,
    claimedCheckinDates,
  };
}

export function purchaseGardenItem(
  state: CatGardenSavedState,
  itemId: string,
  totalEarnedFish: number
): { ok: true; nextState: CatGardenSavedState } | { ok: false; reason: string } {
  const item = CAT_GARDEN_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'Không tìm thấy vật phẩm.' };
  if (state.unlockedIds.includes(item.id)) {
    return { ok: false, reason: 'Bạn đã sở hữu vật phẩm này.' };
  }
  const available = Math.max(0, totalEarnedFish - state.spentFish);
  if (available < item.costFish) {
    return {
      ok: false,
      reason: `Cần thêm ${item.costFish - available} Cá Thưởng để mở khóa.`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      unlockedIds: [...state.unlockedIds, item.id],
      spentFish: state.spentFish + item.costFish,
      equipped: {
        ...state.equipped,
        [item.slot]: item.id,
      },
    },
  };
}

export function toggleEquipGardenItem(
  state: CatGardenSavedState,
  itemId: string
): CatGardenSavedState {
  const item = CAT_GARDEN_ITEMS.find((i) => i.id === itemId);
  if (!item || !state.unlockedIds.includes(item.id)) return state;
  const currentlyEquipped = state.equipped[item.slot] === item.id;
  return {
    ...state,
    equipped: {
      ...state.equipped,
      [item.slot]: currentlyEquipped ? null : item.id,
    },
  };
}

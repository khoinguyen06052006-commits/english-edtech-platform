import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { MindmapBranchId } from '@/shared/constants/vocabulary-tree-taxonomy';

export const PLACEMENT_CEFR_ORDER: CEFRLevel[] = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
];

export const PLACEMENT_TOTAL_QUESTIONS = 18;
export const PLACEMENT_INITIAL_LEVEL: CEFRLevel = 'B1';

export type PlacementSkill = 'vocab' | 'grammar' | 'listening';

export interface PlacementQuestion {
  id: string;
  skill: PlacementSkill;
  cefrLevel: CEFRLevel;
  prompt: string;
  subPrompt?: string;
  audioText?: string;
  options: string[];
  correctAnswer: string;
  explanationVi: string;
}

export interface PlacementAnswerRecord {
  questionId: string;
  skill: PlacementSkill;
  levelAtQuestion: CEFRLevel;
  chosenAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

export interface AdaptiveEngineState {
  currentLevelIndex: number;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  levelHistory: CEFRLevel[];
}

export interface PlacementStarterRecommendation {
  pillar: 'vocabulary' | 'reading' | 'grammar';
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

export interface PlacementSummaryResult {
  estimatedLevel: CEFRLevel;
  vocabEstimateRange: string;
  levelTitleVi: string;
  overallAccuracy: number;
  skillScores: Record<
    PlacementSkill,
    { correct: number; total: number; percent: number }
  >;
  strongestSkill: PlacementSkill;
  focusSkill: PlacementSkill;
  levelTrajectory: CEFRLevel[];
  recommendations: PlacementStarterRecommendation[];
  completedAt: string;
}

export function createInitialAdaptiveState(): AdaptiveEngineState {
  return {
    currentLevelIndex: PLACEMENT_CEFR_ORDER.indexOf(PLACEMENT_INITIAL_LEVEL),
    consecutiveCorrect: 0,
    consecutiveWrong: 0,
    levelHistory: [PLACEMENT_INITIAL_LEVEL],
  };
}

/**
 * CAT-lite transition rule:
 * - Start at B1 (index 2)
 * - 2 consecutive correct answers -> +1 CEFR level (up to C2) and reset streak counter
 * - 2 consecutive wrong answers -> -1 CEFR level (down to A1) and reset miss counter
 */
export function advanceAdaptiveState(
  prev: AdaptiveEngineState,
  isCorrect: boolean
): {
  nextState: AdaptiveEngineState;
  direction: 'up' | 'down' | 'stay';
} {
  let nextLevelIndex = prev.currentLevelIndex;
  let consecutiveCorrect = prev.consecutiveCorrect;
  let consecutiveWrong = prev.consecutiveWrong;
  let direction: 'up' | 'down' | 'stay' = 'stay';

  if (isCorrect) {
    consecutiveCorrect += 1;
    consecutiveWrong = 0;
    if (consecutiveCorrect >= 2) {
      if (nextLevelIndex < PLACEMENT_CEFR_ORDER.length - 1) {
        nextLevelIndex += 1;
        direction = 'up';
      }
      consecutiveCorrect = 0;
    }
  } else {
    consecutiveWrong += 1;
    consecutiveCorrect = 0;
    if (consecutiveWrong >= 2) {
      if (nextLevelIndex > 0) {
        nextLevelIndex -= 1;
        direction = 'down';
      }
      consecutiveWrong = 0;
    }
  }

  const nextLevel = PLACEMENT_CEFR_ORDER[nextLevelIndex];
  return {
    direction,
    nextState: {
      currentLevelIndex: nextLevelIndex,
      consecutiveCorrect,
      consecutiveWrong,
      levelHistory: [...prev.levelHistory, nextLevel],
    },
  };
}

export function getSkillForStep(stepIndex: number): PlacementSkill {
  const cycle: PlacementSkill[] = ['vocab', 'grammar', 'listening'];
  return cycle[stepIndex % cycle.length];
}

export function selectNextPlacementQuestion(
  bank: PlacementQuestion[],
  skill: PlacementSkill,
  targetLevel: CEFRLevel,
  usedIds: Set<string>
): PlacementQuestion | null {
  const targetIdx = PLACEMENT_CEFR_ORDER.indexOf(targetLevel);
  const unusedBySkill = bank.filter(
    (q) => q.skill === skill && !usedIds.has(q.id)
  );

  if (unusedBySkill.length === 0) {
    const anyUnused = bank.filter((q) => !usedIds.has(q.id));
    return anyUnused[0] ?? null;
  }

  // Sort by CEFR distance from targetLevel (0 first, then ±1, ±2...)
  const scored = unusedBySkill.map((q) => ({
    q,
    dist: Math.abs(PLACEMENT_CEFR_ORDER.indexOf(q.cefrLevel) - targetIdx),
    jitter: Math.random() * 0.4,
  }));
  scored.sort((a, b) => a.dist + a.jitter - (b.dist + b.jitter));
  return scored[0]?.q ?? null;
}

const LEVEL_METADATA: Record<
  CEFRLevel,
  {
    titleVi: string;
    vocabRange: string;
    branchId: MindmapBranchId;
    branchName: string;
    grammarStarterNote: string;
  }
> = {
  A1: {
    titleVi: 'Sơ cấp — Nền tảng giao tiếp cơ bản',
    vocabRange: '~400 – 800 từ',
    branchId: 'home-lifestyle',
    branchName: 'Gia đình, Nhà cửa & Đời sống',
    grammarStarterNote: 'Thì Hiện tại đơn, Danh từ & Giới từ nền tảng',
  },
  A2: {
    titleVi: 'Tiền trung cấp — Giao tiếp tình huống quen thuộc',
    vocabRange: '~800 – 1.500 từ',
    branchId: 'city-travel',
    branchName: 'Đô thị, Giao thông & Du lịch',
    grammarStarterNote: 'Quá khứ đơn, So sánh & Động từ khuyết thiếu cơ bản',
  },
  B1: {
    titleVi: 'Trung cấp — Độc lập giao tiếp & Công việc',
    vocabRange: '~1.500 – 2.500 từ',
    branchId: 'career-business',
    branchName: 'Sự nghiệp, Công sở & Kinh doanh',
    grammarStarterNote: 'Hiện tại hoàn thành, Câu điều kiện & Bị động',
  },
  B2: {
    titleVi: 'Trung cao cấp — Tự tin IELTS / TOEIC & Học thuật',
    vocabRange: '~2.500 – 4.500 từ',
    branchId: 'tech-arts',
    branchName: 'Công nghệ, Truyền thông & Nghệ thuật',
    grammarStarterNote: 'Mệnh đề quan hệ rút gọn, Câu điều kiện hỗn hợp',
  },
  C1: {
    titleVi: 'Cao cấp — Thành thạo phân tích & Tranh biện',
    vocabRange: '~4.500 – 7.500 từ',
    branchId: 'society-science',
    branchName: 'Xã hội, Luật pháp & Khoa học',
    grammarStarterNote: 'Đảo ngữ nhấn mạnh, Thức giả định & Liên kết học thuật',
  },
  C2: {
    titleVi: 'Tinh thông — Sắc thái tự nhiên như bản xứ',
    vocabRange: '~7.500 – 10.000+ từ',
    branchId: 'grammar-idioms',
    branchName: 'Loại từ nâng cao, Cụm động từ & Thành ngữ',
    grammarStarterNote: 'Sắc thái tinh tế, Đảo ngữ cao cấp & Thành ngữ chuẩn',
  },
};

export function computePlacementSummary(
  records: PlacementAnswerRecord[],
  finalState: AdaptiveEngineState
): PlacementSummaryResult {
  const skillStats: Record<
    PlacementSkill,
    { correct: number; total: number; percent: number }
  > = {
    vocab: { correct: 0, total: 0, percent: 0 },
    grammar: { correct: 0, total: 0, percent: 0 },
    listening: { correct: 0, total: 0, percent: 0 },
  };

  let totalCorrect = 0;
  let weightedLevelNumerator = 0;
  let weightedLevelDenominator = 0;

  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    const bucket = skillStats[rec.skill];
    bucket.total += 1;
    const lvlIdx = PLACEMENT_CEFR_ORDER.indexOf(rec.levelAtQuestion);
    const questionWeight = 1 + i * 0.08;

    if (rec.isCorrect) {
      bucket.correct += 1;
      totalCorrect += 1;
      weightedLevelNumerator += (lvlIdx + 0.45) * questionWeight;
    } else {
      weightedLevelNumerator += Math.max(0, lvlIdx - 0.7) * questionWeight;
    }
    weightedLevelDenominator += questionWeight;
  }

  (['vocab', 'grammar', 'listening'] as PlacementSkill[]).forEach((s) => {
    skillStats[s].percent =
      skillStats[s].total > 0
        ? Math.round((skillStats[s].correct / skillStats[s].total) * 100)
        : 0;
  });

  const overallAccuracy =
    records.length > 0 ? Math.round((totalCorrect / records.length) * 100) : 0;

  // Combine CAT endpoint level (55%) + weighted item performance (45%)
  const itemAbilityIndex =
    weightedLevelDenominator > 0
      ? weightedLevelNumerator / weightedLevelDenominator
      : finalState.currentLevelIndex;

  let combinedIndex = Math.round(
    finalState.currentLevelIndex * 0.55 + itemAbilityIndex * 0.45
  );
  if (overallAccuracy <= 20) combinedIndex = Math.min(combinedIndex, 1);
  if (overallAccuracy >= 92 && finalState.currentLevelIndex >= 4) {
    combinedIndex = Math.max(combinedIndex, 4);
  }

  const clampedIdx = Math.max(
    0,
    Math.min(PLACEMENT_CEFR_ORDER.length - 1, combinedIndex)
  );
  const estimatedLevel = PLACEMENT_CEFR_ORDER[clampedIdx];
  const meta = LEVEL_METADATA[estimatedLevel];

  const orderedSkills: PlacementSkill[] = ['vocab', 'grammar', 'listening'];
  orderedSkills.sort((a, b) => skillStats[b].percent - skillStats[a].percent);
  const strongestSkill = orderedSkills[0];
  const focusSkill = orderedSkills[orderedSkills.length - 1];

  const recommendations: PlacementStarterRecommendation[] = [
    {
      pillar: 'vocabulary',
      title: `Nhánh từ vựng: ${meta.branchName}`,
      subtitle: `Phủ vốn từ bậc ${estimatedLevel} (${meta.vocabRange}) theo Sơ đồ Cây Mindmap.`,
      badge: `Cây Từ Vựng · ${estimatedLevel}`,
      href: `/mindmap?branch=${meta.branchId}`,
    },
    {
      pillar: 'reading',
      title: `Luyện Đọc Phân Cấp bậc ${estimatedLevel}`,
      subtitle: `Đọc bài chuẩn trình độ ${estimatedLevel}, tra nghĩa ngữ cảnh & luyện Nghe Điền Từ.`,
      badge: `Bài Đọc · ${estimatedLevel}`,
      href: `/reading?level=${estimatedLevel}`,
    },
    {
      pillar: 'grammar',
      title: `Lộ trình Ngữ pháp bậc ${estimatedLevel}`,
      subtitle: meta.grammarStarterNote,
      badge: `Ngữ Pháp · ${estimatedLevel}`,
      href: `/grammar?level=${estimatedLevel}`,
    },
  ];

  return {
    estimatedLevel,
    vocabEstimateRange: meta.vocabRange,
    levelTitleVi: meta.titleVi,
    overallAccuracy,
    skillScores: skillStats,
    strongestSkill,
    focusSkill,
    levelTrajectory: finalState.levelHistory,
    recommendations,
    completedAt: new Date().toISOString(),
  };
}

/**
 * Curated multi-level fallback pool guaranteeing all 6 CEFR levels (A1-C2) × 3 skills
 * work smoothly even when a database has sparse items for a given level.
 */
export const CURATED_PLACEMENT_FALLBACK_BANK: PlacementQuestion[] = [
  // A1
  {
    id: 'pl-fb-v-a1-1',
    skill: 'vocab',
    cefrLevel: 'A1',
    prompt: 'Chọn nghĩa tiếng Việt đúng của từ: "breakfast"',
    options: ['bữa sáng', 'bữa tối', 'phòng khách', 'chuyến bay'],
    correctAnswer: 'bữa sáng',
    explanationVi: '"Breakfast" nghĩa là bữa ăn sáng.',
  },
  {
    id: 'pl-fb-v-a1-2',
    skill: 'vocab',
    cefrLevel: 'A1',
    prompt: 'Chọn từ tiếng Anh phù hợp: "She drinks a glass of _____ every morning."',
    options: ['water', 'window', 'wallet', 'winter'],
    correctAnswer: 'water',
    explanationVi: '"A glass of water" = một cốc nước.',
  },
  {
    id: 'pl-fb-g-a1-1',
    skill: 'grammar',
    cefrLevel: 'A1',
    prompt: 'Hoàn thành câu: "My sister _____ to school by bicycle every day."',
    options: ['goes', 'go', 'going', 'gone'],
    correctAnswer: 'goes',
    explanationVi: 'Chủ ngữ số ít "My sister" ở thì Hiện tại đơn chia "goes".',
  },
  {
    id: 'pl-fb-g-a1-2',
    skill: 'grammar',
    cefrLevel: 'A1',
    prompt: 'Hoàn thành câu: "There _____ three apples on the kitchen table."',
    options: ['are', 'is', 'am', 'be'],
    correctAnswer: 'are',
    explanationVi: 'Danh từ số nhiều "three apples" đi với "There are".',
  },
  {
    id: 'pl-fb-l-a1-1',
    skill: 'listening',
    cefrLevel: 'A1',
    prompt: 'Nghe câu tiếng Anh và chọn nghĩa đúng nhất:',
    audioText: 'I usually wake up at seven o clock and drink warm tea.',
    options: [
      'Tôi thường thức dậy lúc 7 giờ và uống trà ấm.',
      'Tôi thường ngủ lúc 7 giờ tối vì rất mệt.',
      'Tôi mua bảy chiếc cốc ở cửa hàng gần nhà.',
      'Chúng tôi đi làm vào lúc 9 giờ sáng.',
    ],
    correctAnswer: 'Tôi thường thức dậy lúc 7 giờ và uống trà ấm.',
    explanationVi: 'Câu nghe: "I usually wake up at seven o\'clock and drink warm tea."',
  },
  {
    id: 'pl-fb-l-a1-2',
    skill: 'listening',
    cefrLevel: 'A1',
    prompt: 'Nghe câu sau và chọn từ bạn nghe được trong chỗ trống: "The library is _____ the bank."',
    audioText: 'The library is next to the bank.',
    options: ['next to', 'under', 'inside', 'behind'],
    correctAnswer: 'next to',
    explanationVi: 'Câu gốc: "The library is next to the bank." (Thư viện ở ngay cạnh ngân hàng).',
  },
  // A2
  {
    id: 'pl-fb-v-a2-1',
    skill: 'vocab',
    cefrLevel: 'A2',
    prompt: 'Chọn nghĩa tiếng Việt đúng của từ: "luggage"',
    options: ['hành lý', 'vé máy bay', 'khách sạn', 'lịch trình'],
    correctAnswer: 'hành lý',
    explanationVi: '"Luggage" (danh từ không đếm được) nghĩa là hành lý.',
  },
  {
    id: 'pl-fb-v-a2-2',
    skill: 'vocab',
    cefrLevel: 'A2',
    prompt: 'Chọn từ đúng ngữ cảnh: "Could you _____ me your umbrella? It is raining heavily."',
    options: ['lend', 'borrow', 'spend', 'afford'],
    correctAnswer: 'lend',
    explanationVi: '"Lend somebody something" = cho ai đó mượn cái gì.',
  },
  {
    id: 'pl-fb-g-a2-1',
    skill: 'grammar',
    cefrLevel: 'A2',
    prompt: 'Hoàn thành câu: "Yesterday evening, we _____ a wonderful documentary about dolphins."',
    options: ['watched', 'watch', 'are watching', 'have watch'],
    correctAnswer: 'watched',
    explanationVi: 'Dấu hiệu "Yesterday evening" chia thì Quá khứ đơn -> "watched".',
  },
  {
    id: 'pl-fb-g-a2-2',
    skill: 'grammar',
    cefrLevel: 'A2',
    prompt: 'Hoàn thành câu: "This laptop is much _____ than my old desktop computer."',
    options: ['faster', 'more fast', 'fastest', 'fast'],
    correctAnswer: 'faster',
    explanationVi: 'Tính từ ngắn "fast" khi so sánh hơn dùng "faster".',
  },
  {
    id: 'pl-fb-l-a2-1',
    skill: 'listening',
    cefrLevel: 'A2',
    prompt: 'Nghe câu tiếng Anh và chọn nghĩa khớp nhất:',
    audioText: 'Please arrive at the station fifteen minutes before the train departs.',
    options: [
      'Vui lòng có mặt ở nhà ga 15 phút trước khi tàu khởi hành.',
      'Chuyến tàu sẽ bị trễ thêm 50 phút vì mưa lớn.',
      'Hãy mua vé khứ hồi trước khi lên máy bay.',
      'Ga tàu đóng cửa vào lúc 15 giờ chiều nay.',
    ],
    correctAnswer: 'Vui lòng có mặt ở nhà ga 15 phút trước khi tàu khởi hành.',
    explanationVi: 'Câu gốc: "Please arrive at the station fifteen minutes before the train departs."',
  },
  {
    id: 'pl-fb-l-a2-2',
    skill: 'listening',
    cefrLevel: 'A2',
    prompt: 'Nghe câu sau và chọn từ khớp với nội dung bạn nghe:',
    audioText: 'She forgot her jacket at the coffee shop near the park.',
    options: [
      'Cô ấy để quên áo khoác ở quán cà phê gần công viên.',
      'Cô ấy mua một chiếc áo mới trong trung tâm thương mại.',
      'Anh ấy đang đợi bạn ở bãi đậu xe trước công viên.',
      'Cô ấy không thích uống cà phê vào buổi tối.',
    ],
    correctAnswer: 'Cô ấy để quên áo khoác ở quán cà phê gần công viên.',
    explanationVi: 'Câu gốc: "She forgot her jacket at the coffee shop near the park."',
  },
  // B1
  {
    id: 'pl-fb-v-b1-1',
    skill: 'vocab',
    cefrLevel: 'B1',
    prompt: 'Chọn nghĩa tiếng Việt sát nhất của từ: "reliable"',
    options: ['đáng tin cậy', 'tạm thời', 'đắt đỏ', 'nghiêm khắc'],
    correctAnswer: 'đáng tin cậy',
    explanationVi: '"Reliable" (adj.) = đáng tin cậy, ổn định.',
  },
  {
    id: 'pl-fb-v-b1-2',
    skill: 'vocab',
    cefrLevel: 'B1',
    prompt: 'Điền từ đúng: "We need to _____ the meeting until Friday because the client is traveling."',
    options: ['postpone', 'persuade', 'pretend', 'prevent'],
    correctAnswer: 'postpone',
    explanationVi: '"Postpone" = hoãn lại sang thời điểm muộn hơn.',
  },
  {
    id: 'pl-fb-g-b1-1',
    skill: 'grammar',
    cefrLevel: 'B1',
    prompt: 'Hoàn thành câu: "If we leave home early, we _____ caught in rush-hour traffic."',
    options: ["won't get", "wouldn't get", "didn't get", "haven't got"],
    correctAnswer: "won't get",
    explanationVi: 'Câu điều kiện loại 1 (If + Hiện tại đơn, S + will/won\'t + V).',
  },
  {
    id: 'pl-fb-g-b1-2',
    skill: 'grammar',
    cefrLevel: 'B1',
    prompt: 'Hoàn thành câu: "I _____ in Ho Chi Minh City since 2021."',
    options: ['have lived', 'lived', 'am living', 'live'],
    correctAnswer: 'have lived',
    explanationVi: 'Có mốc "since 2021" chỉ hành động kéo dài từ quá khứ đến hiện tại -> Hiện tại hoàn thành.',
  },
  {
    id: 'pl-fb-l-b1-1',
    skill: 'listening',
    cefrLevel: 'B1',
    prompt: 'Nghe câu tiếng Anh và chọn ý tóm tắt chính xác:',
    audioText: 'Although the project deadline was tight, the design team submitted everything on schedule.',
    options: [
      'Dù hạn chót dự án rất gấp, nhóm thiết kế vẫn nộp mọi thứ đúng tiến độ.',
      'Nhóm thiết kế xin gia hạn thêm một tuần vì thiếu nhân lực.',
      'Dự án bị hủy bỏ ngay trước ngày ra mắt sản phẩm.',
      'Khách hàng yêu cầu thay đổi toàn bộ màu sắc thiết kế.',
    ],
    correctAnswer: 'Dù hạn chót dự án rất gấp, nhóm thiết kế vẫn nộp mọi thứ đúng tiến độ.',
    explanationVi: 'Câu gốc: "Although the project deadline was tight, the design team submitted everything on schedule."',
  },
  {
    id: 'pl-fb-l-b1-2',
    skill: 'listening',
    cefrLevel: 'B1',
    prompt: 'Nghe câu tiếng Anh và chọn thông điệp đúng:',
    audioText: 'Practicing twenty minutes every morning is far more effective than cramming once a week.',
    options: [
      'Luyện tập 20 phút mỗi sáng hiệu quả hơn nhiều so với học dồn một lần mỗi tuần.',
      'Bạn chỉ cần ôn tập tiếng Anh vào cuối tuần là đủ.',
      'Học buổi tối trước khi ngủ luôn tốt hơn buổi sáng.',
      'Mỗi buổi luyện nghe không nên kéo dài quá 5 phút.',
    ],
    correctAnswer: 'Luyện tập 20 phút mỗi sáng hiệu quả hơn nhiều so với học dồn một lần mỗi tuần.',
    explanationVi: 'Câu gốc: "Practicing twenty minutes every morning is far more effective than cramming once a week."',
  },
  // B2
  {
    id: 'pl-fb-v-b2-1',
    skill: 'vocab',
    cefrLevel: 'B2',
    prompt: 'Chọn nghĩa đúng nhất của từ: "sustainable"',
    options: ['bền vững, duy trì lâu dài', 'dễ thay thế', 'mơ hồ, khó hiểu', 'tự phát, ngẫu hứng'],
    correctAnswer: 'bền vững, duy trì lâu dài',
    explanationVi: '"Sustainable" (adj.) = bền vững (thường gặp trong IELTS về môi trường & kinh tế).',
  },
  {
    id: 'pl-fb-v-b2-2',
    skill: 'vocab',
    cefrLevel: 'B2',
    prompt: 'Điền từ đúng: "The startup managed to _____ investor confidence despite market volatility."',
    options: ['retain', 'resign', 'resist', 'resemble'],
    correctAnswer: 'retain',
    explanationVi: '"Retain confidence / customers" = giữ vững, duy trì sự tin tưởng.',
  },
  {
    id: 'pl-fb-g-b2-1',
    skill: 'grammar',
    cefrLevel: 'B2',
    prompt: 'Hoàn thành câu: "By the time the audit began, the accounting team _____ all quarterly records."',
    options: ['had verified', 'verified', 'has verified', 'would verify'],
    correctAnswer: 'had verified',
    explanationVi: 'Hành động hoàn tất trước một mốc quá khứ ("By the time + V2") dùng Quá khứ hoàn thành ("had verified").',
  },
  {
    id: 'pl-fb-g-b2-2',
    skill: 'grammar',
    cefrLevel: 'B2',
    prompt: 'Hoàn thành câu: "_____ the severe storm warnings, the coastal ferry service continued operating."',
    options: ['Despite', 'Although', 'Even though', 'However'],
    correctAnswer: 'Despite',
    explanationVi: 'Sau chỗ trống là cụm danh từ "the severe storm warnings" nên dùng giới từ "Despite".',
  },
  {
    id: 'pl-fb-l-b2-1',
    skill: 'listening',
    cefrLevel: 'B2',
    prompt: 'Nghe đoạn câu và chọn nhận định đúng:',
    audioText: 'Remote work reduces commuting time dramatically, yet companies must invest deliberately in team communication.',
    options: [
      'Làm việc từ xa giảm mạnh thời gian đi lại, nhưng công ty phải đầu tư có chủ đích cho giao tiếp nhóm.',
      'Làm việc từ xa hoàn toàn loại bỏ nhu cầu họp nhóm định kỳ.',
      'Nhân viên làm từ xa mất nhiều thời gian di chuyển hơn dự kiến.',
      'Công ty quyết định chấm dứt hình thức làm việc kết hợp từ tháng sau.',
    ],
    correctAnswer: 'Làm việc từ xa giảm mạnh thời gian đi lại, nhưng công ty phải đầu tư có chủ đích cho giao tiếp nhóm.',
    explanationVi: 'Câu gốc: "Remote work reduces commuting time dramatically, yet companies must invest deliberately in team communication."',
  },
  {
    id: 'pl-fb-l-b2-2',
    skill: 'listening',
    cefrLevel: 'B2',
    prompt: 'Nghe câu tiếng Anh và chọn ý khớp nhất:',
    audioText: 'Urban planners are converting abandoned railway tracks into shaded pedestrian parks.',
    options: [
      'Các nhà quy hoạch đô thị đang cải tạo đường ray bỏ hoang thành công viên đi bộ rợp bóng cây.',
      'Thành phố dự định xây thêm hai tuyến tàu hỏa cao tốc xuyên công viên.',
      'Người dân phản đối việc mở rộng bãi đỗ xe gần nhà ga cũ.',
      'Tuyến đường sắt cũ sẽ được khôi phục cho tàu chở hàng đêm.',
    ],
    correctAnswer: 'Các nhà quy hoạch đô thị đang cải tạo đường ray bỏ hoang thành công viên đi bộ rợp bóng cây.',
    explanationVi: 'Câu gốc: "Urban planners are converting abandoned railway tracks into shaded pedestrian parks."',
  },
  // C1
  {
    id: 'pl-fb-v-c1-1',
    skill: 'vocab',
    cefrLevel: 'C1',
    prompt: 'Chọn nghĩa chuẩn xác của từ học thuật: "ubiquitous"',
    options: ['xuất hiện ở khắp mọi nơi', 'hiếm hoi, khan hiếm', 'mâu thuẫn, đối lập', 'thiếu tính thực tế'],
    correctAnswer: 'xuất hiện ở khắp mọi nơi',
    explanationVi: '"Ubiquitous" (adj. - C1) = có mặt khắp mọi nơi (như smartphone trong đời sống hiện đại).',
  },
  {
    id: 'pl-fb-v-c1-2',
    skill: 'vocab',
    cefrLevel: 'C1',
    prompt: 'Điền động từ học thuật phù hợp: "Strict regulations were introduced to _____ the risks of data breaches."',
    options: ['mitigate', 'exaggerate', 'fluctuate', 'fabricate'],
    correctAnswer: 'mitigate',
    explanationVi: '"Mitigate risks" = giảm thiểu rủi ro/tác hại (collocation chuẩn C1).',
  },
  {
    id: 'pl-fb-g-c1-1',
    skill: 'grammar',
    cefrLevel: 'C1',
    prompt: 'Hoàn thành cấu trúc đảo ngữ: "Not only _____ the annual revenue target, but they also expanded into three new regions."',
    options: ['did the division surpass', 'the division surpassed', 'surpassed the division', 'was the division surpass'],
    correctAnswer: 'did the division surpass',
    explanationVi: 'Đảo ngữ với "Not only" đầu câu: Not only + trợ động từ + S + V nguyên mẫu.',
  },
  {
    id: 'pl-fb-g-c1-2',
    skill: 'grammar',
    cefrLevel: 'C1',
    prompt: 'Hoàn thành câu giả định: "The board recommended that the proposal _____ reviewed by independent auditors."',
    options: ['be', 'is', 'was', 'being'],
    correctAnswer: 'be',
    explanationVi: 'Thức giả định sau "recommend that + S + (should) + V nguyên thể" -> "be reviewed".',
  },
  {
    id: 'pl-fb-l-c1-1',
    skill: 'listening',
    cefrLevel: 'C1',
    prompt: 'Nghe phát biểu học thuật và chọn kết luận đúng:',
    audioText: 'Correlation between two economic indicators does not inevitably imply a direct causal relationship.',
    options: [
      'Sự tương quan giữa hai chỉ số kinh tế không tất yếu hàm ý mối quan hệ nhân quả trực tiếp.',
      'Hai chỉ số kinh tế tăng cùng lúc chắc chắn chứng minh chỉ số này gây ra chỉ số kia.',
      'Các nhà kinh tế không còn sử dụng dữ liệu thống kê để dự báo.',
      'Mối quan hệ nhân quả chỉ tồn tại trong thị trường chứng khoán ngắn hạn.',
    ],
    correctAnswer: 'Sự tương quan giữa hai chỉ số kinh tế không tất yếu hàm ý mối quan hệ nhân quả trực tiếp.',
    explanationVi: 'Câu gốc: "Correlation between two economic indicators does not inevitably imply a direct causal relationship."',
  },
  {
    id: 'pl-fb-l-c1-2',
    skill: 'listening',
    cefrLevel: 'C1',
    prompt: 'Nghe câu nhận định và chọn nghĩa sát nhất:',
    audioText: 'Had the committee anticipated the supply bottleneck, it would have diversified its vendors much earlier.',
    options: [
      'Giá như ủy ban lường trước nút thắt nguồn cung, họ đã đa dạng hóa nhà cung cấp sớm hơn nhiều.',
      'Ủy ban đã lường trước sự cố và kịp đổi toàn bộ nhà cung cấp.',
      'Nguồn cung nguyên liệu không bị ảnh hưởng trong suốt quý vừa qua.',
      'Các nhà cung cấp yêu cầu ủy ban ký hợp đồng độc quyền mới.',
    ],
    correctAnswer: 'Giá như ủy ban lường trước nút thắt nguồn cung, họ đã đa dạng hóa nhà cung cấp sớm hơn nhiều.',
    explanationVi: 'Đảo ngữ điều kiện loại 3: "Had the committee anticipated..., it would have diversified...".',
  },
  // C2
  {
    id: 'pl-fb-v-c2-1',
    skill: 'vocab',
    cefrLevel: 'C2',
    prompt: 'Chọn nghĩa tinh tế đúng nhất của từ: "ephemeral"',
    options: ['phù du, tồn tại ngắn ngủi', 'vĩnh cửu, bất biến', 'cố chấp, cứng nhắc', 'rườm rà, dư thừa'],
    correctAnswer: 'phù du, tồn tại ngắn ngủi',
    explanationVi: '"Ephemeral" (adj. - C2) = sớm nở tối tàn, chỉ kéo dài trong thời gian rất ngắn.',
  },
  {
    id: 'pl-fb-v-c2-2',
    skill: 'vocab',
    cefrLevel: 'C2',
    prompt: 'Chọn từ diễn đạt chính xác nhất: "Her _____ grasp of diplomatic protocol prevented an awkward standoff."',
    options: ['deft', 'bleak', 'blunt', 'taut'],
    correctAnswer: 'deft',
    explanationVi: '"Deft" (adj. - C2) = khéo léo, tinh tế và nhanh nhạy.',
  },
  {
    id: 'pl-fb-g-c2-1',
    skill: 'grammar',
    cefrLevel: 'C2',
    prompt: 'Hoàn thành câu đảo ngữ nhượng bộ: "_____ as the initial findings may appear, they warrant rigorous scrutiny."',
    options: ['Compelling', 'Despite compelling', 'However compellingly', 'Although compelling'],
    correctAnswer: 'Compelling',
    explanationVi: 'Cấu trúc nhượng bộ bậc C2: Adj/Adv + as/though + S + V (Compelling as ... may appear = Dù có thuyết phục đến đâu).',
  },
  {
    id: 'pl-fb-g-c2-2',
    skill: 'grammar',
    cefrLevel: 'C2',
    prompt: 'Chọn cấu trúc hoàn chỉnh: "Little _____ how profoundly that brief conversation would reshape her research."',
    options: ['did she suspect', 'she suspected', 'had she been suspecting', 'suspected she'],
    correctAnswer: 'did she suspect',
    explanationVi: 'Trạng từ phủ định "Little" đứng đầu câu yêu cầu đảo ngữ: Little + did + S + V.',
  },
  {
    id: 'pl-fb-l-c2-1',
    skill: 'listening',
    cefrLevel: 'C2',
    prompt: 'Nghe câu bình luận và chọn diễn giải chuẩn xác nhất:',
    audioText: 'Far from stifling originality, deliberate constraints often catalyze the most inventive solutions.',
    options: [
      'Không hề kìm hãm tính sáng tạo, những giới hạn có chủ đích thường lại xúc tác cho các giải pháp độc đáo nhất.',
      'Mọi giới hạn về ngân sách đều bóp nghẹt sự đổi mới sáng tạo.',
      'Các giải pháp hiệu quả chỉ ra đời khi đội ngũ không có bất kỳ ràng buộc nào.',
      'Sự sáng tạo nguyên bản ngày càng khó đo lường trong thiết kế hiện đại.',
    ],
    correctAnswer: 'Không hề kìm hãm tính sáng tạo, những giới hạn có chủ đích thường lại xúc tác cho các giải pháp độc đáo nhất.',
    explanationVi: '"Far from + V-ing" (Không những không... mà ngược lại), "catalyze" = xúc tác thúc đẩy.',
  },
  {
    id: 'pl-fb-l-c2-2',
    skill: 'listening',
    cefrLevel: 'C2',
    prompt: 'Nghe phát biểu và chọn ý cốt lõi:',
    audioText: 'A nuanced critique acknowledges structural strengths before dissecting subtle methodological flaws.',
    options: [
      'Một bài phê bình tinh tế biết ghi nhận điểm mạnh cấu trúc trước khi mổ xẻ các thiếu sót phương pháp tinh vi.',
      'Phê bình học thuật chỉ nên tập trung vào lỗi sai để tiết kiệm dung lượng.',
      'Những lỗ hổng phương pháp hiếm khi ảnh hưởng đến giá trị tổng thể của nghiên cứu.',
      'Cấu trúc bài viết quan trọng hơn toàn bộ dữ liệu thực nghiệm.',
    ],
    correctAnswer: 'Một bài phê bình tinh tế biết ghi nhận điểm mạnh cấu trúc trước khi mổ xẻ các thiếu sót phương pháp tinh vi.',
    explanationVi: '"Nuanced" = có sắc thái tinh tế; "dissect methodological flaws" = phân tích sâu các thiếu sót phương pháp.',
  },
];

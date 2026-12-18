export type TimeboxDuration = 5 | 12 | 25;

export type TimeboxMood = 'gentle' | 'focused' | 'reflex';

export type TimeboxStepKind =
  | 'flashcards'
  | 'reading'
  | 'grammar'
  | 'listening'
  | 'mistakes'
  | 'game'
  | 'speaking';

export interface TimeboxStep {
  id: string;
  order: number;
  kind: TimeboxStepKind;
  emoji: string;
  title: string;
  subtitle: string;
  minutes: number;
  href: string;
  badge: string;
  reasonVi: string;
}

export interface TimeboxLearnerContext {
  dueCardsCount: number;
  mistakesCount: number;
  estimatedCefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  dueDeckId?: string | null;
  dueDeckTitle?: string | null;
  foundationDeckId?: string | null;
  foundationDeckTitle?: string | null;
  nextUnreadPassageSlug?: string | null;
  nextUnreadPassageTitle?: string | null;
}

export interface TimeboxPlan {
  duration: TimeboxDuration;
  mood: TimeboxMood;
  labelVi: string;
  taglineVi: string;
  totalMinutes: number;
  steps: TimeboxStep[];
}

export type TimeboxStepStatus = 'pending' | 'completed' | 'skipped';

export interface ActiveTimeboxSession {
  id: string;
  startedAtMs: number;
  durationMinutes: TimeboxDuration;
  mood: TimeboxMood;
  steps: TimeboxStep[];
  stepStatuses: TimeboxStepStatus[];
  currentIndex: number;
  finished: boolean;
  finishedEarly: boolean;
  syncedToStreak: boolean;
}

export const TIMEBOX_STORAGE_KEY = 'linguacore_active_timebox_v1';
export const TIMEBOX_SESSION_EVENT = 'linguacore:timebox-session-updated';

export const TIMEBOX_DURATION_META: Record<
  TimeboxDuration,
  { labelVi: string; shortLabel: string; taglineVi: string; emoji: string }
> = {
  5: {
    labelVi: '5 phút · Khởi động chớp nhoáng',
    shortLabel: '5 phút',
    taglineVi: 'Giữ nhịp Streak siêu gọn giữa giờ nghỉ, không áp lực.',
    emoji: '⚡',
  },
  12: {
    labelVi: '12 phút · Phiên tiêu chuẩn',
    shortLabel: '12 phút',
    taglineVi: 'Cân bằng hoàn hảo giữa ôn FSRS, đọc/nghe ngữ cảnh và sửa lỗi.',
    emoji: '🎯',
  },
  25: {
    labelVi: '25 phút · Học sâu tập trung',
    shortLabel: '25 phút',
    taglineVi: 'Một Pomodoro trọn vẹn phủ đủ 4 kỹ năng Từ vựng · Đọc · Ngữ pháp · Nói.',
    emoji: '🔥',
  },
};

export const TIMEBOX_MOOD_META: Record<
  TimeboxMood,
  { labelVi: string; emoji: string; descriptionVi: string }
> = {
  gentle: {
    labelVi: 'Nhẹ nhàng',
    emoji: '🌿',
    descriptionVi: 'Ưu tiên xem thẻ nhẹ nhàng, nghe mẫu & thẻ ngữ pháp nhanh.',
  },
  focused: {
    labelVi: 'Tập trung',
    emoji: '🧠',
    descriptionVi: 'Ưu tiên ôn sâu FSRS, bài đọc phân cấp & phân tích cấu trúc.',
  },
  reflex: {
    labelVi: 'Phản xạ',
    emoji: '⚡',
    descriptionVi: 'Ưu tiên mini-game tốc độ, nối âm & nghe phản xạ con số.',
  },
};

function buildFlashcardStep(
  minutes: number,
  targetCardCount: number,
  ctx: TimeboxLearnerContext
): TimeboxStep {
  if (ctx.dueCardsCount > 0) {
    const count = Math.min(ctx.dueCardsCount, targetCardCount);
    const href = ctx.dueDeckId
      ? `/flashcards/${ctx.dueDeckId}/study`
      : '/flashcards';
    return {
      id: `tb-srs-${minutes}`,
      order: 1,
      kind: 'flashcards',
      emoji: '🃏',
      title: `Ôn ${count} thẻ FSRS đến hạn`,
      subtitle: ctx.dueDeckTitle
        ? `Ưu tiên bộ "${ctx.dueDeckTitle}"`
        : 'Củng cố các từ sắp tụt độ nhớ dưới 80%',
      minutes,
      href,
      badge: `${ctx.dueCardsCount} đến hạn`,
      reasonVi: 'Cá nhân hóa từ lịch FSRS/SM-2 hôm nay của bạn.',
    };
  }

  // Zero-due fallback for new learners -> NEVER generates an empty deck!
  const href = ctx.foundationDeckId
    ? `/flashcards/${ctx.foundationDeckId}/study`
    : '/mindmap';
  return {
    id: `tb-foundation-${minutes}`,
    order: 1,
    kind: 'flashcards',
    emoji: '🌱',
    title: `Học ${targetCardCount} từ nền tảng ${ctx.estimatedCefr}`,
    subtitle: ctx.foundationDeckTitle
      ? `Khởi động với bộ "${ctx.foundationDeckTitle}"`
      : 'Khám phá nhánh từ vựng cốt lõi A1–A2',
    minutes,
    href,
    badge: 'Bộ nền tảng',
    reasonVi:
      'Bạn chưa có thẻ tồn đọng — tự động chuyển sang bộ từ vựng nền tảng để không bị trống.',
  };
}

function buildReadingStep(
  minutes: number,
  order: number,
  ctx: TimeboxLearnerContext,
  mood: TimeboxMood
): TimeboxStep {
  if (ctx.nextUnreadPassageSlug && ctx.nextUnreadPassageTitle) {
    return {
      id: `tb-read-${minutes}-${order}`,
      order,
      kind: 'reading',
      emoji: '📖',
      title: `Đọc hiểu bài ${ctx.estimatedCefr} chưa học`,
      subtitle: ctx.nextUnreadPassageTitle,
      minutes,
      href: `/reading/${ctx.nextUnreadPassageSlug}`,
      badge: `CEFR ${ctx.estimatedCefr}`,
      reasonVi: 'Chọn tự động bài đọc gần nhất bạn chưa hoàn thành.',
    };
  }

  return {
    id: `tb-read-lvl-${minutes}-${order}`,
    order,
    kind: 'reading',
    emoji: mood === 'gentle' ? '🎧' : '📖',
    title:
      mood === 'gentle'
        ? `Nghe & đọc bài ngắn ${ctx.estimatedCefr}`
        : `Đọc hiểu ngữ cảnh bậc ${ctx.estimatedCefr}`,
    subtitle: 'Chạm tra nghĩa tức thì, soi ngữ pháp & nghe đọc chuẩn',
    minutes,
    href: `/reading?level=${ctx.estimatedCefr}`,
    badge: `Bậc ${ctx.estimatedCefr}`,
    reasonVi: `Khớp trình độ ${ctx.estimatedCefr} hiện tại của bạn.`,
  };
}

function buildMistakesOrDrillStep(
  minutes: number,
  order: number,
  ctx: TimeboxLearnerContext,
  mood: TimeboxMood
): TimeboxStep {
  if (ctx.mistakesCount > 0 && mood !== 'reflex') {
    return {
      id: `tb-mistakes-${minutes}-${order}`,
      order,
      kind: 'mistakes',
      emoji: '🩺',
      title: `Chữa ${Math.min(10, ctx.mistakesCount)} lỗi sai còn tồn`,
      subtitle: 'Biến câu từng nhầm thành điểm chắc chắn',
      minutes,
      href: '/review-mistakes',
      badge: `${ctx.mistakesCount} lỗi cần ôn`,
      reasonVi: 'Ưu tiên vá lỗ hổng kiến thức có thật từ lịch sử bài làm.',
    };
  }

  if (mood === 'reflex') {
    return {
      id: `tb-word-rain-${minutes}-${order}`,
      order,
      kind: 'game',
      emoji: '☄️',
      title: 'Phản xạ gõ nhanh Word Rain',
      subtitle: 'Bắn laser phá từ vựng đang rơi theo đợt sóng',
      minutes,
      href: '/games/word-rain',
      badge: 'Phản xạ tốc độ',
      reasonVi: 'Chế độ Phản xạ ưu tiên rèn tốc độ nhận diện mặt chữ.',
    };
  }

  return {
    id: `tb-ipa-drill-${minutes}-${order}`,
    order,
    kind: 'listening',
    emoji: '🎧',
    title: 'Luyện tai Minimal Pairs & Âm cuối',
    subtitle: 'Phân biệt cặp âm dễ nhầm & kiểm tra Radar FFT',
    minutes,
    href: '/ipa-lab',
    badge: '44 Âm IPA',
    reasonVi:
      ctx.mistakesCount === 0
        ? 'Bạn chưa có lỗi sai tồn đọng — chuyển sang rèn tai phát âm chuẩn!'
        : 'Giữ nhịp nhẹ nhàng dễ tiếp thu.',
  };
}

/**
 * Pure personalized Timebox playlist builder.
 * Guarantees exact minute totals (`5`, `12`, or `25`) and zero empty targets for new learners.
 */
export function buildTimeboxPlan(
  duration: TimeboxDuration,
  mood: TimeboxMood,
  ctx: TimeboxLearnerContext
): TimeboxPlan {
  const meta = TIMEBOX_DURATION_META[duration];
  let steps: TimeboxStep[] = [];

  if (duration === 5) {
    // 5 minutes = 2 + 2 + 1
    const s1 = buildFlashcardStep(2, 5, ctx);
    const s2: TimeboxStep =
      mood === 'reflex'
        ? {
            id: 'tb-5-reflex-2',
            order: 2,
            kind: 'game',
            emoji: '🎯',
            title: 'Bắn mục tiêu nhanh 1 lượt',
            subtitle: 'Khởi động phản xạ nghĩa Anh–Việt tốc độ cao',
            minutes: 2,
            href: '/games/target-range',
            badge: 'Phản xạ',
            reasonVi: 'Phù hợp tâm trạng Phản xạ trong quỹ 5 phút.',
          }
        : {
            id: 'tb-5-grammar-2',
            order: 2,
            kind: 'grammar',
            emoji: '⚡',
            title: 'Lướt 2 thẻ Grammar Shorts',
            subtitle: 'Nắm nhanh 2 điểm ngữ pháp cốt lõi trong 120 giây',
            minutes: 2,
            href: '/grammar/shorts',
            badge: 'Ngữ pháp nhanh',
            reasonVi: 'Củng cố cấu trúc câu siêu gọn không gây mệt mỏi.',
          };

    const s3: TimeboxStep =
      mood === 'focused'
        ? {
            id: 'tb-5-morph-1',
            order: 3,
            kind: 'listening',
            emoji: '🎛️',
            title: 'Nghe 2 câu Nối âm bản xứ',
            subtitle: 'Kéo thanh trượt Morph nghe nhịp thực tế US/UK',
            minutes: 1,
            href: '/connected-speech',
            badge: 'Nối âm',
            reasonVi: 'Chốt 1 phút luyện tai bản xứ hiệu quả.',
          }
        : {
            id: 'tb-5-ipa-1',
            order: 3,
            kind: 'listening',
            emoji: '👂',
            title: '1 phút Luyện tai Minimal Pairs',
            subtitle: 'Bắt chuẩn các cặp nguyên âm & phụ âm dễ nhầm',
            minutes: 1,
            href: '/ipa-lab',
            badge: 'Luyện tai',
            reasonVi: 'Nhẹ nhàng, vui tai và hoàn thiện buổi khởi động 5 phút.',
          };

    steps = [s1, s2, s3];
  } else if (duration === 12) {
    // 12 minutes = 4 + 5 + 3
    const s1 = buildFlashcardStep(4, 12, ctx);
    const s2: TimeboxStep =
      mood === 'reflex'
        ? {
            id: 'tb-12-reflex-5',
            order: 2,
            kind: 'listening',
            emoji: '🔢',
            title: 'Trạm nghe Con số & Sân tập Phản xạ',
            subtitle: 'Bắt chuẩn -teen/-ty, tiền tệ & Sprint V1–V2–V3',
            minutes: 5,
            href: '/numbers-lab',
            badge: 'Nghe phản xạ',
            reasonVi: 'Rèn độ nhạy tai thực chiến cho tâm trạng Phản xạ.',
          }
        : buildReadingStep(5, 2, ctx, mood);

    const s3 = buildMistakesOrDrillStep(3, 3, ctx, mood);
    steps = [s1, s2, s3];
  } else {
    // 25 minutes = 6 + 8 + 6 + 5
    const s1 = buildFlashcardStep(6, 20, ctx);
    const s2 =
      mood === 'gentle'
        ? {
            ...buildReadingStep(8, 2, ctx, mood),
            title: 'Nghe đọc thụ động & Đọc hiểu song ngữ',
          }
        : buildReadingStep(8, 2, ctx, mood);

    const s3: TimeboxStep =
      mood === 'reflex'
        ? {
            id: 'tb-25-drills-6',
            order: 3,
            kind: 'game',
            emoji: '⚡',
            title: 'Sân tập Phản xạ & Nối âm Morph',
            subtitle: 'Sprint V1-V2-V3 60s · Formal Email · Biến hình nối âm',
            minutes: 6,
            href: '/drills',
            badge: 'Phản xạ sâu',
            reasonVi: 'Giữ nhịp hứng khởi trong phiên học sâu 25 phút.',
          }
        : mood === 'focused'
          ? {
              id: 'tb-25-syntax-6',
              order: 3,
              kind: 'grammar',
              emoji: '🩻',
              title: 'Ngữ pháp chuyên sâu & Máy X-Quang Câu',
              subtitle: 'Luyện biến hình Bị động, Câu chẻ & Đảo ngữ',
              minutes: 6,
              href: '/syntax-lab',
              badge: 'Cấu trúc câu',
              reasonVi: 'Tối ưu độ hiểu sâu cho tâm trạng Tập trung.',
            }
          : {
              id: 'tb-25-grammar-6',
              order: 3,
              kind: 'grammar',
              emoji: '🎓',
              title: `Ôn 1 chủ điểm Ngữ pháp ${ctx.estimatedCefr}`,
              subtitle: 'Xem công thức + làm nhanh 5 câu trắc nghiệm',
              minutes: 6,
              href: `/grammar?level=${ctx.estimatedCefr}`,
              badge: `Ngữ pháp ${ctx.estimatedCefr}`,
              reasonVi: 'Tiếp thu nhẹ nhàng đúng bậc trình độ hiện tại.',
            };

    const s4: TimeboxStep =
      ctx.mistakesCount > 0
        ? buildMistakesOrDrillStep(5, 4, ctx, mood)
        : mood === 'reflex'
          ? {
              id: 'tb-25-duel-5',
              order: 4,
              kind: 'game',
              emoji: '⚔️',
              title: 'Chốt phiên bằng Đấu trường 1v1 / Quiz',
              subtitle: 'Thử sức đấu Bot hoặc kiểm tra tổng hợp 10 câu',
              minutes: 5,
              href: '/duel',
              badge: 'Về đích',
              reasonVi: 'Kết thúc 25 phút bằng thử thách phản xạ cực cuốn.',
            }
          : {
              id: 'tb-25-speak-5',
              order: 4,
              kind: 'speaking',
              emoji: '🎙️',
              title: 'Luyện Nói & Soi Radar âm cuối',
              subtitle: 'Đọc nhại 3 câu mẫu & kiểm tra bật âm cuối FFT',
              minutes: 5,
              href: '/speaking',
              badge: 'Đầu ra Speaking',
              reasonVi: 'Chuyển hóa từ vựng vừa học sang kỹ năng Nói.',
            };

    steps = [s1, s2, s3, s4];
  }

  const normalizedSteps = steps.map((s, idx) => ({ ...s, order: idx + 1 }));
  const totalMinutes = normalizedSteps.reduce((acc, s) => acc + s.minutes, 0);

  return {
    duration,
    mood,
    labelVi: meta.labelVi,
    taglineVi: meta.taglineVi,
    totalMinutes,
    steps: normalizedSteps,
  };
}

// =========================================================================
// SESSION STORAGE COORDINATION HELPERS (FOR CROSS-PAGE SESSION RAIL)
// =========================================================================

export function createActiveTimeboxSession(plan: TimeboxPlan): ActiveTimeboxSession {
  return {
    id: `tb_${Date.now()}`,
    startedAtMs: Date.now(),
    durationMinutes: plan.duration,
    mood: plan.mood,
    steps: plan.steps,
    stepStatuses: plan.steps.map(() => 'pending'),
    currentIndex: 0,
    finished: false,
    finishedEarly: false,
    syncedToStreak: false,
  };
}

export function loadActiveTimeboxSession(): ActiveTimeboxSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(TIMEBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveTimeboxSession>;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      !Array.isArray(parsed.steps) ||
      parsed.steps.length === 0 ||
      !Array.isArray(parsed.stepStatuses)
    ) {
      return null;
    }
    return parsed as ActiveTimeboxSession;
  } catch {
    return null;
  }
}

export function saveActiveTimeboxSession(session: ActiveTimeboxSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(TIMEBOX_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(TIMEBOX_SESSION_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveTimeboxSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(TIMEBOX_STORAGE_KEY);
    window.dispatchEvent(new Event(TIMEBOX_SESSION_EVENT));
  } catch {
    // Ignore
  }
}

export function advanceTimeboxStep(
  session: ActiveTimeboxSession,
  markAs: 'completed' | 'skipped'
): { nextSession: ActiveTimeboxSession; nextHref: string } {
  const statuses = [...session.stepStatuses];
  if (session.currentIndex >= 0 && session.currentIndex < statuses.length) {
    statuses[session.currentIndex] = markAs;
  }
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= session.steps.length) {
    const finishedSession: ActiveTimeboxSession = {
      ...session,
      stepStatuses: statuses,
      currentIndex: session.steps.length,
      finished: true,
    };
    return { nextSession: finishedSession, nextHref: '/timebox?completed=1' };
  }

  const nextSession: ActiveTimeboxSession = {
    ...session,
    stepStatuses: statuses,
    currentIndex: nextIndex,
  };
  return {
    nextSession,
    nextHref: session.steps[nextIndex]!.href,
  };
}

export function finishTimeboxEarly(
  session: ActiveTimeboxSession
): ActiveTimeboxSession {
  return {
    ...session,
    finished: true,
    finishedEarly: true,
  };
}

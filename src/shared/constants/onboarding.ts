import type { CEFRLevel } from '@/core/entities/flashcard.entity';
import type { ProfileTargetGoal } from '@/core/entities/profile.entity';
import type { BackgroundWorldId } from '@/shared/constants/background-worlds';

export type OnboardingGoalId =
  | 'foundation_a1_a2'
  | 'communication'
  | 'ielts'
  | 'work_toeic';

export type OnboardingDailyMinutes = 5 | 12 | 25;

export interface OnboardingPreferences {
  onboarding_completed: boolean;
  learning_goal: OnboardingGoalId;
  daily_minutes: OnboardingDailyMinutes;
  daily_word_goal: number;
  preferred_cefr: CEFRLevel;
  preferred_world?: BackgroundWorldId;
  preferred_surface?: 'light' | 'aurora';
  updated_at?: string;
}

export interface OnboardingGoalOption {
  id: OnboardingGoalId;
  title: string;
  subtitle: string;
  description: string;
  recommendedCefr: CEFRLevel;
  profileTargetGoal: ProfileTargetGoal;
  badgeLabel: string;
}

export interface OnboardingTimeOption {
  minutes: OnboardingDailyMinutes;
  label: string;
  cardsPerDay: number;
  description: string;
}

export const ONBOARDING_GOAL_OPTIONS: readonly OnboardingGoalOption[] = [
  {
    id: 'foundation_a1_a2',
    title: 'Lấy lại gốc A1–A2',
    subtitle: 'Xây nền phát âm, từ vựng cốt lõi & 12 thì',
    description:
      'Bắt đầu nhẹ nhàng từ những từ thông dụng nhất, ghép câu cơ bản và chuẩn hóa 44 âm IPA.',
    recommendedCefr: 'A2',
    profileTargetGoal: 'Giao tiếp',
    badgeLabel: 'Nền tảng A1–A2',
  },
  {
    id: 'communication',
    title: 'Giao tiếp & Đời thực',
    subtitle: 'Phản xạ nghe nói tự nhiên trong tình huống thật',
    description:
      'Ưu tiên nối âm tự nhiên, hội thoại phân nhánh, luyện nói Shadowing và cụm từ đời sống.',
    recommendedCefr: 'B1',
    profileTargetGoal: 'Giao tiếp',
    badgeLabel: 'Giao tiếp B1',
  },
  {
    id: 'ielts',
    title: 'Luyện thi IELTS',
    subtitle: 'Từ vựng học thuật, đọc hiểu sâu & viết mạch lạc',
    description:
      'Tập trung bài đọc học thuật B2–C1, cụm danh từ nâng cao, văn phong và phòng thi thử.',
    recommendedCefr: 'B2',
    profileTargetGoal: 'IELTS',
    badgeLabel: 'IELTS B2+',
  },
  {
    id: 'work_toeic',
    title: 'Tiếng Anh Công sở / TOEIC',
    subtitle: 'Email, họp hành, sắc thái lịch sự & đề TOEIC',
    description:
      'Thực chiến tiếng Anh văn phòng, đọc hiểu tài liệu thật, giải mã sắc thái và phản xạ đề TOEIC.',
    recommendedCefr: 'B1',
    profileTargetGoal: 'TOEIC',
    badgeLabel: 'Công sở / TOEIC',
  },
] as const;

export const ONBOARDING_TIME_OPTIONS: readonly OnboardingTimeOption[] = [
  {
    minutes: 5,
    label: 'Nhẹ nhàng',
    cardsPerDay: 10,
    description: '10 thẻ/ngày · Giữ nhịp đều không áp lực',
  },
  {
    minutes: 12,
    label: 'Tiêu chuẩn',
    cardsPerDay: 20,
    description: '20 thẻ/ngày · Nhịp tối ưu để thấy tiến bộ rõ',
  },
  {
    minutes: 25,
    label: 'Tăng tốc',
    cardsPerDay: 35,
    description: '35 thẻ/ngày · Bứt tốc cho kỳ thi hoặc mục tiêu gấp',
  },
] as const;

export const ONBOARDING_FEATURED_WORLDS: readonly BackgroundWorldId[] = [
  'aurora-ribbons',
  'rainy-window',
  'starfield-parallax',
  'zen-matte',
] as const;

export const ONBOARDING_UPDATED_EVENT = 'linguacore:onboarding-updated';

const VALID_GOAL_IDS = new Set<OnboardingGoalId>([
  'foundation_a1_a2',
  'communication',
  'ielts',
  'work_toeic',
]);

const VALID_CEFR = new Set<CEFRLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export function getOnboardingStorageKey(userId: string): string {
  return `linguacore_onboarding_v1_${userId}`;
}

export function getOnboardingGoalMeta(
  goalId: OnboardingGoalId | null | undefined
): OnboardingGoalOption {
  return (
    ONBOARDING_GOAL_OPTIONS.find((g) => g.id === goalId) ??
    ONBOARDING_GOAL_OPTIONS[1]!
  );
}

export function getDailyCardsForMinutes(minutes: OnboardingDailyMinutes): number {
  const found = ONBOARDING_TIME_OPTIONS.find((t) => t.minutes === minutes);
  return found?.cardsPerDay ?? 20;
}

export function parseOnboardingFromUserMetadata(
  metadata: Record<string, unknown> | null | undefined
): OnboardingPreferences | null {
  if (!metadata || typeof metadata !== 'object') return null;

  const completed = metadata.onboarding_completed === true;
  const rawGoal = metadata.learning_goal;
  const rawMinutes = Number(metadata.daily_minutes);
  const rawCefr =
    typeof metadata.preferred_cefr === 'string'
      ? (metadata.preferred_cefr.toUpperCase() as CEFRLevel)
      : null;

  const hasValidGoal =
    typeof rawGoal === 'string' &&
    VALID_GOAL_IDS.has(rawGoal as OnboardingGoalId);

  if (!completed && !hasValidGoal) {
    return null;
  }

  const goalId: OnboardingGoalId = hasValidGoal
    ? (rawGoal as OnboardingGoalId)
    : 'communication';
  const goalMeta = getOnboardingGoalMeta(goalId);
  const dailyMinutes: OnboardingDailyMinutes =
    rawMinutes === 5 || rawMinutes === 12 || rawMinutes === 25
      ? rawMinutes
      : 12;
  const preferredCefr: CEFRLevel =
    rawCefr && VALID_CEFR.has(rawCefr) ? rawCefr : goalMeta.recommendedCefr;

  return {
    onboarding_completed: completed,
    learning_goal: goalId,
    daily_minutes: dailyMinutes,
    daily_word_goal: getDailyCardsForMinutes(dailyMinutes),
    preferred_cefr: preferredCefr,
  };
}

export function loadLocalOnboardingPrefs(
  userId: string | null | undefined
): OnboardingPreferences | null {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getOnboardingStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingPreferences>;
    const goalId: OnboardingGoalId =
      parsed.learning_goal && VALID_GOAL_IDS.has(parsed.learning_goal)
        ? parsed.learning_goal
        : 'communication';
    const dailyMinutes: OnboardingDailyMinutes =
      parsed.daily_minutes === 5 ||
      parsed.daily_minutes === 12 ||
      parsed.daily_minutes === 25
        ? parsed.daily_minutes
        : 12;
    const preferredCefr: CEFRLevel =
      parsed.preferred_cefr && VALID_CEFR.has(parsed.preferred_cefr)
        ? parsed.preferred_cefr
        : getOnboardingGoalMeta(goalId).recommendedCefr;

    return {
      onboarding_completed: Boolean(parsed.onboarding_completed),
      learning_goal: goalId,
      daily_minutes: dailyMinutes,
      daily_word_goal:
        typeof parsed.daily_word_goal === 'number' && parsed.daily_word_goal > 0
          ? parsed.daily_word_goal
          : getDailyCardsForMinutes(dailyMinutes),
      preferred_cefr: preferredCefr,
      preferred_world: parsed.preferred_world,
      preferred_surface: parsed.preferred_surface,
      updated_at: parsed.updated_at,
    };
  } catch {
    return null;
  }
}

export function saveLocalOnboardingPrefs(
  userId: string,
  prefs: OnboardingPreferences
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getOnboardingStorageKey(userId),
      JSON.stringify(prefs)
    );
    window.dispatchEvent(
      new CustomEvent(ONBOARDING_UPDATED_EVENT, { detail: { userId, prefs } })
    );
  } catch {
    // Ignore storage quota errors
  }
}

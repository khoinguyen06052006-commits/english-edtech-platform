export interface TimezoneDates {
  today: string; // YYYY-MM-DD
  yesterday: string; // YYYY-MM-DD
  dayBeforeYesterday: string; // YYYY-MM-DD
}

export interface StreakCalculationResult {
  studyDate: string;
  currentStreak: number;
  longestStreak: number;
  streakChanged: boolean;
  freezeUsed: boolean;
  freezeNotice: string | null;
}

/**
 * Resolves YYYY-MM-DD strings for today, yesterday, and dayBeforeYesterday in the user's IANA timezone
 * without local server timezone or DST shift bugs.
 */
export function getDateStringsInTimeZone(
  timeZone: string = 'Asia/Ho_Chi_Minh',
  now: Date = new Date()
): TimezoneDates {
  let resolvedTimeZone = timeZone;
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: resolvedTimeZone }).format(now);
  } catch {
    resolvedTimeZone = 'Asia/Ho_Chi_Minh';
  }

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: resolvedTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const [year, month, day] = today.split('-').map(Number);
  const yesterdayUtc = new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1));
  yesterdayUtc.setUTCDate(yesterdayUtc.getUTCDate() - 1);
  const yesterday = yesterdayUtc.toISOString().slice(0, 10);

  const twoDaysAgoUtc = new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1));
  twoDaysAgoUtc.setUTCDate(twoDaysAgoUtc.getUTCDate() - 2);
  const dayBeforeYesterday = twoDaysAgoUtc.toISOString().slice(0, 10);

  return { today, yesterday, dayBeforeYesterday };
}

/**
 * Pure Streak calculation with automatic 1-day Streak Freeze protection:
 * - lastStudyDate === today -> keep currentStreak (ensure >= 1 if 0)
 * - lastStudyDate === yesterday -> increment currentStreak by 1
 * - lastStudyDate === dayBeforeYesterday AND streakFreezeTickets > 0 AND currentStreak > 0
 *     -> consume 1 Streak Freeze ticket, preserve & continue streak (+1)
 * - skipped > 1 day or no freeze tickets -> reset currentStreak to 1
 */
export function computeNextStreak(params: {
  lastStudyDate: string | null;
  currentStreak: number;
  longestStreak: number;
  streakFreezeTickets?: number;
  timeZone?: string;
  now?: Date;
}): StreakCalculationResult {
  const { today, yesterday, dayBeforeYesterday } = getDateStringsInTimeZone(
    params.timeZone,
    params.now
  );

  if (params.lastStudyDate === today) {
    const keptStreak = Math.max(1, params.currentStreak);
    return {
      studyDate: today,
      currentStreak: keptStreak,
      longestStreak: Math.max(params.longestStreak, keptStreak),
      streakChanged: keptStreak !== params.currentStreak,
      freezeUsed: false,
      freezeNotice: null,
    };
  }

  if (params.lastStudyDate === yesterday) {
    const nextStreak = params.currentStreak + 1;
    return {
      studyDate: today,
      currentStreak: nextStreak,
      longestStreak: Math.max(params.longestStreak, nextStreak),
      streakChanged: true,
      freezeUsed: false,
      freezeNotice: null,
    };
  }

  if (
    params.lastStudyDate === dayBeforeYesterday &&
    params.currentStreak > 0 &&
    (params.streakFreezeTickets ?? 0) > 0
  ) {
    const preservedStreak = params.currentStreak + 1;
    return {
      studyDate: today,
      currentStreak: preservedStreak,
      longestStreak: Math.max(params.longestStreak, preservedStreak),
      streakChanged: true,
      freezeUsed: true,
      freezeNotice:
        '❄️ Đã tự động dùng 1 Vé Đóng Băng Streak để bảo vệ chuỗi ngày học sau 1 ngày nghỉ!',
    };
  }

  return {
    studyDate: today,
    currentStreak: 1,
    longestStreak: Math.max(params.longestStreak, 1),
    streakChanged: true,
    freezeUsed: false,
    freezeNotice: null,
  };
}

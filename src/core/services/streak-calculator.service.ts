export interface TimezoneDates {
  today: string; // YYYY-MM-DD
  yesterday: string; // YYYY-MM-DD
}

export interface StreakCalculationResult {
  studyDate: string;
  currentStreak: number;
  longestStreak: number;
  streakChanged: boolean;
}

/**
 * Resolves YYYY-MM-DD strings for today and yesterday in the user's IANA timezone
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
  const utcDate = new Date(Date.UTC(year!, (month ?? 1) - 1, day ?? 1));
  utcDate.setUTCDate(utcDate.getUTCDate() - 1);
  const yesterday = utcDate.toISOString().slice(0, 10);

  return { today, yesterday };
}

/**
 * Pure Streak calculation:
 * - lastStudyDate === today     -> keep currentStreak (ensure >= 1 if 0), keep longestStreak
 * - lastStudyDate === yesterday -> increment currentStreak by 1, update longestStreak if exceeded
 * - skipped > 1 day or null     -> reset currentStreak to 1
 */
export function computeNextStreak(params: {
  lastStudyDate: string | null;
  currentStreak: number;
  longestStreak: number;
  timeZone?: string;
  now?: Date;
}): StreakCalculationResult {
  const { today, yesterday } = getDateStringsInTimeZone(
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
    };
  }

  if (params.lastStudyDate === yesterday) {
    const nextStreak = params.currentStreak + 1;
    return {
      studyDate: today,
      currentStreak: nextStreak,
      longestStreak: Math.max(params.longestStreak, nextStreak),
      streakChanged: true,
    };
  }

  return {
    studyDate: today,
    currentStreak: 1,
    longestStreak: Math.max(params.longestStreak, 1),
    streakChanged: true,
  };
}

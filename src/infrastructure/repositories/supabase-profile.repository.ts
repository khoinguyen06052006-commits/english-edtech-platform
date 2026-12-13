import { SupabaseClient } from '@supabase/supabase-js';
import {
  DailyStudyLog,
  DashboardStats,
  GoalQuickTarget,
  MasteryBreakdown,
  ProfileTargetGoal,
  UserProfile,
  WeeklyDayStatus,
} from '@/core/entities/profile.entity';
import {
  IProfileRepository,
  ProfileAnalyticsData,
} from '@/core/repositories/profile.repository';
import { getDateStringsInTimeZone } from '@/core/services/streak-calculator.service';
import { Database } from '@/infrastructure/supabase/database.types';

const DEFAULT_DAILY_WORD_GOAL = 20;
const DEFAULT_TOTAL_TARGET_WORDS = 500;
const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh';
const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function buildWeeklyCalendar(
  todayDateStr: string,
  activeDateSet: Set<string>
): WeeklyDayStatus[] {
  const [y, m, d] = todayDateStr.split('-').map(Number);
  const todayUtc = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
  const jsDay = todayUtc.getUTCDay(); // 0=Sun .. 6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;

  const mondayUtc = new Date(todayUtc);
  mondayUtc.setUTCDate(todayUtc.getUTCDate() + mondayOffset);

  return DAY_LABELS.map((label, idx) => {
    const dt = new Date(mondayUtc);
    dt.setUTCDate(mondayUtc.getUTCDate() + idx);
    const dateStr = dt.toISOString().slice(0, 10);
    return {
      label,
      date: dateStr,
      completed: activeDateSet.has(dateStr),
      isToday: dateStr === todayDateStr,
    };
  });
}

export function createEmptyDashboardStats(
  goalTargets?: GoalQuickTarget[],
  studyDeckHref = '/flashcards',
  quizHref = '/quizzes'
): DashboardStats {
  const { today } = getDateStringsInTimeZone(DEFAULT_TIMEZONE);
  return {
    isAuthenticated: false,
    userName: null,
    streakDays: 0,
    bestStreakDays: 0,
    masteredWords: 0,
    totalTargetWords: DEFAULT_TOTAL_TARGET_WORDS,
    dueCardsToday: 0,
    learningWords: 0,
    dailyCardsDone: 0,
    dailyCardsGoal: DEFAULT_DAILY_WORD_GOAL,
    studyDeckHref,
    quizHref,
    weeklyDays: buildWeeklyCalendar(today, new Set()),
    goalTargets: goalTargets ?? [
      {
        id: 'exam_prep',
        decksCount: 0,
        quizzesCount: 0,
        studyHref: '/flashcards',
        testHref: '/quizzes',
      },
      {
        id: 'communication',
        decksCount: 0,
        quizzesCount: 0,
        studyHref: '/flashcards',
        testHref: '/quizzes',
      },
      {
        id: 'vocabulary',
        decksCount: 0,
        quizzesCount: 0,
        studyHref: '/flashcards',
        testHref: '/quizzes',
      },
    ],
  };
}

export class SupabaseProfileRepository implements IProfileRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async getDashboardStats(
    user: {
      id: string;
      email?: string | null;
      fullName?: string | null;
    } | null
  ): Promise<DashboardStats> {
    const [decksRes, quizzesRes] = await Promise.all([
      this.supabase
        .from('decks')
        .select('id, goal, topic, exam_tag, cefr_level')
        .order('created_at', { ascending: false }),
      this.supabase
        .from('quizzes')
        .select('id, goal, exam_tag')
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ]);

    const decks = decksRes.data ?? [];
    const quizzes = quizzesRes.data ?? [];

    const examDecks = decks.filter(
      (d) =>
        d.goal === 'exam_prep' ||
        d.exam_tag === 'IELTS' ||
        d.exam_tag === 'TOEIC'
    );
    const commDecks = decks.filter(
      (d) =>
        d.goal === 'vocabulary' &&
        (d.topic.toLowerCase().includes('communication') ||
          d.topic.toLowerCase().includes('giao tiếp') ||
          d.topic.toLowerCase().includes('phrasal') ||
          d.topic.toLowerCase().includes('travel') ||
          d.topic.toLowerCase().includes('business english'))
    );
    const basicVocabDecks = decks.filter(
      (d) =>
        d.goal === 'vocabulary' &&
        (d.cefr_level === 'A1' || d.cefr_level === 'A2' || d.cefr_level === 'B1')
    );

    const examQuizzes = quizzes.filter((q) => q.goal === 'exam_prep');
    const commQuizzes = quizzes.filter((q) => q.goal === 'vocabulary');
    const grammarOrAllQuizzes = quizzes.filter(
      (q) => q.goal === 'grammar' || q.goal === 'vocabulary'
    );

    const goalTargets: GoalQuickTarget[] = [
      {
        id: 'exam_prep',
        decksCount: examDecks.length,
        quizzesCount: examQuizzes.length,
        studyHref: examDecks[0]
          ? `/flashcards/${examDecks[0].id}/study`
          : '/flashcards',
        testHref: examQuizzes[0]
          ? `/quizzes/${examQuizzes[0].id}`
          : '/quizzes',
      },
      {
        id: 'communication',
        decksCount: commDecks.length,
        quizzesCount: commQuizzes.length,
        studyHref: commDecks[0]
          ? `/flashcards/${commDecks[0].id}/study`
          : '/flashcards',
        testHref: commQuizzes[0]
          ? `/quizzes/${commQuizzes[0].id}`
          : '/quizzes',
      },
      {
        id: 'vocabulary',
        decksCount: basicVocabDecks.length,
        quizzesCount: grammarOrAllQuizzes.length,
        studyHref: basicVocabDecks[0]
          ? `/flashcards/${basicVocabDecks[0].id}/study`
          : '/flashcards',
        testHref: quizzes[0] ? `/quizzes/${quizzes[0].id}` : '/quizzes',
      },
    ];

    const defaultStudyHref = decks[0]
      ? `/flashcards/${decks[0].id}/study`
      : '/flashcards';
    const defaultQuizHref = quizzes[0]
      ? `/quizzes/${quizzes[0].id}`
      : '/quizzes';

    if (!user) {
      return createEmptyDashboardStats(
        goalTargets,
        defaultStudyHref,
        defaultQuizHref
      );
    }

    const [{ data: profile }, { data: progressRows }] = await Promise.all([
      this.supabase
        .from('profiles')
        .select(
          'full_name, daily_word_goal, current_streak, longest_streak, timezone'
        )
        .eq('id', user.id)
        .maybeSingle(),
      this.supabase
        .from('user_card_progress')
        .select('status, next_review_at')
        .eq('user_id', user.id),
    ]);

    const timezone = profile?.timezone ?? DEFAULT_TIMEZONE;
    const { today: userToday } = getDateStringsInTimeZone(timezone);

    // Fetch last 7 days logs for current week strip
    const [ty, tm, td] = userToday.split('-').map(Number);
    const weekStartUtc = new Date(Date.UTC(ty!, (tm ?? 1) - 1, td ?? 1));
    weekStartUtc.setUTCDate(weekStartUtc.getUTCDate() - 7);
    const weekLookbackStr = weekStartUtc.toISOString().slice(0, 10);

    const { data: recentLogs } = await this.supabase
      .from('daily_study_logs')
      .select('study_date, cards_reviewed, quizzes_completed')
      .eq('user_id', user.id)
      .gte('study_date', weekLookbackStr);

    const activeDateSet = new Set<string>();
    let dailyCardsDone = 0;

    for (const log of recentLogs ?? []) {
      if (log.cards_reviewed > 0 || log.quizzes_completed > 0) {
        activeDateSet.add(log.study_date);
      }
      if (log.study_date === userToday) {
        dailyCardsDone = log.cards_reviewed;
      }
    }

    const nowMs = Date.now();
    const rows = progressRows ?? [];
    const masteredWords = rows.filter((r) => r.status === 'mastered').length;
    const learningWords = rows.filter(
      (r) =>
        r.status === 'learning' ||
        r.status === 'relearning' ||
        r.status === 'review'
    ).length;
    const dueCardsToday = rows.filter(
      (r) => new Date(r.next_review_at).getTime() <= nowMs
    ).length;

    const resolvedName =
      profile?.full_name?.trim() ||
      user.fullName?.trim() ||
      user.email?.split('@')[0] ||
      null;

    return {
      isAuthenticated: true,
      userName: resolvedName,
      streakDays: profile?.current_streak ?? 0,
      bestStreakDays: profile?.longest_streak ?? 0,
      masteredWords,
      totalTargetWords: DEFAULT_TOTAL_TARGET_WORDS,
      dueCardsToday,
      learningWords,
      dailyCardsDone,
      dailyCardsGoal: profile?.daily_word_goal ?? DEFAULT_DAILY_WORD_GOAL,
      studyDeckHref: defaultStudyHref,
      quizHref: defaultQuizHref,
      weeklyDays: buildWeeklyCalendar(userToday, activeDateSet),
      goalTargets,
    };
  }

  async getProfileAnalytics(user: {
    id: string;
    email?: string | null;
    fullName?: string | null;
  }): Promise<ProfileAnalyticsData> {
    const { data: profileRow } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    const timezone = profileRow?.timezone ?? DEFAULT_TIMEZONE;
    const { today } = getDateStringsInTimeZone(timezone);

    const [y, m, d] = today.split('-').map(Number);
    const startUtc = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
    startUtc.setUTCDate(startUtc.getUTCDate() - 29);
    const thirtyDaysAgoStr = startUtc.toISOString().slice(0, 10);

    const [{ data: logRows }, { data: progressRows }, { data: deckRows }] =
      await Promise.all([
        this.supabase
          .from('daily_study_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('study_date', thirtyDaysAgoStr)
          .order('study_date', { ascending: true }),
        this.supabase
          .from('user_card_progress')
          .select('status')
          .eq('user_id', user.id),
        this.supabase
          .from('decks')
          .select('cards_count')
          .or(`is_public.eq.true,created_by.eq.${user.id}`),
      ]);

    const profile: UserProfile = {
      id: user.id,
      email: profileRow?.email ?? user.email ?? null,
      fullName:
        profileRow?.full_name ?? user.fullName ?? null,
      avatarUrl: profileRow?.avatar_url ?? null,
      role: profileRow?.role ?? 'student',
      targetGoal: (profileRow?.target_goal ?? 'IELTS') as ProfileTargetGoal,
      currentLevel: profileRow?.current_level ?? 'B1',
      dailyWordGoal: profileRow?.daily_word_goal ?? DEFAULT_DAILY_WORD_GOAL,
      currentStreak: profileRow?.current_streak ?? 0,
      longestStreak: profileRow?.longest_streak ?? 0,
      lastStudyDate: profileRow?.last_study_date ?? null,
      timezone,
    };

    const logs: DailyStudyLog[] = (logRows ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      studyDate: row.study_date,
      cardsReviewed: row.cards_reviewed,
      quizzesCompleted: row.quizzes_completed,
      avgScore: Number(row.avg_score),
    }));

    const totalCatalogCards = (deckRows ?? []).reduce(
      (sum, item) => sum + item.cards_count,
      0
    );
    const trackedCards = progressRows ?? [];
    const masteredCount = trackedCards.filter(
      (r) => r.status === 'mastered'
    ).length;
    const reviewCount = trackedCards.filter(
      (r) =>
        r.status === 'learning' ||
        r.status === 'relearning' ||
        r.status === 'review'
    ).length;
    const explicitNewCount = trackedCards.filter(
      (r) => r.status === 'new'
    ).length;
    const unstartedCards = Math.max(0, totalCatalogCards - trackedCards.length);
    const newCount = explicitNewCount + unstartedCards;

    const mastery: MasteryBreakdown = {
      newCount,
      reviewCount,
      masteredCount,
      totalCount: newCount + reviewCount + masteredCount,
    };

    return {
      profile,
      logs,
      mastery,
      todayDateStr: today,
    };
  }

  async resetLearningProgress(userId: string): Promise<void> {
    const [progressDel, logsDel, attemptsDel, profileUpd] = await Promise.all([
      this.supabase.from('user_card_progress').delete().eq('user_id', userId),
      this.supabase.from('daily_study_logs').delete().eq('user_id', userId),
      this.supabase.from('quiz_attempts').delete().eq('user_id', userId),
      this.supabase
        .from('profiles')
        .update({
          current_streak: 0,
          longest_streak: 0,
          last_study_date: null,
        })
        .eq('id', userId),
    ]);

    if (progressDel.error) throw new Error(progressDel.error.message);
    if (logsDel.error) throw new Error(logsDel.error.message);
    if (attemptsDel.error) throw new Error(attemptsDel.error.message);
    if (profileUpd.error) throw new Error(profileUpd.error.message);
  }
}

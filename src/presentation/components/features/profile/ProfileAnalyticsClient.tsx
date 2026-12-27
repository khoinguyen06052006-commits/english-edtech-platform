'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  LogOut,
  RotateCcw,
  Save,
  Settings,
  Target,
  User as UserIcon,
} from 'lucide-react';
import {
  DailyStudyLog,
  MasteryBreakdown,
  ProfileTargetGoal,
  UserProfile,
} from '@/core/entities/profile.entity';
import {
  resetLearningProgressAction,
  signOutAction,
  updateProfileSettingsAction,
} from '@/presentation/actions/profile.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';
import { Progress } from '@/presentation/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/presentation/components/ui/tabs';
import {
  LOCAL_QUIZ_ATTEMPTS_STORAGE_KEY,
  SAVED_MISTAKES_STORAGE_KEY,
} from '@/shared/data/demo-learning-data';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import {
  StudyCatCompanion,
  loadStudyCatVisible,
  saveStudyCatVisible,
} from '@/presentation/components/features/companion/StudyCatCompanion';
import { StudyHeatmap365 } from '@/presentation/components/features/profile/StudyHeatmap365';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { ChartSkeleton } from '@/presentation/components/shared/StudySkeleton';
import { OfflineVaultPanel } from '@/presentation/components/features/offline/OfflineVaultPanel';
import { TurboOfflineBrainPanel } from '@/presentation/components/features/local-ai/TurboOfflineBrainPanel';
import type { FsrsMemoryInput } from '@/domain/srs/fsrs-engine';
import {
  WeeklyWrappedCard,
  WeeklyWrappedInput,
} from '@/presentation/components/features/profile/WeeklyWrappedCard';
import {
  extractCompanionAccessories,
  loadLocalQuestState,
} from '@/domain/gamification/daily-quests';
import type { ContentReportRecord } from '@/presentation/actions/content-report.actions';
import { MyContentReportsPanel } from '@/presentation/components/features/profile/MyContentReportsPanel';
import { AccountManagementPanel } from '@/presentation/components/features/profile/AccountManagementPanel';
import { OnboardingWizardModal } from '@/presentation/components/onboarding/OnboardingWizardModal';
import {
  getOnboardingGoalMeta,
  loadLocalOnboardingPrefs,
  OnboardingPreferences,
} from '@/shared/constants/onboarding';

const ProfileActivityChart = dynamic(
  () =>
    import(
      '@/presentation/components/features/profile/ProfileActivityChart'
    ).then((mod) => mod.ProfileActivityChart),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="h-full" />,
  }
);

const ForgettingCurvePanel = dynamic(
  () =>
    import(
      '@/presentation/components/features/profile/ForgettingCurvePanel'
    ).then((mod) => mod.ForgettingCurvePanel),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="min-h-[300px]" />,
  }
);

interface ProfileAnalyticsClientProps {
  profile: UserProfile;
  logs: DailyStudyLog[];
  mastery: MasteryBreakdown;
  todayDateStr: string;
  studiedCards?: FsrsMemoryInput[];
  contentReports?: ContentReportRecord[];
  reportsTableReady?: boolean;
  initialOnboarding?: OnboardingPreferences | null;
}

const GOALS: ProfileTargetGoal[] = ['IELTS', 'TOEIC', 'Giao tiếp'];

const COMMON_TIMEZONES = [
  'Asia/Ho_Chi_Minh',
  'Asia/Tokyo',
  'Asia/Singapore',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
];

function buildContinuousTimeline(
  logs: DailyStudyLog[],
  endDateStr: string,
  daysCount: 7 | 30
) {
  const byDate = new Map(logs.map((l) => [l.studyDate, l]));
  const [y, m, d] = endDateStr.split('-').map(Number);
  const endUtc = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));

  const series: Array<{
    date: string;
    label: string;
    cardsReviewed: number;
    avgScore: number;
    quizzesCompleted: number;
  }> = [];

  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const dt = new Date(endUtc);
    dt.setUTCDate(dt.getUTCDate() - offset);
    const iso = dt.toISOString().slice(0, 10);
    const matched = byDate.get(iso);
    const [, mm, dd] = iso.split('-');

    series.push({
      date: iso,
      label: `${dd}/${mm}`,
      cardsReviewed: matched?.cardsReviewed ?? 0,
      avgScore: matched?.avgScore ?? 0,
      quizzesCompleted: matched?.quizzesCompleted ?? 0,
    });
  }

  return series;
}

export function ProfileAnalyticsClient({
  profile,
  logs,
  mastery,
  todayDateStr,
  studiedCards = [],
  contentReports = [],
  reportsTableReady = true,
  initialOnboarding = null,
}: ProfileAnalyticsClientProps) {
  const router = useRouter();
  const [chartRange, setChartRange] = useState<'7' | '30'>('7');
  const [mounted, setMounted] = useState(false);
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [onboardingPrefs, setOnboardingPrefs] =
    useState<OnboardingPreferences | null>(initialOnboarding);

  // Reset learning progress modal state
  const { accent, setAccent } = useAccentPreference();
  const { memesEnabled, setMemesEnabled, isAuroraDark } =
    useExperiencePreferences();
  const [companionVisible, setCompanionVisible] = useState(true);
  const [unlockedAccessories, setUnlockedAccessories] = useState<string[]>([]);

  useEffect(() => {
    setCompanionVisible(loadStudyCatVisible());
    const localQuest = loadLocalQuestState(profile.id, todayDateStr);
    setUnlockedAccessories(
      extractCompanionAccessories(localQuest.unlockedRewards)
    );
  }, [profile.id, todayDateStr]);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Settings form state
  const [fullName, setFullName] = useState(profile.fullName ?? '');
  const [targetGoal, setTargetGoal] = useState<ProfileTargetGoal>(
    profile.targetGoal
  );
  const [dailyWordGoal, setDailyWordGoal] = useState(
    String(profile.dailyWordGoal)
  );
  const [timezone, setTimezone] = useState(profile.timezone);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
    const localOnboarding = loadLocalOnboardingPrefs(profile.id);
    if (localOnboarding) {
      setOnboardingPrefs(localOnboarding);
    }
  }, [profile.id]);

  const todayLog = logs.find((l) => l.studyDate === todayDateStr);
  const todayCards = todayLog?.cardsReviewed ?? 0;
  const activeGoalNumber = Math.max(1, Number(dailyWordGoal) || profile.dailyWordGoal);
  const dailyGoalPercent = Math.min(
    100,
    Math.round((todayCards / activeGoalNumber) * 100)
  );

  const chartData = useMemo(
    () =>
      buildContinuousTimeline(
        logs,
        todayDateStr,
        chartRange === '7' ? 7 : 30
      ),
    [chartRange, logs, todayDateStr]
  );

  const masteryTotal = Math.max(1, mastery.totalCount);
  const newPct = Math.round((mastery.newCount / masteryTotal) * 100);
  const reviewPct = Math.round((mastery.reviewCount / masteryTotal) * 100);
  const masteredPct =
    mastery.totalCount === 0
      ? 0
      : Math.max(0, 100 - newPct - reviewPct);

  const handleResetProgress = async () => {
    setIsResetting(true);
    setResetFeedback(null);

    const result = await resetLearningProgressAction();
    setIsResetting(false);

    if (!result.ok) {
      setResetFeedback({ type: 'error', text: result.error });
      return;
    }

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SAVED_MISTAKES_STORAGE_KEY);
      window.localStorage.removeItem(LOCAL_QUIZ_ATTEMPTS_STORAGE_KEY);
    }

    setResetModalOpen(false);
    setResetFeedback({
      type: 'success',
      text: 'Đã đặt lại toàn bộ tiến độ học tập về 0 thành công.',
    });
    router.refresh();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);

    const parsedGoal = Math.max(1, Math.min(500, Number(dailyWordGoal) || 20));
    const result = await updateProfileSettingsAction({
      fullName,
      targetGoal,
      dailyWordGoal: parsedGoal,
      timezone,
    });

    setIsSaving(false);

    if (!result.ok) {
      setSaveMessage({ type: 'error', text: result.error });
      return;
    }

    setSaveMessage({
      type: 'success',
      text: 'Đã cập nhật hồ sơ & mục tiêu học tập thành công!',
    });
  };

  const weeklyWrappedData = useMemo<WeeklyWrappedInput>(() => {
    const last7 = buildContinuousTimeline(logs, todayDateStr, 7);
    let weeklyCardsReviewed = 0;
    let weeklyQuizzesCompleted = 0;
    let activeDaysThisWeek = 0;
    let bestDayLabel = last7[last7.length - 1]?.label ?? 'Hôm nay';
    let bestDayCards = 0;

    for (const day of last7) {
      weeklyCardsReviewed += day.cardsReviewed;
      weeklyQuizzesCompleted += day.quizzesCompleted;
      if (day.cardsReviewed > 0 || day.quizzesCompleted > 0) {
        activeDaysThisWeek += 1;
      }
      if (day.cardsReviewed > bestDayCards) {
        bestDayCards = day.cardsReviewed;
        bestDayLabel = day.label;
      }
    }

    return {
      userName: fullName || profile.email || 'Học viên LinguaCore',
      currentStreak: profile.currentStreak,
      longestStreak: profile.longestStreak,
      weeklyCardsReviewed,
      weeklyQuizzesCompleted,
      totalLearnedWords: mastery.masteredCount + mastery.reviewCount,
      activeDaysThisWeek,
      bestDayLabel,
      bestDayCards,
    };
  }, [
    logs,
    todayDateStr,
    fullName,
    profile.email,
    profile.currentStreak,
    profile.longestStreak,
    mastery.masteredCount,
    mastery.reviewCount,
  ]);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:border dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200">
            <UserIcon className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-100">
                {fullName || profile.email || 'Học viên LinguaCore'}
              </h1>
              <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 dark:border dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200">
                Mục tiêu: {targetGoal}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {profile.email} · Múi giờ: {timezone}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOnboardingModalOpen(true)}
            className="border-emerald-200/90 bg-emerald-50/70 font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
          >
            <Compass className="h-4 w-4" strokeWidth={1.75} />
            Chạy lại thiết lập lộ trình
          </Button>
          <WeeklyWrappedCard data={weeklyWrappedData} />
          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </Button>
          </form>
        </div>
      </div>

      {/* 1. Streak & Daily Goal Row */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Chuỗi ngày học (Streak)
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
                  {profile.currentStreak}
                </span>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-300">
                  ngày liên tiếp
                </span>
              </div>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-400/35 dark:bg-amber-500/20">
              <Flame className="h-7 w-7 fill-amber-500 text-amber-500" />
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-xs dark:border dark:border-white/10 dark:bg-slate-800/75">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Award className="h-4 w-4 text-amber-500" />
              Kỷ lục dài nhất
            </span>
            <span className="font-extrabold text-slate-900 dark:text-slate-100">
              {profile.longestStreak} ngày
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Mục tiêu hôm nay ({todayDateStr})
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
                  {todayCards}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  / {activeGoalNumber} từ ({dailyGoalPercent}%)
                </span>
              </div>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Target className="h-6 w-6" />
            </span>
          </div>

          <div className="mt-5 space-y-2">
            <Progress value={dailyGoalPercent} className="h-3.5" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {todayCards >= activeGoalNumber
                ? 'Tuyệt vời! Bạn đã hoàn thành mục tiêu hôm nay.'
                : `Còn ${activeGoalNumber - todayCards} từ nữa để đạt mục tiêu ngày.`}
            </p>
          </div>
        </Card>
      </div>

      {/* 2. Progress Chart (Recharts 7d / 30d) */}
      <Card className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:border dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-300">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Biểu đồ tiến độ ôn tập &amp; điểm bài test
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Theo dõi số thẻ đã ôn (cột) và điểm trung bình bài test (đường)
              </p>
            </div>
          </div>

          <Tabs
            value={chartRange}
            onValueChange={(v) => setChartRange(v as '7' | '30')}
          >
            <TabsList>
              <TabsTrigger value="7">7 ngày</TabsTrigger>
              <TabsTrigger value="30">30 ngày</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="h-72 w-full">
          {!mounted ? (
            <ChartSkeleton className="h-full" />
          ) : logs.length === 0 ? (
            <StudyEmptyState
              icon={BarChart3}
              tone="emerald"
              compact
              className="h-full"
              title="Chưa có dữ liệu thống kê học tập"
              description="Hãy ôn 5 thẻ Flashcard hoặc hoàn thành 1 bài kiểm tra để biểu đồ tiến độ 7/30 ngày bắt đầu ghi nhận hành trình của bạn."
              action={{
                label: 'Ôn Flashcard ngay',
                icon: BookOpen,
                href: '/flashcards',
              }}
              secondaryAction={{
                label: 'Kiểm tra trình độ 3 phút',
                icon: Target,
                href: '/placement-test',
              }}
            />
          ) : (
            <ProfileActivityChart
              data={chartData}
              isAuroraDark={isAuroraDark}
            />
          )}
        </div>
      </Card>

      {/* 3. Mastery Breakdown & 4. Personal Settings */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Mastery Breakdown */}
        <Card className="flex flex-col justify-between space-y-5 p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:border dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-300">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Thống kê độ thành thạo
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng {mastery.totalCount} thẻ Flashcard theo trạng thái SM-2
              </p>
            </div>
          </div>

          {/* Multi-segment proportion bar */}
          <div className="space-y-2">
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/90">
              <div
                style={{ width: `${newPct}%` }}
                className="bg-slate-400 transition-all"
                title={`Mới học: ${mastery.newCount}`}
              />
              <div
                style={{ width: `${reviewPct}%` }}
                className="bg-amber-400 transition-all"
                title={`Đang ôn: ${mastery.reviewCount}`}
              />
              <div
                style={{ width: `${masteredPct}%` }}
                className="bg-emerald-500 transition-all"
                title={`Đã thuộc lòng: ${mastery.masteredCount}`}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Mới học {newPct}%</span>
              <span>Đang ôn {reviewPct}%</span>
              <span>Đã thuộc {masteredPct}%</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs dark:border-white/10 dark:bg-slate-800/75">
              <span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                Mới học
              </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100">
                {mastery.newCount} thẻ
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-amber-100 bg-amber-50/60 px-4 py-3 text-xs dark:border-amber-400/30 dark:bg-amber-500/15">
              <span className="inline-flex items-center gap-2 font-bold text-amber-800 dark:text-amber-200">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Đang ôn tập
              </span>
              <span className="font-extrabold text-amber-900 dark:text-amber-100">
                {mastery.reviewCount} thẻ
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs dark:border-emerald-400/30 dark:bg-emerald-500/15">
              <span className="inline-flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Đã thuộc lòng
              </span>
              <span className="font-extrabold text-emerald-900 dark:text-emerald-100">
                {mastery.masteredCount} thẻ
              </span>
            </div>
          </div>
        </Card>

        {/* Personal Settings Form */}
        <Card className="space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:border dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200">
              <Settings className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Cài đặt cá nhân
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tùy chỉnh tên hiển thị, mục tiêu học và số từ mục tiêu mỗi ngày
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Tên hiển thị
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nhập tên của bạn..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Mục tiêu học chính
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {GOALS.map((goalOption) => (
                  <button
                    key={goalOption}
                    type="button"
                    onClick={() => setTargetGoal(goalOption)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                      targetGoal === goalOption
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                    }`}
                  >
                    {goalOption}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Mục tiêu số từ / ngày
                </label>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  value={dailyWordGoal}
                  onChange={(e) => setDailyWordGoal(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Múi giờ tính Streak
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz} className="dark:bg-slate-900 dark:text-slate-100">
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {saveMessage && (
              <div
                className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                  saveMessage.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveMessage.text}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-emerald-700 px-6 font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Save className="h-4 w-4" strokeWidth={1.75} />
                {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* 3.4 Evolving Study Cat Companion & 365-Day Aurora Study Heatmap */}
      <StudyCatCompanion
        totalWords={mastery.masteredCount + mastery.reviewCount}
        reviewedToday={todayCards}
        dailyWordGoal={activeGoalNumber}
        unlockedAccessories={unlockedAccessories}
        forceVisible
      />

      <StudyHeatmap365 logs={logs} todayDateStr={todayDateStr} />

      {/* 3.45 FSRS Spaced Repetition Core & Personal Forgetting Curve + True Offline Vault */}
      <ForgettingCurvePanel
        studiedCards={studiedCards}
        isAuroraDark={isAuroraDark}
      />

      <OfflineVaultPanel />

      <TurboOfflineBrainPanel />

      {/* 3.5 Global Accent, Meme & Companion Preference Toggles */}
      <Card className="space-y-5 p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-white/10">
          <div className="space-y-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Giọng đọc tiếng Anh mặc định (UK ↔ US)
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Áp dụng toàn cục cho Flashcards, Phòng IPA, Nghe Số, Sân Tập Phản Xạ và Bài Đọc.
            </p>
          </div>
          <div className="inline-flex shrink-0 rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setAccent('en-US')}
              className={`rounded-xl px-3.5 py-1.5 transition ${
                accent === 'en-US'
                  ? 'bg-white text-indigo-700 shadow-sm dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇺🇸 Anh–Mỹ (US)
            </button>
            <button
              type="button"
              onClick={() => setAccent('en-GB')}
              className={`rounded-xl px-3.5 py-1.5 transition ${
                accent === 'en-GB'
                  ? 'bg-white text-indigo-700 shadow-sm dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇬🇧 Anh–Anh (UK)
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Hiển thị Bạn Đồng Hành Mèo trên Dashboard
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Bật hoặc tắt thẻ Mèo Tiến Hóa (Lv.1–Lv.4 tự đổi phụ kiện theo 12 tháng) tại Trang Tổng quan.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={companionVisible}
            onClick={() => {
              const next = !companionVisible;
              setCompanionVisible(next);
              saveStudyCatVisible(next);
            }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
              companionVisible
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                companionVisible ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {companionVisible ? 'Đang bật Mèo Đồng Hành' : 'Đã tắt Mèo Đồng Hành'}
          </button>
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-white/10">
          <div className="space-y-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Hiển thị Meme học tiếng Anh
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Hiển thị meme vui nhộn kèm từ vựng &ldquo;học lỏm&rdquo; tại Trang chủ,
              màn hình hoàn thành Flashcard và kết quả Bài Test.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={memesEnabled}
            onClick={() => setMemesEnabled(!memesEnabled)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
              memesEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                memesEnabled ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {memesEnabled ? 'Đang bật Meme' : 'Đã tắt Meme'}
          </button>
        </div>
      </Card>

      {/* 4. Account & Personal Data Center */}
      <AccountManagementPanel userEmail={profile.email} />

      {/* 5. Reset Progress Danger Zone */}
      <Card className="border-rose-200/80 bg-rose-50/30 p-6 dark:border-rose-400/35 dark:bg-rose-500/10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Đặt lại dữ liệu học tập
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Xóa toàn bộ lịch sử ôn tập SRS, nhật ký học hằng ngày, lượt làm bài
              Test và đưa chuỗi ngày học (Streak) về 0. Bộ thẻ từ vựng cá nhân của
              bạn vẫn được giữ nguyên.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setResetFeedback(null);
              setResetModalOpen(true);
            }}
            className="shrink-0 border-rose-300 bg-white font-bold text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-400/45 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30"
          >
            <RotateCcw className="h-4 w-4" />
            Reset tiến độ học tập
          </Button>
        </div>

        {resetFeedback && !resetModalOpen && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
              resetFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{resetFeedback.text}</span>
          </div>
        )}
      </Card>

      <MyContentReportsPanel
        reports={contentReports}
        tableReady={reportsTableReady}
      />

      <Modal
        open={resetModalOpen}
        onOpenChange={(open) => {
          if (!isResetting) {
            setResetModalOpen(open);
          }
        }}
        title="Xác nhận Reset tiến độ học tập?"
        description="Hành động này không thể hoàn tác. Dữ liệu thống kê học tập của tài khoản sẽ được đưa về 0."
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs leading-relaxed text-rose-900 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
            <p className="font-bold">Những dữ liệu sau sẽ bị xóa / đặt về 0:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Tiến độ ghi nhớ thẻ Flashcard (SM-2) và từ đã thuộc</li>
              <li>Chuỗi ngày học liên tiếp (Streak) và kỷ lục cá nhân</li>
              <li>Biểu đồ lịch sử học hằng ngày &amp; lịch sử làm bài Test</li>
              <li>Danh sách thẻ lỗi sai đã lưu trên trình duyệt này</li>
            </ul>
            <p className="mt-2 font-medium text-slate-700 dark:text-slate-300">
              * Các bộ thẻ từ vựng (Decks) và thẻ từ vựng (Cards) không bị ảnh hưởng.
            </p>
          </div>

          {resetFeedback?.type === 'error' && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              {resetFeedback.text}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isResetting}
              onClick={() => setResetModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={isResetting}
              onClick={handleResetProgress}
              className="border-b-4 border-rose-800 bg-rose-600 font-extrabold text-white hover:bg-rose-700"
            >
              <RotateCcw className="h-4 w-4" />
              {isResetting ? 'Đang đặt lại...' : 'Xác nhận Reset về 0'}
            </Button>
          </div>
        </div>
      </Modal>

      <OnboardingWizardModal
        open={onboardingModalOpen}
        userId={profile.id}
        initialPrefs={onboardingPrefs}
        onClose={() => setOnboardingModalOpen(false)}
        onCompleted={(prefs) => {
          setOnboardingPrefs(prefs);
          const goalMeta = getOnboardingGoalMeta(prefs.learning_goal);
          setTargetGoal(goalMeta.profileTargetGoal);
          setDailyWordGoal(String(prefs.daily_word_goal));
          router.refresh();
        }}
      />
    </div>
  );
}

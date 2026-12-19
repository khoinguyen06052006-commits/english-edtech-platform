'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Award,
  Blocks,
  BookOpen,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Compass,
  Crosshair,
  Disc3,
  Ear,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Film,
  Flame,
  Gamepad2,
  Gavel,
  GitBranch,
  GraduationCap,
  Grid3X3,
  Hash,
  Headphones,
  HelpCircle,
  Landmark,
  Layers,
  Lightbulb,
  LogIn,
  Mail,
  MessageCircle,
  MessageSquare,
  Mic,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Puzzle,
  Quote,
  Radio,
  ScanLine,
  Search,
  Sparkles,
  Swords,
  Target,
  Telescope,
  Timer,
  UserPlus,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import { openCommandPalette } from '@/components/navigation/CommandPalette';
import { DailyFortuneWidget } from '@/components/dashboard/DailyFortuneWidget';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import {
  DashboardStats,
  GoalQuickTarget,
} from '@/core/entities/profile.entity';
import {
  loadSavedMistakeCards,
  SavedMistakeCard,
} from '@/shared/data/demo-learning-data';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { StudyCatCompanion } from '@/presentation/components/features/companion/StudyCatCompanion';
import { WordOfTheDayCard } from '@/presentation/components/features/dashboard/WordOfTheDayCard';
import { WeaknessDiagnosticsPanel } from '@/presentation/components/features/diagnostics/WeaknessDiagnosticsPanel';
import { DailyQuestsPanel } from '@/presentation/components/features/gamification/DailyQuestsPanel';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { WeeklyWrappedCard } from '@/presentation/components/features/profile/WeeklyWrappedCard';
import { extractCompanionAccessories } from '@/domain/gamification/daily-quests';
import type { DashboardPackageCData } from '@/infrastructure/queries/dashboard-extras.queries';
import {
  getDailyMemes,
  getStreakMilestoneMeme,
} from '@/shared/constants/english-memes';
import {
  GRAMMAR_LEVEL_META,
} from '@/core/entities/grammar.entity';
import {
  READING_LEVEL_META,
} from '@/core/entities/reading.entity';
import {
  MINDMAP_TOTAL_COUNTS,
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';
import { buildAuthHref } from '@/shared/utils/auth-redirect';
import { formatFriendlyDisplayName } from '@/shared/utils/display-name';
import {
  computeMindmapWordSummary,
  createEmptyPillarProgress,
  DashboardPillarProgress,
} from '@/shared/utils/pillar-progress';
import { SeasonalBannerArt } from './SeasonalBannerArt';

/**
 * Explicit static Tailwind class map for all 8 Mindmap branch cards & badges
 * so Tailwind CSS JIT reliably compiles every pastel tone including fuchsia on Branch 8.
 */
const BRANCH_BADGE_STYLES: Record<
  MindmapBranchId,
  { cardBorder: string; badgeClass: string }
> = {
  'nature-food': {
    cardBorder:
      'border-emerald-200/90 hover:border-emerald-400 dark:border-white/10 dark:hover:border-emerald-400/50',
    badgeClass:
      'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/40',
  },
  'human-health': {
    cardBorder:
      'border-rose-200/90 hover:border-rose-400 dark:border-white/10 dark:hover:border-rose-400/50',
    badgeClass:
      'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/40',
  },
  'home-lifestyle': {
    cardBorder:
      'border-amber-200/90 hover:border-amber-400 dark:border-white/10 dark:hover:border-amber-400/50',
    badgeClass:
      'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40',
  },
  'city-travel': {
    cardBorder:
      'border-sky-200/90 hover:border-sky-400 dark:border-white/10 dark:hover:border-sky-400/50',
    badgeClass:
      'bg-sky-100 text-sky-700 border border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/40',
  },
  'career-business': {
    cardBorder:
      'border-indigo-200/90 hover:border-indigo-400 dark:border-white/10 dark:hover:border-indigo-400/50',
    badgeClass:
      'bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/40',
  },
  'tech-arts': {
    cardBorder:
      'border-violet-200/90 hover:border-violet-400 dark:border-white/10 dark:hover:border-violet-400/50',
    badgeClass:
      'bg-violet-100 text-violet-700 border border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-400/40',
  },
  'society-science': {
    cardBorder:
      'border-teal-200/90 hover:border-teal-400 dark:border-white/10 dark:hover:border-teal-400/50',
    badgeClass:
      'bg-teal-100 text-teal-700 border border-teal-200 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/40',
  },
  'grammar-idioms': {
    cardBorder:
      'border-fuchsia-200/90 hover:border-fuchsia-400 dark:border-white/10 dark:hover:border-fuchsia-400/50',
    badgeClass:
      'bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-400/40',
  },
};

export type DashboardStatsProps = DashboardStats;

export interface FeaturedDeckSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  topic: string;
  cefrLevel: string;
  cardsCount: number;
}

interface QuickGoalMeta {
  id: GoalQuickTarget['id'];
  title: string;
  subtitle: string;
  badge: string;
  icon: typeof GraduationCap;
  accentBg: string;
  accentBorder: string;
  iconBg: string;
  badgeClass: string;
}

const QUICK_GOALS: QuickGoalMeta[] = [
  {
    id: 'exam_prep',
    title: 'Luyện thi IELTS / TOEIC',
    subtitle: 'Từ vựng học thuật, ngữ pháp đảo ngữ & đề thi chuẩn hóa',
    badge: 'IELTS · TOEIC',
    icon: GraduationCap,
    accentBg: 'bg-teal-50 dark:bg-teal-500/15',
    accentBorder:
      'border-teal-200/80 hover:border-teal-300 dark:border-white/10 dark:hover:border-teal-400/40',
    iconBg: 'bg-teal-600 text-white',
    badgeClass:
      'bg-teal-100/80 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
  },
  {
    id: 'communication',
    title: 'Giao tiếp hàng ngày',
    subtitle: 'Phrasal verbs tự nhiên, mẫu câu phản xạ công sở & du lịch',
    badge: 'Thực chiến B1–B2',
    icon: MessageCircle,
    accentBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    accentBorder:
      'border-emerald-200/80 hover:border-emerald-300 dark:border-white/10 dark:hover:border-emerald-400/40',
    iconBg: 'bg-emerald-500 text-white',
    badgeClass:
      'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  {
    id: 'vocabulary',
    title: 'Từ vựng cơ bản',
    subtitle: 'Xây nền tảng A1–B1 với phát âm chuẩn IPA & ví dụ trực quan',
    badge: 'Nền tảng A1–B1',
    icon: Layers,
    accentBg: 'bg-amber-50 dark:bg-amber-500/15',
    accentBorder:
      'border-amber-200/80 hover:border-amber-300 dark:border-white/10 dark:hover:border-amber-400/40',
    iconBg: 'bg-amber-500 text-white',
    badgeClass:
      'bg-amber-100/80 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
];

export function DashboardOverview({
  stats,
  availableDecks = [],
  pillarProgress,
  userId = null,
  packageCData,
}: {
  stats: DashboardStatsProps;
  availableDecks?: FeaturedDeckSummary[];
  pillarProgress?: DashboardPillarProgress;
  userId?: string | null;
  packageCData?: DashboardPackageCData;
}) {
  const [savedMistakes, setSavedMistakes] = useState<SavedMistakeCard[]>([]);
  const { activeTheme } = useExperiencePreferences();
  const dailyMemePool = useMemo(() => getDailyMemes(), []);
  const [memeIndex, setMemeIndex] = useState(0);
  const [showSrsHelp, setShowSrsHelp] = useState(false);
  const [unlockedQuestRewards, setUnlockedQuestRewards] = useState<string[]>(
    packageCData?.questState?.unlockedRewards ?? []
  );
  const livePillarProgress = useMemo(
    () => pillarProgress ?? createEmptyPillarProgress(),
    [pillarProgress]
  );

  useEffect(() => {
    if (stats.isAuthenticated) {
      setSavedMistakes(loadSavedMistakeCards());
    }
    if (dailyMemePool.length > 0) {
      setMemeIndex(new Date().getDate() % dailyMemePool.length);
    }
  }, [dailyMemePool.length, stats.isAuthenticated]);

  const dailyMeme = dailyMemePool[memeIndex % dailyMemePool.length]!;
  const streakMilestoneMeme = useMemo(
    () => getStreakMilestoneMeme(stats.streakDays),
    [stats.streakDays]
  );

  const featuredDecks = useMemo(() => {
    if (availableDecks.length === 0) return [];
    const keywords = activeTheme.recommendedKeywords.map((k) => k.toLowerCase());
    const scored = availableDecks.map((deck) => {
      const haystack = `${deck.title} ${deck.topic} ${deck.description ?? ''} ${deck.cefrLevel}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (haystack.includes(kw)) score += 2;
      }
      return { deck, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).map((item) => item.deck);
  }, [availableDecks, activeTheme.recommendedKeywords]);

  const handleShuffleMeme = () => {
    if (dailyMemePool.length <= 1) return;
    setMemeIndex((prev) => (prev + 1) % dailyMemePool.length);
  };

  const masteryPercent = Math.min(
    100,
    Math.round((stats.masteredWords / Math.max(1, stats.totalTargetWords)) * 100)
  );
  const dailyPercent = Math.min(
    100,
    Math.round((stats.dailyCardsDone / Math.max(1, stats.dailyCardsGoal)) * 100)
  );
  const completedDaysCount = stats.weeklyDays.filter((d) => d.completed).length;
  const goalTargetMap = new Map(stats.goalTargets.map((t) => [t.id, t]));
  const friendlyName = formatFriendlyDisplayName(stats.userName);
  const totalLearned = stats.masteredWords + stats.learningWords;
  const hasDueCards = stats.dueCardsToday > 0;
  const isColdStartUser = totalLearned === 0 && stats.dueCardsToday === 0;
  const isAuth = stats.isAuthenticated;
  const totalReadingPassages = READING_LEVEL_META.reduce(
    (sum, meta) =>
      sum + (livePillarProgress.readingByLevel[meta.level]?.total ?? 0),
    0
  );
  const mindmapWordSummary = useMemo(
    () => computeMindmapWordSummary(availableDecks),
    [availableDecks]
  );
  const standardMindmapWords =
    mindmapWordSummary.mindmapTopicsMatched > 0
      ? mindmapWordSummary.mindmapWordsCount
      : MINDMAP_TOTAL_COUNTS.standardWordsBaseline;

  const featureHref = (targetPath: string) =>
    isAuth ? targetPath : buildAuthHref('/login', targetPath);

  return (
    <div className="space-y-5">
      {!isAuth ? (
        /* GUEST HERO BANNER */
        <section
          className={`aurora-keep-banner relative overflow-hidden rounded-3xl border p-6 shadow-sm sm:p-8 ${activeTheme.bannerBorderClass} ${activeTheme.bannerBgClass}`}
        >
          {activeTheme.motif !== 'minimal' && (
            <div className="pointer-events-none absolute right-6 top-5 z-0">
              <SeasonalBannerArt motif={activeTheme.motif} />
            </div>
          )}

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${activeTheme.badgeClass}`}
              >
                <span>{activeTheme.seasonBadge}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-slate-800/85 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Nền tảng học tiếng Anh chuẩn CEFR A1 → C2
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Chinh phục Tiếng Anh Toàn diện cùng LinguaCore
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Hệ sinh thái học tập thông minh với{' '}
              <strong className="text-slate-900">Cây Từ Vựng 114 chủ đề</strong>,{' '}
              <strong className="text-slate-900">90–120 Bài Đọc A1–C2 tương tác</strong> và{' '}
              <strong className="text-slate-900">Kho Ngữ Pháp 116 chủ điểm</strong> tích hợp thuật toán ghi nhớ dài hạn và bài tập thực hành tức thì.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập để bắt đầu học
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 border-b-4 bg-white px-6 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:translate-y-0.5 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
              >
                <UserPlus className="h-4 w-4 text-emerald-600" />
                Tạo tài khoản miễn phí
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
      {/* Greeting & Quick Resume (Monthly Theme Engine) */}
      <section
        className={`aurora-keep-banner relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl border p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 ${activeTheme.bannerBorderClass} ${activeTheme.bannerBgClass}`}
      >
        {activeTheme.motif !== 'minimal' && (
          <div className="pointer-events-none absolute right-5 top-3 z-0">
            <SeasonalBannerArt motif={activeTheme.motif} />
          </div>
        )}

        <div className="relative z-10 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${activeTheme.badgeClass}`}
            >
              <span>{activeTheme.seasonBadge}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800/85 dark:text-slate-200">
              <Sparkles className={`h-3.5 w-3.5 ${activeTheme.accentTextClass}`} />
              <span>Mục tiêu hôm nay: {stats.dailyCardsDone}/{stats.dailyCardsGoal} thẻ</span>
            </span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {friendlyName
              ? `Chào ${friendlyName}, tiếp tục hành trình chinh phục tiếng Anh hôm nay nhé!`
              : 'Chào bạn, tiếp tục hành trình chinh phục tiếng Anh hôm nay nhé!'}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600">
            {activeTheme.greeting} Bạn đang có{' '}
            <strong className="text-slate-900">{stats.dueCardsToday} thẻ</strong> đến hạn ôn tập theo lộ trình ghi nhớ thông minh.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 sm:shrink-0">
          {hasDueCards ? (
            <>
              <Link
                href="/flashcards?mode=due"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Zap className="h-4 w-4 fill-current" strokeWidth={1.75} />
                Ôn Flashcard ngay ({stats.dueCardsToday} thẻ)
              </Link>
              <Link
                href={stats.quizHref}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 border-b-4 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Làm bài Test nhanh
              </Link>
            </>
          ) : isColdStartUser ? (
            <>
              <Link
                href="/mindmap"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Compass className="h-4 w-4" strokeWidth={1.75} />
                Khám phá Cây Từ Vựng
              </Link>
              <Link
                href="/placement-test"
                className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 border-b-4 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30"
              >
                <Target className="h-4 w-4" strokeWidth={1.75} />
                Kiểm tra trình độ 3 phút
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/flashcards"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Zap className="h-4 w-4 fill-current" strokeWidth={1.75} />
                Học từ mới ngay
              </Link>
              <Link
                href="/quiz"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 border-b-4 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Làm bài Test nhanh
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Streak Milestone Celebration Meme (3, 7, 14, 30 days) */}
      {streakMilestoneMeme && (
        <section>
          <MemeCard
            meme={streakMilestoneMeme}
            heading={`🎉 Chúc mừng cột mốc ${stats.streakDays} ngày Streak!`}
          />
        </section>
      )}

      {/* Bento Stats: Streak & Vocabulary Mastery */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Streak Card */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md lg:col-span-5 dark:border-white/10 dark:bg-slate-900/70">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Chuỗi ngày học
              </span>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                  {stats.streakDays}
                </span>
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                  ngày liên tiếp
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Award className="h-3.5 w-3.5 text-amber-500" />
                Kỷ lục cá nhân: {stats.bestStreakDays} ngày
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-400/35 dark:bg-amber-500/15">
              <Flame className="h-7 w-7 fill-amber-500 text-amber-500" />
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-transparent bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-slate-800/75">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">
                Lịch học tuần này
              </span>
              <span className="font-medium text-emerald-600 dark:text-emerald-300">
                {completedDaysCount}/7 ngày
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {stats.weeklyDays.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition ${
                      day.completed
                        ? 'border-amber-300 bg-amber-400 text-white shadow-sm dark:border-amber-400/60 dark:bg-amber-500/30 dark:text-amber-200'
                        : day.isToday
                        ? 'border-dashed border-amber-400 bg-amber-50 text-amber-600 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border-slate-200 bg-white text-slate-400 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-500'
                    }`}
                  >
                    {day.completed ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      <Flame className="h-4 w-4" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      day.isToday
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Vocabulary Mastery Progress Card */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Tiến độ từ vựng đã thuộc
              </span>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                  {stats.masteredWords}
                </span>
                <span className="text-sm font-medium text-slate-500">
                  / {stats.totalTargetWords} từ mục tiêu ({masteryPercent}%)
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Target className="h-4 w-4" />
              Hôm nay: {dailyPercent}% mục tiêu ngày
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 dark:bg-slate-800/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${masteryPercent}%` }}
              />
            </div>
            <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="relative inline-flex items-center gap-1.5">
                <span>Mức độ ghi nhớ dài hạn</span>
                <button
                  type="button"
                  onClick={() => setShowSrsHelp((prev) => !prev)}
                  onMouseEnter={() => setShowSrsHelp(true)}
                  onMouseLeave={() => setShowSrsHelp(false)}
                  aria-label="Giải thích cơ chế ghi nhớ dài hạn SM-2"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
                {showSrsHelp && (
                  <div
                    role="tooltip"
                    className="absolute bottom-6 left-0 z-30 w-64 rounded-2xl border border-emerald-200 bg-white p-3 text-[11px] leading-relaxed text-slate-700 shadow-xl dark:border-white/15 dark:bg-slate-900/95 dark:text-slate-200"
                  >
                    <strong className="text-emerald-700 dark:text-emerald-300">
                      Cơ chế lặp lại ngắt quãng (SM-2):
                    </strong>{' '}
                    Hệ thống tự động tính thời điểm bạn sắp quên để nhắc ôn lại đúng lúc, giúp nhớ từ sâu và tiết kiệm thời gian.
                  </div>
                )}
              </div>
              <span>
                Còn {Math.max(0, stats.totalTargetWords - stats.masteredWords)} từ để đạt mốc {stats.totalTargetWords}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Cần ôn hôm nay</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
                {stats.dueCardsToday}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Đang ghi nhớ</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {stats.learningWords}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Đã thuộc sâu</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {stats.masteredWords}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 0 Due Cards Empty State Prompt */}
      {!hasDueCards && (
        <StudyEmptyState
          icon={Compass}
          tone="emerald"
          compact
          title={
            isColdStartUser
              ? 'Chưa có thẻ đến hạn — Sẵn sàng bắt đầu lộ trình'
              : 'Tuyệt vời! Bạn đã ôn sạch thẻ đến hạn hôm nay'
          }
          description="Khám phá Cây Từ Vựng 114 chủ đề để mở khóa thẻ mới hoặc làm nhanh bài Kiểm tra trình độ CEFR 3 phút để cá nhân hóa lộ trình."
          action={{
            label: 'Khám phá Cây Từ Vựng',
            icon: GitBranch,
            href: featureHref('/mindmap'),
          }}
          secondaryAction={{
            label: 'Kiểm tra trình độ 3 phút',
            icon: Target,
            href: featureHref('/placement-test'),
          }}
        />
      )}

      {/* Quick Learning Goal Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Chọn nhanh mục tiêu học
            </h2>
          </div>
          <Link
            href="/decks"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Xem tất cả bộ thẻ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_GOALS.map((goal) => {
            const Icon = goal.icon;
            const target = goalTargetMap.get(goal.id);
            const decksCount = target?.decksCount ?? 0;
            const quizzesCount = target?.quizzesCount ?? 0;
            const studyHref = target?.studyHref ?? '/flashcards';
            const testHref = target?.testHref ?? '/quizzes';
            return (
              <div
                key={goal.id}
                className={`group flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-800/75 dark:hover:border-white/20 ${goal.accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm ${goal.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${goal.badgeClass}`}
                    >
                      {goal.badge}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {goal.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {goal.subtitle}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-white/10">
                  <p className="text-xs font-medium text-slate-500">
                    {decksCount} bộ thẻ · {quizzesCount} bài test
                  </p>
                  <div className="flex items-center gap-2">
                    <Link
                      href={studyHref}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      Học Flashcard
                    </Link>
                    <Link
                      href={testHref}
                      className="flex-1 rounded-xl bg-slate-900 px-3 py-2 text-center text-xs font-bold text-white transition hover:bg-slate-800 dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
                    >
                      Làm Test
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Featured Decks & Daily English Meme */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className={`aurora-keep-banner rounded-3xl border p-5 shadow-sm lg:col-span-6 ${activeTheme.bannerBorderClass} ${activeTheme.bannerBgClass}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${activeTheme.badgeClass}`}>
                <span>{activeTheme.emoji}</span>
                <span>Chủ đề nổi bật tháng này</span>
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                {activeTheme.featuredTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {activeTheme.featuredSubtitle}
              </p>
            </div>
            <Link
              href="/flashcards"
              className="shrink-0 text-xs font-bold text-emerald-600 hover:text-emerald-700"
            >
              Xem tất cả →
            </Link>
          </div>

          {featuredDecks.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {featuredDecks.map((deck) => (
                <Link
                  key={deck.id}
                  href={`/flashcards/${deck.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-4 transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700/80 dark:text-slate-200">
                        {deck.cefrLevel}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {deck.cardsCount} thẻ
                      </span>
                    </div>
                    <h3 className="mt-2 line-clamp-1 text-sm font-bold text-slate-900 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                      {deck.title}
                    </h3>
                    {deck.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {deck.description}
                      </p>
                    )}
                  </div>
                  <span className={`mt-3 inline-flex items-center gap-1 text-xs font-bold ${activeTheme.accentTextClass}`}>
                    Học bộ thẻ này
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white/80 p-4 text-xs text-slate-500 dark:border-white/15 dark:bg-slate-800/75">
              Khám phá kho Flashcard từ vựng phong phú theo chủ đề trong mục{' '}
              <Link href="/flashcards" className="font-bold text-emerald-600 underline hover:text-emerald-700">
                Flashcards
              </Link>
              .
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <MemeCard
            meme={dailyMeme}
            heading="Meme tiếng Anh hôm nay"
            onShuffle={handleShuffleMeme}
            compact
          />
        </div>
      </section>

      {/* Vocabulary Mindmap Tree Quick Access (Preview for guest, live progress when signed in) */}
      </>
      )}

      {/* Vocabulary Mindmap Tree Quick Access */}
      <section className="aurora-keep-banner rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <GitBranch className="h-3.5 w-3.5" />
              Cây Tri Thức Từ Vựng · {MINDMAP_TOTAL_COUNTS.branches} Nhánh ·{' '}
              {MINDMAP_TOTAL_COUNTS.subBranches} Nhánh phụ ·{' '}
              {MINDMAP_TOTAL_COUNTS.leaves} Chủ đề
            </span>
            <h2 className="text-lg font-extrabold text-slate-900">
              Lộ trình {standardMindmapWords.toLocaleString()} từ vựng chuẩn theo Sơ đồ Cây Mindmap
            </h2>
            <p className="text-xs text-slate-600">
              Chọn một trong 8 cành kiến thức bên dưới để mở ngay nhánh chủ đề muốn chinh phục:
              {mindmapWordSummary.extraDecksCount > 0 && (
                <span className="mt-1 block text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  + {mindmapWordSummary.extraDecksCount} bộ thẻ mở rộng / cá nhân ({mindmapWordSummary.extraWordsCount.toLocaleString()} từ ngoài cây)
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={featureHref('/galaxy')}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              Mở Vũ Trụ Từ Vựng
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={featureHref('/mindmap')}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-600"
            >
              <GitBranch className="h-4 w-4" />
              Mở Cây Từ Vựng
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {VOCABULARY_MINDMAP_BRANCHES.map((branch) => {
            const fallbackTotal = branch.subBranches.reduce(
              (s, sb) => s + sb.leaves.length,
              0
            );
            const prog = livePillarProgress.mindmapByBranch[branch.id] ?? {
              completedTopics: 0,
              totalTopics: fallbackTotal,
            };
            const pct =
              prog.totalTopics > 0
                ? Math.min(
                    100,
                    Math.round((prog.completedTopics / prog.totalTopics) * 100)
                  )
                : 0;
            const style = BRANCH_BADGE_STYLES[branch.id];

            return (
              <Link
                key={branch.id}
                href={featureHref(`/mindmap?branch=${branch.id}`)}
                className={`group flex flex-col justify-between gap-2 rounded-2xl border bg-white/95 px-3.5 ${
                  isAuth ? 'pt-2.5 pb-2' : 'py-2.5'
                } text-xs font-bold transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-800/75 dark:hover:border-white/20 ${style.cardBorder}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-slate-900">
                    <span className="shrink-0 text-base">{branch.emoji}</span>
                    <span className="truncate">{branch.shortTitle}</span>
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badgeClass}`}
                  >
                    {isAuth
                      ? `${prog.completedTopics}/${prog.totalTopics} chủ đề`
                      : `${prog.totalTopics} chủ đề`}
                  </span>
                </div>

                {isAuth && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Graded Reading Library A1–C2 Quick Access */}
      <section className="aurora-keep-banner rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/50 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <BookOpen className="h-3.5 w-3.5" />
              Luyện đọc phân cấp A1–C2 · {totalReadingPassages} Bài đọc
            </span>
            <h2 className="text-lg font-extrabold text-slate-900">
              Đọc hiểu song ngữ · Chạm tra từ vựng &amp; Soi ngữ pháp trực tiếp
            </h2>
            <p className="text-xs text-slate-600">
              Chọn trình độ phù hợp bên dưới để mở thư viện bài đọc có âm thanh từng câu và lưu Flashcard tức thì:
            </p>
          </div>
          <Link
            href={featureHref('/reading')}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
          >
            <BookOpen className="h-4 w-4" />
            Mở Thư viện Bài Đọc
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {READING_LEVEL_META.map((meta) => {
            const prog = livePillarProgress.readingByLevel[meta.level] ?? {
              completed: 0,
              total: 6,
            };
            const pct =
              prog.total > 0
                ? Math.min(100, Math.round((prog.completed / prog.total) * 100))
                : 0;
            const shortDesc = meta.label.replace(`${meta.level} `, '');

            return (
              <Link
                key={meta.level}
                href={featureHref(`/reading?level=${meta.level}`)}
                className={`group flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 ${
                  isAuth ? 'pt-2.5 pb-2' : 'py-2.5'
                } text-xs font-bold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-sky-400/50`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}
                    >
                      {meta.level}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <span className="block truncate text-[11px] font-bold text-slate-800">
                        {shortDesc}
                      </span>
                      <span className="block text-[10px] font-semibold text-slate-500">
                        {isAuth ? `${prog.completed}/${prog.total} bài` : `${prog.total} bài đọc`}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 opacity-50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-600 group-hover:opacity-100" />
                </div>

                {isAuth && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Grammar Mastery Studio 116 Topics A1–C2 Quick Access */}
      <section className="aurora-keep-banner rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-50/70 via-white to-fuchsia-50/40 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-[11px] font-bold text-violet-800 dark:bg-purple-500/20 dark:text-purple-200">
              <GraduationCap className="h-3.5 w-3.5" />
              Lộ trình Ngữ pháp 116 chủ điểm A1–C2 · 9 Nhóm kiến thức
            </span>
            <h2 className="text-lg font-extrabold text-slate-900">
              Công thức cốt lõi · Cảnh báo bẫy sai &amp; Thực hành tức thì
            </h2>
            <p className="text-xs text-slate-600">
              Chọn cấp độ CEFR bên dưới để mở khóa bài học kèm bài tập 5+ câu chuẩn hóa từ vỡ lòng đến thành thạo:
            </p>
          </div>
          <Link
            href={featureHref('/grammar')}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-violet-700 bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-violet-700"
          >
            <GraduationCap className="h-4 w-4" />
            Mở Kho Ngữ Pháp
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {GRAMMAR_LEVEL_META.map((meta) => {
            const prog = livePillarProgress.grammarByLevel[meta.level] ?? {
              completed: 0,
              total: meta.expectedCount,
            };
            const pct =
              prog.total > 0
                ? Math.min(100, Math.round((prog.completed / prog.total) * 100))
                : 0;
            const shortDesc = meta.label.replace(`${meta.level} `, '');

            return (
              <Link
                key={meta.level}
                href={featureHref(`/grammar?level=${meta.level}`)}
                className={`group flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 ${
                  isAuth ? 'pt-2.5 pb-2' : 'py-2.5'
                } text-xs font-bold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}
                    >
                      {meta.level}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <span className="block truncate text-[11px] font-bold text-slate-800">
                        {shortDesc}
                      </span>
                      <span className="block text-[10px] font-semibold text-slate-500">
                        {isAuth ? `${prog.completed}/${prog.total} bài` : `${prog.total} chủ điểm`}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 opacity-50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-violet-600 group-hover:opacity-100" />
                </div>

                {isAuth && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Vocab Target Range Mini-game Quick Access */}
      {/* Evolving Study Cat Companion + Weekly Wrapped PNG + Daily Quests & Lucky Chest */}
      {isAuth && userId && packageCData && (
        <div className="space-y-4">
          <StudyCatCompanion
            totalWords={totalLearned}
            reviewedToday={stats.dailyCardsDone}
            dailyWordGoal={stats.dailyCardsGoal}
            unlockedAccessories={extractCompanionAccessories(
              unlockedQuestRewards
            )}
            compact
          />
          <WeeklyWrappedCard
            variant="banner"
            data={{
              userName: friendlyName,
              currentStreak: stats.streakDays,
              longestStreak: stats.bestStreakDays,
              weeklyCardsReviewed: Math.max(
                stats.dailyCardsDone,
                completedDaysCount * Math.max(10, Math.round(stats.dailyCardsGoal / 2))
              ),
              weeklyQuizzesCompleted: packageCData.dailySnapshot.quizzesOrGamesToday,
              totalLearnedWords: totalLearned,
              activeDaysThisWeek: completedDaysCount,
              bestDayLabel: 'Tuần này',
              bestDayCards: stats.dailyCardsDone,
            }}
          />
          <DailyQuestsPanel
            userId={userId}
            snapshot={packageCData.dailySnapshot}
            initialServerQuestState={packageCData.questState}
            onUnlockedRewardsChange={setUnlockedQuestRewards}
          />
        </div>
      )}

      {/* Word of the Day + Personal Weakness Diagnostics */}
      {packageCData && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <WordOfTheDayCard
            word={packageCData.wordOfTheDay}
            isAuthenticated={isAuth}
          />
          <WeaknessDiagnosticsPanel
            report={packageCData.weaknessReport}
            compact
          />
        </div>
      )}

      {/* Daily Morning Fortune Cookie & Cat Tarot Widget (Package O) */}
      <DailyFortuneWidget userId={userId} isAuthenticated={isAuth} />

      {/* Package R Quick Access Strip: Grammar Auction, Survival Text-RPG & Noun Lab */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles className="h-3 w-3" />
              Đấu Giá Ngữ Pháp, Phiêu Lưu Chọn Nhánh &amp; Cấu Trúc Cụm Danh Từ
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🔨 Đấu Giá Ngữ Pháp, 🗺️ Text-RPG 6 Ending &amp; 🧩 Máy Bung Cụm Danh Từ
            </h2>
          </div>

          <Link
            href={featureHref('/games/grammar-auction')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
          >
            <Gavel className="h-3.5 w-3.5" />
            Lên Sàn Đấu Giá ($10K)
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/games/grammar-auction')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white shadow-sm">
                <Gavel className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔨 Đấu Giá Ngữ Pháp (58)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Vốn $10K · 2 NPC · Tiếng búa gỗ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/quest-story')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white shadow-sm">
                <Compass className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🗺️ Text-RPG London &amp; NYC
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  HP · Tự tin · Túi đồ SVG · 6 Ending
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/noun-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-sky-600 text-white shadow-sm">
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧩 Máy Bung Cụm Danh Từ
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  OSASCOMP · M–P–T · Nén ⇄ Bung
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package Q Quick Access Strip: PA Simulator, Realia Lab & Tense Map */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Sparkles className="h-3 w-3" />
              Tiếng Anh Đời Thực &amp; Bản Đồ Dòng Thời Gian SVG
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              📢 Loa Sân Bay PA, 🧾 Giải Mã “Đồ Thật” &amp; 🔭 Kính Viễn Vọng 12 Thì
            </h2>
          </div>

          <Link
            href={featureHref('/pa-simulator')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            <Radio className="h-3.5 w-3.5" />
            Mở Sảnh Sân Bay PA
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/pa-simulator')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
                <Radio className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  📢 Loa Sân Bay &amp; Nhà Ga
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  22 bản tin UK/US · Bảng LED &amp; Tiếng ồn
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/realia-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <FileSearch className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧾 Giải Mã “Đồ Thật” (17)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Menu · Nhãn thuốc/giặt · Biển báo · PCM
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/tense-map')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
                <Telescope className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔭 Kính Viễn Vọng 12 Thì
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  19 trục SVG · So sánh đôi · Cỗ Máy Thời Gian
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package P Quick Access Strip: Phrasal Reactor, Modifier Oops & Preposition Compass */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Sparkles className="h-3 w-3" />
              Ngôn Ngữ Học Tri Nhận &amp; Phòng Lab SVG Tương Tác
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              ⚛️ Lò Phrasal Verbs, 🛠️ Hiểu Nhầm Modifier &amp; 🧭 La Bàn Giới Từ – Nhiệt Kế
            </h2>
          </div>

          <Link
            href={featureHref('/phrasal-reactor')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
          >
            <Atom className="h-3.5 w-3.5" />
            Vào Lò Phản Ứng ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/phrasal-reactor')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Atom className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ⚛️ Lò Phrasal Verbs (55)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  12 gốc × 10 hạt · Nam châm đại từ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/modifier-oops')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-rose-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-purple-600 text-white shadow-sm">
                <Wrench className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🛠️ Hiểu Nhầm Tai Hại
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  18 cảnh SVG · Đèn sân khấu only
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/preposition-compass')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-sky-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm">
                <Compass className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧭 La Bàn Giới Từ &amp; Nhiệt Kế
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  21 không gian SVG · very vs absolutely
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-sky-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package O Quick Access Strip: Headlinese Decoder, Quirky Trivia & Time Capsule */}
      <section className="rounded-3xl border border-sky-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-200">
              <Sparkles className="h-3 w-3" />
              Giải Mã Báo Chí, Đố Vui 40 Sự Thật &amp; Bức Thư Gửi Tương Lai
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              📰 Giải Mã Tiêu Đề Báo, 🧠 Đố Vui Kỳ Quặc &amp; ✉️ Time Capsule
            </h2>
          </div>

          <Link
            href={featureHref('/headlines')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-sky-800 transition hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
          >
            <Newspaper className="h-3.5 w-3.5" />
            Mở Tòa Soạn Báo Chí
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/headlines')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-sky-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-indigo-600 text-white shadow-sm">
                <Newspaper className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  📰 Giải Mã Tiêu Đề Báo
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  28 Headlinese · Chế độ Biên tập viên
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-sky-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/games/trivia')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white shadow-sm">
                <Lightbulb className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧠 Đố Vui “Hôm Nay Mới Biết”
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  40 sự thật kỳ quặc · Nhịp nhanh 15s
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/journal?tab=time-capsule')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ✉️ Thư Gửi Tương Lai
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Niêm phong dấu sáp SVG · So sánh chỉ số
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package L Quick Access: Timebox 5 / 12 / 25 Min Selector + 1v1 WebRTC Duel */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/55">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Timer className="h-3 w-3" />
                Timebox · Học Đúng Số Phút Bạn Đang Rảnh
              </span>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                ⏱️ Hôm nay bạn rảnh bao nhiêu phút?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Chọn nhanh quỹ thời gian — hệ thống tự ghép FSRS, bài đọc &amp; lỗi sai kèm thanh dẫn chặng Session Rail:
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {(
              [
                {
                  mins: 5,
                  emoji: '⚡',
                  title: '5 phút',
                  sub: 'Khởi động nhanh',
                  cls: 'border-emerald-200/90 hover:border-emerald-400 dark:hover:border-emerald-400/60',
                  badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
                },
                {
                  mins: 12,
                  emoji: '🎯',
                  title: '12 phút',
                  sub: 'Phiên tiêu chuẩn',
                  cls: 'border-indigo-200/90 hover:border-indigo-400 dark:hover:border-indigo-400/60',
                  badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
                },
                {
                  mins: 25,
                  emoji: '🔥',
                  title: '25 phút',
                  sub: 'Học sâu 4 kỹ năng',
                  cls: 'border-amber-200/90 hover:border-amber-400 dark:hover:border-amber-400/60',
                  badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
                },
              ] as const
            ).map((opt) => (
              <Link
                key={opt.mins}
                href={featureHref(`/timebox?minutes=${opt.mins}`)}
                className={`group flex flex-col items-center justify-center rounded-2xl border bg-white/85 px-3 py-3 text-center transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 ${opt.cls}`}
              >
                <span className="text-lg">{opt.emoji}</span>
                <span className="mt-1 text-sm font-black text-slate-900 dark:text-white">
                  {opt.title}
                </span>
                <span className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${opt.badge}`}>
                  {opt.sub}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <Link
          href={featureHref('/duel')}
          className="group flex flex-col justify-between rounded-3xl border border-rose-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md lg:col-span-5 dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-rose-400/60"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
              <Swords className="h-3 w-3" />
              Đối Kháng 1v1 WebRTC P2P · Mã 4 Ký Tự
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              ⚔️ Word Bomb Kéo Co &amp; Đua 10 Câu
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Mở mã phòng 4 ký tự đấu trực tiếp với bạn bè ngang hàng P2P (Combo x3 thả bom tốc độ!) hoặc đấu ngay với Bot cục bộ 3 cấp độ.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/10">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              P2P trực tiếp · 0 rác DB
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-600 transition-transform group-hover:translate-x-0.5 dark:text-rose-300">
              Vào đấu trường 1v1
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </Link>
      </section>

      {/* Package N Quick Access Strip: Chat Stories, Idiom Puns Sticker Book & Etymology LEGO */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles className="h-3 w-3" />
              Đọc Truyện Chat Slang, Sưu Tầm 35 Sticker Thành Ngữ &amp; Ghép Gốc Từ LEGO
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              💬 Truyện Tin Nhắn, 🎨 Đuổi Hình Thành Ngữ &amp; 🧱 Cỗ Máy Gốc Từ LEGO
            </h2>
          </div>

          <Link
            href={featureHref('/chat-stories')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Đọc Truyện Chat ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/chat-stories')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-600 text-white shadow-sm">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  💬 Truyện Tin Nhắn (8 tập)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Chạm lật chuẩn mực &amp; lưu Flashcard
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/games/idiom-puns')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-sm">
                <Palette className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎨 Đuổi Hình Thành Ngữ
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  35 tranh SVG nghĩa đen &amp; Sổ Sticker
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/roots')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Blocks className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧱 Cỗ Máy Gốc Từ LEGO
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  38 mảnh ghép · 46 từ &amp; 12 lịch sử từ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package M Quick Access Strip: Subtext Lab, Punctuation Lab & Register DJ Mixer */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
              <Sparkles className="h-3 w-3" />
              Ngữ Dụng Học, Sắc Thái Bản Xứ &amp; Chuyển Đổi Văn Phong C2
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🎭 Đọc Vị Mỉa Mai, ✍️ Dấu Câu Đổi Mạng &amp; 🎛️ Bàn Trộn Văn Phong DJ
            </h2>
          </div>

          <Link
            href={featureHref('/register-dj')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-extrabold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
          >
            <Disc3 className="h-3.5 w-3.5" />
            Mở Bàn Trộn DJ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/subtext-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-rose-600 text-white shadow-sm">
                <Eye className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎭 Đọc Vị Mỉa Mai
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  26 tình huống UK/US · Lật mặt nạ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/punctuation-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
                <Quote className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ✍️ Dấu Câu Đổi Mạng
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  22 bẫy dấu câu · Tranh SVG đổi cảnh
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/register-dj')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-sky-500 to-purple-600 text-white shadow-sm">
                <Disc3 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎛️ Bàn Trộn Register DJ
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  22 bộ 3 nấc Casual ⇄ Pro ⇄ C2
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package K Quick Access Strip: 3D Memory Palace, Connected Speech Morph & FFT Burst Radar */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Landmark className="h-3 w-3" />
              Không Gian 3D WebGL &amp; Phòng Thí Nghiệm Âm Học Bản Xứ
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🏛️ Lâu Đài Trí Nhớ 3D, 🎛️ Biến Hình Nối Âm &amp; 📡 Radar Bật Âm Cuối FFT
            </h2>
          </div>

          <Link
            href={featureHref('/palace')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            <Landmark className="h-3.5 w-3.5" />
            Bước vào Lâu Đài 3D
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/palace')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-600 text-white shadow-sm">
                <Landmark className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🏛️ Lâu Đài Trí Nhớ 3D
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  8 phòng Method of Loci · Thắp sáng FSRS
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/connected-speech')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-sm">
                <Waves className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎛️ Biến Hình Nối Âm
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  33 câu US/UK · Trượt 0–100% nối âm ‿
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/ipa-lab?tab=radar')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Radio className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  📡 Radar Bật Âm Cuối FFT
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Phổ 0–10 kHz · Âm xì /s,ʃ/ &amp; bật /t,k,p/
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package I Quick Access Strip: Syntax X-Ray, Vietlish Linter, Grammar Mystery & 2 New Games */}
      <section className="rounded-3xl border border-cyan-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200">
              <ScanLine className="h-3 w-3" />
              Phòng Thí Nghiệm Ngữ Pháp, Soi Vietlish &amp; Game Tư Duy
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🩻 X-Quang Câu, 🔍 Kính Lúp Vietlish, 🕵️ Trinh Thám &amp; ☄️ Word Rain / Ô Chữ
            </h2>
          </div>

          <Link
            href={featureHref('/syntax-lab')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3.5 py-2 text-xs font-extrabold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-400/40 dark:bg-cyan-500/20 dark:text-cyan-200"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Mở X-Quang Câu
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={featureHref('/syntax-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-cyan-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-cyan-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-sm">
                <ScanLine className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🩻 Máy X-Quang Câu
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  24 biến đổi FLIP · Đảo ngữ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-cyan-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/linter')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
                <Search className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔍 Kính Lúp Vietlish
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  130 quy tắc · Sửa 1 chạm
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/mystery')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
                <FileSearch className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🕵️ Trinh Thám Ngữ Pháp
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  3 vụ án · Soi mâu thuẫn thì
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/games/crossword')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Grid3X3 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧩 Ô Chữ &amp; ☄️ Word Rain
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Xếp ô chữ in A4 &amp; Bắn laser
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package H Quick Access Strip: Shadow Cinema, Beat Lab & Intonation Visualizer */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Film className="h-3 w-3" />
              Âm Thanh Cục Bộ &amp; Phòng Thu Ngữ Điệu Web Audio
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🎬 Rạp Phim Shadowing, Phòng Rap Từ Vựng &amp; Biểu Đồ Ngữ Điệu
            </h2>
          </div>

          <Link
            href={featureHref('/shadow-cinema')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            <Film className="h-3.5 w-3.5" />
            Mở Rạp Shadowing
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/shadow-cinema')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-600 text-white shadow-sm">
                <Film className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎬 Rạp Phim Shadowing
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  MP4/MP3 + SRT/VTT · Lặp A–B · Cloze
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/beat-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-sm">
                <Music className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎧 Phòng Rap Từ Vựng
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Boom-Bap / Lo-Fi · V1–V2–V3 · Phrasal
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/speaking')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-sm">
                <Mic className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎙️ Biểu Đồ Ngữ Điệu ↗↘
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Vẽ cao độ Micro · Bong bóng trọng âm
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package F Quick Access Strip: Speed Drills & Split-Screen Mock Exams */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Zap className="h-3 w-3" />
              Phản Xạ Tốc Độ &amp; Phòng Thi Thử Chuẩn Máy Tính
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              ⚡ Sân Tập Phản Xạ &amp; Phòng Thi Thử Chia Đôi 15 Phút
            </h2>
          </div>

          <Link
            href={featureHref('/mock-exams')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Vào thi thử ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href={featureHref('/drills')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Zap className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ⚡ Sân Tập Phản Xạ (4 Chuyên Đề)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Sprint V1-V2-V3 60s · Email · Họ từ · UK↔US
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/mock-exams')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm">
                <FileCheck2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  📝 Phòng Thi Thử Chia Đôi (15 Phút)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  KET · PET · FCE · IELTS · TOEIC · VSTEP
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package E Quick Access Strip: Roleplay, IPA 44 Sound Lab & Numbers Listening Lab */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
              <Sparkles className="h-3 w-3" />
              Giao tiếp Thực Chiến &amp; Phòng Lab Nghe – Phát Âm
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🎭 Hội Thoại Phân Nhánh, 44 Âm IPA &amp; Nghe Con Số / Ngày Tháng
            </h2>
          </div>

          <Link
            href={featureHref('/roleplay')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-extrabold text-purple-700 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Vào Roleplay ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/roleplay')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎭 Hội Thoại Phân Nhánh
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  6 tình huống Visual Novel · UK/US
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/ipa-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-sm">
                <Ear className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔤 Phòng IPA 44 Âm
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Minimal Pairs · Chữ câm · a/an
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-purple-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/numbers-lab')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-sky-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-sm">
                <Hash className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔢 Nghe Số &amp; Ngày Tháng
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  -teen/-ty · Tiền tệ · UK/US
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-sky-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Package D Quick Access Strip: My Reader, Focus Study Room & Ctrl+K Search */}
      <section className="rounded-3xl border border-teal-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
              <Sparkles className="h-3 w-3" />
              Công cụ Tự Học Thông Minh · Không cần API Key
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🎧 Phòng Tự Học, Đọc Văn Bản Cá Nhân &amp; Tìm Kiếm Siêu Tốc
            </h2>
          </div>

          <button
            type="button"
            onClick={openCommandPalette}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-200"
          >
            <Search className="h-3.5 w-3.5" />
            Mở tìm kiếm nhanh
            <kbd className="ml-1 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15 dark:bg-slate-900/80">
              Ctrl+K
            </kbd>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/my-reader')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white shadow-sm">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  📄 Đọc Văn Bản Tự Nhập
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Dán bài báo, .txt / .srt · Quét CEFR
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/study-room')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm">
                <Headphones className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎧 Phòng Tự Học Đa Âm Thanh
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Mixer 6 kênh mưa/lửa/Lo-Fi · Pomodoro
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <button
            type="button"
            onClick={openCommandPalette}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-white/85 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-sky-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-sm">
                <Search className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🔍 Tìm Kiếm Siêu Tốc (Ctrl+K)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Tra từ, bộ thẻ, ngữ pháp GR- &amp; bài đọc
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-sky-500 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {/* 4-Skills & Personalized Roadmap Strip (Placement Test, Speaking, Journal) */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Sparkles className="h-3 w-3" />
              Hoàn thiện 4 Kỹ năng &amp; Cá nhân hóa Lộ trình
            </span>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🧭 Đánh giá trình độ, Luyện Nói &amp; Nhật Ký Viết
            </h2>
          </div>
          <Link
            href={featureHref('/placement-test')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            <Compass className="h-4 w-4" />
            Kiểm tra trình độ ngay
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/placement-test')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm">
                <Compass className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧭 Đánh giá CEFR (CAT-lite)
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  18 câu thích ứng · Đo vốn từ
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/speaking')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-rose-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-sm">
                <Mic className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎙️ Phòng Luyện Phát Âm
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Nhại giọng · 20 Tongue Twisters
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-rose-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/journal')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm">
                <PenLine className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ✍️ Nhật Ký Viết Ngắn
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  3–5 câu mỗi ngày · Dò 3 từ SM-2
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <section className="aurora-keep-banner rounded-3xl border border-orange-200/90 bg-gradient-to-br from-orange-50/85 via-white to-indigo-50/70 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 via-orange-500 to-indigo-600 text-white shadow-sm">
              <Gamepad2 className="h-5 w-5" />
            </span>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-200">
                <Target className="h-3 w-3" />
                Trung tâm Mini-Game Ngôn Ngữ · Mới nâng cấp
              </span>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                🎮 Luyện phản xạ tiếng Anh qua 3 Mini-Game
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Bắn Mục Tiêu Arcade Pro (45s &amp; Tử Thần 15s), Ghép Câu Tốc Độ kéo-thả &amp; Đấu Trường Từ Dễ Nhầm!
              </p>
            </div>
          </div>

          <Link
            href={featureHref('/games')}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5"
          >
            <Gamepad2 className="h-4 w-4" />
            Vào Trung tâm Games
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href={featureHref('/games/target-range')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-orange-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-orange-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white">
                <Crosshair className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🎯 Bắn Mục Tiêu
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  45s / Tử Thần 15s · Wave Boss
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-orange-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/games/sentence-builder')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white">
                <Puzzle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  🧩 Ghép Câu Tốc Độ
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Sắp xếp cụm từ · Drag &amp; Drop
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href={featureHref('/games/confusable-words')}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-white/85 p-3.5 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-sky-500 text-white">
                <Swords className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  ⚔️ Từ Dễ Nhầm
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  35+ cặp IELTS/TOEIC kinh điển
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Saved Mistake Flashcards Strip (authenticated learners only) */}
      {isAuth && (
      <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
              <BookmarkCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Từ &amp; câu sai đã lưu vào Flashcard
              </h2>
              <p className="text-xs text-slate-500">
                Những câu bạn làm sai trong bài Test sẽ xuất hiện ở đây để ôn tập lại bằng SM-2.
              </p>
            </div>
          </div>

          <Link
            href="/decks/demo-deck-mistakes/study"
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Ôn {savedMistakes.length} thẻ đã lưu
          </Link>
        </div>

        {savedMistakes.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedMistakes.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-sm dark:border-white/10 dark:bg-slate-800/75"
              >
                <p className="line-clamp-2 font-semibold text-slate-900">
                  {item.frontText}
                </p>
                <p className="mt-1 line-clamp-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  → {item.backText}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-500 dark:border-white/15 dark:bg-slate-800/60 dark:text-slate-400">
            <CheckCircle2 className="h-4 w-4 text-slate-400" />
            Chưa có thẻ lỗi sai nào được lưu trên trình duyệt. Hãy thử làm 1 bài Test và nhấn &ldquo;Lưu từ/câu sai vào Flashcard&rdquo;!
          </div>
        )}
      </section>
      )}
    </div>
  );
}

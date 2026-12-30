'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Compass,
  Cookie,
  Ear,
  Flame,
  Gamepad2,
  Gavel,
  GitBranch,
  GraduationCap,
  Headphones,
  HelpCircle,
  Landmark,
  Layers,
  Mic,
  Music,
  Palette,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Waves,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { DailyFortuneWidget } from '@/components/dashboard/DailyFortuneWidget';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { GRAMMAR_LEVEL_META } from '@/core/entities/grammar.entity';
import { DashboardStats } from '@/core/entities/profile.entity';
import { READING_LEVEL_META } from '@/core/entities/reading.entity';
import { extractCompanionAccessories } from '@/domain/gamification/daily-quests';
import type { DashboardPackageCData } from '@/infrastructure/queries/dashboard-extras.queries';
import { StudyCatCompanion } from '@/presentation/components/features/companion/StudyCatCompanion';
import { SeasonalBannerArt } from '@/presentation/components/features/dashboard/SeasonalBannerArt';
import { WordOfTheDayCard } from '@/presentation/components/features/dashboard/WordOfTheDayCard';
import { DailyQuestsPanel } from '@/presentation/components/features/gamification/DailyQuestsPanel';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { OnboardingWizardModal } from '@/presentation/components/onboarding/OnboardingWizardModal';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { HomeAmbientMusicBar } from '@/presentation/components/shared/HomeAmbientMusicBar';
import {
  getOnboardingGoalMeta,
  loadLocalOnboardingPrefs,
  ONBOARDING_UPDATED_EVENT,
  OnboardingPreferences,
} from '@/shared/constants/onboarding';
import {
  getDailyMemes,
  getStreakMilestoneMeme,
} from '@/shared/constants/english-memes';
import { MINDMAP_TOTAL_COUNTS } from '@/shared/constants/vocabulary-tree-taxonomy';
import { loadSavedMistakeCards } from '@/shared/data/demo-learning-data';
import { formatFriendlyDisplayName } from '@/shared/utils/display-name';
import {
  computeMindmapWordSummary,
  createEmptyPillarProgress,
  DashboardPillarProgress,
} from '@/shared/utils/pillar-progress';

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

interface SpotlightItem {
  category: 'Phòng Lab' | 'Mini-Game' | 'Góc Khám Phá';
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  pillClass: string;
}

const LAB_SPOTLIGHTS: ReadonlyArray<SpotlightItem> = [
  {
    category: 'Phòng Lab',
    title: 'Luyện Phát Âm & Nhại Giọng',
    description: 'Đo nhịp trọng âm và luyện phản xạ nói tự nhiên từng câu.',
    href: '/speaking',
    icon: Mic,
    pillClass:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
  },
  {
    category: 'Phòng Lab',
    title: 'Phòng 44 Âm IPA & Minimal Pairs',
    description: 'Phân biệt chính xác các cặp âm dễ nhầm và luyện bật âm cuối.',
    href: '/ipa-lab',
    icon: Ear,
    pillClass:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
  },
  {
    category: 'Phòng Lab',
    title: 'Biến Hình Nối Âm Tự Nhiên',
    description: 'Trượt thanh tốc độ để thấy người bản xứ nối và nuốt âm ra sao.',
    href: '/connected-speech',
    icon: Waves,
    pillClass:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
  },
];

const GAME_SPOTLIGHTS: ReadonlyArray<SpotlightItem> = [
  {
    category: 'Mini-Game',
    title: 'Bắn Mục Tiêu Từ Vựng',
    description: 'Ôn phản xạ nhanh 45 giây/câu kèm combo và nhạc nền thích ứng.',
    href: '/games/target-range',
    icon: Gamepad2,
    pillClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30',
  },
  {
    category: 'Mini-Game',
    title: 'Sàn Đấu Giá Ngữ Pháp',
    description: 'Nhận diện 58 câu chuẩn xác và câu dính bẫy cùng hai đối thủ vui nhộn.',
    href: '/games/grammar-auction',
    icon: Gavel,
    pillClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30',
  },
  {
    category: 'Mini-Game',
    title: 'Đuổi Hình Bắt Thành Ngữ',
    description: 'Giải mã 35 thành ngữ tiếng Anh qua tranh nghĩa đen hóm hỉnh.',
    href: '/games/idiom-puns',
    icon: Palette,
    pillClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30',
  },
];

const EXPLORE_SPOTLIGHTS: ReadonlyArray<SpotlightItem> = [
  {
    category: 'Góc Khám Phá',
    title: 'Phòng Tự Học Đa Âm Thanh',
    description: 'Trộn tiếng mưa, lửa trại, quán cà phê cùng đồng hồ Pomodoro xuyên trang.',
    href: '/study-room',
    icon: Headphones,
    pillClass:
      'bg-violet-50 text-violet-800 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30',
  },
  {
    category: 'Góc Khám Phá',
    title: 'Lâu Đài Trí Nhớ 3D',
    description: 'Ghi nhớ từ vựng theo không gian 8 căn phòng trực quan sinh động.',
    href: '/palace',
    icon: Landmark,
    pillClass:
      'bg-violet-50 text-violet-800 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30',
  },
  {
    category: 'Góc Khám Phá',
    title: 'Phòng Rap Từ Vựng & Nhịp Điệu',
    description: 'Ghi nhớ động từ bất quy tắc và cụm động từ theo nhịp Boom-Bap/Lo-Fi.',
    href: '/beat-lab',
    icon: Music,
    pillClass:
      'bg-violet-50 text-violet-800 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30',
  },
];

const VALID_CEFR = new Set<CEFRLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

function DailyGoalRing({
  done,
  goal,
}: {
  done: number;
  goal: number;
}) {
  const safeGoal = Math.max(1, goal);
  const pct = Math.min(100, Math.round((done / safeGoal) * 100));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/90 px-3.5 py-2 dark:border-white/10 dark:bg-slate-800/75">
      <div className="relative h-12 w-12 shrink-0">
        <svg viewBox="0 0 54 54" className="h-full w-full -rotate-90">
          <circle
            cx="27"
            cy="27"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx="27"
            cy="27"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="text-emerald-600 transition-all duration-500 dark:text-emerald-400"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
          {pct}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
          Mục tiêu hôm nay
        </p>
        <p className="font-mono text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
          {done} / {safeGoal}{' '}
          <span className="font-sans text-xs font-medium text-slate-500 dark:text-slate-400">
            thẻ
          </span>
        </p>
      </div>
    </div>
  );
}

export function DashboardOverview({
  stats,
  availableDecks = [],
  pillarProgress,
  userId = null,
  packageCData,
  totalCatalogWords,
  serverMistakesCount = 0,
  initialOnboarding = null,
}: {
  stats: DashboardStatsProps;
  availableDecks?: FeaturedDeckSummary[];
  pillarProgress?: DashboardPillarProgress;
  userId?: string | null;
  packageCData?: DashboardPackageCData;
  totalCatalogWords?: number;
  serverMistakesCount?: number;
  initialOnboarding?: OnboardingPreferences | null;
}) {
  const { activeTheme } = useExperiencePreferences();
  const dailyMemePool = useMemo(() => getDailyMemes(), []);

  const [localMistakesCount, setLocalMistakesCount] = useState(0);
  const [placedCefr, setPlacedCefr] = useState<CEFRLevel | null>(null);
  const [onboardingPrefs, setOnboardingPrefs] =
    useState<OnboardingPreferences | null>(initialOnboarding);
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [showVocabTooltip, setShowVocabTooltip] = useState(false);
  const [showFunDrawer, setShowFunDrawer] = useState(false);
  const [showWotdInsteadOfMistakes, setShowWotdInsteadOfMistakes] =
    useState(false);
  const [memeIndex, setMemeIndex] = useState(0);
  const [rotationSeed, setRotationSeed] = useState(0);
  const [unlockedQuestRewards, setUnlockedQuestRewards] = useState<string[]>(
    packageCData?.questState?.unlockedRewards ?? []
  );

  const livePillarProgress = useMemo(
    () => pillarProgress ?? createEmptyPillarProgress(),
    [pillarProgress]
  );

  // Hydrate placement CEFR level, local saved mistakes, and deterministic daily rotation
  useEffect(() => {
    const now = new Date();
    const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
    setRotationSeed(daySeed);
    if (dailyMemePool.length > 0) {
      setMemeIndex(daySeed % dailyMemePool.length);
    }

    try {
      setLocalMistakesCount(loadSavedMistakeCards().length);
      if (userId) {
        const localOnboarding = loadLocalOnboardingPrefs(userId);
        const resolvedOnboarding = localOnboarding ?? initialOnboarding;
        if (resolvedOnboarding) {
          setOnboardingPrefs(resolvedOnboarding);
        }
        // Auto-show Onboarding Wizard strictly ONCE for accounts that haven't completed it
        const alreadyDone =
          Boolean(initialOnboarding?.onboarding_completed) ||
          Boolean(localOnboarding?.onboarding_completed);
        if (!alreadyDone) {
          setOnboardingModalOpen(true);
        }

        const rawPlacement = window.localStorage.getItem(
          `linguacore_placement_result_${userId}`
        );
        if (rawPlacement) {
          const parsed = JSON.parse(rawPlacement) as {
            estimatedCefr?: string;
            cefrLevel?: string;
          };
          const lvl = (
            parsed.estimatedCefr ??
            parsed.cefrLevel ??
            ''
          ).toUpperCase() as CEFRLevel;
          if (VALID_CEFR.has(lvl)) {
            setPlacedCefr(lvl);
          }
        }
      }
    } catch {
      // Ignore storage access errors safely
    }

    const onOnboardingUpdated = () => {
      if (!userId) return;
      const latest = loadLocalOnboardingPrefs(userId);
      if (latest) {
        setOnboardingPrefs(latest);
      }
    };
    window.addEventListener(ONBOARDING_UPDATED_EVENT, onOnboardingUpdated);
    return () => {
      window.removeEventListener(ONBOARDING_UPDATED_EVENT, onOnboardingUpdated);
    };
  }, [dailyMemePool.length, initialOnboarding, userId]);

  const rawFriendlyName = formatFriendlyDisplayName(stats.userName).trim();
  const greetingHeadline = rawFriendlyName
    ? `Chào ${rawFriendlyName},`
    : 'Chào bạn,';

  const totalLearned = stats.masteredWords + stats.learningWords;
  const hasDueCards = stats.dueCardsToday > 0;
  const effectiveMistakesCount = Math.max(
    serverMistakesCount,
    packageCData?.weaknessReport?.totalMistakeSignals ?? 0,
    localMistakesCount
  );

  // Synchronized vocabulary totals (public.cards catalog vs Mindmap standard tree)
  const mindmapSummary = useMemo(
    () => computeMindmapWordSummary(availableDecks),
    [availableDecks]
  );
  const standardMindmapWords =
    mindmapSummary.mindmapTopicsMatched > 0
      ? mindmapSummary.mindmapWordsCount
      : MINDMAP_TOTAL_COUNTS.standardWordsBaseline;
  const decksCardsSum = useMemo(
    () => availableDecks.reduce((acc, d) => acc + (d.cardsCount ?? 0), 0),
    [availableDecks]
  );
  const synchronizedTotalWords =
    typeof totalCatalogWords === 'number' && totalCatalogWords > 0
      ? totalCatalogWords
      : decksCardsSum > 0
        ? decksCardsSum
        : standardMindmapWords;
  const extraDeckWords = Math.max(0, synchronizedTotalWords - standardMindmapWords);

  // Reading & Grammar aggregated real progress
  const readingSummary = useMemo(() => {
    let completed = 0;
    let total = 0;
    for (const meta of READING_LEVEL_META) {
      const entry = livePillarProgress.readingByLevel[meta.level];
      completed += entry?.completed ?? 0;
      total += entry?.total ?? 0;
    }
    return {
      completed,
      total: Math.max(1, total),
      pct: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,
    };
  }, [livePillarProgress.readingByLevel]);

  const grammarSummary = useMemo(() => {
    let completed = 0;
    let total = 0;
    for (const meta of GRAMMAR_LEVEL_META) {
      const entry = livePillarProgress.grammarByLevel[meta.level];
      completed += entry?.completed ?? 0;
      total += entry?.total ?? 0;
    }
    return {
      completed,
      total: Math.max(1, total),
      pct: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,
    };
  }, [livePillarProgress.grammarByLevel]);

  const vocabPct = Math.min(
    100,
    Math.round((totalLearned / Math.max(1, synchronizedTotalWords)) * 100)
  );

  // 3 rotating Row-4 Spotlight suggestions (1 Lab + 1 Mini-Game + 1 Explore)
  const rotatingSpotlights = useMemo(
    () => [
      LAB_SPOTLIGHTS[rotationSeed % LAB_SPOTLIGHTS.length]!,
      GAME_SPOTLIGHTS[rotationSeed % GAME_SPOTLIGHTS.length]!,
      EXPLORE_SPOTLIGHTS[rotationSeed % EXPLORE_SPOTLIGHTS.length]!,
    ],
    [rotationSeed]
  );

  const dailyMeme = dailyMemePool[memeIndex % dailyMemePool.length]!;
  const streakMilestoneMeme = useMemo(
    () => getStreakMilestoneMeme(stats.streakDays),
    [stats.streakDays]
  );

  const effectiveCefr: CEFRLevel | null =
    placedCefr ?? onboardingPrefs?.preferred_cefr ?? null;
  const effectiveDailyGoal =
    onboardingPrefs?.daily_word_goal && onboardingPrefs.onboarding_completed
      ? onboardingPrefs.daily_word_goal
      : stats.dailyCardsGoal;
  const preferredMinutes = onboardingPrefs?.daily_minutes ?? null;
  const goalBadgeLabel = onboardingPrefs?.learning_goal
    ? getOnboardingGoalMeta(onboardingPrefs.learning_goal).badgeLabel
    : null;

  const readingHref = effectiveCefr ? `/reading?level=${effectiveCefr}` : '/reading';
  const grammarHref = effectiveCefr ? `/grammar?level=${effectiveCefr}` : '/grammar';

  return (
    <div className="space-y-5">
      {/* Slim Homepage Ambient Music Bar (never overlaps 5-tab mobile bar or Mini-Dock) */}
      <HomeAmbientMusicBar variant="inline" />

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* ROW 1 — HERO ACTION CARD (Fits above the fold with Row 2 on 1366×768)  */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="lc-surface-1 relative overflow-hidden p-5 sm:p-6">
        {activeTheme.motif !== 'minimal' && (
          <div className="pointer-events-none absolute right-6 top-4 z-0 opacity-65">
            <SeasonalBannerArt motif={activeTheme.motif} />
          </div>
        )}

        <div className="relative z-10 grid items-center gap-5 lg:grid-cols-12">
          {/* Left 8 cols: Greeting + Goal Ring + 1 Dynamic Primary CTA + Timebox Pills */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                {activeTheme.seasonBadge}
              </span>
              {effectiveCefr && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                  {goalBadgeLabel
                    ? `${goalBadgeLabel} · Gợi ý ${effectiveCefr}`
                    : `Trình độ đề xuất: ${effectiveCefr}`}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                <Flame className="h-3 w-3" strokeWidth={1.75} />
                Chuỗi {stats.streakDays} ngày
              </span>
            </div>

            <div>
              <h1 className="font-heading text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                {greetingHeadline}{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  hôm nay cùng giữ nhịp tiếng Anh nhé!
                </span>
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                {hasDueCards
                  ? `Bạn có ${stats.dueCardsToday} thẻ đến hạn ôn lại đúng thời điểm vàng để ghi nhớ dài lâu.`
                  : 'Hôm nay chưa có thẻ tồn đọng — thời điểm tuyệt vời để mở khóa từ vựng mới hoặc luyện kỹ năng.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DailyGoalRing
                done={stats.dailyCardsDone}
                goal={effectiveDailyGoal}
              />

              <div className="flex flex-wrap items-center gap-2">
                {hasDueCards ? (
                  <Link
                    href="/flashcards?mode=due"
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                  >
                    <Zap className="h-4 w-4" strokeWidth={1.75} />
                    <span className="tabular-nums">
                      Ôn ngay {stats.dueCardsToday} thẻ đến hạn
                    </span>
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/mindmap"
                      className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                    >
                      <Compass className="h-4 w-4" strokeWidth={1.75} />
                      <span>Bắt đầu học từ nền tảng</span>
                    </Link>
                    {!placedCefr && (
                      <Link
                        href="/placement-test"
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <Target className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                        <span>Kiểm tra trình độ (3 phút)</span>
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* 3 Timebox Quick Pills (5p · 12p · 25p) */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400">
                <Timer className="h-3.5 w-3.5" strokeWidth={1.75} />
                Học nhanh theo quỹ thời gian:
              </span>
              {([5, 12, 25] as const).map((mins) => {
                const isPreferred = preferredMinutes === mins;
                return (
                  <Link
                    key={mins}
                    href={`/timebox?minutes=${mins}`}
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums transition active:scale-[0.98] ${
                      isPreferred
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200/90 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-200'
                    }`}
                  >
                    {mins}p{isPreferred ? ' ★' : ''}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right 4 cols: Compact Study Cat Companion */}
          <div className="lg:col-span-4">
            <StudyCatCompanion
              totalWords={totalLearned}
              reviewedToday={stats.dailyCardsDone}
              dailyWordGoal={effectiveDailyGoal}
              unlockedAccessories={extractCompanionAccessories(
                unlockedQuestRewards
              )}
              compact
            />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* ROW 2 — 3 CORE PILLARS (3-Column Grid: Vocab · Reading · Grammar)      */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-label="3 trụ cột cốt lõi" className="grid gap-4 md:grid-cols-3">
        {/* Pillar 1: Vocabulary */}
        <article className="lc-surface-3 relative flex flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <GitBranch className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                    Từ vựng
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Flashcards &amp; Cây Từ Vựng
                  </p>
                </div>
              </div>

              <div className="relative flex items-center gap-1.5">
                {effectiveCefr && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                    Gợi ý {effectiveCefr}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowVocabTooltip((v) => !v)}
                  aria-label="Giải thích tổng số từ vựng"
                  title="Xem giải thích số liệu kho từ vựng"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>

                {showVocabTooltip && (
                  <div
                    role="tooltip"
                    className="absolute right-0 top-8 z-30 w-64 rounded-2xl border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-700 shadow-xl dark:border-white/15 dark:bg-slate-900/95 dark:text-slate-200"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">
                      Đồng bộ số liệu từ vựng
                    </p>
                    <p className="mt-1">
                      Toàn kho hiện có{' '}
                      <strong className="tabular-nums">
                        {synchronizedTotalWords.toLocaleString('vi-VN')} từ
                      </strong>
                      , gồm{' '}
                      <strong className="tabular-nums">
                        {standardMindmapWords.toLocaleString('vi-VN')} từ
                      </strong>{' '}
                      trong Cây Từ Vựng chuẩn
                      {extraDeckWords > 0
                        ? ` và ${extraDeckWords.toLocaleString('vi-VN')} từ từ các bộ mở rộng / cá nhân.`
                        : '.'}
                    </p>
                    <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      Lịch ôn tự động dùng thuật toán lặp lại ngắt quãng (SM-2 / FSRS).
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {totalLearned.toLocaleString('vi-VN')}{' '}
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    / {synchronizedTotalWords.toLocaleString('vi-VN')} từ
                  </span>
                </p>
                <span className="font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {vocabPct}%
                </span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500 dark:bg-emerald-400"
                  style={{ width: `${vocabPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
            <Link
              href="/mindmap"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
            >
              <span>Cây Từ Vựng</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
            <Link
              href="/flashcards"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Kho thẻ</span>
            </Link>
          </div>
        </article>

        {/* Pillar 2: Reading A1–C2 */}
        <article className="lc-surface-3 flex flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  <BookOpen className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                    Bài đọc
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Phân cấp A1–C2 · Tra từ 1 chạm
                  </p>
                </div>
              </div>
              {effectiveCefr && (
                <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200">
                  Gợi ý {effectiveCefr}
                </span>
              )}
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {readingSummary.completed}{' '}
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    / {readingSummary.total} bài
                  </span>
                </p>
                <span className="font-mono text-xs font-bold tabular-nums text-sky-700 dark:text-sky-300">
                  {readingSummary.pct}%
                </span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all duration-500 dark:bg-sky-400"
                  style={{ width: `${readingSummary.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
            <Link
              href={readingHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
            >
              <span>Mở thư viện bài đọc</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
            <Link
              href="/my-reader"
              className="text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              Văn bản tự nhập
            </Link>
          </div>
        </article>

        {/* Pillar 3: Grammar 116+ & Shorts 60s */}
        <article className="lc-surface-3 flex flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                    Ngữ pháp
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    116+ chủ điểm &amp; Shorts 60s
                  </p>
                </div>
              </div>
              {effectiveCefr && (
                <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200">
                  Gợi ý {effectiveCefr}
                </span>
              )}
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {grammarSummary.completed}{' '}
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    / {grammarSummary.total} chủ điểm
                  </span>
                </p>
                <span className="font-mono text-xs font-bold tabular-nums text-violet-700 dark:text-violet-300">
                  {grammarSummary.pct}%
                </span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                <div
                  className="h-full rounded-full bg-violet-600 transition-all duration-500 dark:bg-violet-400"
                  style={{ width: `${grammarSummary.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
            <Link
              href={grammarHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
            >
              <span>Kho ngữ pháp</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
            <Link
              href="/grammar/shorts"
              className="text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              Shorts 60s
            </Link>
          </div>
        </article>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* ROW 3 — PERSONALIZED TODAY (2-Column Grid: Daily Quests | Mistakes/WOTD)*/}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Cá nhân hóa hôm nay"
        className="grid gap-4 lg:grid-cols-2"
      >
        {/* Left: 3 Daily Quests + Streak Freeze Tickets */}
        <div>
          {userId && packageCData ? (
            <DailyQuestsPanel
              userId={userId}
              snapshot={packageCData.dailySnapshot}
              initialServerQuestState={packageCData.questState}
              onUnlockedRewardsChange={setUnlockedQuestRewards}
            />
          ) : (
            <div className="lc-surface-3 flex h-full flex-col justify-between p-5">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                  Nhiệm vụ hằng ngày
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Hoàn thành 1 phiên ôn thẻ, 1 bài đọc ngắn hoặc 1 bài kiểm tra để nhận thưởng và bảo vệ chuỗi Streak.
                </p>
              </div>
              <div className="mt-4">
                <Link
                  href="/flashcards"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
                >
                  <span>Bắt đầu nhiệm vụ đầu tiên</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Review Mistakes (if > 0) OR smoothly switches to Word of the Day (if 0 mistakes) */}
        <div className="flex flex-col">
          {effectiveMistakesCount > 0 && !showWotdInsteadOfMistakes ? (
            <div className="lc-surface-3 flex h-full flex-col justify-between p-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                        Ôn lỗi sai cần chữa
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Tập trung xử lý điểm yếu để nhớ chắc gấp đôi
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
                    {effectiveMistakesCount} mục
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                  Hệ thống đã gom{' '}
                  <strong className="tabular-nums text-slate-900 dark:text-white">
                    {effectiveMistakesCount} từ và câu làm sai
                  </strong>{' '}
                  gần đây của bạn. Dành 3 phút ôn dứt điểm để dọn sạch bảng lỗi hôm nay.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                <Link
                  href="/review-mistakes"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Ôn lỗi sai ngay</span>
                </Link>

                {packageCData && (
                  <button
                    type="button"
                    onClick={() => setShowWotdInsteadOfMistakes(true)}
                    className="text-xs font-semibold text-slate-600 transition hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-300"
                  >
                    Xem Từ Của Ngày →
                  </button>
                )}
              </div>
            </div>
          ) : packageCData ? (
            <div className="space-y-2">
              <WordOfTheDayCard
                word={packageCData.wordOfTheDay}
                isAuthenticated={stats.isAuthenticated}
              />
              {effectiveMistakesCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowWotdInsteadOfMistakes(false)}
                    className="text-xs font-semibold text-rose-700 hover:underline dark:text-rose-300"
                  >
                    Quay lại Ôn lỗi sai ({effectiveMistakesCount})
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* ROW 4 — CHANGE OF PACE TODAY (Max 3 Rotating Cards + Fortune/Meme Toggle)*/}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-label="Đổi gió hôm nay" className="lc-surface-2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
              Đổi gió hôm nay
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              3 gợi ý chọn lọc luân phiên mỗi ngày để việc học luôn mới mẻ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFunDrawer((prev) => !prev)}
              aria-expanded={showFunDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-amber-400/40 dark:hover:bg-amber-500/15 dark:hover:text-amber-200"
            >
              <Cookie className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {showFunDrawer
                  ? 'Ẩn Bánh quy & Meme'
                  : 'Bánh quy may mắn & Meme hôm nay'}
              </span>
            </button>

            <Link
              href="/practice"
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
            >
              <span>Khám phá thêm phòng luyện</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {rotatingSpotlights.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="lc-surface-3 group flex flex-col justify-between p-4 transition hover:-translate-y-0.5 active:scale-[0.99]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.pillClass}`}
                    >
                      {item.category}
                    </span>
                    <Icon
                      className="h-4 w-4 text-slate-500 transition group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-300"
                      strokeWidth={1.75}
                    />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>

                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <span>Mở ngay</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} />
                </span>
              </Link>
            );
          })}
        </div>

        {/* Collapsible Fortune Cookie & Daily Cat Meme Drawer (keeps main dashboard crisp) */}
        {showFunDrawer && (
          <div className="mt-4 grid gap-4 border-t border-slate-200/80 pt-4 lg:grid-cols-2 dark:border-white/10">
            <DailyFortuneWidget
              userId={userId}
              isAuthenticated={stats.isAuthenticated}
            />
            <MemeCard
              meme={streakMilestoneMeme ?? dailyMeme}
              heading={
                streakMilestoneMeme
                  ? `Cột mốc ${stats.streakDays} ngày Streak`
                  : 'Góc giải trí tiếng Anh hôm nay'
              }
              onShuffle={() =>
                setMemeIndex((prev) => (prev + 1) % dailyMemePool.length)
              }
            />
          </div>
        )}
      </section>

      {userId && (
        <OnboardingWizardModal
          open={onboardingModalOpen}
          userId={userId}
          initialPrefs={onboardingPrefs}
          onClose={() => setOnboardingModalOpen(false)}
          onCompleted={(prefs) => {
            setOnboardingPrefs(prefs);
          }}
        />
      )}
    </div>
  );
}

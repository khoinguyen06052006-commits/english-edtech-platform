import { createServerContainer } from '@/infrastructure/di/container';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import {
  DashboardPackageCData,
  loadDashboardPackageCData,
} from '@/infrastructure/queries/dashboard-extras.queries';
import { loadDashboardPillarProgress } from '@/infrastructure/queries/dashboard-pillars.queries';
import { createEmptyDashboardStats } from '@/infrastructure/repositories/supabase-profile.repository';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  DashboardOverview,
  FeaturedDeckSummary,
} from '@/presentation/components/features/dashboard/DashboardOverview';
import { GuestLanding } from '@/presentation/components/features/dashboard/GuestLanding';
import {
  OnboardingPreferences,
  parseOnboardingFromUserMetadata,
} from '@/shared/constants/onboarding';
import { createEmptyPillarProgress } from '@/shared/utils/pillar-progress';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let stats = createEmptyDashboardStats();
  let availableDecks: FeaturedDeckSummary[] = [];
  let pillarProgress = createEmptyPillarProgress();
  let currentUserId: string | null = null;
  let packageCData: DashboardPackageCData | undefined;
  let totalCatalogWords: number | undefined;
  let serverMistakesCount = 0;
  let initialOnboarding: OnboardingPreferences | null = null;

  if (isSupabaseConfigured()) {
    try {
      const user = await getCachedAuthUser();

      if (!user) {
        return <GuestLanding />;
      }

      const { supabase, repositories } = createServerContainer();
      initialOnboarding = parseOnboardingFromUserMetadata(user.user_metadata);

      currentUserId = user.id;
      const [loadedStats, decks, cardsCountRes, weakCardsRes] =
        await Promise.all([
          repositories.profileRepository.getDashboardStats({
            id: user.id,
            email: user.email,
            fullName:
              typeof user.user_metadata?.full_name === 'string'
                ? user.user_metadata.full_name
                : null,
          }),
          repositories.deckRepository.findAccessibleDecks().catch(() => []),
          supabase
            .from('cards')
            .select('id', { count: 'exact', head: true })
            .then((res) => res.count ?? undefined),
          supabase
            .from('user_card_progress')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .or('lapse_count.gt.0,last_quality.lt.3')
            .then((res) => res.count ?? 0),
        ]);

      stats = loadedStats;
      totalCatalogWords = cardsCountRes;
      serverMistakesCount = weakCardsRes;
      availableDecks = decks.map((d) => ({
        id: d.id,
        slug: d.slug,
        title: d.title,
        description: d.description,
        topic: d.topic,
        cefrLevel: d.cefrLevel,
        cardsCount: d.cardsCount,
      }));

      const [loadedPillar, loadedPackageC] = await Promise.all([
        loadDashboardPillarProgress({
          userId: user.id,
          decks,
        }),
        loadDashboardPackageCData({
          userId: user.id,
        }),
      ]);
      pillarProgress = loadedPillar;
      packageCData = loadedPackageC;
    } catch {
      return <GuestLanding />;
    }
  } else {
    return <GuestLanding />;
  }

  return (
    <DashboardOverview
      stats={stats}
      availableDecks={availableDecks}
      pillarProgress={pillarProgress}
      userId={currentUserId}
      packageCData={packageCData}
      totalCatalogWords={totalCatalogWords}
      serverMistakesCount={serverMistakesCount}
      initialOnboarding={initialOnboarding}
    />
  );
}

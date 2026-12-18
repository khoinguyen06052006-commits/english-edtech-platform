import { createServerContainer } from '@/infrastructure/di/container';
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
import { createEmptyPillarProgress } from '@/shared/utils/pillar-progress';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let stats = createEmptyDashboardStats();
  let availableDecks: FeaturedDeckSummary[] = [];
  let pillarProgress = createEmptyPillarProgress();
  let currentUserId: string | null = null;
  let packageCData: DashboardPackageCData | undefined;

  if (isSupabaseConfigured()) {
    try {
      const { supabase, repositories } = createServerContainer();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        currentUserId = user.id;
        const [loadedStats, decks] = await Promise.all([
          repositories.profileRepository.getDashboardStats({
            id: user.id,
            email: user.email,
            fullName:
              typeof user.user_metadata?.full_name === 'string'
                ? user.user_metadata.full_name
                : null,
          }),
          repositories.deckRepository.findAccessibleDecks().catch(() => []),
        ]);

        stats = loadedStats;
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
      } else {
        packageCData = await loadDashboardPackageCData({ userId: null });
      }
    } catch {
      stats = createEmptyDashboardStats();
      pillarProgress = createEmptyPillarProgress();
    }
  }

  return (
    <DashboardOverview
      stats={stats}
      availableDecks={availableDecks}
      pillarProgress={pillarProgress}
      userId={currentUserId}
      packageCData={packageCData}
    />
  );
}

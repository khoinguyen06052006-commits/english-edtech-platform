import { createServerContainer } from '@/infrastructure/di/container';
import { createEmptyDashboardStats } from '@/infrastructure/repositories/supabase-profile.repository';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  DashboardOverview,
  FeaturedDeckSummary,
} from '@/presentation/components/features/dashboard/DashboardOverview';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let stats = createEmptyDashboardStats();
  let availableDecks: FeaturedDeckSummary[] = [];

  if (isSupabaseConfigured()) {
    try {
      const { supabase, repositories } = createServerContainer();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [loadedStats, decks] = await Promise.all([
        repositories.profileRepository.getDashboardStats(
          user
            ? {
                id: user.id,
                email: user.email,
                fullName:
                  typeof user.user_metadata?.full_name === 'string'
                    ? user.user_metadata.full_name
                    : null,
              }
            : null
        ),
        repositories.deckRepository
          .findAccessibleDecks()
          .catch(() => []),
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
    } catch {
      stats = createEmptyDashboardStats();
    }
  }

  return <DashboardOverview stats={stats} availableDecks={availableDecks} />;
}

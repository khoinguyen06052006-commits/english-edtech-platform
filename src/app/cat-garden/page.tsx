import { redirect } from 'next/navigation';
import { getCachedUserSessionSummary } from '@/infrastructure/queries/session.queries';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { CatGardenClient } from '@/presentation/components/features/companion/CatGardenClient';

export const dynamic = 'force-dynamic';

export default async function CatGardenPage() {
  const session = await getCachedUserSessionSummary();
  if (!session.user) {
    redirect('/login?redirectTo=%2Fcat-garden');
  }

  const supabase = createSupabaseServerClient();
  const userId = session.user.id;

  const [progressRes, logsRes] = await Promise.all([
    supabase
      .from('user_card_progress')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId),
    supabase
      .from('daily_study_logs')
      .select('cards_reviewed')
      .eq('user_id', userId)
      .limit(365),
  ]);

  const totalMasteredCards = progressRes.count ?? 0;
  const logs = logsRes.data ?? [];
  const studyDaysCount = logs.length;
  const totalCardsReviewed = logs.reduce(
    (sum, row) => sum + (row.cards_reviewed ?? 0),
    0
  );

  return (
    <CatGardenClient
      userId={userId}
      displayName={session.displayName ?? 'Bạn học'}
      serverMetrics={{
        totalMasteredCards,
        currentStreak: session.currentStreak,
        studyDaysCount,
        totalCardsReviewed,
      }}
      initialCloudState={session.user.user_metadata?.cat_garden_v1 ?? null}
    />
  );
}

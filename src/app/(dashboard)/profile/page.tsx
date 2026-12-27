import { redirect } from 'next/navigation';
import type { CardLearningStatus } from '@/core/entities/flashcard.entity';
import type { FsrsMemoryInput } from '@/domain/srs/fsrs-engine';
import { createServerContainer } from '@/infrastructure/di/container';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { getMyContentReportsForServer } from '@/presentation/actions/content-report.actions';
import { ProfileAnalyticsClient } from '@/presentation/components/features/profile/ProfileAnalyticsClient';
import { parseOnboardingFromUserMetadata } from '@/shared/constants/onboarding';

export const dynamic = 'force-dynamic';

interface RawProgressQueryRow {
  repetitions?: number | null;
  ease_factor?: number | null;
  interval_days?: number | null;
  total_reviews?: number | null;
  lapse_count?: number | null;
  status?: string | null;
  next_review_at?: string | null;
  last_reviewed_at?: string | null;
  fsrs_stability?: number | null;
  fsrs_difficulty?: number | null;
  fsrs_elapsed_days?: number | null;
  fsrs_scheduled_days?: number | null;
  fsrs_lapses?: number | null;
  fsrs_state?: number | null;
  fsrs_last_review?: string | null;
}

function toLearningStatus(raw: string | null | undefined): CardLearningStatus {
  if (
    raw === 'new' ||
    raw === 'learning' ||
    raw === 'review' ||
    raw === 'relearning' ||
    raw === 'mastered'
  ) {
    return raw;
  }
  return 'learning';
}

function mapProgressRowsToFsrsInputs(
  rows: RawProgressQueryRow[]
): FsrsMemoryInput[] {
  return rows.map((row) => ({
    repetitions: Number(row.repetitions ?? 0),
    easeFactor: Number(row.ease_factor ?? 2.5),
    intervalDays: Number(row.interval_days ?? 0),
    totalReviews: Number(row.total_reviews ?? 0),
    lapseCount: Number(row.lapse_count ?? 0),
    status: toLearningStatus(row.status),
    nextReviewAt: row.next_review_at ?? null,
    lastReviewedAt: row.last_reviewed_at ?? null,
    fsrsStability:
      typeof row.fsrs_stability === 'number' ? row.fsrs_stability : null,
    fsrsDifficulty:
      typeof row.fsrs_difficulty === 'number' ? row.fsrs_difficulty : null,
    fsrsElapsedDays:
      typeof row.fsrs_elapsed_days === 'number' ? row.fsrs_elapsed_days : null,
    fsrsScheduledDays:
      typeof row.fsrs_scheduled_days === 'number'
        ? row.fsrs_scheduled_days
        : null,
    fsrsLapses: typeof row.fsrs_lapses === 'number' ? row.fsrs_lapses : null,
    fsrsState: typeof row.fsrs_state === 'number' ? row.fsrs_state : null,
    fsrsLastReview: row.fsrs_last_review ?? null,
  }));
}

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?next=/profile');
  }

  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?next=/profile');
  }

  const { supabase, repositories } = createServerContainer();

  const analytics = await repositories.profileRepository.getProfileAnalytics({
    id: user.id,
    email: user.email,
    fullName:
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : null,
  });

  // Load user's studied cards for FSRS Forgetting Curve & 3-day retention projection.
  // Gracefully falls back to core SM-2 columns if migration 0007 has not been applied yet.
  let studiedCards: FsrsMemoryInput[] = [];
  const extendedRes = await (supabase.from('user_card_progress') as unknown as {
    select: (cols: string) => {
      eq: (col: string, val: string) => {
        limit: (n: number) => Promise<{
          data: RawProgressQueryRow[] | null;
          error: { message?: string } | null;
        }>;
      };
    };
  })
    .select(
      'repetitions, ease_factor, interval_days, total_reviews, lapse_count, status, next_review_at, last_reviewed_at, fsrs_stability, fsrs_difficulty, fsrs_elapsed_days, fsrs_scheduled_days, fsrs_lapses, fsrs_state, fsrs_last_review'
    )
    .eq('user_id', user.id)
    .limit(2000);

  if (!extendedRes.error && extendedRes.data) {
    studiedCards = mapProgressRowsToFsrsInputs(extendedRes.data);
  } else {
    const coreRes = await supabase
      .from('user_card_progress')
      .select(
        'repetitions, ease_factor, interval_days, total_reviews, lapse_count, status, next_review_at, last_reviewed_at'
      )
      .eq('user_id', user.id)
      .limit(2000);

    if (!coreRes.error && coreRes.data) {
      studiedCards = mapProgressRowsToFsrsInputs(
        coreRes.data as RawProgressQueryRow[]
      );
    }
  }

  const { reports: contentReports, tableReady: reportsTableReady } =
    await getMyContentReportsForServer(supabase, user.id);

  const initialOnboarding = parseOnboardingFromUserMetadata(user.user_metadata);

  return (
    <ProfileAnalyticsClient
      profile={analytics.profile}
      logs={analytics.logs}
      mastery={analytics.mastery}
      todayDateStr={analytics.todayDateStr}
      studiedCards={studiedCards}
      contentReports={contentReports}
      reportsTableReady={reportsTableReady}
      initialOnboarding={initialOnboarding}
    />
  );
}

import { loadDashboardPackageCData } from '@/infrastructure/queries/dashboard-extras.queries';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { PracticeHubClient } from '@/presentation/components/hub/PracticeHubClient';
import type { WeaknessDiagnosticReport } from '@/domain/diagnostics/weakness-analyzer';
import {
  OnboardingGoalId,
  parseOnboardingFromUserMetadata,
} from '@/shared/constants/onboarding';

export const dynamic = 'force-dynamic';

export default async function PracticeHubPage() {
  let userId: string | null = null;
  let weaknessReport: WeaknessDiagnosticReport | null = null;
  let initialLearningGoal: OnboardingGoalId | null = null;

  if (isSupabaseConfigured()) {
    try {
      const user = await getCachedAuthUser();

      if (user) {
        userId = user.id;
        initialLearningGoal =
          parseOnboardingFromUserMetadata(user.user_metadata)?.learning_goal ??
          null;
        const extras = await loadDashboardPackageCData({ userId: user.id });
        weaknessReport = extras.weaknessReport;
      }
    } catch {
      // Safe fallback when unauthenticated or offline
    }
  }

  return (
    <PracticeHubClient
      userId={userId}
      weaknessReport={weaknessReport}
      initialLearningGoal={initialLearningGoal}
    />
  );
}

import { createServerContainer } from '@/infrastructure/di/container';
import { loadDashboardPackageCData } from '@/infrastructure/queries/dashboard-extras.queries';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { PracticeHubClient } from '@/presentation/components/hub/PracticeHubClient';
import type { WeaknessDiagnosticReport } from '@/domain/diagnostics/weakness-analyzer';

export const dynamic = 'force-dynamic';

export default async function PracticeHubPage() {
  let userId: string | null = null;
  let weaknessReport: WeaknessDiagnosticReport | null = null;

  if (isSupabaseConfigured()) {
    try {
      const { supabase } = createServerContainer();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        userId = user.id;
        const extras = await loadDashboardPackageCData({ userId: user.id });
        weaknessReport = extras.weaknessReport;
      }
    } catch {
      // Safe fallback when unauthenticated or offline
    }
  }

  return (
    <PracticeHubClient userId={userId} weaknessReport={weaknessReport} />
  );
}

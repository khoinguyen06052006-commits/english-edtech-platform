import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { ProfileAnalyticsClient } from '@/presentation/components/features/profile/ProfileAnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?next=/profile');
  }

  const { supabase, repositories } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/profile');
  }

  const analytics = await repositories.profileRepository.getProfileAnalytics({
    id: user.id,
    email: user.email,
    fullName:
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : null,
  });

  return (
    <ProfileAnalyticsClient
      profile={analytics.profile}
      logs={analytics.logs}
      mastery={analytics.mastery}
      todayDateStr={analytics.todayDateStr}
    />
  );
}

import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { ReportedStudioClient } from '@/presentation/components/features/grammar/ReportedStudioClient';

export const dynamic = 'force-dynamic';

export default async function ReportedStudioPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Freported-studio');
  }

  return <ReportedStudioClient />;
}

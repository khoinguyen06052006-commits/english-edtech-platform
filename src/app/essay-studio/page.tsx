import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { EssayStudioClient } from '@/presentation/components/features/writing/EssayStudioClient';

export const dynamic = 'force-dynamic';

export default async function EssayStudioPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Fessay-studio');
  }

  return <EssayStudioClient />;
}

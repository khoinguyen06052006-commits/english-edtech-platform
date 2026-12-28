import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { AccentAtlasClient } from '@/presentation/components/features/listening/AccentAtlasClient';

export const dynamic = 'force-dynamic';

export default async function AccentAtlasPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Faccent-atlas');
  }

  return <AccentAtlasClient />;
}

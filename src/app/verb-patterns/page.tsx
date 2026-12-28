import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { VerbPatternsClient } from '@/presentation/components/features/grammar/VerbPatternsClient';

export const dynamic = 'force-dynamic';

export default async function VerbPatternsPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Fverb-patterns');
  }

  return <VerbPatternsClient />;
}

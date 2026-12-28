import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { InterviewSimClient } from '@/presentation/components/features/speaking/InterviewSimClient';

export const dynamic = 'force-dynamic';

export default async function InterviewSimPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Finterview-sim');
  }

  return <InterviewSimClient />;
}

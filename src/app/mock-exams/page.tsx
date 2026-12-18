import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { MockExamRunner } from '@/components/exam/MockExamRunner';

export const dynamic = 'force-dynamic';

export default async function MockExamsPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fmock-exams');
  }

  return <MockExamRunner userDisplayName={player.userDisplayName} />;
}

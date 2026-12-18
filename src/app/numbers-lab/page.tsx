import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { NumbersLabClient } from '@/presentation/components/features/listening/NumbersLabClient';

export const dynamic = 'force-dynamic';

export default async function NumbersLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fnumbers-lab');
  }

  return <NumbersLabClient userDisplayName={player.userDisplayName} />;
}

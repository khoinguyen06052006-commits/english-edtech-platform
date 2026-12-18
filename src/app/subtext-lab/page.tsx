import { redirect } from 'next/navigation';
import { SubtextLabClient } from '@/components/labs/SubtextLabClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function SubtextLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fsubtext-lab');
  }

  return (
    <SubtextLabClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

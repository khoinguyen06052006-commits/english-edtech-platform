import { redirect } from 'next/navigation';
import { EtymologyLegoClient } from '@/components/labs/EtymologyLegoClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function EtymologyRootsPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Froots');
  }

  return (
    <EtymologyLegoClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

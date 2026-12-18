import { redirect } from 'next/navigation';
import { IdiomPunsClient } from '@/components/games/IdiomPunsClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function IdiomPunsPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fgames%2Fidiom-puns');
  }

  return (
    <IdiomPunsClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

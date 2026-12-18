import { redirect } from 'next/navigation';
import { TenseMapClient } from '@/components/labs/TenseMapClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function TenseMapPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Ftense-map');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <TenseMapClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

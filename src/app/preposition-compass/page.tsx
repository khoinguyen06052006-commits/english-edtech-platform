import { redirect } from 'next/navigation';
import { PrepositionCompassClient } from '@/components/labs/PrepositionCompassClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function PrepositionCompassPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fpreposition-compass');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PrepositionCompassClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

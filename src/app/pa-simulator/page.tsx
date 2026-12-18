import { redirect } from 'next/navigation';
import { PaSimulatorClient } from '@/components/labs/PaSimulatorClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function PaSimulatorPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fpa-simulator');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PaSimulatorClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

import { redirect } from 'next/navigation';
import { RealiaLabClient } from '@/components/labs/RealiaLabClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function RealiaLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Frealia-lab');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <RealiaLabClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

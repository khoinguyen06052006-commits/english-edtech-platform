import { redirect } from 'next/navigation';
import { NounLabClient } from '@/components/labs/NounLabClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function NounLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fnoun-lab');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <NounLabClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

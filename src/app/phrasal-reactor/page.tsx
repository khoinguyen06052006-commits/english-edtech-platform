import { redirect } from 'next/navigation';
import { PhrasalReactorClient } from '@/components/labs/PhrasalReactorClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function PhrasalReactorPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fphrasal-reactor');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PhrasalReactorClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

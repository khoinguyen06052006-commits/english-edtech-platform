import { redirect } from 'next/navigation';
import { ModifierOopsClient } from '@/components/labs/ModifierOopsClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function ModifierOopsPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fmodifier-oops');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <ModifierOopsClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

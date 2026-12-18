import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { ConfusableWordsGame } from '@/presentation/components/features/games/ConfusableWordsGame';

export const dynamic = 'force-dynamic';

export default async function ConfusableWordsPage() {
  const player = await loadBasicGamePlayer();

  if (!player) {
    redirect('/login?redirectTo=%2Fgames%2Fconfusable-words');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <ConfusableWordsGame
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

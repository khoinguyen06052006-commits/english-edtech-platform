import { redirect } from 'next/navigation';
import { QuestStoryClient } from '@/components/games/QuestStoryClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function QuestStoryPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fquest-story');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <QuestStoryClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

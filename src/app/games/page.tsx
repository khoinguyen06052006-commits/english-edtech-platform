import { redirect } from 'next/navigation';
import { loadSentenceBuilderData } from '@/infrastructure/queries/game.queries';
import { GamesHubClient } from '@/presentation/components/features/games/GamesHubClient';

export const dynamic = 'force-dynamic';

export default async function GamesHubPage() {
  const data = await loadSentenceBuilderData();

  if (!data) {
    redirect('/login?redirectTo=%2Fgames');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <GamesHubClient
        userId={data.userId}
        userDisplayName={data.userDisplayName}
        sentenceCount={data.sentencePool.length}
      />
    </div>
  );
}

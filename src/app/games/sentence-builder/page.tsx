import { redirect } from 'next/navigation';
import { loadSentenceBuilderData } from '@/infrastructure/queries/game.queries';
import { SentenceBuilderGame } from '@/presentation/components/features/games/SentenceBuilderGame';

export const dynamic = 'force-dynamic';

export default async function SentenceBuilderPage() {
  const data = await loadSentenceBuilderData();

  if (!data) {
    redirect('/login?redirectTo=%2Fgames%2Fsentence-builder');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <SentenceBuilderGame
        userId={data.userId}
        userDisplayName={data.userDisplayName}
        sentencePool={data.sentencePool}
      />
    </div>
  );
}

import { redirect } from 'next/navigation';
import { loadSpeakingPracticeData } from '@/infrastructure/queries/speaking.queries';
import { SpeakingStudioClient } from '@/presentation/components/features/speaking/SpeakingStudioClient';

export const dynamic = 'force-dynamic';

export default async function SpeakingStudioPage() {
  const data = await loadSpeakingPracticeData();

  if (!data) {
    redirect('/login?redirectTo=%2Fspeaking');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <SpeakingStudioClient
        userId={data.userId}
        userDisplayName={data.userDisplayName}
        flashcardSentences={data.flashcardSentences}
        readingSentences={data.readingSentences}
        decks={data.decks}
      />
    </div>
  );
}

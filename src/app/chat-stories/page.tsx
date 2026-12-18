import { redirect } from 'next/navigation';
import { ChatStoryReader } from '@/components/reading/ChatStoryReader';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function ChatStoriesPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fchat-stories');
  }

  return (
    <ChatStoryReader
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

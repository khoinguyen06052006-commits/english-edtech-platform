import { redirect } from 'next/navigation';
import { PunctuationLabClient } from '@/components/labs/PunctuationLabClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function PunctuationLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fpunctuation-lab');
  }

  return (
    <PunctuationLabClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

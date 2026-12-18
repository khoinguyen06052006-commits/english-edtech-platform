import { redirect } from 'next/navigation';
import { ConnectedSpeechMorphClient } from '@/components/speaking/ConnectedSpeechMorphClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function ConnectedSpeechPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fconnected-speech');
  }

  return <ConnectedSpeechMorphClient userDisplayName={player.userDisplayName} />;
}

import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { VocabGalaxyLoader } from '@/components/galaxy/VocabGalaxyLoader';

export const dynamic = 'force-dynamic';

export default async function GalaxyPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fgalaxy');
  }

  return <VocabGalaxyLoader userDisplayName={player.userDisplayName} />;
}

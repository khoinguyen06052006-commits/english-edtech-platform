import { redirect } from 'next/navigation';
import { MemoryPalaceLoader } from '@/components/palace/MemoryPalaceLoader';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function MemoryPalacePage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fpalace');
  }

  return <MemoryPalaceLoader userDisplayName={player.userDisplayName} />;
}

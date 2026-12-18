import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { ReflexDrillsClient } from '@/presentation/components/features/drills/ReflexDrillsClient';

export const dynamic = 'force-dynamic';

export default async function DrillsPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fdrills');
  }

  return <ReflexDrillsClient userDisplayName={player.userDisplayName} />;
}

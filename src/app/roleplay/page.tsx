import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { RoleplayPlayer } from '@/presentation/components/features/roleplay/RoleplayPlayer';

export const dynamic = 'force-dynamic';

export default async function RoleplayPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Froleplay');
  }

  return <RoleplayPlayer userDisplayName={player.userDisplayName} />;
}

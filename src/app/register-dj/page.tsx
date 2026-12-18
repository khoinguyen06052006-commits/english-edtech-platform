import { redirect } from 'next/navigation';
import { RegisterDjClient } from '@/components/labs/RegisterDjClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function RegisterDjPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fregister-dj');
  }

  return (
    <RegisterDjClient
      userId={player.userId}
      userDisplayName={player.userDisplayName}
    />
  );
}

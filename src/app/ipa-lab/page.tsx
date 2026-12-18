import { redirect } from 'next/navigation';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { IpaSoundLabClient } from '@/presentation/components/features/ipa-lab/IpaSoundLabClient';

export const dynamic = 'force-dynamic';

export default async function IpaLabPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fipa-lab');
  }

  return <IpaSoundLabClient userDisplayName={player.userDisplayName} />;
}

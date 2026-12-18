import { redirect } from 'next/navigation';
import { GrammarAuctionClient } from '@/components/games/GrammarAuctionClient';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';

export const dynamic = 'force-dynamic';

export default async function GrammarAuctionPage() {
  const player = await loadBasicGamePlayer();
  if (!player) {
    redirect('/login?redirectTo=%2Fgames%2Fgrammar-auction');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <GrammarAuctionClient
        userId={player.userId}
        userDisplayName={player.userDisplayName}
      />
    </div>
  );
}

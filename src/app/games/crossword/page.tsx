import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  CrosswordDeckOption,
  CrosswordGameClient,
} from '@/components/games/CrosswordGameClient';

export const dynamic = 'force-dynamic';

export default async function CrosswordGamePage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Fgames%2Fcrossword');
  }

  const { supabase, repositories } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Fgames%2Fcrossword');
  }

  const [decksRes, initialCards] = await Promise.all([
    supabase
      .from('decks')
      .select('id, title, cefr_level, cards_count')
      .or(`is_public.eq.true,created_by.eq.${user.id}`)
      .gt('cards_count', 3)
      .order('updated_at', { ascending: false })
      .limit(120),
    repositories.cardRepository.findPublicByLevels(['A2'], 60),
  ]);

  const deckOptions: CrosswordDeckOption[] = (decksRes.data ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    cefrLevel: d.cefr_level ?? 'ALL',
    cardsCount: d.cards_count ?? 0,
  }));

  return (
    <CrosswordGameClient decks={deckOptions} initialCards={initialCards} />
  );
}

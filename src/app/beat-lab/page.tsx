import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  BeatLabDeckOption,
  BeatLabStudio,
} from '@/components/beat-lab/BeatLabStudio';

export const dynamic = 'force-dynamic';

export default async function BeatLabPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Fbeat-lab');
  }

  const { supabase, repositories } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Fbeat-lab');
  }

  const [decksRes, initialCards] = await Promise.all([
    supabase
      .from('decks')
      .select('id, title, cefr_level, cards_count')
      .or(`is_public.eq.true,created_by.eq.${user.id}`)
      .gt('cards_count', 0)
      .order('updated_at', { ascending: false })
      .limit(120),
    repositories.cardRepository.findPublicByLevels(['B1'], 40),
  ]);

  const deckOptions: BeatLabDeckOption[] = (decksRes.data ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    cefrLevel: d.cefr_level ?? 'ALL',
    cardsCount: d.cards_count ?? 0,
  }));

  return <BeatLabStudio decks={deckOptions} initialCards={initialCards} />;
}

import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  PersonalDeckOption,
  ShadowCinemaPlayer,
} from '@/components/media/ShadowCinemaPlayer';

export const dynamic = 'force-dynamic';

export default async function ShadowCinemaPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Fshadow-cinema');
  }

  const { supabase } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Fshadow-cinema');
  }

  const { data: userDecks } = await supabase
    .from('decks')
    .select('id, title, cards_count')
    .eq('created_by', user.id)
    .order('updated_at', { ascending: false })
    .limit(40);

  const personalDecks: PersonalDeckOption[] = (userDecks ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    cardsCount: d.cards_count ?? 0,
  }));

  return <ShadowCinemaPlayer personalDecks={personalDecks} />;
}

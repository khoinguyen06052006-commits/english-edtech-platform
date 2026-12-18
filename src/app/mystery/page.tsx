import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { GrammarMysteryRoom } from '@/components/mystery/GrammarMysteryRoom';

export const dynamic = 'force-dynamic';

export default async function GrammarMysteryPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Fmystery');
  }

  const { supabase } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Fmystery');
  }

  return <GrammarMysteryRoom />;
}

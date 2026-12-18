import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { VietlishLinterStudio } from '@/components/linter/VietlishLinterStudio';

export const dynamic = 'force-dynamic';

export default async function VietlishLinterPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Flinter');
  }

  const { supabase } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Flinter');
  }

  return <VietlishLinterStudio />;
}

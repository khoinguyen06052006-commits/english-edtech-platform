import { redirect } from 'next/navigation';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { SyntaxMorphVisualizer } from '@/components/syntax-lab/SyntaxMorphVisualizer';

export const dynamic = 'force-dynamic';

export default async function SyntaxLabPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?redirectTo=%2Fsyntax-lab');
  }

  const { supabase } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=%2Fsyntax-lab');
  }

  return <SyntaxMorphVisualizer />;
}

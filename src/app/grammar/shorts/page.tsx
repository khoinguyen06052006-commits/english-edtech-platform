import { redirect } from 'next/navigation';
import { fetchGrammarCatalogData } from '@/infrastructure/queries/grammar.queries';
import { GrammarShortsClient } from '@/presentation/components/features/grammar/GrammarShortsClient';

export const dynamic = 'force-dynamic';

export default async function GrammarShortsPage() {
  const data = await fetchGrammarCatalogData();

  if (!data.isAuthenticated) {
    redirect('/login?redirectTo=%2Fgrammar%2Fshorts');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <GrammarShortsClient topics={data.topics} />
    </div>
  );
}

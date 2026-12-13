import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { SmartQuizWorkspace } from '@/presentation/components/features/quizzes/SmartQuizWorkspace';

export const dynamic = 'force-dynamic';

export default async function ProtectedQuizPage({
  searchParams,
}: {
  searchParams?: { mode?: string };
}) {
  const { decks, currentUserId } = await loadDeckCatalogData();
  const initialMode = searchParams?.mode === 'ai' ? 'ai' : 'vocab';

  return (
    <SmartQuizWorkspace
      decks={decks}
      isAuthenticated={Boolean(currentUserId)}
      initialMode={initialMode}
    />
  );
}

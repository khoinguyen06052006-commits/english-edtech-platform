import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import { SmartQuizWorkspace } from '@/presentation/components/features/quizzes/SmartQuizWorkspace';

export const dynamic = 'force-dynamic';

export default async function ProtectedQuizPage() {
  const { decks, currentUserId } = await loadDeckCatalogData();

  return (
    <SmartQuizWorkspace
      decks={decks}
      isAuthenticated={Boolean(currentUserId)}
    />
  );
}

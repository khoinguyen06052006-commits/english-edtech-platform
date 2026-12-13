import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  ReviewMistakesClient,
  SerializedAttemptMistakeGroup,
  WeakVocabReviewItem,
} from '@/presentation/components/features/quizzes/ReviewMistakesClient';

export const dynamic = 'force-dynamic';

export default async function ReviewMistakesPage() {
  if (!isSupabaseConfigured()) {
    return (
      <ReviewMistakesClient
        isAuthenticated={false}
        weakCards={[]}
        attemptGroups={[]}
      />
    );
  }

  const { supabase, repositories, useCases } = createServerContainer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <ReviewMistakesClient
        isAuthenticated={false}
        weakCards={[]}
        attemptGroups={[]}
      />
    );
  }

  const [attempts, progressRows] = await Promise.all([
    useCases.getWrongAnswersReview.execute(user.id, 20),
    repositories.progressRepository
      .findWeakOrStudiedProgress(user.id, 50)
      .catch(() => []),
  ]);

  // Filter strictly for weak/missed SM-2 items
  const weakProgress = progressRows.filter(
    (p) =>
      p.lapseCount > 0 ||
      (p.lastQuality !== null && p.lastQuality < 3) ||
      p.status === 'relearning'
  );

  let weakCards: WeakVocabReviewItem[] = [];
  if (weakProgress.length > 0) {
    const cards = await repositories.cardRepository.findByIds(
      weakProgress.map((p) => p.cardId)
    );
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const deckIds = Array.from(new Set(weakProgress.map((p) => p.deckId)));
    const decks = await Promise.all(
      deckIds.map((id) => repositories.deckRepository.findById(id).catch(() => null))
    );
    const deckTitleMap = new Map(
      decks
        .filter((d): d is NonNullable<typeof d> => d !== null)
        .map((d) => [d.id, d.title])
    );

    weakCards = weakProgress
      .map((p): WeakVocabReviewItem | null => {
        const card = cardMap.get(p.cardId);
        if (!card) return null;
        return {
          cardId: card.id,
          deckId: card.deckId,
          deckTitle: deckTitleMap.get(card.deckId) ?? 'Bộ thẻ từ vựng',
          frontText: card.frontText,
          backText: card.backText,
          ipa: card.ipa,
          partOfSpeech: card.partOfSpeech,
          exampleSentence: card.exampleSentence,
          exampleTranslation: card.exampleTranslation,
          status: p.status,
          lapseCount: p.lapseCount,
          lastQuality: p.lastQuality,
        };
      })
      .filter((item): item is WeakVocabReviewItem => item !== null);
  }

  // Enrich attempt quiz titles cleanly
  const uniqueQuizIds = Array.from(new Set(attempts.map((a) => a.quizId)));
  const quizResults = await Promise.all(
    uniqueQuizIds.map((id) =>
      repositories.quizRepository.findById(id).catch(() => null)
    )
  );
  const quizTitleMap = new Map(
    quizResults
      .filter((q): q is NonNullable<typeof q> => q !== null)
      .map((q) => [q.id, q.title])
  );

  const attemptGroups: SerializedAttemptMistakeGroup[] = attempts.map((att) => ({
    attemptId: att.id,
    quizTitle: quizTitleMap.get(att.quizId) ?? 'Bài kiểm tra kiến thức',
    scorePercent: att.scorePercent,
    wrongCount: att.wrongCount,
    completedAtIso: (att.completedAt ?? att.createdAt).toISOString(),
    wrongAnswers: att.wrongAnswers.map((w) => ({
      questionId: w.questionId,
      prompt: w.prompt,
      grammarTopic: w.grammarTopic,
      explanation: w.explanation,
      reviewed: w.reviewed,
      sourceCard: w.sourceCard,
    })),
  }));

  return (
    <ReviewMistakesClient
      isAuthenticated
      weakCards={weakCards}
      attemptGroups={attemptGroups}
    />
  );
}

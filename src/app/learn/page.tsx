import { GRAMMAR_LEVEL_META } from '@/core/entities/grammar.entity';
import { READING_LEVEL_META } from '@/core/entities/reading.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadDashboardPillarProgress } from '@/infrastructure/queries/dashboard-pillars.queries';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  LearnHubClient,
  LearnHubProgressSummary,
} from '@/presentation/components/hub/LearnHubClient';
import { MINDMAP_TOTAL_COUNTS } from '@/shared/constants/vocabulary-tree-taxonomy';

export const dynamic = 'force-dynamic';

export default async function LearnHubPage() {
  const summary: LearnHubProgressSummary = {
    learnedWords: 0,
    totalWords: MINDMAP_TOTAL_COUNTS.standardWordsBaseline,
    dueCardsToday: 0,
    readingCompleted: 0,
    readingTotal: 240,
    grammarMastered: 0,
    grammarTotal: 116,
  };

  if (isSupabaseConfigured()) {
    try {
      const { supabase, repositories } = createServerContainer();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const [stats, decks, cardsCount] = await Promise.all([
          repositories.profileRepository.getDashboardStats({
            id: user.id,
            email: user.email,
          }),
          repositories.deckRepository.findAccessibleDecks().catch(() => []),
          supabase
            .from('cards')
            .select('id', { count: 'exact', head: true })
            .then((r) => r.count ?? 0),
        ]);

        summary.learnedWords = stats.masteredWords + stats.learningWords;
        summary.dueCardsToday = stats.dueCardsToday;
        if (cardsCount > 0) {
          summary.totalWords = cardsCount;
        }

        const pillar = await loadDashboardPillarProgress({
          userId: user.id,
          decks,
        });

        let rDone = 0;
        let rTotal = 0;
        for (const m of READING_LEVEL_META) {
          rDone += pillar.readingByLevel[m.level]?.completed ?? 0;
          rTotal += pillar.readingByLevel[m.level]?.total ?? 0;
        }
        if (rTotal > 0) {
          summary.readingCompleted = rDone;
          summary.readingTotal = rTotal;
        }

        let gDone = 0;
        let gTotal = 0;
        for (const m of GRAMMAR_LEVEL_META) {
          gDone += pillar.grammarByLevel[m.level]?.completed ?? 0;
          gTotal += pillar.grammarByLevel[m.level]?.total ?? 0;
        }
        if (gTotal > 0) {
          summary.grammarMastered = gDone;
          summary.grammarTotal = gTotal;
        }
      }
    } catch {
      // Safe fallback to default counts
    }
  }

  return <LearnHubClient progress={summary} />;
}

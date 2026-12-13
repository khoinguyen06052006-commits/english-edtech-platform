import { CEFRLevel, Deck } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  computeMindmapBranchProgress,
  createEmptyPillarProgress,
  DashboardPillarProgress,
} from '@/shared/utils/pillar-progress';

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/**
 * Loads real per-user learning progress across all 3 core pillars:
 * - Card 1: Mindmap 8 branches (`user_card_progress`)
 * - Card 2: Graded Reading A1–C2 (`reading_passages` & `user_reading_progress`)
 * - Card 3: Grammar Studio A1–C2 (`grammar_topics` & `user_grammar_progress`)
 * Fails gracefully to clean zeroed defaults when tables aren't migrated or user is a guest.
 */
export async function loadDashboardPillarProgress(params: {
  userId: string | null;
  decks: Deck[];
}): Promise<DashboardPillarProgress> {
  const result = createEmptyPillarProgress();

  if (!isSupabaseConfigured()) {
    return result;
  }

  try {
    const { supabase } = createServerContainer();

    // 1. Card 1: Mindmap progress per branch (when authenticated)
    if (params.userId && params.decks.length > 0) {
      try {
        const { data: cardProgressRows } = await supabase
          .from('user_card_progress')
          .select('deck_id, status')
          .eq('user_id', params.userId)
          .neq('status', 'new');

        const learnedDeckIds = new Set<string>();
        for (const row of cardProgressRows ?? []) {
          if (row.deck_id) learnedDeckIds.add(row.deck_id);
        }
        result.mindmapByBranch = computeMindmapBranchProgress(
          params.decks,
          learnedDeckIds
        );
      } catch {
        // Non-blocking fallback
      }
    }

    // 2. Card 2: Reading Passages totals + User Reading Progress
    try {
      const { data: passageRows, error: passageErr } = await supabase
        .from('reading_passages')
        .select('id, cefr_level')
        .eq('is_public', true);

      if (!passageErr && passageRows && passageRows.length > 0) {
        const idToLevel = new Map<string, CEFRLevel>();
        const dbTotals = new Map<CEFRLevel, number>();
        for (const p of passageRows) {
          const lvl = p.cefr_level as CEFRLevel;
          if (!LEVELS.includes(lvl)) continue;
          idToLevel.set(p.id, lvl);
          dbTotals.set(lvl, (dbTotals.get(lvl) ?? 0) + 1);
        }

        for (const lvl of LEVELS) {
          const dbCount = dbTotals.get(lvl) ?? 0;
          if (dbCount > 0) {
            result.readingByLevel[lvl].total = Math.max(
              result.readingByLevel[lvl].total,
              dbCount
            );
          }
        }

        if (params.userId) {
          const { data: readingProgRows } = await supabase
            .from('user_reading_progress')
            .select('passage_id, status')
            .eq('user_id', params.userId)
            .eq('status', 'completed');

          for (const pr of readingProgRows ?? []) {
            const lvl = idToLevel.get(pr.passage_id);
            if (lvl) {
              result.readingByLevel[lvl].completed += 1;
            }
          }
        }
      }
    } catch {
      // Migration 0004_graded_reading_system not applied yet -> use curated baseline totals
    }

    // 3. Card 3: Grammar Topics totals + User Grammar Progress
    try {
      const { data: grammarRows, error: grammarErr } = await supabase
        .from('grammar_topics')
        .select('id, cefr_level')
        .eq('is_public', true);

      if (!grammarErr && grammarRows && grammarRows.length > 0) {
        const idToLevel = new Map<string, CEFRLevel>();
        const dbTotals = new Map<CEFRLevel, number>();
        for (const g of grammarRows) {
          const lvl = g.cefr_level as CEFRLevel;
          if (!LEVELS.includes(lvl)) continue;
          idToLevel.set(g.id, lvl);
          dbTotals.set(lvl, (dbTotals.get(lvl) ?? 0) + 1);
        }

        for (const lvl of LEVELS) {
          const dbCount = dbTotals.get(lvl) ?? 0;
          if (dbCount > 0) {
            result.grammarByLevel[lvl].total = Math.max(
              result.grammarByLevel[lvl].total,
              dbCount
            );
          }
        }

        if (params.userId) {
          const { data: grammarProgRows } = await supabase
            .from('user_grammar_progress')
            .select('topic_id, status')
            .eq('user_id', params.userId)
            .eq('status', 'mastered');

          for (const gp of grammarProgRows ?? []) {
            const lvl = idToLevel.get(gp.topic_id);
            if (lvl) {
              result.grammarByLevel[lvl].completed += 1;
            }
          }
        }
      }
    } catch {
      // Migration 0005_grammar_mastery_system not applied yet -> use 116-topic baseline totals
    }
  } catch (err) {
    console.warn('[loadDashboardPillarProgress Fallback]', err);
  }

  return result;
}

'use server';

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  countJournalWordsAndSentences,
  findMatchedTargetWords,
} from '@/domain/journal/journal-matcher';
import { createServerContainer } from '@/infrastructure/di/container';
import { JournalEntryRecord } from '@/infrastructure/queries/journal.queries';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export async function saveJournalEntryAction(input: {
  promptDate: string;
  cefrLevel: CEFRLevel;
  promptText: string;
  targetWords: string[];
  content: string;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  const trimmedContent = input.content.trim();
  if (!trimmedContent) {
    return {
      ok: false as const,
      error: 'Hãy viết ít nhất một câu tiếng Anh trước khi lưu nhé!',
    };
  }

  const safeLevel: CEFRLevel = VALID_LEVELS.includes(input.cefrLevel)
    ? input.cefrLevel
    : 'B1';
  const { wordCount } = countJournalWordsAndSentences(trimmedContent);
  const matchedWords = findMatchedTargetWords(trimmedContent, input.targetWords);
  const nowIso = new Date().toISOString();

  let persistedToDb = false;
  let savedEntry: JournalEntryRecord = {
    id: `local-journal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    promptDate: input.promptDate || nowIso.slice(0, 10),
    cefrLevel: safeLevel,
    promptText: input.promptText,
    targetWords: input.targetWords,
    content: trimmedContent,
    matchedWords,
    wordCount,
    createdAt: nowIso,
    source: 'local',
  };

  try {
    const container = createServerContainer();
    const { data, error } = await container.supabase
      .from('journal_entries')
      .insert({
        user_id: auth.user.id,
        prompt_date: savedEntry.promptDate,
        cefr_level: safeLevel,
        prompt_text: input.promptText,
        target_words: input.targetWords,
        content: trimmedContent,
        matched_words: matchedWords,
        word_count: wordCount,
      })
      .select('*')
      .single();

    if (!error && data) {
      persistedToDb = true;
      savedEntry = {
        id: data.id,
        promptDate: data.prompt_date,
        cefrLevel: safeLevel,
        promptText: data.prompt_text,
        targetWords: Array.isArray(data.target_words) ? data.target_words : [],
        content: data.content,
        matchedWords: Array.isArray(data.matched_words) ? data.matched_words : [],
        wordCount: data.word_count,
        createdAt: data.created_at,
        source: 'supabase',
      };
    }
  } catch {
    persistedToDb = false;
  }

  // Credit Streak & daily_study_logs when writing >= 15 words
  let streakDays: number | null = null;
  if (wordCount >= 15) {
    try {
      const scoreEstimate =
        input.targetWords.length > 0
          ? Math.max(
              70,
              Math.round((matchedWords.length / input.targetWords.length) * 100)
            )
          : 100;
      const stats = await recordStudyActivity(
        auth.user.id,
        Math.max(1, matchedWords.length + 1),
        scoreEstimate
      );
      streakDays = stats?.currentStreak ?? null;
    } catch {
      // Non-blocking streak sync
    }
  }

  return {
    ok: true as const,
    entry: savedEntry,
    persistedToDb,
    streakCredited: wordCount >= 15,
    streakDays,
  };
}

export async function deleteJournalEntryAction(entryId: string) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  if (entryId.startsWith('local-journal-')) {
    return { ok: true as const };
  }

  try {
    const container = createServerContainer();
    await container.supabase
      .from('journal_entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', auth.user.id);
    return { ok: true as const };
  } catch {
    return { ok: true as const };
  }
}

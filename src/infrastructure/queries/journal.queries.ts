import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { JournalTargetWord } from '@/shared/constants/journal-prompts';

export interface JournalEntryRecord {
  id: string;
  promptDate: string;
  cefrLevel: CEFRLevel;
  promptText: string;
  targetWords: string[];
  content: string;
  matchedWords: string[];
  wordCount: number;
  createdAt: string;
  source: 'supabase' | 'local';
}

export interface JournalWorkspaceData {
  userId: string;
  userDisplayName: string;
  userLevel: CEFRLevel;
  todayIso: string;
  sm2TargetPool: JournalTargetWord[];
  initialEntries: JournalEntryRecord[];
  dbAvailable: boolean;
}

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function normalizeCefr(raw: string | null | undefined): CEFRLevel {
  const upper = (raw ?? '').toUpperCase().trim() as CEFRLevel;
  return VALID_LEVELS.includes(upper) ? upper : 'B1';
}

export async function loadJournalWorkspaceData(): Promise<JournalWorkspaceData | null> {
  const player = await loadBasicGamePlayer();
  if (!player) return null;

  const container = createServerContainer();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [profileRes, progressRes] = await Promise.all([
    container.supabase
      .from('profiles')
      .select('current_level')
      .eq('id', player.userId)
      .maybeSingle(),
    container.supabase
      .from('user_card_progress')
      .select('card_id')
      .eq('user_id', player.userId)
      .order('next_review_at', { ascending: true })
      .limit(40),
  ]);

  const userLevel = normalizeCefr(profileRes.data?.current_level);

  // Pull user's active SM-2 cards first; if empty, sample public cards at user's CEFR level
  const sm2TargetPool: JournalTargetWord[] = [];
  const seenWords = new Set<string>();

  const cardIds = (progressRes.data ?? [])
    .map((r) => r.card_id)
    .filter((id): id is string => Boolean(id));

  if (cardIds.length > 0) {
    const { data: userCards } = await container.supabase
      .from('cards')
      .select('front_text, back_text, ipa')
      .in('id', cardIds.slice(0, 30));

    (userCards ?? []).forEach((c) => {
      const w = c.front_text?.trim();
      if (!w || w.length < 3 || w.split(/\s+/).length > 2) return;
      const key = w.toLowerCase();
      if (seenWords.has(key)) return;
      seenWords.add(key);
      sm2TargetPool.push({
        word: w,
        meaningVi: c.back_text?.trim() ?? '',
        ipa: c.ipa,
      });
    });
  }

  if (sm2TargetPool.length < 9) {
    const publicCards =
      await container.repositories.cardRepository.findPublicByLevels(
        [userLevel],
        30
      );
    publicCards.forEach((c) => {
      const w = c.frontText.trim();
      if (!w || w.length < 3 || w.split(/\s+/).length > 2) return;
      const key = w.toLowerCase();
      if (seenWords.has(key)) return;
      seenWords.add(key);
      sm2TargetPool.push({
        word: w,
        meaningVi: c.backText.trim(),
        ipa: c.ipa,
      });
    });
  }

  // Safely load journal_entries (gracefully falls back if migration 0006 not applied yet)
  let initialEntries: JournalEntryRecord[] = [];
  let dbAvailable = false;
  try {
    const { data: rows, error } = await container.supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', player.userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (!error && Array.isArray(rows)) {
      dbAvailable = true;
      initialEntries = rows.map((row) => ({
        id: row.id,
        promptDate: row.prompt_date,
        cefrLevel: normalizeCefr(row.cefr_level),
        promptText: row.prompt_text,
        targetWords: Array.isArray(row.target_words) ? row.target_words : [],
        content: row.content,
        matchedWords: Array.isArray(row.matched_words) ? row.matched_words : [],
        wordCount: row.word_count,
        createdAt: row.created_at,
        source: 'supabase',
      }));
    }
  } catch {
    dbAvailable = false;
  }

  return {
    userId: player.userId,
    userDisplayName: player.userDisplayName,
    userLevel,
    todayIso,
    sm2TargetPool,
    initialEntries,
    dbAvailable,
  };
}

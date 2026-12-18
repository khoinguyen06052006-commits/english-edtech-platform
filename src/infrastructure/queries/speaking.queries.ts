import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { ReadingParagraph } from '@/core/entities/reading.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { CURATED_SENTENCE_FALLBACKS } from '@/domain/games/sentence-builder-engine';

export interface SpeakingPracticeSentence {
  id: string;
  source: 'flashcard' | 'reading';
  text: string;
  translationVi: string;
  cefrLevel: CEFRLevel;
  deckId?: string;
  sourceTitle: string;
  highlightWord?: string;
  ipa?: string | null;
}

export interface SpeakingStudioData {
  userId: string;
  userDisplayName: string;
  flashcardSentences: SpeakingPracticeSentence[];
  readingSentences: SpeakingPracticeSentence[];
  decks: Array<{ id: string; title: string; cefrLevel: CEFRLevel }>;
}

const VALID_CEFR: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function normalizeLevel(raw: string | null | undefined): CEFRLevel {
  const upper = (raw ?? '').toUpperCase().trim() as CEFRLevel;
  return VALID_CEFR.includes(upper) ? upper : 'B1';
}

function splitSentences(text: string): string[] {
  return text
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function loadSpeakingPracticeData(): Promise<SpeakingStudioData | null> {
  const player = await loadBasicGamePlayer();
  if (!player) return null;

  const container = createServerContainer();
  const [decksRes, cardsRes, passagesRes] = await Promise.all([
    container.supabase
      .from('decks')
      .select('id, title, cefr_level')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(120),
    container.supabase
      .from('cards')
      .select(
        'id, deck_id, front_text, ipa, example_sentence, example_translation'
      )
      .not('example_sentence', 'is', null)
      .limit(220),
    container.supabase
      .from('reading_passages')
      .select('id, title, cefr_level, paragraphs')
      .eq('is_public', true)
      .limit(40),
  ]);

  const deckMetaMap = new Map<
    string,
    { id: string; title: string; cefrLevel: CEFRLevel }
  >();
  (decksRes.data ?? []).forEach((d) => {
    deckMetaMap.set(d.id, {
      id: d.id,
      title: d.title,
      cefrLevel: normalizeLevel(d.cefr_level),
    });
  });

  const flashcardSentences: SpeakingPracticeSentence[] = [];
  const seenFlash = new Set<string>();

  (cardsRes.data ?? []).forEach((c) => {
    const text = (c.example_sentence ?? '').trim().replace(/\s+/g, ' ');
    if (!text) return;
    const words = text.split(' ').filter(Boolean);
    if (words.length < 4 || words.length > 24) return;
    const key = text.toLowerCase();
    if (seenFlash.has(key)) return;
    seenFlash.add(key);

    const meta = deckMetaMap.get(c.deck_id);
    flashcardSentences.push({
      id: `spk-card-${c.id}`,
      source: 'flashcard',
      text,
      translationVi: (c.example_translation ?? '').trim(),
      cefrLevel: meta?.cefrLevel ?? 'B1',
      deckId: c.deck_id,
      sourceTitle: meta?.title ?? `Từ vựng: ${c.front_text}`,
      highlightWord: c.front_text,
      ipa: c.ipa,
    });
  });

  if (flashcardSentences.length < 8) {
    CURATED_SENTENCE_FALLBACKS.forEach((item) => {
      const key = item.english.toLowerCase();
      if (seenFlash.has(key)) return;
      seenFlash.add(key);
      flashcardSentences.push({
        id: `spk-fb-${item.id}`,
        source: 'flashcard',
        text: item.english,
        translationVi: item.vietnamese,
        cefrLevel: normalizeLevel(item.cefrLevel),
        sourceTitle: item.sourceLabel,
      });
    });
  }

  const readingSentences: SpeakingPracticeSentence[] = [];
  const seenRead = new Set<string>();

  (passagesRes.data ?? []).forEach((p) => {
    const paragraphs = Array.isArray(p.paragraphs)
      ? (p.paragraphs as unknown as ReadingParagraph[])
      : [];
    const level = normalizeLevel(p.cefr_level);

    for (let i = 0; i < paragraphs.length; i += 1) {
      const para = paragraphs[i];
      if (!para?.text) continue;
      const enParts = splitSentences(para.text);
      const viParts = splitSentences(para.translation_vi ?? '');
      for (let s = 0; s < enParts.length; s += 1) {
        const text = enParts[s].replace(/\s+/g, ' ');
        const words = text.split(' ').filter(Boolean);
        if (words.length < 5 || words.length > 24) continue;
        const key = text.toLowerCase();
        if (seenRead.has(key)) continue;
        seenRead.add(key);

        readingSentences.push({
          id: `spk-read-${p.id}-${i}-${s}`,
          source: 'reading',
          text,
          translationVi:
            enParts.length === viParts.length
              ? viParts[s] ?? ''
              : para.translation_vi ?? '',
          cefrLevel: level,
          sourceTitle: p.title,
        });
      }
    }
  });

  if (readingSentences.length < 6) {
    CURATED_SENTENCE_FALLBACKS.slice(0, 8).forEach((item) => {
      readingSentences.push({
        id: `spk-read-fb-${item.id}`,
        source: 'reading',
        text: item.english,
        translationVi: item.vietnamese,
        cefrLevel: normalizeLevel(item.cefrLevel),
        sourceTitle: item.sourceLabel,
      });
    });
  }

  // Only list decks that actually appear in flashcardSentences
  const activeDeckIds = new Set(
    flashcardSentences.map((s) => s.deckId).filter(Boolean)
  );
  const decks = Array.from(deckMetaMap.values()).filter((d) =>
    activeDeckIds.has(d.id)
  );

  return {
    userId: player.userId,
    userDisplayName: player.userDisplayName,
    flashcardSentences,
    readingSentences,
    decks,
  };
}

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  CURATED_PLACEMENT_FALLBACK_BANK,
  PLACEMENT_CEFR_ORDER,
  PlacementQuestion,
} from '@/domain/assessment/placement-engine';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadBasicGamePlayer } from '@/infrastructure/queries/game.queries';
import { fetchGrammarCatalogData } from '@/infrastructure/queries/grammar.queries';

export interface PlacementTestData {
  userId: string;
  userDisplayName: string;
  questionBank: PlacementQuestion[];
  sourceSummary: {
    vocabPoolCount: number;
    grammarPoolCount: number;
    listeningPoolCount: number;
  };
}

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function normalizeCefr(raw: string | null | undefined): CEFRLevel {
  const upper = (raw ?? '').toUpperCase().trim() as CEFRLevel;
  return PLACEMENT_CEFR_ORDER.includes(upper) ? upper : 'B1';
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function loadPlacementTestData(): Promise<PlacementTestData | null> {
  const player = await loadBasicGamePlayer();
  if (!player) {
    return null;
  }

  const container = createServerContainer();
  const [decksRes, cardsRes, grammarCatalog] = await Promise.all([
    container.supabase
      .from('decks')
      .select('id, cefr_level')
      .eq('is_public', true)
      .limit(250),
    container.supabase
      .from('cards')
      .select(
        'id, deck_id, front_text, back_text, ipa, example_sentence, example_translation'
      )
      .limit(360),
    fetchGrammarCatalogData(),
  ]);

  const deckLevelMap = new Map<string, CEFRLevel>();
  (decksRes.data ?? []).forEach((d) => {
    deckLevelMap.set(d.id, normalizeCefr(d.cefr_level));
  });

  const validCards = (cardsRes.data ?? []).filter(
    (c) =>
      c.front_text &&
      c.back_text &&
      c.front_text.trim().length >= 2 &&
      c.back_text.trim().length >= 2
  );

  const generatedQuestions: PlacementQuestion[] = [];
  const usedPrompts = new Set<string>();

  // 1. Vocabulary contextual & meaning questions across A1-C2 from public.cards
  const cardsByLevel = new Map<CEFRLevel, typeof validCards>();
  PLACEMENT_CEFR_ORDER.forEach((lvl) => cardsByLevel.set(lvl, []));
  validCards.forEach((c) => {
    const lvl = deckLevelMap.get(c.deck_id) ?? 'B1';
    cardsByLevel.get(lvl)?.push(c);
  });

  const allMeanings = validCards.map((c) => c.back_text.trim());
  const allWords = validCards.map((c) => c.front_text.trim());

  PLACEMENT_CEFR_ORDER.forEach((lvl) => {
    const bucket = shuffle(cardsByLevel.get(lvl) ?? []).slice(0, 12);
    for (let i = 0; i < bucket.length; i += 1) {
      const card = bucket[i];
      const word = card.front_text.trim();
      const meaning = card.back_text.trim();

      // Prefer contextual blank if example_sentence cleanly includes the word
      const sentence = (card.example_sentence ?? '').trim();
      const regex = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i');
      if (sentence && regex.test(sentence) && allWords.length >= 8) {
        const blanked = sentence.replace(regex, '________');
        if (!usedPrompts.has(blanked)) {
          const distractors = shuffle(
            allWords.filter(
              (w) => w.toLowerCase() !== word.toLowerCase() && w.length >= 2
            )
          ).slice(0, 3);
          if (distractors.length === 3) {
            usedPrompts.add(blanked);
            generatedQuestions.push({
              id: `pl-db-vctx-${card.id}`,
              skill: 'vocab',
              cefrLevel: lvl,
              prompt: `Chọn từ phù hợp nhất cho ngữ cảnh: "${blanked}"`,
              subPrompt: card.example_translation
                ? `Gợi ý nghĩa câu: ${card.example_translation}`
                : undefined,
              options: shuffle([word, ...distractors]),
              correctAnswer: word,
              explanationVi: `${word}${card.ipa ? ` (${card.ipa})` : ''}: ${meaning}.`,
            });
            continue;
          }
        }
      }

      // Fallback to direct meaning question
      const prompt = `Chọn nghĩa tiếng Việt đúng nhất của từ "${word}"${
        card.ipa ? ` (${card.ipa})` : ''
      }:`;
      if (!usedPrompts.has(prompt) && allMeanings.length >= 8) {
        const distractors = shuffle(
          allMeanings.filter(
            (m) => m.toLowerCase() !== meaning.toLowerCase()
          )
        ).slice(0, 3);
        if (distractors.length === 3) {
          usedPrompts.add(prompt);
          generatedQuestions.push({
            id: `pl-db-vdef-${card.id}`,
            skill: 'vocab',
            cefrLevel: lvl,
            prompt,
            options: shuffle([meaning, ...distractors]),
            correctAnswer: meaning,
            explanationVi: `"${word}" có nghĩa là: ${meaning}.${
              sentence ? ` Ví dụ: "${sentence}".` : ''
            }`,
          });
        }
      }
    }
  });

  // 2. Grammar questions directly from public.grammar_topics exercises across A1-C2
  const grammarTopicsByLevel = new Map<
    CEFRLevel,
    typeof grammarCatalog.topics
  >();
  PLACEMENT_CEFR_ORDER.forEach((lvl) => grammarTopicsByLevel.set(lvl, []));
  grammarCatalog.topics.forEach((t) => {
    grammarTopicsByLevel.get(t.cefrLevel)?.push(t);
  });

  PLACEMENT_CEFR_ORDER.forEach((lvl) => {
    const topics = shuffle(grammarTopicsByLevel.get(lvl) ?? []);
    let addedForLevel = 0;
    for (let i = 0; i < topics.length && addedForLevel < 8; i += 1) {
      const topic = topics[i];
      const eligibleExercises = (topic.exercises ?? []).filter(
        (ex) =>
          (ex.type === 'fill_blank' || ex.type === 'error_correction') &&
          Array.isArray(ex.options) &&
          ex.options.length >= 2 &&
          Boolean(ex.correct_answer) &&
          ex.options.includes(ex.correct_answer)
      );
      if (eligibleExercises.length === 0) continue;
      const ex =
        eligibleExercises[Math.floor(Math.random() * eligibleExercises.length)];
      if (usedPrompts.has(ex.prompt)) continue;
      usedPrompts.add(ex.prompt);
      generatedQuestions.push({
        id: `pl-db-g-${topic.code}-${ex.id}`,
        skill: 'grammar',
        cefrLevel: lvl,
        prompt: ex.prompt,
        subPrompt: `Chủ điểm: ${topic.titleVi}`,
        options: shuffle(ex.options.slice(0, 4)),
        correctAnswer: ex.correct_answer,
        explanationVi:
          ex.explanation_vi ||
          `${topic.titleEn} (${topic.formula}): Đáp án đúng là "${ex.correct_answer}".`,
      });
      addedForLevel += 1;
    }
  });

  // 3. Listening questions from cards with bilingual example sentences across A1-C2
  const allTranslations = validCards
    .map((c) => (c.example_translation ?? '').trim())
    .filter((t) => t.length >= 10);

  PLACEMENT_CEFR_ORDER.forEach((lvl) => {
    const listenCards = shuffle(
      (cardsByLevel.get(lvl) ?? []).filter(
        (c) =>
          (c.example_sentence ?? '').trim().length >= 16 &&
          (c.example_translation ?? '').trim().length >= 10
      )
    ).slice(0, 8);

    for (let i = 0; i < listenCards.length; i += 1) {
      const card = listenCards[i];
      const en = (card.example_sentence ?? '').trim();
      const vi = (card.example_translation ?? '').trim();
      if (usedPrompts.has(en) || allTranslations.length < 6) continue;
      const distractors = shuffle(
        allTranslations.filter((t) => t.toLowerCase() !== vi.toLowerCase())
      ).slice(0, 3);
      if (distractors.length < 3) continue;
      usedPrompts.add(en);
      generatedQuestions.push({
        id: `pl-db-l-${card.id}`,
        skill: 'listening',
        cefrLevel: lvl,
        prompt: 'Nghe câu tiếng Anh sau và chọn bản dịch phù hợp nhất:',
        audioText: en,
        options: shuffle([vi, ...distractors]),
        correctAnswer: vi,
        explanationVi: `Câu nghe: "${en}" → ${vi}`,
      });
    }
  });

  // Merge DB questions with curated fallback bank so every level A1-C2 is well covered
  const questionBank: PlacementQuestion[] = [
    ...generatedQuestions,
    ...CURATED_PLACEMENT_FALLBACK_BANK,
  ];

  return {
    userId: player.userId,
    userDisplayName: player.userDisplayName,
    questionBank,
    sourceSummary: {
      vocabPoolCount: questionBank.filter((q) => q.skill === 'vocab').length,
      grammarPoolCount: questionBank.filter((q) => q.skill === 'grammar')
        .length,
      listeningPoolCount: questionBank.filter((q) => q.skill === 'listening')
        .length,
    },
  };
}

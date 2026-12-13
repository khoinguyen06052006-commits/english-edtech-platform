import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  cleanSynonymsForCard,
  inferPartOfSpeechFromCard,
  normalizePartOfSpeechTag,
  ValidPartOfSpeech,
} from '../src/core/services/vocab-sanitization.service';
import {
  buildCardExplanationVi,
  buildSynonymContextMaps,
  buildValidatedSynonymQuestionData,
  SynonymCardLike,
} from '../src/application/use-cases/quiz/generate-vocab-quiz.use-case';
import { CEFRLevel } from '../src/core/entities/flashcard.entity';

interface CardDbRow {
  id: string;
  deck_id: string;
  front_text: string;
  back_text: string;
  ipa: string | null;
  part_of_speech: string | null;
  example_sentence: string | null;
  example_translation: string | null;
  usage_note: string | null;
  synonyms: string[] | null;
}

interface DeckLevelRow {
  id: string;
  cefr_level: CEFRLevel | null;
}

interface QuestionOptionJson {
  id?: string;
  text?: string;
}

interface QuestionDbRow {
  id: string;
  quiz_id: string;
  question_type: string;
  prompt: string;
  passage: string | null;
  audio_url: string | null;
  question_data: { options?: QuestionOptionJson[] } | null;
  correct_answer: { optionId?: string } | null;
  explanation: string | null;
  grammar_topic: string | null;
  points: number;
  order_index: number;
}

function loadEnvLocal(): void {
  const candidates = ['.env.local', '.env'];
  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function shuffleLocal<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const all: T[] = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await fetchPage(from, to);
    if (error) {
      throw new Error(error.message);
    }
    const rows = data ?? [];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return all;
}

function extractTargetWordFromPrompt(prompt: string): string | null {
  const match = prompt.match(/"([^"]+)"/);
  if (!match?.[1]) return null;
  const word = match[1].trim().toLowerCase();
  return word || null;
}

function isSynonymQuestionBroken(
  q: QuestionDbRow,
  card: SynonymCardLike,
  wordPosLookup: Map<string, Set<ValidPartOfSpeech>>,
  sharedSynonymLookup: Map<string, Set<string>>
): boolean {
  const options = q.question_data?.options ?? [];
  if (options.length !== 4) return true;

  const optionTexts = options.map((o) => (o.text ?? '').trim()).filter(Boolean);
  if (optionTexts.length !== 4) return true;

  const uniqueTexts = new Set(optionTexts.map((t) => t.toLowerCase()));
  if (uniqueTexts.size !== 4) return true;

  const frontLower = card.frontText.trim().toLowerCase();
  if (uniqueTexts.has(frontLower)) return true;

  const correctOptionId = q.correct_answer?.optionId;
  const correctOpt = options.find((o) => o.id === correctOptionId);
  if (!correctOpt?.text) return true;

  const cardPos = normalizePartOfSpeechTag(card.partOfSpeech, card.frontText);
  if (!cardPos) return true;

  const cleanSyns = new Set(
    (card.synonyms ?? []).map((s) => s.trim().toLowerCase())
  );

  let validSynMatchesInOptions = 0;
  for (const opt of options) {
    const optLower = (opt.text ?? '').trim().toLowerCase();
    if (cleanSyns.has(optLower)) {
      validSynMatchesInOptions++;
    }
    if (opt.id !== correctOptionId) {
      const owners = sharedSynonymLookup.get(optLower);
      if (owners && owners.has(frontLower)) return true;

      const optPosSet = wordPosLookup.get(optLower);
      if (optPosSet && optPosSet.size > 0 && !optPosSet.has(cardPos)) {
        return true;
      }
    }
  }

  if (validSynMatchesInOptions > 1) return true;

  if (
    !q.explanation ||
    !q.explanation.includes('Phân biệt các phương án nhiễu')
  ) {
    return true;
  }

  if (!q.prompt.includes('nghĩa:')) {
    return true;
  }

  return false;
}

async function main() {
  loadEnvLocal();

  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const skipQuestions = args.includes('--skip-questions');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error(
      '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(
    `🔍 Bắt đầu rà soát part_of_speech & synonyms (${dryRun ? 'DRY RUN - không ghi DB' : 'LIVE UPDATE'})...`
  );

  const decks = await fetchAllRows<DeckLevelRow>(async (from, to) => {
    const res = await supabase
      .from('decks')
      .select('id, cefr_level')
      .range(from, to);
    return { data: res.data as DeckLevelRow[] | null, error: res.error };
  });

  const deckLevelMap = new Map<string, CEFRLevel | null>();
  for (const d of decks) {
    deckLevelMap.set(d.id, d.cefr_level);
  }

  const cards = await fetchAllRows<CardDbRow>(async (from, to) => {
    const res = await supabase
      .from('cards')
      .select(
        'id, deck_id, front_text, back_text, ipa, part_of_speech, example_sentence, example_translation, usage_note, synonyms'
      )
      .range(from, to);
    return { data: res.data as CardDbRow[] | null, error: res.error };
  });

  console.log(`📚 Đã tải ${cards.length} thẻ từ public.cards.`);

  // Pass 1: Infer normalized part_of_speech for every card
  const inferredPosById = new Map<string, ValidPartOfSpeech>();
  const wordPosLookup = new Map<string, Set<ValidPartOfSpeech>>();

  for (const row of cards) {
    const newPos = inferPartOfSpeechFromCard({
      frontText: row.front_text,
      backText: row.back_text,
      partOfSpeech: row.part_of_speech,
      exampleSentence: row.example_sentence,
    });
    inferredPosById.set(row.id, newPos);

    const key = row.front_text.trim().toLowerCase();
    if (key) {
      let set = wordPosLookup.get(key);
      if (!set) {
        set = new Set<ValidPartOfSpeech>();
        wordPosLookup.set(key, set);
      }
      set.add(newPos);
    }
  }

  // Pass 2: Clean synonyms using inferred POS and build card updates
  const posChanges: Array<{
    id: string;
    front_text: string;
    back_text: string;
    old_pos: string | null;
    new_pos: ValidPartOfSpeech;
  }> = [];

  const synChanges: Array<{
    id: string;
    front_text: string;
    old_synonyms: string[];
    new_synonyms: string[];
  }> = [];

  const cardsToUpdate: Array<{
    id: string;
    part_of_speech: ValidPartOfSpeech;
    synonyms: string[];
  }> = [];

  const cleanedCardEntities: SynonymCardLike[] = [];

  for (const row of cards) {
    const oldPos = row.part_of_speech;
    const newPos = inferredPosById.get(row.id)!;
    const oldSyns = Array.isArray(row.synonyms) ? row.synonyms : [];
    const newSyns = cleanSynonymsForCard({
      frontText: row.front_text,
      partOfSpeech: newPos,
      synonyms: oldSyns,
      wordPosLookup,
    });

    const posChanged = (oldPos ?? '').trim() !== newPos;
    const synChanged = !arraysEqual(oldSyns, newSyns);

    if (posChanged) {
      posChanges.push({
        id: row.id,
        front_text: row.front_text,
        back_text: row.back_text,
        old_pos: oldPos,
        new_pos: newPos,
      });
    }

    if (synChanged) {
      synChanges.push({
        id: row.id,
        front_text: row.front_text,
        old_synonyms: oldSyns,
        new_synonyms: newSyns,
      });
    }

    if (posChanged || synChanged) {
      cardsToUpdate.push({
        id: row.id,
        part_of_speech: newPos,
        synonyms: newSyns,
      });
    }

    cleanedCardEntities.push({
      id: row.id,
      frontText: row.front_text,
      backText: row.back_text,
      ipa: row.ipa,
      partOfSpeech: newPos,
      cefrLevel: deckLevelMap.get(row.deck_id) ?? null,
      exampleSentence: row.example_sentence,
      exampleTranslation: row.example_translation,
      usageNote: row.usage_note,
      synonyms: newSyns,
    });
  }

  console.log(`\n=== BÁO CÁO CHUẨN HÓA PART OF SPEECH (${posChanges.length} thẻ) ===`);
  for (const item of posChanges.slice(0, 120)) {
    console.log(
      `${item.front_text} | ${item.back_text} | ${item.old_pos ?? 'null'} -> ${item.new_pos}`
    );
  }
  if (posChanges.length > 120) {
    console.log(`... và ${posChanges.length - 120} thẻ khác (xem file JSON report).`);
  }

  console.log(`\n=== BÁO CÁO LÀM SẠCH SYNONYMS (${synChanges.length} thẻ) ===`);
  for (const item of synChanges.slice(0, 50)) {
    console.log(
      `${item.front_text} | [${item.old_synonyms.join(', ')}] -> [${item.new_synonyms.join(', ')}]`
    );
  }
  if (synChanges.length > 50) {
    console.log(`... và ${synChanges.length - 50} thẻ khác (xem file JSON report).`);
  }

  if (!dryRun && cardsToUpdate.length > 0) {
    console.log(`\n💾 Đang cập nhật ${cardsToUpdate.length} thẻ lên Supabase...`);
    const concurrency = 20;
    let updatedCount = 0;

    for (let i = 0; i < cardsToUpdate.length; i += concurrency) {
      const batch = cardsToUpdate.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (item) => {
          const { error } = await supabase
            .from('cards')
            .update({
              part_of_speech: item.part_of_speech,
              synonyms: item.synonyms,
            })
            .eq('id', item.id);

          if (error) {
            throw new Error(`Lỗi cập nhật card ${item.id}: ${error.message}`);
          }
          updatedCount++;
        })
      );
    }
    console.log(
      `✅ Đã cập nhật thành công ${updatedCount} thẻ (chỉ cột part_of_speech & synonyms).`
    );
  }

  // Pass 3: Audit & repair existing broken synonym questions in public.questions
  let repairedQuestionsCount = 0;
  let convertedQuestionsCount = 0;

  if (!skipQuestions) {
    const questions = await fetchAllRows<QuestionDbRow>(async (from, to) => {
      const res = await supabase
        .from('questions')
        .select('*')
        .eq('question_type', 'multiple_choice')
        .range(from, to);
      return { data: res.data as QuestionDbRow[] | null, error: res.error };
    });

    const synonymQuestions = questions.filter(
      (q) =>
        (q.grammar_topic ?? '').toLowerCase().includes('đồng nghĩa') ||
        (q.grammar_topic ?? '').toLowerCase().includes('synonym') ||
        q.prompt.toLowerCase().includes('đồng nghĩa') ||
        q.prompt.toLowerCase().includes('synonym')
    );

    console.log(
      `\n📝 Kiểm tra ${synonymQuestions.length} câu hỏi từ đồng nghĩa hiện có trong public.questions...`
    );

    const synonymContext = buildSynonymContextMaps(cleanedCardEntities);
    const viFallbackPool = cleanedCardEntities.map((c) => c.backText).filter(Boolean);

    for (const q of synonymQuestions) {
      const targetWord = extractTargetWordFromPrompt(q.prompt);
      if (!targetWord) continue;

      const card = synonymContext.cardByWordMap.get(targetWord)?.[0];
      if (!card) continue;

      const broken = isSynonymQuestionBroken(
        q,
        card,
        synonymContext.wordPosLookup,
        synonymContext.sharedSynonymLookup
      );
      if (!broken) continue;

      const repaired = buildValidatedSynonymQuestionData({
        card,
        distractorPoolCards: cleanedCardEntities,
        wordPosLookup: synonymContext.wordPosLookup,
        cardByWordMap: synonymContext.cardByWordMap,
        sharedSynonymLookup: synonymContext.sharedSynonymLookup,
      });

      let nextPrompt: string;
      let nextQuestionData: { options: Array<{ id: string; text: string }> };
      let nextCorrectAnswer: { optionId: string };
      let nextExplanation: string;
      let nextGrammarTopic: string;

      if (repaired) {
        const optionIds = ['A', 'B', 'C', 'D'];
        const rawOptions = shuffleLocal([
          { text: repaired.correctSynonym, isCorrect: true },
          ...repaired.distractorTexts.map((t) => ({ text: t, isCorrect: false })),
        ]);
        const options = rawOptions.map((item, idx) => ({
          id: optionIds[idx]!,
          text: item.text,
        }));
        const correctIdx = rawOptions.findIndex((item) => item.isCorrect);

        nextPrompt = repaired.prompt;
        nextQuestionData = { options };
        nextCorrectAnswer = { optionId: optionIds[correctIdx]! };
        nextExplanation = repaired.explanation;
        nextGrammarTopic = 'Từ đồng nghĩa (Synonyms)';
        repairedQuestionsCount++;
      } else {
        const cardMeaningLower = card.backText.trim().toLowerCase();
        const viDistractors: string[] = [];
        const seenVi = new Set<string>([cardMeaningLower]);
        for (const cand of shuffleLocal(viFallbackPool)) {
          const candLower = cand.trim().toLowerCase();
          if (!candLower || seenVi.has(candLower)) continue;
          seenVi.add(candLower);
          viDistractors.push(cand.trim());
          if (viDistractors.length >= 3) break;
        }
        if (viDistractors.length < 3) continue;

        const optionIds = ['A', 'B', 'C', 'D'];
        const rawOptions = shuffleLocal([
          { text: card.backText.trim(), isCorrect: true },
          ...viDistractors.map((t) => ({ text: t, isCorrect: false })),
        ]);
        const options = rawOptions.map((item, idx) => ({
          id: optionIds[idx]!,
          text: item.text,
        }));
        const correctIdx = rawOptions.findIndex((item) => item.isCorrect);

        nextPrompt = `Chọn nghĩa tiếng Việt đúng nhất của từ "${card.frontText}"${
          card.ipa ? ` ${card.ipa}` : ''
        }${card.partOfSpeech ? ` (${card.partOfSpeech})` : ''}:`;
        nextQuestionData = { options };
        nextCorrectAnswer = { optionId: optionIds[correctIdx]! };
        nextExplanation = buildCardExplanationVi(card);
        nextGrammarTopic = card.partOfSpeech
          ? `Từ vựng · ${card.partOfSpeech}`
          : 'Từ vựng';
        convertedQuestionsCount++;
      }

      if (!dryRun) {
        const { error } = await supabase
          .from('questions')
          .update({
            prompt: nextPrompt,
            question_data: nextQuestionData,
            correct_answer: nextCorrectAnswer,
            explanation: nextExplanation,
            grammar_topic: nextGrammarTopic,
          })
          .eq('id', q.id);

        if (error) {
          throw new Error(`Lỗi cập nhật question ${q.id}: ${error.message}`);
        }
      }
    }

    console.log(
      `🛠️ Câu hỏi từ đồng nghĩa: sửa lại ${repairedQuestionsCount} câu, chuyển sang Anh->Việt ${convertedQuestionsCount} câu.`
    );
  }

  const cacheDir = path.resolve(process.cwd(), 'scripts/.cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const reportPath = path.join(cacheDir, 'audit-pos-synonyms-report.json');
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        dryRun,
        totalCards: cards.length,
        posChangesCount: posChanges.length,
        synChangesCount: synChanges.length,
        repairedQuestionsCount,
        convertedQuestionsCount,
        posChanges,
        synChanges,
      },
      null,
      2
    ),
    'utf-8'
  );

  console.log(`\n📄 Đã lưu báo cáo chi tiết tại: ${reportPath}`);
}

main().catch((err) => {
  console.error('❌ Lỗi khi chạy audit-fix-pos-and-synonyms:', err);
  process.exit(1);
});

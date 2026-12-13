import { parseArgs } from 'node:util';
import { config as loadEnv } from 'dotenv';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Database } from '../src/infrastructure/supabase/database.types';

loadEnv({ path: '.env.local' });
loadEnv();

// ----------------------------------------------------------------------------
// 1. CLI ARGUMENTS & ZOD VALIDATION
// ----------------------------------------------------------------------------

const LevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'ALL']);
type DeckLevel = z.infer<typeof LevelSchema>;

const GoalSchema = z.enum(['vocabulary', 'grammar', 'exam_prep']);
type LearningGoal = z.infer<typeof GoalSchema>;

const CliArgsSchema = z.object({
  topic: z.string().trim().min(2, 'topic phải có ít nhất 2 ký tự'),
  level: LevelSchema,
  count: z.coerce
    .number()
    .int()
    .min(1, 'count tối thiểu là 1')
    .max(50, 'count tối đa là 50'),
  deckSlug: z.string().trim().min(2).optional(),
  goal: GoalSchema.optional(),
  dryRun: z.boolean().default(false),
});

const VocabCardOutputSchema = z.object({
  word: z.string().trim().min(1),
  ipa: z.string().trim().min(1),
  part_of_speech: z.enum([
    'noun',
    'verb',
    'adjective',
    'adverb',
    'preposition',
    'conjunction',
    'pronoun',
    'interjection',
    'determiner',
    'phrasal_verb',
    'phrase',
    'collocation',
    'idiom',
  ]),
  meaning_vi: z.string().trim().min(1),
  example_en: z.string().trim().min(5),
  example_vi: z.string().trim().min(5),
  synonyms: z.array(z.string().trim().min(1)).min(1),
  usage_note: z.string().trim().min(1),
});

const GeminiVocabResponseSchema = z.object({
  deck_title: z.string().trim().min(3),
  deck_description: z.string().trim().min(5),
  cards: z.array(VocabCardOutputSchema).min(1),
});

type VocabCardOutput = z.infer<typeof VocabCardOutputSchema>;

// ----------------------------------------------------------------------------
// 2. HELPERS
// ----------------------------------------------------------------------------

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 56);
}

function normalizeWordKey(word: string): string {
  return word.trim().replace(/\s+/g, ' ').toLowerCase();
}

function inferDeckMetadata(
  topic: string,
  explicitGoal?: LearningGoal
): { goal: LearningGoal; examTag: string | null } {
  const upper = topic.toUpperCase();
  const examTag = upper.includes('IELTS')
    ? 'IELTS'
    : upper.includes('TOEIC')
    ? 'TOEIC'
    : upper.includes('THPT')
    ? 'THPTQG'
    : null;

  if (explicitGoal) {
    return { goal: explicitGoal, examTag };
  }
  if (examTag) {
    return { goal: 'exam_prep', examTag };
  }
  if (upper.includes('GRAMMAR') || upper.includes('NGỮ PHÁP')) {
    return { goal: 'grammar', examTag: null };
  }
  return { goal: 'vocabulary', examTag: null };
}

function buildGeminiVocabPrompt(params: {
  topic: string;
  level: DeckLevel;
  neededCount: number;
  excludedWords: string[];
}): string {
  const exclusionSection =
    params.excludedWords.length > 0
      ? `\nQUAN TRỌNG — CHỐNG TRÙNG LẶP: Tuyệt đối KHÔNG sinh lại bất kỳ từ/cụm từ nào trong danh sách đã tồn tại sau đây:\n${params.excludedWords
          .slice(0, 150)
          .map((w) => `- ${w}`)
          .join('\n')}\n`
      : '';

  return `Bạn là Chuyên gia ngôn ngữ học tiếng Anh và Biên tập viên từ điển Anh-Việt hàng đầu.
Hãy tạo bộ từ vựng tiếng Anh chất lượng cao theo thông số:
- Chủ đề (topic): "${params.topic}"
- Trình độ CEFR: ${params.level}
- Số lượng thẻ cần sinh: ĐÚNG ${params.neededCount} từ/cụm từ khác nhau (không trùng lặp nhau).
${exclusionSection}
Yêu cầu chi tiết cho từng trường:
- deck_title: Tên bộ thẻ tiếng Việt tự nhiên kèm trình độ (ví dụ: "Từ vựng ${params.topic} (${params.level})").
- deck_description: Mô tả ngắn 1 câu bằng tiếng Việt về mục tiêu bộ thẻ.
- Mỗi phần tử trong "cards":
  1. word: Từ vựng, cụm từ hoặc phrasal verb đắt giá sát chủ đề "${params.topic}" và trình độ ${params.level}.
  2. ipa: Phiên âm IPA chuẩn Anh-Mỹ (General American), bọc trong dấu gạch chéo /.../.
  3. part_of_speech: Một trong các giá trị chuẩn: "noun", "verb", "adjective", "adverb", "phrasal_verb", "phrase", "collocation".
  4. meaning_vi: Nghĩa tiếng Việt sát ngữ cảnh, rõ ràng, tự nhiên.
  5. example_en: Câu ví dụ tiếng Anh thực tế, tự nhiên minh họa cách dùng chuẩn.
  6. example_vi: Bản dịch tiếng Việt chính xác, mượt mà của câu ví dụ.
  7. synonyms: Mảng từ 2 đến 4 từ/cụm từ đồng nghĩa tiếng Anh hữu ích.
  8. usage_note: Ghi chú ngắn gọn bằng tiếng Việt về collocation, giới từ đi kèm hoặc lỗi hay gặp.`;
}

// ----------------------------------------------------------------------------
// 3. GEMINI STRUCTURED JSON OUTPUT CLIENT
// ----------------------------------------------------------------------------

async function callGeminiVocabularyGenerator(params: {
  topic: string;
  level: DeckLevel;
  neededCount: number;
  excludedWords: string[];
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Thiếu GEMINI_API_KEY trong file .env.local hoặc biến môi trường.'
    );
  }

  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(apiKey);

  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.45,
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          deck_title: { type: SchemaType.STRING },
          deck_description: { type: SchemaType.STRING },
          cards: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                word: { type: SchemaType.STRING },
                ipa: { type: SchemaType.STRING },
                part_of_speech: {
                  type: SchemaType.STRING,
                  format: 'enum',
                  enum: [
                    'noun',
                    'verb',
                    'adjective',
                    'adverb',
                    'preposition',
                    'conjunction',
                    'pronoun',
                    'interjection',
                    'determiner',
                    'phrasal_verb',
                    'phrase',
                    'collocation',
                    'idiom',
                  ],
                },
                meaning_vi: { type: SchemaType.STRING },
                example_en: { type: SchemaType.STRING },
                example_vi: { type: SchemaType.STRING },
                synonyms: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                },
                usage_note: { type: SchemaType.STRING },
              },
              required: [
                'word',
                'ipa',
                'part_of_speech',
                'meaning_vi',
                'example_en',
                'example_vi',
                'synonyms',
                'usage_note',
              ],
            },
          },
        },
        required: ['deck_title', 'deck_description', 'cards'],
      },
    },
  });

  const result = await model.generateContent(buildGeminiVocabPrompt(params));
  const rawText = result.response.text();
  const parsed = JSON.parse(rawText) as unknown;
  return GeminiVocabResponseSchema.parse(parsed);
}

// ----------------------------------------------------------------------------
// 4. SUPABASE LOOKUP, DEDUPLICATION & INGESTION
// ----------------------------------------------------------------------------

async function main() {
  const { values } = parseArgs({
    options: {
      topic: { type: 'string', short: 't' },
      level: { type: 'string', short: 'l', default: 'B1' },
      count: { type: 'string', short: 'c', default: '20' },
      'deck-slug': { type: 'string', short: 's' },
      goal: { type: 'string', short: 'g' },
      'dry-run': { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const parsedArgs = CliArgsSchema.safeParse({
    topic: values.topic,
    level: values.level?.toUpperCase(),
    count: values.count,
    deckSlug: values['deck-slug'],
    goal: values.goal,
    dryRun: values['dry-run'],
  });

  if (!parsedArgs.success) {
    console.error('❌ Tham số không hợp lệ:');
    parsedArgs.error.issues.forEach((issue) => {
      console.error(`  - ${issue.path.join('.') || 'args'}: ${issue.message}`);
    });
    console.error(
      '\nVí dụ sử dụng:\n  npx tsx scripts/seed-vocabulary.ts --topic "Business English" --level B2 --count 20'
    );
    process.exit(1);
  }

  const { topic, level, count, deckSlug: explicitSlug, goal, dryRun } =
    parsedArgs.data;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!dryRun && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error(
      'Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local.'
    );
  }

  const supabase =
    supabaseUrl && serviceRoleKey
      ? createClient<Database>(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

  const targetSlug = explicitSlug ?? slugify(`${topic}-${level}`);
  let existingDeck: { id: string; slug: string; title: string } | null = null;
  const existingWordsSet = new Set<string>();
  const existingWordsList: string[] = [];
  let maxPosition = 0;

  // 1. Check for existing deck and load existing words for deduplication
  if (supabase) {
    const { data: bySlug } = await supabase
      .from('decks')
      .select('id, slug, title')
      .eq('slug', targetSlug)
      .maybeSingle();

    if (bySlug) {
      existingDeck = bySlug;
    } else if (!explicitSlug) {
      const { data: byTopicLevel } = await supabase
        .from('decks')
        .select('id, slug, title')
        .ilike('topic', topic)
        .eq('cefr_level', level)
        .limit(1)
        .maybeSingle();

      if (byTopicLevel) {
        existingDeck = byTopicLevel;
      }
    }

    if (existingDeck) {
      const { data: existingCards, error: existingCardsError } = await supabase
        .from('cards')
        .select('front_text, position')
        .eq('deck_id', existingDeck.id);

      if (existingCardsError) {
        throw new Error(
          `Không thể đọc danh sách từ hiện có của deck: ${existingCardsError.message}`
        );
      }

      for (const row of existingCards ?? []) {
        const key = normalizeWordKey(row.front_text);
        if (!existingWordsSet.has(key)) {
          existingWordsSet.add(key);
          existingWordsList.push(row.front_text);
        }
        if (row.position > maxPosition) {
          maxPosition = row.position;
        }
      }
    }
  }

  console.log('==========================================================');
  console.log(`📚 Topic        : ${topic}`);
  console.log(`🎯 CEFR Level   : ${level}`);
  console.log(`🔢 Target Count : ${count} từ mới`);
  console.log(
    `🗂️  Deck         : ${
      existingDeck
        ? `Dùng lại "${existingDeck.title}" (${existingDeck.slug}) — đã có ${existingWordsList.length} từ`
        : `Tạo mới (${targetSlug})`
    }`
  );
  console.log(`🧪 Dry run      : ${dryRun ? 'Yes' : 'No'}`);
  console.log('==========================================================');

  // 2. Call Gemini Structured Output with deduplication + retry loop
  const acceptedCards: VocabCardOutput[] = [];
  const seenKeys = new Set<string>(existingWordsSet);
  let skippedDuplicates = 0;
  let deckTitle = `${topic} (${level})`;
  let deckDescription = `Bộ từ vựng chủ đề ${topic} dành cho trình độ ${level}.`;

  const maxAttempts = 3;
  for (
    let attempt = 1;
    attempt <= maxAttempts && acceptedCards.length < count;
    attempt++
  ) {
    const remaining = count - acceptedCards.length;
    console.log(
      `[Gemini] Lần ${attempt}/${maxAttempts}: đang sinh ${remaining} từ mới...`
    );

    try {
      const excluded = [
        ...existingWordsList,
        ...acceptedCards.map((c) => c.word),
      ];
      const generated = await callGeminiVocabularyGenerator({
        topic,
        level,
        neededCount: remaining,
        excludedWords: excluded,
      });

      if (attempt === 1) {
        deckTitle = generated.deck_title;
        deckDescription = generated.deck_description;
      }

      for (const card of generated.cards) {
        const key = normalizeWordKey(card.word);
        if (seenKeys.has(key)) {
          skippedDuplicates += 1;
          continue;
        }
        seenKeys.add(key);
        acceptedCards.push(card);
        if (acceptedCards.length >= count) break;
      }
    } catch (err) {
      console.warn(
        `[Gemini Warning] Lần ${attempt} gặp lỗi:`,
        err instanceof Error ? err.message : err
      );
      if (attempt === maxAttempts && acceptedCards.length === 0) {
        throw err;
      }
    }
  }

  console.log(
    `✅ Đã thu thập ${acceptedCards.length}/${count} từ hợp lệ (bỏ qua ${skippedDuplicates} từ trùng lặp).`
  );

  if (acceptedCards.length === 0) {
    console.log('ℹ️ Không có từ mới nào để nạp.');
    return;
  }

  if (dryRun) {
    console.log('\n--- DRY RUN OUTPUT ---');
    console.log(
      JSON.stringify(
        {
          deck: {
            slug: existingDeck?.slug ?? targetSlug,
            title: existingDeck?.title ?? deckTitle,
            description: deckDescription,
          },
          cards: acceptedCards,
        },
        null,
        2
      )
    );
    return;
  }

  if (!supabase) {
    throw new Error('Supabase client chưa được khởi tạo.');
  }

  // 3. Create deck if needed, then insert deduplicated cards
  let targetDeckId = existingDeck?.id ?? null;
  let createdNewDeck = false;

  if (!targetDeckId) {
    const meta = inferDeckMetadata(topic, goal);
    const { data: createdDeck, error: deckError } = await supabase
      .from('decks')
      .insert({
        slug: targetSlug,
        title: deckTitle,
        description: deckDescription,
        goal: meta.goal,
        topic,
        cefr_level: level,
        exam_tag: meta.examTag,
        is_public: true,
      })
      .select('id, slug, title')
      .single();

    if (deckError || !createdDeck) {
      throw new Error(`Lỗi tạo deck mới: ${deckError?.message ?? 'Unknown'}`);
    }

    targetDeckId = createdDeck.id;
    createdNewDeck = true;
    existingDeck = createdDeck;
  }

  try {
    const cardInserts: Database['public']['Tables']['cards']['Insert'][] =
      acceptedCards.map((card, idx) => ({
        deck_id: targetDeckId!,
        front_text: card.word,
        back_text: card.meaning_vi,
        part_of_speech: card.part_of_speech,
        ipa: card.ipa,
        example_sentence: card.example_en,
        example_translation: card.example_vi,
        synonyms: card.synonyms,
        usage_note: card.usage_note,
        position: maxPosition + idx + 1,
      }));

    const { error: insertError } = await supabase
      .from('cards')
      .insert(cardInserts);

    if (insertError) {
      throw new Error(`Lỗi insert bảng cards: ${insertError.message}`);
    }

    console.log('\n🎉 Nạp từ vựng vào Supabase thành công!');
    console.log(
      `  • Deck     : ${existingDeck?.title} (${existingDeck?.slug})`
    );
    console.log(`  • Trạng thái: ${createdNewDeck ? 'Deck mới' : 'Cập nhật deck có sẵn'}`);
    console.log(`  • Đã thêm  : ${cardInserts.length} thẻ mới`);
    console.log(`  • Bỏ qua   : ${skippedDuplicates} từ trùng lặp`);
  } catch (err) {
    if (createdNewDeck && targetDeckId) {
      await supabase.from('decks').delete().eq('id', targetDeckId);
    }
    throw err;
  }
}

main().catch((err) => {
  console.error(
    '\n❌ Seed vocabulary thất bại:',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});

import { parseArgs } from 'node:util';
import { config as loadEnv } from 'dotenv';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Database, Json } from '../src/infrastructure/supabase/database.types';

loadEnv({ path: '.env.local' });
loadEnv();

// ----------------------------------------------------------------------------
// 1. CLI ARGUMENTS & VALIDATION SCHEMAS
// ----------------------------------------------------------------------------

const LevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
type CEFRLevel = z.infer<typeof LevelSchema>;

const GoalSchema = z.enum(['vocabulary', 'grammar', 'exam_prep']);
type LearningGoal = z.infer<typeof GoalSchema>;

const ProviderSchema = z.enum(['gemini', 'openai']);
type AIProvider = z.infer<typeof ProviderSchema>;

const CliArgsSchema = z.object({
  topic: z.string().trim().min(2, 'topic phải có ít nhất 2 ký tự'),
  level: LevelSchema,
  count: z.coerce
    .number()
    .int()
    .min(2, 'count tối thiểu là 2')
    .max(50, 'count tối đa là 50'),
  goal: GoalSchema.optional(),
  provider: ProviderSchema.optional(),
  dryRun: z.boolean().default(false),
});

const FlashcardSeedItemSchema = z.object({
  word: z.string().trim().min(1),
  ipa: z.string().trim().min(1),
  part_of_speech: z.string().trim().min(1),
  meaning_vi: z.string().trim().min(1),
  example_en: z.string().trim().min(5),
  example_vi: z.string().trim().min(5),
  synonyms: z.array(z.string().trim().min(1)).min(1),
});

const QuizOptionSchema = z.object({
  id: z.enum(['A', 'B', 'C', 'D']),
  text: z.string().trim().min(1),
});

const QuestionSeedItemSchema = z
  .object({
    question_type: z.enum(['multiple_choice', 'fill_in_blank']),
    prompt: z.string().trim().min(5),
    grammar_topic: z.string().trim().min(2),
    options: z.array(QuizOptionSchema),
    correct_option_id: z.string().trim(),
    accepted_answers: z.array(z.string().trim().min(1)),
    hint: z.string().trim(),
    explanation_vi: z.string().trim().min(10),
  })
  .superRefine((q, ctx) => {
    if (q.question_type === 'multiple_choice') {
      if (q.options.length !== 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Câu multiple_choice bắt buộc có đúng 4 đáp án A, B, C, D.',
        });
      }
      const optionIds = new Set(q.options.map((o) => o.id));
      if (optionIds.size !== 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Các id đáp án A, B, C, D không được trùng lặp.',
        });
      }
      if (!['A', 'B', 'C', 'D'].includes(q.correct_option_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'correct_option_id phải thuộc A, B, C hoặc D.',
        });
      }
    } else if (q.question_type === 'fill_in_blank') {
      if (q.accepted_answers.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Câu fill_in_blank phải có ít nhất 1 đáp án trong accepted_answers.',
        });
      }
      if (!q.prompt.includes('___')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Câu fill_in_blank phải chứa chỗ trống "_____".',
        });
      }
    }
  });

const SeedPayloadSchema = z.object({
  deck: z.object({
    title: z.string().trim().min(3),
    description: z.string().trim().min(5),
  }),
  cards: z.array(FlashcardSeedItemSchema).min(1),
  quiz: z.object({
    title: z.string().trim().min(3),
    description: z.string().trim().min(5),
  }),
  questions: z.array(QuestionSeedItemSchema).min(1),
});

type SeedPayload = z.infer<typeof SeedPayloadSchema>;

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
    .slice(0, 48);
}

function inferMetadataFromTopic(
  topic: string,
  explicitGoal?: LearningGoal
): {
  goal: LearningGoal;
  skill: Database['public']['Tables']['quizzes']['Insert']['skill'];
  examTag: string | null;
} {
  const upper = topic.toUpperCase();
  const examTag = upper.includes('IELTS')
    ? 'IELTS'
    : upper.includes('TOEIC')
    ? 'TOEIC'
    : upper.includes('THPT')
    ? 'THPTQG'
    : null;

  if (explicitGoal) {
    return {
      goal: explicitGoal,
      skill:
        explicitGoal === 'grammar'
          ? 'grammar'
          : explicitGoal === 'exam_prep'
          ? 'mixed'
          : 'vocabulary',
      examTag,
    };
  }

  if (examTag) {
    return { goal: 'exam_prep', skill: 'mixed', examTag };
  }
  if (upper.includes('GRAMMAR') || upper.includes('NGỮ PHÁP')) {
    return { goal: 'grammar', skill: 'grammar', examTag: null };
  }
  return { goal: 'vocabulary', skill: 'vocabulary', examTag: null };
}

function buildSeedPrompt(topic: string, level: CEFRLevel, count: number): string {
  const mcCount = Math.ceil(count * 0.65);
  const fibCount = count - mcCount;

  return `Bạn là Chuyên gia ngôn ngữ học tiếng Anh và Giảng viên IELTS/TOEIC hàng đầu.
Hãy tạo bộ dữ liệu học tiếng Anh chất lượng cao theo cấu hình:
- Chủ đề (topic): "${topic}"
- Trình độ (CEFR level): ${level}
- Số lượng thẻ Flashcard cần sinh: ĐÚNG ${count} thẻ
- Số lượng câu hỏi Quiz cần sinh: ĐÚNG ${count} câu (gồm ${mcCount} câu "multiple_choice" và ${fibCount} câu "fill_in_blank").

Yêu cầu nghiêm ngặt về học thuật & định dạng:
1. Với mỗi Flashcard trong "cards":
   - word: Từ vựng, cụm từ hoặc collocation đắt giá đúng trình độ ${level} và chủ đề "${topic}" (không trùng lặp).
   - ipa: Phiên âm IPA chuẩn Anh-Mỹ (ví dụ: "/juːˈbɪk.wɪ.təs/").
   - part_of_speech: Từ loại tiếng Anh chuẩn ("noun", "verb", "adjective", "adverb", "phrasal_verb", "collocation").
   - meaning_vi: Nghĩa tiếng Việt sát ngữ cảnh, tự nhiên.
   - example_en: Câu ví dụ tiếng Anh tự nhiên minh họa đúng cách dùng thực tế.
   - example_vi: Bản dịch tiếng Việt chuẩn xác của câu ví dụ.
   - synonyms: Mảng gồm 2–4 từ/cụm từ đồng nghĩa hữu ích (tiếng Anh).

2. Với mỗi câu hỏi trong "questions":
   - Dạng "multiple_choice":
     + prompt: Câu hỏi hoặc câu điền khuyết có "_____" tự nhiên.
     + options: Bắt buộc đủ 4 phương án có id "A", "B", "C", "D". Các phương án nhiễu phải hợp lý (cùng từ loại/dễ nhầm).
     + correct_option_id: Một trong "A", "B", "C", "D".
     + accepted_answers: [] (mảng rỗng), hint: "".
   - Dạng "fill_in_blank":
     + prompt: Câu tiếng Anh có đúng 1 chỗ trống "_____" (có thể kèm gợi ý từ gốc trong ngoặc nếu cần chia thì/từ loại).
     + options: [] (mảng rỗng), correct_option_id: "".
     + accepted_answers: Mảng các đáp án đúng chấp nhận được (bao gồm dạng viết đầy đủ và viết tắt phổ biến nếu có).
     + hint: Gợi ý ngắn bằng tiếng Việt về ngữ pháp hoặc ngữ cảnh.
   - Cả 2 dạng đều BẮT BUỘC có "explanation_vi": Giải thích chi tiết bằng tiếng Việt TẠI SAO đáp án đúng lại chính xác và TẠI SAO các lựa chọn sai hoặc lỗi phổ biến khác không phù hợp.`;
}

// ----------------------------------------------------------------------------
// 3. AI STRUCTURED OUTPUT PROVIDERS (GEMINI & OPENAI)
// ----------------------------------------------------------------------------

async function generateWithGeminiStructuredOutput(
  topic: string,
  level: CEFRLevel,
  count: number
): Promise<SeedPayload> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu GEMINI_API_KEY trong file .env.local hoặc môi trường.');
  }

  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(apiKey);

  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.4,
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          deck: {
            type: SchemaType.OBJECT,
            properties: {
              title: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
            },
            required: ['title', 'description'],
          },
          cards: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                word: { type: SchemaType.STRING },
                ipa: { type: SchemaType.STRING },
                part_of_speech: { type: SchemaType.STRING },
                meaning_vi: { type: SchemaType.STRING },
                example_en: { type: SchemaType.STRING },
                example_vi: { type: SchemaType.STRING },
                synonyms: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                },
              },
              required: [
                'word',
                'ipa',
                'part_of_speech',
                'meaning_vi',
                'example_en',
                'example_vi',
                'synonyms',
              ],
            },
          },
          quiz: {
            type: SchemaType.OBJECT,
            properties: {
              title: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
            },
            required: ['title', 'description'],
          },
          questions: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                question_type: {
                  type: SchemaType.STRING,
                  format: 'enum',
                  enum: ['multiple_choice', 'fill_in_blank'],
                },
                prompt: { type: SchemaType.STRING },
                grammar_topic: { type: SchemaType.STRING },
                options: {
                  type: SchemaType.ARRAY,
                  items: {
                    type: SchemaType.OBJECT,
                    properties: {
                      id: {
                        type: SchemaType.STRING,
                        format: 'enum',
                        enum: ['A', 'B', 'C', 'D'],
                      },
                      text: { type: SchemaType.STRING },
                    },
                    required: ['id', 'text'],
                  },
                },
                correct_option_id: { type: SchemaType.STRING },
                accepted_answers: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                },
                hint: { type: SchemaType.STRING },
                explanation_vi: { type: SchemaType.STRING },
              },
              required: [
                'question_type',
                'prompt',
                'grammar_topic',
                'options',
                'correct_option_id',
                'accepted_answers',
                'hint',
                'explanation_vi',
              ],
            },
          },
        },
        required: ['deck', 'cards', 'quiz', 'questions'],
      },
    },
  });

  const result = await model.generateContent(
    buildSeedPrompt(topic, level, count)
  );
  const rawText = result.response.text();
  const parsed = JSON.parse(rawText) as unknown;
  return SeedPayloadSchema.parse(parsed);
}

async function generateWithOpenAIStructuredOutput(
  topic: string,
  level: CEFRLevel,
  count: number
): Promise<SeedPayload> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu OPENAI_API_KEY trong file .env.local hoặc môi trường.');
  }

  const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

  const jsonSchema = {
    type: 'object',
    additionalProperties: false,
    required: ['deck', 'cards', 'quiz', 'questions'],
    properties: {
      deck: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'description'],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
        },
      },
      cards: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: [
            'word',
            'ipa',
            'part_of_speech',
            'meaning_vi',
            'example_en',
            'example_vi',
            'synonyms',
          ],
          properties: {
            word: { type: 'string' },
            ipa: { type: 'string' },
            part_of_speech: { type: 'string' },
            meaning_vi: { type: 'string' },
            example_en: { type: 'string' },
            example_vi: { type: 'string' },
            synonyms: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      quiz: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'description'],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
        },
      },
      questions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: [
            'question_type',
            'prompt',
            'grammar_topic',
            'options',
            'correct_option_id',
            'accepted_answers',
            'hint',
            'explanation_vi',
          ],
          properties: {
            question_type: {
              type: 'string',
              enum: ['multiple_choice', 'fill_in_blank'],
            },
            prompt: { type: 'string' },
            grammar_topic: { type: 'string' },
            options: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['id', 'text'],
                properties: {
                  id: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
                  text: { type: 'string' },
                },
              },
            },
            correct_option_id: { type: 'string' },
            accepted_answers: { type: 'array', items: { type: 'string' } },
            hint: { type: 'string' },
            explanation_vi: { type: 'string' },
          },
        },
      },
    },
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'edtech_seed_payload',
          strict: true,
          schema: jsonSchema,
        },
      },
      messages: [
        {
          role: 'system',
          content:
            'You are a Senior English Curriculum Architect. Return strict structured JSON matching the provided schema.',
        },
        {
          role: 'user',
          content: buildSeedPrompt(topic, level, count),
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error('OpenAI trả về nội dung rỗng.');
  }

  const parsed = JSON.parse(rawText) as unknown;
  return SeedPayloadSchema.parse(parsed);
}

async function generateWithRetry(
  provider: AIProvider,
  topic: string,
  level: CEFRLevel,
  count: number,
  maxAttempts = 3
): Promise<SeedPayload> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(
        `[AI Seed] Đang sinh dữ liệu bằng ${provider.toUpperCase()} (lần ${attempt}/${maxAttempts})...`
      );
      const payload =
        provider === 'gemini'
          ? await generateWithGeminiStructuredOutput(topic, level, count)
          : await generateWithOpenAIStructuredOutput(topic, level, count);

      if (payload.cards.length < count || payload.questions.length < count) {
        throw new Error(
          `AI trả về thiếu số lượng yêu cầu (cards: ${payload.cards.length}/${count}, questions: ${payload.questions.length}/${count}).`
        );
      }

      return {
        ...payload,
        cards: payload.cards.slice(0, count),
        questions: payload.questions.slice(0, count),
      };
    } catch (err) {
      lastError = err;
      console.warn(
        `[AI Seed Warning] Lần ${attempt} thất bại:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  throw new Error(
    `Không thể sinh dữ liệu hợp lệ sau ${maxAttempts} lần thử: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

// ----------------------------------------------------------------------------
// 4. SUPABASE INGESTION WITH ROLLBACK GUARD
// ----------------------------------------------------------------------------

async function insertSeedPayloadToSupabase(
  payload: SeedPayload,
  topic: string,
  level: CEFRLevel,
  goalOverride?: LearningGoal
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY để ghi dữ liệu vào Supabase.'
    );
  }

  const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const meta = inferMetadataFromTopic(topic, goalOverride);
  const uniqueSuffix = Date.now().toString(36);
  const baseSlug = slugify(`${topic}-${level}`);
  const deckSlug = `${baseSlug}-deck-${uniqueSuffix}`;
  const quizSlug = `${baseSlug}-quiz-${uniqueSuffix}`;

  let createdDeckId: string | null = null;
  let createdQuizId: string | null = null;

  try {
    // 1. Insert Deck
    const { data: deckRow, error: deckError } = await supabase
      .from('decks')
      .insert({
        slug: deckSlug,
        title: payload.deck.title,
        description: payload.deck.description,
        goal: meta.goal,
        topic,
        cefr_level: level,
        exam_tag: meta.examTag,
        is_public: true,
      })
      .select('id, slug, title')
      .single();

    if (deckError || !deckRow) {
      throw new Error(`Lỗi insert decks: ${deckError?.message ?? 'Unknown'}`);
    }
    createdDeckId = deckRow.id;

    // 2. Insert Cards
    const cardInserts: Database['public']['Tables']['cards']['Insert'][] =
      payload.cards.map((card, idx) => ({
        deck_id: deckRow.id,
        front_text: card.word,
        back_text: card.meaning_vi,
        part_of_speech: card.part_of_speech,
        ipa: card.ipa,
        example_sentence: card.example_en,
        example_translation: card.example_vi,
        synonyms: card.synonyms,
        position: idx + 1,
      }));

    const { error: cardsError } = await supabase
      .from('cards')
      .insert(cardInserts);

    if (cardsError) {
      throw new Error(`Lỗi insert cards: ${cardsError.message}`);
    }

    // 3. Insert Quiz (linked to the created Deck)
    const { data: quizRow, error: quizError } = await supabase
      .from('quizzes')
      .insert({
        slug: quizSlug,
        title: payload.quiz.title,
        description: payload.quiz.description,
        goal: meta.goal,
        skill: meta.skill,
        cefr_level: level,
        exam_tag: meta.examTag,
        topic,
        deck_id: deckRow.id,
        time_limit_seconds: payload.questions.length * 45,
        pass_score_percent: 70,
        is_published: true,
      })
      .select('id, slug, title')
      .single();

    if (quizError || !quizRow) {
      throw new Error(`Lỗi insert quizzes: ${quizError?.message ?? 'Unknown'}`);
    }
    createdQuizId = quizRow.id;

    // 4. Insert Questions matching chk_questions_payload_valid constraints
    const questionInserts: Database['public']['Tables']['questions']['Insert'][] =
      payload.questions.map((q, idx) => {
        if (q.question_type === 'multiple_choice') {
          return {
            quiz_id: quizRow.id,
            question_type: 'multiple_choice',
            prompt: q.prompt,
            question_data: {
              options: q.options,
            } as unknown as Json,
            correct_answer: {
              option_id: q.correct_option_id,
            } as unknown as Json,
            explanation: q.explanation_vi,
            grammar_topic: q.grammar_topic,
            points: 1,
            order_index: idx + 1,
          };
        }

        return {
          quiz_id: quizRow.id,
          question_type: 'fill_in_blank',
          prompt: q.prompt,
          question_data: {
            blanks_count: 1,
            case_sensitive: false,
            ...(q.hint ? { hint: q.hint } : {}),
          } as unknown as Json,
          correct_answer: {
            blanks: [q.accepted_answers],
          } as unknown as Json,
          explanation: q.explanation_vi,
          grammar_topic: q.grammar_topic,
          points: 1,
          order_index: idx + 1,
        };
      });

    const { error: questionsError } = await supabase
      .from('questions')
      .insert(questionInserts);

    if (questionsError) {
      throw new Error(`Lỗi insert questions: ${questionsError.message}`);
    }

    return {
      deck: deckRow,
      cardsInserted: cardInserts.length,
      quiz: quizRow,
      questionsInserted: questionInserts.length,
    };
  } catch (err) {
    // Cleanup partial inserts if a later step fails
    if (createdQuizId) {
      await supabase.from('quizzes').delete().eq('id', createdQuizId);
    }
    if (createdDeckId) {
      await supabase.from('decks').delete().eq('id', createdDeckId);
    }
    throw err;
  }
}

// ----------------------------------------------------------------------------
// 5. ENTRYPOINT
// ----------------------------------------------------------------------------

async function main() {
  const { values } = parseArgs({
    options: {
      topic: { type: 'string', short: 't' },
      level: { type: 'string', short: 'l', default: 'B2' },
      count: { type: 'string', short: 'c', default: '10' },
      goal: { type: 'string', short: 'g' },
      provider: { type: 'string', short: 'p' },
      'dry-run': { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const parsedArgs = CliArgsSchema.safeParse({
    topic: values.topic,
    level: values.level?.toUpperCase(),
    count: values.count,
    goal: values.goal,
    provider: values.provider,
    dryRun: values['dry-run'],
  });

  if (!parsedArgs.success) {
    console.error('❌ Tham số không hợp lệ:');
    parsedArgs.error.issues.forEach((issue) => {
      console.error(`  - ${issue.path.join('.') || 'args'}: ${issue.message}`);
    });
    console.error(
      '\nVí dụ sử dụng:\n  npx tsx scripts/seed-data.ts --topic "IELTS Vocabulary" --level B2 --count 10'
    );
    process.exit(1);
  }

  const { topic, level, count, goal, provider: requestedProvider, dryRun } =
    parsedArgs.data;

  const provider: AIProvider =
    requestedProvider ??
    (process.env.GEMINI_API_KEY
      ? 'gemini'
      : process.env.OPENAI_API_KEY
      ? 'openai'
      : 'gemini');

  console.log('==================================================');
  console.log(`📚 Topic   : ${topic}`);
  console.log(`🎯 Level   : ${level}`);
  console.log(`🔢 Count   : ${count} cards + ${count} questions`);
  console.log(`🤖 AI      : ${provider}`);
  console.log(`🧪 Dry run : ${dryRun ? 'Yes (không ghi DB)' : 'No (nạp Supabase)'}`);
  console.log('==================================================');

  const payload = await generateWithRetry(provider, topic, level, count);

  console.log(
    `✅ Đã validate Structured Output thành công (${payload.cards.length} cards, ${payload.questions.length} questions).`
  );

  if (dryRun) {
    console.log('\n--- PREVIEW JSON (DRY RUN) ---');
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const inserted = await insertSeedPayloadToSupabase(
    payload,
    topic,
    level,
    goal
  );

  console.log('\n🎉 Nạp dữ liệu vào Supabase thành công!');
  console.log(`  • Deck     : ${inserted.deck.title} (id: ${inserted.deck.id})`);
  console.log(`  • Cards    : ${inserted.cardsInserted} thẻ đã tạo`);
  console.log(`  • Quiz     : ${inserted.quiz.title} (id: ${inserted.quiz.id})`);
  console.log(`  • Questions: ${inserted.questionsInserted} câu hỏi đã tạo`);
}

main().catch((error) => {
  console.error('\n❌ Seed script thất bại:', error instanceof Error ? error.message : error);
  process.exit(1);
});

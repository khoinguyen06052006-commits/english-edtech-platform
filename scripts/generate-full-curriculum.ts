import { parseArgs } from 'node:util';
import { config as loadEnv } from 'dotenv';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Database } from '../src/infrastructure/supabase/database.types';

loadEnv({ path: '.env.local' });
loadEnv();

// ----------------------------------------------------------------------------
// 1. CURRICULUM CATALOG: 25 TOPICS ACROSS A1 - C2 (5 TRACKS x 5 DECKS)
// ----------------------------------------------------------------------------

interface CurriculumTopicConfig {
  index: number;
  slug: string;
  title: string;
  description: string;
  track: string;
  goal: 'vocabulary' | 'grammar' | 'exam_prep';
  topic: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  examTag: string | null;
  focusPrompt: string;
}

const CURRICULUM_TOPICS: CurriculumTopicConfig[] = [
  // --- TRACK 1: OXFORD 3000 CORE (5 decks: A1 -> B2) ---
  {
    index: 1,
    slug: 'curriculum-oxford-a1-everyday-life',
    title: 'Oxford 3000 Core: Everyday Objects, Family & Time (A1)',
    description:
      '30 từ vựng cốt lõi Oxford 3000 trình độ A1 về gia đình, đồ vật hàng ngày và thời gian.',
    track: 'Oxford 3000',
    goal: 'vocabulary',
    topic: 'Oxford 3000 Core',
    cefrLevel: 'A1',
    examTag: null,
    focusPrompt:
      'High-frequency Oxford 3000 A1 words about family members, everyday objects, time expressions, and basic daily actions.',
  },
  {
    index: 2,
    slug: 'curriculum-oxford-a1-food-home',
    title: 'Oxford 3000 Core: Food, Home & Daily Routines (A1)',
    description:
      '30 từ vựng nền tảng Oxford 3000 về ăn uống, nhà cửa và sinh hoạt thường nhật.',
    track: 'Oxford 3000',
    goal: 'vocabulary',
    topic: 'Oxford 3000 Core',
    cefrLevel: 'A1',
    examTag: null,
    focusPrompt:
      'High-frequency Oxford 3000 A1 words about meals, kitchen/home items, rooms, and routine verbs.',
  },
  {
    index: 3,
    slug: 'curriculum-oxford-a2-health-nature',
    title: 'Oxford 3000 Core: Health, Weather & Nature (A2)',
    description:
      '30 từ vựng Oxford 3000 trình độ A2 chủ đề sức khỏe, thời tiết và môi trường tự nhiên.',
    track: 'Oxford 3000',
    goal: 'vocabulary',
    topic: 'Oxford 3000 Core',
    cefrLevel: 'A2',
    examTag: null,
    focusPrompt:
      'Oxford 3000 A2 vocabulary covering health symptoms, doctor visits, weather forecasts, and natural landscapes.',
  },
  {
    index: 4,
    slug: 'curriculum-oxford-b1-work-education',
    title: 'Oxford 3000 Core: Work, Study & Career Growth (B1)',
    description:
      '30 từ vựng Oxford 3000 trình độ B1 chủ đề học tập, kỹ năng nghề nghiệp và công việc.',
    track: 'Oxford 3000',
    goal: 'vocabulary',
    topic: 'Oxford 3000 Core',
    cefrLevel: 'B1',
    examTag: null,
    focusPrompt:
      'Oxford 3000 B1 vocabulary on academic study, career paths, job applications, teamwork, and personal development.',
  },
  {
    index: 5,
    slug: 'curriculum-oxford-b2-society-media',
    title: 'Oxford 3000 Core: Society, News & Digital Media (B2)',
    description:
      '30 từ vựng Oxford 3000 trình độ B2 chủ đề xã hội, truyền thông và công nghệ số.',
    track: 'Oxford 3000',
    goal: 'vocabulary',
    topic: 'Oxford 3000 Core',
    cefrLevel: 'B2',
    examTag: null,
    focusPrompt:
      'Oxford 3000 B2 vocabulary covering journalism, social trends, public opinion, privacy, and digital technology.',
  },

  // --- TRACK 2: GRAMMAR & PREPOSITIONS (5 decks: A1 -> C1) ---
  {
    index: 6,
    slug: 'curriculum-grammar-a1-basic-prepositions',
    title: 'Ngữ pháp & Giới từ: Giới từ Thời gian & Nơi chốn (A1)',
    description:
      '30 cụm giới từ và cấu trúc cơ bản (in, on, at, under, next to...) dùng chuẩn xác ngay từ mất gốc.',
    track: 'Grammar & Prepositions',
    goal: 'grammar',
    topic: 'Grammar & Prepositions',
    cefrLevel: 'A1',
    examTag: null,
    focusPrompt:
      'Essential A1 English prepositions and prepositional phrases of time and place (e.g. in the morning, on Monday, at night, next to, across from).',
  },
  {
    index: 7,
    slug: 'curriculum-grammar-a2-verb-prepositions',
    title: 'Ngữ pháp & Giới từ: Động từ đi kèm Giới từ (A2)',
    description:
      '30 cặp động từ + giới từ thông dụng nhất (listen to, wait for, depend on, belong to...).',
    track: 'Grammar & Prepositions',
    goal: 'grammar',
    topic: 'Grammar & Prepositions',
    cefrLevel: 'A2',
    examTag: null,
    focusPrompt:
      'Common A2 verb + preposition combinations such as depend on, apologize for, belong to, agree with, prepare for.',
  },
  {
    index: 8,
    slug: 'curriculum-grammar-b1-conjunctions-linkers',
    title: 'Ngữ pháp & Giới từ: Liên từ & Từ nối câu (B1)',
    description:
      '30 liên từ và cụm từ nối giúp viết câu ghép mạch lạc (although, despite, whereas, in order to...).',
    track: 'Grammar & Prepositions',
    goal: 'grammar',
    topic: 'Grammar & Prepositions',
    cefrLevel: 'B1',
    examTag: null,
    focusPrompt:
      'B1 conjunctions, prepositional linkers, and transition expressions (despite, in spite of, although, whereas, as long as, due to).',
  },
  {
    index: 9,
    slug: 'curriculum-grammar-b2-adj-prepositions',
    title: 'Ngữ pháp & Giới từ: Tính từ + Giới từ chuẩn B2',
    description:
      '30 cấu trúc tính từ đi với giới từ hay thi (capable of, accustomed to, eligible for, prone to...).',
    track: 'Grammar & Prepositions',
    goal: 'grammar',
    topic: 'Grammar & Prepositions',
    cefrLevel: 'B2',
    examTag: null,
    focusPrompt:
      'B2 adjective + preposition collocations frequently tested in exams (capable of, accustomed to, eligible for, reluctant to, exempt from).',
  },
  {
    index: 10,
    slug: 'curriculum-grammar-c1-formal-connectors',
    title: 'Ngữ pháp & Giới từ: Cấu trúc Đảo ngữ & Từ nối C1',
    description:
      '30 cấu trúc học thuật nâng cao (notwithstanding, insofar as, scarcely...when, on no account...).',
    track: 'Grammar & Prepositions',
    goal: 'grammar',
    topic: 'Grammar & Prepositions',
    cefrLevel: 'C1',
    examTag: null,
    focusPrompt:
      'C1 formal discourse markers, inversion triggers, and complex prepositional phrases (notwithstanding, by virtue of, on no account, scarcely...when, in light of).',
  },

  // --- TRACK 3: DAILY COMMUNICATION (5 decks: A1 -> C1) ---
  {
    index: 11,
    slug: 'curriculum-comm-a1-greetings-shopping',
    title: 'Giao tiếp đời sống: Chào hỏi, Mua sắm & Gọi món (A1)',
    description:
      '30 mẫu câu và cụm từ giao tiếp sinh tồn tại cửa hàng, quán ăn và làm quen.',
    track: 'Daily Communication',
    goal: 'vocabulary',
    topic: 'Daily Communication',
    cefrLevel: 'A1',
    examTag: null,
    focusPrompt:
      'Practical A1 spoken phrases for greetings, polite requests, ordering food, asking prices, and thanking people.',
  },
  {
    index: 12,
    slug: 'curriculum-comm-a2-directions-plans',
    title: 'Giao tiếp đời sống: Hỏi đường, Sở thích & Hẹn gặp (A2)',
    description:
      '30 cụm từ giao tiếp tự nhiên khi đi lại, rủ bạn bè và kể về sở thích cuối tuần.',
    track: 'Daily Communication',
    goal: 'vocabulary',
    topic: 'Daily Communication',
    cefrLevel: 'A2',
    examTag: null,
    focusPrompt:
      'Natural A2 conversational phrases for asking directions, making weekend plans, expressing likes/dislikes, and declining politely.',
  },
  {
    index: 13,
    slug: 'curriculum-comm-b1-smalltalk-emotions',
    title: 'Giao tiếp đời sống: Small Talk, Cảm xúc & Kể chuyện (B1)',
    description:
      '30 cụm từ phản xạ giúp duy trì hội thoại tự nhiên, bày tỏ cảm xúc và kể trải nghiệm.',
    track: 'Daily Communication',
    goal: 'vocabulary',
    topic: 'Daily Communication',
    cefrLevel: 'B1',
    examTag: null,
    focusPrompt:
      'B1 conversational idioms, phrasal verbs, and emotional expressions for natural small talk, empathy, and storytelling.',
  },
  {
    index: 14,
    slug: 'curriculum-comm-b2-opinions-idioms',
    title: 'Giao tiếp đời sống: Tranh luận lịch sự & Thành ngữ (B2)',
    description:
      '30 thành ngữ và cách diễn đạt tinh tế để nêu quan điểm, đồng ý hoặc phản biện khéo léo.',
    track: 'Daily Communication',
    goal: 'vocabulary',
    topic: 'Daily Communication',
    cefrLevel: 'B2',
    examTag: null,
    focusPrompt:
      'B2 natural spoken idioms and pragmatic phrases for expressing nuanced opinions, polite disagreement, and persuading others.',
  },
  {
    index: 15,
    slug: 'curriculum-comm-c1-native-fluency',
    title: 'Giao tiếp đời sống: Diễn đạt tự nhiên như người bản xứ (C1)',
    description:
      '30 cụm thành ngữ và sắc thái ngôn ngữ cao cấp dùng trong thảo luận sâu và giao lưu quốc tế.',
    track: 'Daily Communication',
    goal: 'vocabulary',
    topic: 'Daily Communication',
    cefrLevel: 'C1',
    examTag: null,
    focusPrompt:
      'C1 native-like colloquial expressions, understatement, hedging, and idiomatic phrases used in sophisticated conversation.',
  },

  // --- TRACK 4: IELTS WRITING & SPEAKING (5 decks: B1 -> C2) ---
  {
    index: 16,
    slug: 'curriculum-ielts-b1-speaking-part1',
    title: 'IELTS Speaking Part 1: Quê hương, Học tập & Đời sống (B1)',
    description:
      '30 từ và cụm từ ăn điểm cho các câu hỏi quen thuộc trong IELTS Speaking Part 1.',
    track: 'IELTS',
    goal: 'exam_prep',
    topic: 'IELTS Speaking',
    cefrLevel: 'B1',
    examTag: 'IELTS',
    focusPrompt:
      'Useful B1+ idiomatic phrases and descriptive adjectives for IELTS Speaking Part 1 (hometown, routine, hobbies, accommodation).',
  },
  {
    index: 17,
    slug: 'curriculum-ielts-b2-writing-task1',
    title: 'IELTS Writing Task 1: Mô tả Xu hướng & Số liệu (B2)',
    description:
      '30 động từ, danh từ và trạng từ chuẩn xác để phân tích biểu đồ đường, cột, tròn và bảng số liệu.',
    track: 'IELTS',
    goal: 'exam_prep',
    topic: 'IELTS Writing Task 1',
    cefrLevel: 'B2',
    examTag: 'IELTS',
    focusPrompt:
      'IELTS Academic Writing Task 1 vocabulary for describing sharp/gradual trends, proportions, fluctuations, plateaus, and comparisons.',
  },
  {
    index: 18,
    slug: 'curriculum-ielts-b2-task2-environment',
    title: 'IELTS Writing Task 2: Môi trường, Đô thị hóa & Công nghệ (B2)',
    description:
      '30 collocations chủ chốt cho các đề bài IELTS Writing Task 2 phổ biến nhất.',
    track: 'IELTS',
    goal: 'exam_prep',
    topic: 'IELTS Writing Task 2',
    cefrLevel: 'B2',
    examTag: 'IELTS',
    focusPrompt:
      'IELTS Writing Task 2 collocations and topic-specific vocabulary for climate change, renewable energy, urbanization, and AI/automation.',
  },
  {
    index: 19,
    slug: 'curriculum-ielts-c1-speaking-part3',
    title: 'IELTS Speaking Part 3: Phân tích Xã hội & Chính sách (C1)',
    description:
      '30 từ vựng và cấu trúc lập luận sâu giúp đạt Band 7.5–8.0 ở phần thi IELTS Speaking Part 3.',
    track: 'IELTS',
    goal: 'exam_prep',
    topic: 'IELTS Speaking Part 3',
    cefrLevel: 'C1',
    examTag: 'IELTS',
    focusPrompt:
      'IELTS Speaking Part 3 C1 lexical items for discussing government policy, generational shifts, globalization, and ethical dilemmas.',
  },
  {
    index: 20,
    slug: 'curriculum-ielts-c2-academic-mastery',
    title: 'IELTS Band 8.5+: Từ vựng Học thuật Tinh hoa (C2)',
    description:
      '30 từ vựng và collocations trình độ C2 giúp bài viết đạt độ chính xác học thuật đỉnh cao.',
    track: 'IELTS',
    goal: 'exam_prep',
    topic: 'IELTS C2 Academic',
    cefrLevel: 'C2',
    examTag: 'IELTS',
    focusPrompt:
      'C2-level academic vocabulary, precise verbs, and sophisticated hedging expressions for IELTS Band 8.5–9.0 Writing and Speaking.',
  },

  // --- TRACK 5: TOEIC BUSINESS (5 decks: A2 -> C1) ---
  {
    index: 21,
    slug: 'curriculum-toeic-a2-office-basics',
    title: 'TOEIC Business: Thiết bị văn phòng & Lịch trình công tác (A2)',
    description:
      '30 từ vựng TOEIC nền tảng hay gặp trong Part 1, 2 và các thông báo nội bộ đơn giản.',
    track: 'TOEIC Business',
    goal: 'exam_prep',
    topic: 'TOEIC Business',
    cefrLevel: 'A2',
    examTag: 'TOEIC',
    focusPrompt:
      'TOEIC A2 foundational business vocabulary covering office supplies, commuting, reception desk, business trips, and schedules.',
  },
  {
    index: 22,
    slug: 'curriculum-toeic-b1-hr-recruitment',
    title: 'TOEIC Business: Tuyển dụng, Nhân sự & Đào tạo (B1)',
    description:
      '30 từ vựng trọng tâm chuyên xuất hiện trong thư tuyển dụng, phỏng vấn và chính sách nhân sự TOEIC.',
    track: 'TOEIC Business',
    goal: 'exam_prep',
    topic: 'TOEIC Business',
    cefrLevel: 'B1',
    examTag: 'TOEIC',
    focusPrompt:
      'TOEIC B1 Human Resources vocabulary covering job postings, applicants, qualifications, onboarding, performance reviews, and benefits.',
  },
  {
    index: 23,
    slug: 'curriculum-toeic-b2-logistics-service',
    title: 'TOEIC Business: Chuỗi cung ứng, Kho vận & CSKH (B2)',
    description:
      '30 từ vựng TOEIC Part 6–7 về giao nhận hàng hóa, đơn đặt hàng, bảo hành và khiếu nại khách hàng.',
    track: 'TOEIC Business',
    goal: 'exam_prep',
    topic: 'TOEIC Business',
    cefrLevel: 'B2',
    examTag: 'TOEIC',
    focusPrompt:
      'TOEIC B2 logistics and customer service vocabulary covering shipments, backorders, warehouse inventory, warranties, and complaint resolution.',
  },
  {
    index: 24,
    slug: 'curriculum-toeic-b2-marketing-sales',
    title: 'TOEIC Business: Marketing, Ra mắt sản phẩm & Bán hàng (B2)',
    description:
      '30 từ vựng chuyên đề tiếp thị, chiến dịch quảng bá, khảo sát thị trường và tăng trưởng doanh số.',
    track: 'TOEIC Business',
    goal: 'exam_prep',
    topic: 'TOEIC Business',
    cefrLevel: 'B2',
    examTag: 'TOEIC',
    focusPrompt:
      'TOEIC B2 marketing and sales vocabulary covering promotional campaigns, target demographics, product launches, market share, and discounts.',
  },
  {
    index: 25,
    slug: 'curriculum-toeic-c1-executive-strategy',
    title: 'TOEIC Business: Quản trị điều hành, Sáp nhập & Chiến lược (C1)',
    description:
      '30 từ vựng cao cấp cho các bài đọc báo cáo cổ đông, sáp nhập doanh nghiệp và chiến lược điều hành.',
    track: 'TOEIC Business',
    goal: 'exam_prep',
    topic: 'TOEIC Business',
    cefrLevel: 'C1',
    examTag: 'TOEIC',
    focusPrompt:
      'TOEIC C1 executive business vocabulary covering corporate mergers, acquisitions, quarterly earnings, board resolutions, and regulatory compliance.',
  },
];

// ----------------------------------------------------------------------------
// 2. ZOD VALIDATION SCHEMAS
// ----------------------------------------------------------------------------

const CurriculumCardSchema = z.object({
  front_text: z.string().trim().min(1),
  back_text: z.string().trim().min(1),
  part_of_speech: z.enum([
    'noun',
    'verb',
    'adjective',
    'adverb',
    'phrasal_verb',
    'phrase',
    'collocation',
    'preposition',
    'conjunction',
    'pronoun',
    'interjection',
    'determiner',
    'idiom',
  ]),
  ipa: z.string().trim().min(1),
  example_sentence: z.string().trim().min(5),
  example_translation: z.string().trim().min(5),
  synonyms: z.array(z.string().trim().min(1)).min(1),
  usage_note: z.string().trim().min(3),
});

const GeminiCurriculumBatchSchema = z.object({
  cards: z.array(CurriculumCardSchema).min(1),
});

type CurriculumCard = z.infer<typeof CurriculumCardSchema>;

// ----------------------------------------------------------------------------
// 3. TERMINAL PROGRESS BAR & UTILITIES
// ----------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeWord(word: string): string {
  return word.trim().replace(/\s+/g, ' ').toLowerCase();
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}m${String(secs).padStart(2, '0')}s` : `${secs}s`;
}

function renderProgressBar(params: {
  completedDecks: number;
  totalDecks: number;
  totalCardsInserted: number;
  targetTotalCards: number;
  currentLabel: string;
  startedAtMs: number;
}) {
  const width = 28;
  const ratio =
    params.totalDecks > 0 ? params.completedDecks / params.totalDecks : 1;
  const filled = Math.round(ratio * width);
  const bar = `${'█'.repeat(filled)}${'░'.repeat(width - filled)}`;
  const pct = Math.round(ratio * 100);

  const elapsed = Date.now() - params.startedAtMs;
  const avgPerDeck =
    params.completedDecks > 0 ? elapsed / params.completedDecks : 0;
  const eta =
    params.completedDecks > 0
      ? formatDuration(avgPerDeck * (params.totalDecks - params.completedDecks))
      : '--';

  const line = `[${bar}] ${params.completedDecks}/${params.totalDecks} (${pct}%) | Cards: ${params.totalCardsInserted}/${params.targetTotalCards} | ETA: ${eta} | ${params.currentLabel}`;

  if (process.stdout.isTTY) {
    process.stdout.write(`\r\x1b[K${line.slice(0, process.stdout.columns || 120)}`);
  } else {
    console.log(line);
  }
}

// ----------------------------------------------------------------------------
// 4. GEMINI STRUCTURED JSON GENERATOR
// ----------------------------------------------------------------------------

async function generateCurriculumBatch(params: {
  topicConfig: CurriculumTopicConfig;
  neededCount: number;
  excludedWords: string[];
}): Promise<CurriculumCard[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu GEMINI_API_KEY trong .env.local.');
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
          cards: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                front_text: { type: SchemaType.STRING },
                back_text: { type: SchemaType.STRING },
                part_of_speech: {
                  type: SchemaType.STRING,
                  format: 'enum',
                  enum: [
                    'noun',
                    'verb',
                    'adjective',
                    'adverb',
                    'phrasal_verb',
                    'phrase',
                    'collocation',
                    'preposition',
                    'conjunction',
                    'pronoun',
                    'interjection',
                    'determiner',
                    'idiom',
                  ],
                },
                ipa: { type: SchemaType.STRING },
                example_sentence: { type: SchemaType.STRING },
                example_translation: { type: SchemaType.STRING },
                synonyms: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                },
                usage_note: { type: SchemaType.STRING },
              },
              required: [
                'front_text',
                'back_text',
                'part_of_speech',
                'ipa',
                'example_sentence',
                'example_translation',
                'synonyms',
                'usage_note',
              ],
            },
          },
        },
        required: ['cards'],
      },
    },
  });

  const exclusionBlock =
    params.excludedWords.length > 0
      ? `\nCHỐNG TRÙNG LẶP: Tuyệt đối KHÔNG sinh lại bất kỳ từ/cụm từ nào sau đây:\n${params.excludedWords
          .slice(-150)
          .map((w) => `- ${w}`)
          .join('\n')}\n`
      : '';

  const prompt = `Bạn là Chuyên gia Ngôn ngữ học tiếng Anh chuẩn quốc tế (Oxford / Cambridge / IELTS / TOEIC).
Hãy sinh ĐÚNG ${params.neededCount} từ vựng/cụm từ khác nhau cho bộ thẻ:
- Tiêu đề bộ thẻ: ${params.topicConfig.title}
- Nhóm giáo trình: ${params.topicConfig.track}
- Trình độ CEFR: ${params.topicConfig.cefrLevel}
- Trọng tâm nội dung: ${params.topicConfig.focusPrompt}
${exclusionBlock}
Yêu cầu cho từng thẻ trong "cards":
1. front_text: Từ, cụm từ, phrasal verb hoặc cấu trúc giới từ chuẩn xác, đúng trình độ ${params.topicConfig.cefrLevel}.
2. back_text: Nghĩa tiếng Việt tự nhiên, súc tích, sát ngữ cảnh nhất.
3. part_of_speech: Chọn chính xác trong ['noun', 'verb', 'adjective', 'adverb', 'phrasal_verb', 'phrase', 'collocation', 'preposition', 'conjunction'].
4. ipa: Phiên âm IPA chuẩn Anh-Mỹ (General American), đặt trong dấu /.../.
5. example_sentence: Câu ví dụ tiếng Anh tự nhiên, ngữ cảnh thực tế, có sử dụng front_text.
6. example_translation: Bản dịch tiếng Việt mượt mà, chính xác của example_sentence.
7. synonyms: Mảng gồm 2–3 từ/cụm từ đồng nghĩa hoặc cách diễn đạt tương đương bằng tiếng Anh.
8. usage_note: Ghi chú ngắn gọn bằng tiếng Việt về collocation, giới từ đi kèm hoặc lưu ý ngữ pháp/phát âm.`;

  const result = await model.generateContent(prompt);
  const rawText = result.response.text();
  const parsed = GeminiCurriculumBatchSchema.parse(JSON.parse(rawText));
  return parsed.cards;
}

// ----------------------------------------------------------------------------
// 5. SUPABASE PERSISTENCE & DEDUPLICATION
// ----------------------------------------------------------------------------

async function ensureDeckAndLoadExistingWords(
  supabase: SupabaseClient<Database>,
  config: CurriculumTopicConfig
): Promise<{
  deckId: string;
  existingKeys: Set<string>;
  existingList: string[];
  maxPosition: number;
}> {
  const { data: existingDeck, error: findErr } = await supabase
    .from('decks')
    .select('id')
    .eq('slug', config.slug)
    .maybeSingle();

  if (findErr) {
    throw new Error(`Lỗi truy vấn deck ${config.slug}: ${findErr.message}`);
  }

  let deckId = existingDeck?.id ?? null;

  if (!deckId) {
    const { data: createdDeck, error: createErr } = await supabase
      .from('decks')
      .insert({
        slug: config.slug,
        title: config.title,
        description: config.description,
        goal: config.goal,
        topic: config.topic,
        cefr_level: config.cefrLevel,
        exam_tag: config.examTag,
        is_public: true,
      })
      .select('id')
      .single();

    if (createErr || !createdDeck) {
      throw new Error(
        `Không thể tạo deck ${config.slug}: ${createErr?.message ?? 'Unknown'}`
      );
    }
    deckId = createdDeck.id;
  }

  const { data: existingCards, error: cardsErr } = await supabase
    .from('cards')
    .select('front_text, position')
    .eq('deck_id', deckId);

  if (cardsErr) {
    throw new Error(
      `Không thể đọc danh sách từ hiện có của ${config.slug}: ${cardsErr.message}`
    );
  }

  const existingKeys = new Set<string>();
  const existingList: string[] = [];
  let maxPosition = 0;

  for (const row of existingCards ?? []) {
    const key = normalizeWord(row.front_text);
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      existingList.push(row.front_text);
    }
    if (row.position > maxPosition) {
      maxPosition = row.position;
    }
  }

  return { deckId, existingKeys, existingList, maxPosition };
}

// ----------------------------------------------------------------------------
// 6. MAIN RUNNER
// ----------------------------------------------------------------------------

async function main() {
  const { values } = parseArgs({
    options: {
      count: { type: 'string', default: '30' },
      delay: { type: 'string', default: '1200' },
      track: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const targetCountPerDeck = Math.max(
    1,
    Math.min(50, Number(values.count) || 30)
  );
  const delayMs = Math.max(0, Number(values.delay) || 1200);
  const dryRun = Boolean(values['dry-run']);

  const selectedTopics = values.track
    ? CURRICULUM_TOPICS.filter((t) =>
        t.track.toLowerCase().includes(values.track!.toLowerCase())
      )
    : CURRICULUM_TOPICS;

  if (selectedTopics.length === 0) {
    console.error('❌ Không tìm thấy track phù hợp.');
    process.exit(1);
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error('❌ Thiếu GEMINI_API_KEY trong .env.local');
    process.exit(1);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!dryRun && (!supabaseUrl || !serviceRoleKey)) {
    console.error(
      '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
    );
    process.exit(1);
  }

  const supabase =
    !dryRun && supabaseUrl && serviceRoleKey
      ? createClient<Database>(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

  console.log('====================================================================');
  console.log('🚀 LinguaCore Full Curriculum Seeder (A1 → C2)');
  console.log(`📚 Chủ đề     : ${selectedTopics.length} decks`);
  console.log(`🃏 Mục tiêu   : ${targetCountPerDeck} từ/deck (${selectedTopics.length * targetCountPerDeck} tổng)`);
  console.log(`🧪 Chế độ     : ${dryRun ? 'Dry-run (không ghi Supabase)' : 'Live Insert Supabase'}`);
  console.log('====================================================================\n');

  const startedAtMs = Date.now();
  const globalSeenWords = new Set<string>();
  const globalWordsList: string[] = [];

  if (supabase) {
    const { data: existingGlobalCards, error: globalErr } = await supabase
      .from('cards')
      .select('front_text');

    if (globalErr) {
      throw new Error(
        `Không thể đọc danh sách từ hiện có trong Supabase: ${globalErr.message}`
      );
    }

    for (const row of existingGlobalCards ?? []) {
      const key = normalizeWord(row.front_text);
      if (!globalSeenWords.has(key)) {
        globalSeenWords.add(key);
        globalWordsList.push(row.front_text);
      }
    }
    console.log(
      `🔎 Đã tải ${globalSeenWords.size} từ hiện có từ Supabase để chống trùng lặp.\n`
    );
  }

  let completedDecks = 0;
  let totalInsertedNow = 0;
  let totalSkippedDuplicates = 0;
  const targetTotalCards = selectedTopics.length * targetCountPerDeck;

  for (const topicConfig of selectedTopics) {
    renderProgressBar({
      completedDecks,
      totalDecks: selectedTopics.length,
      totalCardsInserted: totalInsertedNow,
      targetTotalCards,
      currentLabel: `Đang xử lý [${topicConfig.cefrLevel}] ${topicConfig.slug}`,
      startedAtMs,
    });

    let deckId: string | null = null;
    let deckKeys = new Set<string>();
    let existingList: string[] = [];
    let maxPosition = 0;

    if (supabase) {
      const deckState = await ensureDeckAndLoadExistingWords(
        supabase,
        topicConfig
      );
      deckId = deckState.deckId;
      deckKeys = deckState.existingKeys;
      existingList = deckState.existingList;
      maxPosition = deckState.maxPosition;

      deckKeys.forEach((k) => {
        globalSeenWords.add(k);
      });
    }

    const needed = Math.max(0, targetCountPerDeck - existingList.length);
    if (needed === 0) {
      completedDecks += 1;
      continue;
    }

    const collectedForDeck: CurriculumCard[] = [];
    const maxAttempts = 4;

    for (
      let attempt = 1;
      attempt <= maxAttempts && collectedForDeck.length < needed;
      attempt++
    ) {
      const remaining = needed - collectedForDeck.length;
      const excludedWords = [
        ...globalWordsList.slice(-100),
        ...existingList,
        ...collectedForDeck.map((c) => c.front_text),
      ];

      try {
        const batch = await generateCurriculumBatch({
          topicConfig,
          neededCount: remaining,
          excludedWords,
        });

        for (const card of batch) {
          const key = normalizeWord(card.front_text);
          if (deckKeys.has(key) || globalSeenWords.has(key)) {
            totalSkippedDuplicates += 1;
            continue;
          }
          deckKeys.add(key);
          globalSeenWords.add(key);
          globalWordsList.push(card.front_text);
          collectedForDeck.push(card);
          if (collectedForDeck.length >= needed) break;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const backoffMs = msg.includes('429') ? 8000 * attempt : 2500 * attempt;
        if (process.stdout.isTTY) process.stdout.write('\n');
        console.warn(
          `⚠️  [${topicConfig.slug}] Lần ${attempt}/${maxAttempts} lỗi: ${msg}. Thử lại sau ${backoffMs}ms...`
        );
        await sleep(backoffMs);
      }
    }

    if (supabase && deckId && collectedForDeck.length > 0) {
      const insertPayload: Database['public']['Tables']['cards']['Insert'][] =
        collectedForDeck.map((c, idx) => ({
          deck_id: deckId,
          front_text: c.front_text,
          back_text: c.back_text,
          part_of_speech: c.part_of_speech,
          ipa: c.ipa,
          example_sentence: c.example_sentence,
          example_translation: c.example_translation,
          synonyms: c.synonyms,
          usage_note: c.usage_note,
          position: maxPosition + idx + 1,
        }));

      const { error: insertErr } = await supabase
        .from('cards')
        .insert(insertPayload);

      if (insertErr) {
        throw new Error(
          `Lỗi insert cards cho deck ${topicConfig.slug}: ${insertErr.message}`
        );
      }
    }

    totalInsertedNow += collectedForDeck.length;
    completedDecks += 1;

    if (completedDecks < selectedTopics.length && delayMs > 0) {
      await sleep(delayMs);
    }
  }

  renderProgressBar({
    completedDecks,
    totalDecks: selectedTopics.length,
    totalCardsInserted: totalInsertedNow,
    targetTotalCards,
    currentLabel: 'Hoàn tất!',
    startedAtMs,
  });

  if (process.stdout.isTTY) {
    process.stdout.write('\n');
  }

  console.log('\n====================================================================');
  console.log('🎉 HOÀN THÀNH SINH GIÁO TRÌNH TỪ VỰNG!');
  console.log(`  • Số deck xử lý      : ${completedDecks}/${selectedTopics.length}`);
  console.log(`  • Số thẻ mới đã nạp  : ${totalInsertedNow}`);
  console.log(`  • Từ trùng bị bỏ qua : ${totalSkippedDuplicates}`);
  console.log(`  • Tổng thời gian     : ${formatDuration(Date.now() - startedAtMs)}`);
  console.log('====================================================================');
}

main().catch((err) => {
  if (process.stdout.isTTY) {
    process.stdout.write('\n');
  }
  console.error(
    '\n❌ generate-full-curriculum thất bại:',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});

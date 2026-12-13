import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { z } from 'zod';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';

const BulkInputItemSchema = z.object({
  word: z.string().trim().min(1).max(200),
  meaning_vi: z.string().trim().max(500).optional(),
  ipa: z.string().trim().max(150).optional(),
  part_of_speech: z.string().trim().max(60).optional(),
  example_en: z.string().trim().max(1000).optional(),
  example_vi: z.string().trim().max(1000).optional(),
  synonyms: z.array(z.string().trim().min(1)).optional(),
});

const BulkEnrichRequestSchema = z.object({
  contextTopic: z.string().trim().max(100).optional(),
  targetLevel: z.string().trim().max(20).optional(),
  items: z
    .array(BulkInputItemSchema)
    .min(1, 'Cần ít nhất 1 từ vựng để phân tích.')
    .max(30, 'Chỉ hỗ trợ phân tích tối đa 30 từ mỗi lần.'),
});

const EnrichedCardItemSchema = z.object({
  index: z.number().int().min(0),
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
});

const GeminiBulkEnrichResponseSchema = z.object({
  cards: z.array(EnrichedCardItemSchema).min(1),
});

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = BulkEnrichRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            'Danh sách từ vựng gửi lên không hợp lệ.',
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Chưa cấu hình GEMINI_API_KEY trong .env.local để sử dụng tính năng AI bổ sung thông tin.',
        },
        { status: 503 }
      );
    }

    const { items, contextTopic, targetLevel } = parsed.data;
    const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            cards: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  index: { type: SchemaType.INTEGER },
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
                },
                required: [
                  'index',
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
          },
          required: ['cards'],
        },
      },
    });

    const contextLine = [
      contextTopic ? `Chủ đề bộ thẻ: ${contextTopic}` : '',
      targetLevel ? `Trình độ: ${targetLevel}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const indexedInputList = items.map((item, idx) => ({
      index: idx,
      word: item.word,
      meaning_vi: item.meaning_vi || null,
      ipa: item.ipa || null,
      part_of_speech: item.part_of_speech || null,
      example_en: item.example_en || null,
      example_vi: item.example_vi || null,
    }));

    const prompt = `Bạn là Chuyên gia ngôn ngữ học tiếng Anh và Biên tập viên từ điển Anh-Việt.
Hãy phân tích và bổ sung đầy đủ các cột còn thiếu cho ĐÚNG ${items.length} mục từ vựng dưới đây (giữ nguyên thứ tự "index" từ 0 đến ${items.length - 1}):
${contextLine ? `Ngữ cảnh bộ thẻ: ${contextLine}\n` : ''}
Dữ liệu đầu vào (JSON):
${JSON.stringify(indexedInputList, null, 2)}

Quy tắc bắt buộc:
- Giữ nguyên "index" tương ứng với từng từ đầu vào.
- Nếu "meaning_vi" (hoặc ipa/example_en/example_vi) đã được người dùng nhập sẵn khác null, hãy tôn trọng ý nghĩa đó khi tạo câu ví dụ và bổ sung các cột còn thiếu.
- ipa: Phiên âm chuẩn Anh-Mỹ trong dấu /.../.
- part_of_speech: Một trong ['noun', 'verb', 'adjective', 'adverb', 'phrasal_verb', 'phrase', 'collocation'].
- meaning_vi: Nghĩa tiếng Việt chuẩn xác, tự nhiên, ngắn gọn.
- example_en: 1 câu ví dụ tiếng Anh tự nhiên chứa từ đó.
- example_vi: Bản dịch tiếng Việt chính xác của example_en.
- synonyms: 2–3 từ/cụm từ đồng nghĩa tiếng Anh.`;

    const result = await model.generateContent(prompt);
    const rawJson = result.response.text();
    const validated = GeminiBulkEnrichResponseSchema.parse(JSON.parse(rawJson));

    // Align and merge AI results while preserving any non-empty fields already provided by user
    const byIndex = new Map(validated.cards.map((c) => [c.index, c]));
    const byWord = new Map(
      validated.cards.map((c) => [c.word.trim().toLowerCase(), c])
    );

    const enrichedItems = items.map((orig, idx) => {
      const aiMatch =
        byIndex.get(idx) ?? byWord.get(orig.word.trim().toLowerCase());

      return {
        word: orig.word.trim(),
        ipa: orig.ipa?.trim() || aiMatch?.ipa || '',
        partOfSpeech:
          orig.part_of_speech?.trim() || aiMatch?.part_of_speech || 'noun',
        meaningVi: orig.meaning_vi?.trim() || aiMatch?.meaning_vi || '',
        exampleEn: orig.example_en?.trim() || aiMatch?.example_en || '',
        exampleVi: orig.example_vi?.trim() || aiMatch?.example_vi || '',
        synonyms:
          orig.synonyms && orig.synonyms.length > 0
            ? orig.synonyms
            : aiMatch?.synonyms ?? [],
      };
    });

    return NextResponse.json({ items: enrichedItems });
  } catch (err) {
    console.error('[/api/vocabulary/bulk-enrich Error]', err);
    return NextResponse.json(
      {
        error:
          'Không thể phân tích & bổ sung từ vựng bằng AI lúc này. Vui lòng thử lại.',
      },
      { status: 500 }
    );
  }
}

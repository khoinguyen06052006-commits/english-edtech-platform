import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { z } from 'zod';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';

const AutofillRequestSchema = z.object({
  word: z.string().trim().min(1, 'Vui lòng nhập từ tiếng Anh.').max(120),
  contextTopic: z.string().trim().max(100).optional(),
  targetLevel: z.string().trim().max(20).optional(),
});

const AutofillResponseSchema = z.object({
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

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = AutofillRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Từ vựng đầu vào không hợp lệ.',
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Chưa cấu hình GEMINI_API_KEY trong .env.local để sử dụng AI Tự điền.',
        },
        { status: 503 }
      );
    }

    const { word, contextTopic, targetLevel } = parsed.data;
    const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
        responseSchema: {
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
    });

    const contextHint = [
      contextTopic ? `Chủ đề bộ thẻ: ${contextTopic}` : '',
      targetLevel ? `Trình độ hướng tới: ${targetLevel}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const prompt = `Bạn là Chuyên gia từ điển Anh-Việt và Ngôn ngữ học tiếng Anh.
Hãy phân tích chính xác từ/cụm từ tiếng Anh sau: "${word}"
${contextHint ? `Ngữ cảnh tham khảo: ${contextHint}` : ''}

Yêu cầu trả về JSON chuẩn:
- word: Từ/cụm từ chuẩn chính tả (nếu người dùng gõ lỗi chính tả nhẹ, hãy giữ hoặc chuẩn hóa chữ thường hợp lý).
- ipa: Phiên âm IPA chuẩn Anh-Mỹ (General American), đặt trong dấu /.../.
- part_of_speech: Chọn chính xác trong ['noun', 'verb', 'adjective', 'adverb', 'phrasal_verb', 'phrase', 'collocation'].
- meaning_vi: Nghĩa tiếng Việt chuẩn xác, tự nhiên và sát ngữ cảnh nhất.
- example_en: 1 câu ví dụ tiếng Anh tự nhiên, đắt giá, chứa từ "${word}".
- example_vi: Bản dịch tiếng Việt mượt mà của câu ví dụ trên.
- synonyms: Mảng từ 2 đến 4 từ/cụm từ đồng nghĩa tiếng Anh thông dụng.`;

    const result = await model.generateContent(prompt);
    const rawJson = result.response.text();
    const validated = AutofillResponseSchema.parse(JSON.parse(rawJson));

    return NextResponse.json(validated);
  } catch (err) {
    console.error('[/api/vocabulary/autofill Error]', err);
    return NextResponse.json(
      {
        error:
          'Không thể tự điền từ vựng bằng AI lúc này. Vui lòng thử lại hoặc nhập thủ công.',
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  READING_CATEGORIES,
  ReadingCategory,
} from '@/core/entities/reading.entity';
import {
  generateReadingPassageWithGemini,
  hasValidGeminiApiKey,
} from '@/infrastructure/ai/ai-reading.service';
import { createServerContainer } from '@/infrastructure/di/container';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';
import { Json } from '@/infrastructure/supabase/database.types';
import { CURATED_READING_PASSAGES } from '@/shared/data/graded-reading-passages';

const GenerateReadingRequestSchema = z.object({
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).default('B1'),
  category: z
    .enum([
      'short_story',
      'science_tech',
      'culture_travel',
      'psychology_mindset',
      'business_economics',
      'exam_prep',
    ])
    .optional(),
  customTopic: z.string().trim().max(180).optional().default(''),
  useMistakes: z.boolean().optional().default(false),
  clientTargetWords: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
});

async function collectMistakeWordsForCurrentUser(
  clientFallbackWords: string[] = []
): Promise<string[]> {
  const words = new Set<string>();
  for (const w of clientFallbackWords) {
    const clean = w.trim().toLowerCase();
    if (clean && /^[a-z][a-z\s'-]{1,35}$/i.test(clean)) {
      words.add(clean);
    }
  }

  if (!isSupabaseConfigured()) {
    return Array.from(words).slice(0, 10);
  }

  try {
    const { supabase, useCases } = createServerContainer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return Array.from(words).slice(0, 10);
    }

    // 1. Cards with lapses or low recall ratings in user_card_progress
    const { data: weakProgress } = await supabase
      .from('user_card_progress')
      .select('card_id')
      .eq('user_id', user.id)
      .or('lapse_count.gt.0,last_quality.lte.2')
      .limit(12);

    const weakCardIds = (weakProgress ?? []).map((r) => r.card_id);
    if (weakCardIds.length > 0) {
      const { data: cardRows } = await supabase
        .from('cards')
        .select('front_text')
        .in('id', weakCardIds);
      for (const c of cardRows ?? []) {
        if (c.front_text && c.front_text.length <= 32) {
          words.add(c.front_text.trim());
        }
      }
    }

    // 2. Quiz wrong answer targets
    if (words.size < 8) {
      const mistakeAttempts = await useCases.getWrongAnswersReview.execute(user.id);
      for (const attempt of mistakeAttempts) {
        for (const wrong of attempt.wrongAnswers) {
          const front = wrong.sourceCard?.frontText?.trim();
          if (front && front.length <= 32) {
            words.add(front);
            if (words.size >= 10) break;
          }
        }
        if (words.size >= 10) break;
      }
    }
  } catch (err) {
    console.warn('[collectMistakeWordsForCurrentUser]', err);
  }

  return Array.from(words).slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = GenerateReadingRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Dữ liệu yêu cầu tạo bài đọc không hợp lệ.',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { level, customTopic, useMistakes, clientTargetWords } = parsed.data;
    const category: ReadingCategory =
      parsed.data.category ??
      (useMistakes ? 'exam_prep' : READING_CATEGORIES[0]!);

    const targetWords = useMistakes
      ? await collectMistakeWordsForCurrentUser(clientTargetWords)
      : [];

    if (!hasValidGeminiApiKey()) {
      const suggested =
        CURATED_READING_PASSAGES.find(
          (p) => p.cefrLevel === level && p.category === category
        ) ??
        CURATED_READING_PASSAGES.find((p) => p.cefrLevel === level) ??
        CURATED_READING_PASSAGES[0]!;

      return NextResponse.json(
        {
          error:
            'Chưa cấu hình GEMINI_API_KEY hợp lệ trong .env.local để AI tạo bài đọc mới. Bạn có thể mở ngay bài đọc chuẩn cùng cấp độ bên dưới!',
          suggestedSlug: suggested.slug,
          suggestedTitle: suggested.title,
          targetWords,
        },
        { status: 503 }
      );
    }

    const effectiveTopic =
      customTopic.length > 0
        ? customTopic
        : useMistakes && targetWords.length > 0
        ? `Practical story and reflection incorporating review vocabulary: ${targetWords.join(', ')}`
        : `Engaging ${level} reading passage on ${category}`;

    const generated = await generateReadingPassageWithGemini({
      level,
      category,
      topicHint: effectiveTopic,
      targetWords,
      slugPrefix: 'ai',
    });

    let persistedToDb = false;
    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createSupabaseAdminClient();
        const { data: inserted, error: insertError } = await admin
          .from('reading_passages')
          .insert({
            slug: generated.slug,
            title: generated.title,
            title_vi: generated.titleVi,
            cefr_level: generated.cefrLevel,
            category: generated.category,
            summary_vi: generated.summaryVi,
            estimated_minutes: generated.estimatedMinutes,
            word_count: generated.wordCount,
            paragraphs: generated.paragraphs as unknown as Json,
            vocabulary_notes: generated.vocabularyNotes as unknown as Json,
            grammar_highlights: generated.grammarHighlights as unknown as Json,
            comprehension_questions:
              generated.comprehensionQuestions as unknown as Json,
            is_public: true,
          })
          .select('id, slug')
          .single();

        if (!insertError && inserted) {
          generated.id = inserted.id;
          persistedToDb = true;
        }
      } catch (dbErr) {
        console.warn('[API /reading/generate DB persist warning]', dbErr);
      }
    }

    return NextResponse.json({
      passage: generated,
      persistedToDb,
      usedTargetWords: targetWords,
    });
  } catch (err) {
    console.error('[API /reading/generate Error]', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Không thể tạo bài đọc AI: ${err.message}`
            : 'Đã xảy ra lỗi khi tạo bài đọc bằng AI.',
      },
      { status: 500 }
    );
  }
}

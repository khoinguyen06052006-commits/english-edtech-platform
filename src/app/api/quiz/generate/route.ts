import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { GenerateQuizRequestSchema } from '@/application/dtos/ai-quiz.dto';
import { Question } from '@/core/entities/quiz.entity';
import {
  generateEnglishQuizWithAI,
  mapConfiguratorToSchemaMetadata,
} from '@/infrastructure/ai/ai-quiz.service';
import {
  mapPublicQuestionRowToEntity,
  mapQuestionEntityToInsertRow,
  toPublicQuestionView,
} from '@/infrastructure/repositories/mappers/quiz.mapper';
import { signGradingPayload } from '@/infrastructure/security/grading-token';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

const SECONDS_PER_QUESTION = 45;

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = GenerateQuizRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Cấu hình bài test không hợp lệ.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const meta = mapConfiguratorToSchemaMetadata(
      input.targetGoal,
      input.level
    );
    const normalizedTopic = input.topic.trim();
    const timeLimitSeconds = input.questionCount * SECONDS_PER_QUESTION;

    // 1. Check Supabase Quiz Bank first to reuse existing quiz and save AI API cost
    if (isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseServerClient();
        let bankQuery = supabase
          .from('quizzes')
          .select('*')
          .eq('is_published', true)
          .eq('goal', meta.goal)
          .eq('cefr_level', meta.cefrLevel)
          .eq('questions_count', input.questionCount)
          .limit(5);

        if (meta.examTag) {
          bankQuery = bankQuery.eq('exam_tag', meta.examTag);
        }
        if (normalizedTopic) {
          bankQuery = bankQuery.or(
            `topic.ilike.%${normalizedTopic}%,title.ilike.%${normalizedTopic}%`
          );
        }

        const { data: cachedQuizzes } = await bankQuery;
        if (cachedQuizzes && cachedQuizzes.length > 0) {
          const pickedQuiz = cachedQuizzes[0]!;
          const { data: cachedQuestionRows } = await supabase
            .from('quiz_questions_public')
            .select('*')
            .eq('quiz_id', pickedQuiz.id)
            .order('order_index', { ascending: true });

          if (
            cachedQuestionRows &&
            cachedQuestionRows.length >= input.questionCount
          ) {
            return NextResponse.json({
              quizId: pickedQuiz.id,
              title: pickedQuiz.title,
              description: pickedQuiz.description,
              timeLimitSeconds:
                pickedQuiz.time_limit_seconds ?? timeLimitSeconds,
              passScorePercent: Number(pickedQuiz.pass_score_percent),
              source: 'database_cache',
              persistedToDb: true,
              questions: cachedQuestionRows
                .slice(0, input.questionCount)
                .map(mapPublicQuestionRowToEntity),
            });
          }
        }
      } catch (cacheErr) {
        console.warn('[Quiz Bank Lookup Skipped]', cacheErr);
      }
    }

    // 2. Generate quiz using Gemini / OpenAI (or curated fallback when no AI key is configured)
    const generated = await generateEnglishQuizWithAI(input);
    const quizUuid = crypto.randomUUID();
    const slug = `ai-${meta.examTag?.toLowerCase() ?? meta.goal}-${meta.cefrLevel.toLowerCase()}-${Date.now()}-${quizUuid.slice(0, 6)}`;

    let currentUserId: string | null = null;
    if (isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseServerClient();
        const { data } = await supabase.auth.getUser();
        currentUserId = data.user?.id ?? null;
      } catch {
        currentUserId = null;
      }
    }

    const domainQuestions: Question[] = generated.quiz.questions.map(
      (q, index) => {
        const id = crypto.randomUUID();
        const now = new Date();
        if (q.questionType === 'multiple_choice') {
          return {
            id,
            quizId: quizUuid,
            questionType: 'multiple_choice',
            prompt: q.prompt,
            passage: q.passage ?? null,
            audioUrl: null,
            questionData: {
              options: q.options as [
                { id: string; text: string },
                { id: string; text: string },
                { id: string; text: string },
                { id: string; text: string },
              ],
            },
            correctAnswer: { optionId: q.correctOptionId },
            explanation: q.explanationVi,
            grammarTopic: q.grammarTopic,
            points: 1,
            orderIndex: index + 1,
            createdAt: now,
            updatedAt: now,
          };
        }

        return {
          id,
          quizId: quizUuid,
          questionType: 'fill_in_blank',
          prompt: q.prompt,
          passage: q.passage ?? null,
          audioUrl: null,
          questionData: {
            blanksCount: 1,
            caseSensitive: false,
            hint: q.hint,
          },
          correctAnswer: {
            blanks: [q.acceptedAnswers],
          },
          explanation: q.explanationVi,
          grammarTopic: q.grammarTopic,
          points: 1,
          orderIndex: index + 1,
          createdAt: now,
          updatedAt: now,
        };
      }
    );

    // 3. Persist generated quiz + questions into Supabase when Service Role Key is available
    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createSupabaseAdminClient();
        const { error: quizInsertError } = await admin.from('quizzes').insert({
          id: quizUuid,
          slug,
          title: generated.quiz.title,
          description: generated.quiz.description,
          goal: meta.goal,
          skill: meta.skill,
          cefr_level: meta.cefrLevel,
          exam_tag: meta.examTag,
          topic: normalizedTopic || input.targetGoal,
          time_limit_seconds: timeLimitSeconds,
          pass_score_percent: 70,
          is_published: true,
          created_by: currentUserId,
        });

        if (quizInsertError) {
          throw new Error(quizInsertError.message);
        }

        const questionInserts = domainQuestions.map((q) =>
          mapQuestionEntityToInsertRow(q, quizUuid)
        );

        const { error: questionsInsertError } = await admin
          .from('questions')
          .insert(questionInserts);

        if (questionsInsertError) {
          throw new Error(questionsInsertError.message);
        }

        return NextResponse.json({
          quizId: quizUuid,
          title: generated.quiz.title,
          description: generated.quiz.description,
          timeLimitSeconds,
          passScorePercent: 70,
          source:
            generated.provider === 'curated_fallback'
              ? 'curated_fallback'
              : 'ai_generated',
          provider: generated.provider,
          persistedToDb: true,
          questions: domainQuestions.map(toPublicQuestionView),
        });
      } catch (persistErr) {
        console.warn('[Quiz Persistence Skipped, Falling Back to Signed Token]', persistErr);
      }
    }

    // 4. Signed gradingToken fallback when Supabase Service Role is not configured
    const gradingToken = signGradingPayload({
      quizId: quizUuid,
      quizTitle: generated.quiz.title,
      passScorePercent: 70,
      questions: domainQuestions,
    });

    return NextResponse.json({
      quizId: quizUuid,
      title: generated.quiz.title,
      description: generated.quiz.description,
      timeLimitSeconds,
      passScorePercent: 70,
      source:
        generated.provider === 'curated_fallback'
          ? 'curated_fallback'
          : 'ai_generated',
      provider: generated.provider,
      persistedToDb: false,
      gradingToken,
      questions: domainQuestions.map(toPublicQuestionView),
    });
  } catch (err) {
    console.error('[/api/quiz/generate Error]', err);
    return NextResponse.json(
      { error: 'Không thể khởi tạo bài kiểm tra. Vui lòng thử lại.' },
      { status: 500 }
    );
  }
}

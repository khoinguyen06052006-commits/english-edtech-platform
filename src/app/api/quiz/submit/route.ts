import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { SupabaseClient } from '@supabase/supabase-js';
import { SubmitQuizApiSchema } from '@/application/dtos/ai-quiz.dto';
import {
  Question,
  QuestionReviewDetail,
  QuizSubmissionResult,
  SubmittedQuestionAnswer,
  WrongAnswerRecord,
} from '@/core/entities/quiz.entity';
import { QuizGraderService } from '@/core/services/quiz-grader.service';
import { SM2AlgorithmService } from '@/core/services/sm2-algorithm.service';
import { mapProgressRowToEntity } from '@/infrastructure/repositories/mappers/flashcard.mapper';
import { mapQuestionRowToEntity } from '@/infrastructure/repositories/mappers/quiz.mapper';
import { verifyGradingPayload } from '@/infrastructure/security/grading-token';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';
import { Database, Json } from '@/infrastructure/supabase/database.types';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const graderService = new QuizGraderService();
const sm2Service = new SM2AlgorithmService();
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function syncWrongCardsToSM2(
  supabase: SupabaseClient<Database>,
  userId: string,
  wrongAnswers: WrongAnswerRecord[]
): Promise<number> {
  const uniqueCardRefs = new Map<
    string,
    { cardId: string; deckId: string }
  >();

  for (const wrong of wrongAnswers) {
    const ref = wrong.sourceCard;
    if (!ref) continue;
    if (!UUID_REGEX.test(ref.cardId) || !UUID_REGEX.test(ref.deckId)) continue;
    if (!uniqueCardRefs.has(ref.cardId)) {
      uniqueCardRefs.set(ref.cardId, {
        cardId: ref.cardId,
        deckId: ref.deckId,
      });
    }
  }

  const cardIds = Array.from(uniqueCardRefs.keys());
  if (cardIds.length === 0) return 0;

  const { data: existingRows, error: fetchErr } = await supabase
    .from('user_card_progress')
    .select('*')
    .eq('user_id', userId)
    .in('card_id', cardIds);

  if (fetchErr) {
    throw new Error(fetchErr.message);
  }

  const existingByCardId = new Map(
    (existingRows ?? []).map((row) => {
      const entity = mapProgressRowToEntity(row);
      return [entity.cardId, entity] as const;
    })
  );

  const now = new Date();
  const upsertRows: Database['public']['Tables']['user_card_progress']['Insert'][] =
    cardIds.map((cardId) => {
      const ref = uniqueCardRefs.get(cardId)!;
      const existing = existingByCardId.get(cardId);
      const prevState = existing
        ? {
            repetitions: existing.repetitions,
            easeFactor: existing.easeFactor,
            intervalDays: existing.intervalDays,
            totalReviews: existing.totalReviews,
            lapseCount: existing.lapseCount,
            status: existing.status,
          }
        : sm2Service.createInitialState();

      // Quality = 1 ('again') queues the missed word for immediate SM-2 review
      const next = sm2Service.calculateNextReview(prevState, 1, now);

      return {
        user_id: userId,
        card_id: cardId,
        deck_id: existing?.deckId ?? ref.deckId,
        status: existing && existing.totalReviews > 0 ? 'relearning' : 'learning',
        repetitions: next.repetitions,
        ease_factor: next.easeFactor,
        interval_days: next.intervalDays,
        last_quality: next.lastQuality,
        next_review_at: next.nextReviewAt.toISOString(),
        last_reviewed_at: next.lastReviewedAt.toISOString(),
        total_reviews: next.totalReviews,
        lapse_count: Math.max(1, next.lapseCount),
      };
    });

  const { error: upsertErr } = await supabase
    .from('user_card_progress')
    .upsert(upsertRows, { onConflict: 'user_id,card_id' });

  if (upsertErr) {
    throw new Error(upsertErr.message);
  }

  return upsertRows.length;
}

function formatUserAnswer(
  question: Question,
  submitted?: SubmittedQuestionAnswer
): string {
  if (!submitted) return 'Chưa trả lời';
  if (
    question.questionType === 'multiple_choice' &&
    submitted.questionType === 'multiple_choice'
  ) {
    if (!submitted.selectedOptionId) return 'Chưa chọn đáp án';
    const opt = question.questionData.options.find(
      (o) => o.id === submitted.selectedOptionId
    );
    return opt
      ? `${submitted.selectedOptionId}. ${opt.text}`
      : submitted.selectedOptionId;
  }

  if (
    question.questionType === 'fill_in_blank' &&
    submitted.questionType === 'fill_in_blank'
  ) {
    const text = submitted.blanks
      .map((b) => b.trim())
      .filter(Boolean)
      .join(' / ');
    return text || 'Chưa điền từ';
  }

  if (
    question.questionType === 'sentence_order' &&
    submitted.questionType === 'sentence_order'
  ) {
    if (submitted.orderedTokenIds.length === 0) return 'Chưa sắp xếp';
    return submitted.orderedTokenIds
      .map(
        (id) =>
          question.questionData.tokens.find((t) => t.id === id)?.text ?? id
      )
      .join(' ');
  }

  return 'Chưa trả lời';
}

function formatCorrectAnswer(question: Question): {
  display: string;
  rawTerm: string;
} {
  switch (question.questionType) {
    case 'multiple_choice': {
      const opt = question.questionData.options.find(
        (o) => o.id === question.correctAnswer.optionId
      );
      const rawTerm = opt?.text ?? question.correctAnswer.optionId;
      return {
        display: opt ? `${opt.id}. ${opt.text}` : question.correctAnswer.optionId,
        rawTerm,
      };
    }
    case 'fill_in_blank': {
      const rawTerm = question.correctAnswer.blanks[0]?.[0] ?? '';
      return {
        display: question.correctAnswer.blanks
          .map((variants) => variants[0] ?? '')
          .join(' / '),
        rawTerm,
      };
    }
    case 'sentence_order': {
      const sentence =
        question.correctAnswer.expectedSentence ??
        question.correctAnswer.orderedTokenIds
          .map(
            (id) =>
              question.questionData.tokens.find((t) => t.id === id)?.text ?? id
          )
          .join(' ');
      return { display: sentence, rawTerm: sentence };
    }
  }
}

function buildFlashcardSuggestion(
  question: Question,
  correct: { display: string; rawTerm: string }
) {
  if (question.sourceCard) {
    return {
      frontText: question.sourceCard.frontText,
      backText: question.sourceCard.backText,
      ipa: question.sourceCard.ipa ?? null,
      exampleSentence: question.sourceCard.exampleSentence ?? null,
      exampleTranslation: question.sourceCard.exampleTranslation ?? null,
      usageNote:
        question.sourceCard.usageNote ?? question.explanation ?? null,
      topic: question.grammarTopic ?? 'Ôn tập từ vựng',
    };
  }

  const filledExample = question.prompt.includes('_')
    ? question.prompt.replace(/_+/g, correct.rawTerm)
    : null;

  const isConciseTerm = correct.rawTerm.split(/\s+/).length <= 3;

  return {
    frontText: isConciseTerm
      ? `${correct.rawTerm}${question.grammarTopic ? ` (${question.grammarTopic})` : ''}`
      : question.prompt,
    backText: question.explanation
      ? `${correct.display} — ${question.explanation}`
      : `Đáp án đúng: ${correct.display}`,
    exampleSentence: filledExample,
    usageNote: question.explanation,
    topic: question.grammarTopic ?? 'Ôn tập bài Test',
  };
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = SubmitQuizApiSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu nộp bài không hợp lệ.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    let questions: Question[] = [];
    let quizTitle = input.quizTitle ?? 'Bài kiểm tra tiếng Anh';
    let passScorePercent = input.passScorePercent;
    let loadedFromDb = false;

    // 1. Verify signed token if unpersisted/demo quiz
    if (input.gradingToken) {
      const verified = verifyGradingPayload(input.gradingToken);
      if (!verified || verified.quizId !== input.quizId) {
        return NextResponse.json(
          { error: 'Phiên làm bài không hợp lệ hoặc đã hết hạn.' },
          { status: 400 }
        );
      }
      questions = verified.questions;
      quizTitle = verified.quizTitle;
      passScorePercent = verified.passScorePercent;
    } else if (isSupabaseConfigured()) {
      // 2. Load authoritative questions + correct_answer from Supabase
      const dbClient = isSupabaseAdminConfigured()
        ? createSupabaseAdminClient()
        : createSupabaseServerClient();

      const [{ data: quizRow }, { data: questionRows }] = await Promise.all([
        dbClient
          .from('quizzes')
          .select('id, title, pass_score_percent')
          .eq('id', input.quizId)
          .maybeSingle(),
        dbClient
          .from('questions')
          .select('*')
          .eq('quiz_id', input.quizId)
          .order('order_index', { ascending: true }),
      ]);

      if (!quizRow || !questionRows || questionRows.length === 0) {
        return NextResponse.json(
          { error: 'Không tìm thấy bài kiểm tra.' },
          { status: 404 }
        );
      }

      quizTitle = quizRow.title;
      passScorePercent = Number(quizRow.pass_score_percent);
      questions = questionRows.map(mapQuestionRowToEntity);
      loadedFromDb = true;
    }

    if (questions.length === 0) {
      return NextResponse.json(
        { error: 'Không có câu hỏi để chấm điểm.' },
        { status: 400 }
      );
    }

    // 3. Grade using QuizGraderService (auto-normalizes case & extra spaces)
    const graded = graderService.gradeQuiz(
      questions,
      input.answers,
      passScorePercent
    );

    const submittedMap = new Map(
      input.answers.map((a) => [a.questionId, a] as const)
    );
    const gradedMap = new Map(
      graded.answers.map((a) => [a.questionId, a] as const)
    );

    const questionReviews: QuestionReviewDetail[] = questions.map((q) => {
      const gradedItem = gradedMap.get(q.id);
      const submittedItem = submittedMap.get(q.id);
      const correctFormatted = formatCorrectAnswer(q);

      return {
        questionId: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        passage: q.passage,
        grammarTopic: q.grammarTopic,
        isCorrect: gradedItem?.isCorrect ?? false,
        pointsEarned: gradedItem?.pointsEarned ?? 0,
        maxPoints: q.points,
        userAnswerText: formatUserAnswer(q, submittedItem),
        correctAnswerText: correctFormatted.display,
        explanation: q.explanation,
        flashcardSuggestion: buildFlashcardSuggestion(q, correctFormatted),
      };
    });

    let attemptId = `attempt-${crypto.randomUUID()}`;
    let persistedToDb = false;
    let syncedWrongCardsCount = 0;

    // 4. Save attempt into quiz_attempts, update streak/logs, and sync SM-2 mistakes when authenticated
    if (isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseServerClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          if (loadedFromDb) {
            const { data: insertedAttempt, error: attemptError } = await supabase
              .from('quiz_attempts')
              .insert({
                user_id: user.id,
                quiz_id: input.quizId,
                status: 'completed',
                earned_points: graded.earnedPoints,
                max_points: graded.maxPoints,
                score_percent: graded.scorePercent,
                is_passed: graded.isPassed,
                correct_count: graded.correctCount,
                wrong_count: graded.wrongCount,
                time_spent_seconds: input.timeSpentSeconds,
                started_at: input.startedAt.toISOString(),
                completed_at: new Date().toISOString(),
                answers: graded.answers as unknown as Json,
                wrong_answers: graded.wrongAnswers as unknown as Json,
              })
              .select('id')
              .single();

            if (!attemptError && insertedAttempt) {
              attemptId = insertedAttempt.id;
              persistedToDb = true;
            }
          }

          await recordStudyActivity(user.id, 0, graded.scorePercent).catch(
            (err) => console.warn('[Streak Update Warning]', err)
          );

          if (graded.wrongAnswers.length > 0) {
            syncedWrongCardsCount = await syncWrongCardsToSM2(
              supabase,
              user.id,
              graded.wrongAnswers
            ).catch((err) => {
              console.warn('[SM-2 Mistake Sync Warning]', err);
              return 0;
            });
          }

          try {
            revalidatePath('/review-mistakes');
            revalidatePath('/decks');
            revalidatePath('/flashcards');
          } catch {
            // Safe to ignore if outside standard request revalidation context
          }
        }
      } catch (saveErr) {
        console.warn('[Save Quiz Attempt Skipped]', saveErr);
      }
    }

    const result: QuizSubmissionResult = {
      attemptId,
      quizId: input.quizId,
      quizTitle,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
      scorePercent: graded.scorePercent,
      isPassed: graded.isPassed,
      correctCount: graded.correctCount,
      wrongCount: graded.wrongCount,
      timeSpentSeconds: input.timeSpentSeconds,
      persistedToDb,
      syncedWrongCardsCount,
      questionReviews,
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error('[/api/quiz/submit Error]', err);
    return NextResponse.json(
      { error: 'Không thể chấm bài kiểm tra.' },
      { status: 500 }
    );
  }
}

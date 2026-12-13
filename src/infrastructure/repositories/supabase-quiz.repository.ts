import { SupabaseClient } from '@supabase/supabase-js';
import {
  Question,
  QuestionPublicView,
  Quiz,
  QuizAttempt,
} from '@/core/entities/quiz.entity';
import { NotFoundError } from '@/core/errors/domain.error';
import {
  CreateCompletedAttemptInput,
  IQuestionRepository,
  IQuizAttemptRepository,
  IQuizRepository,
  QuizFilter,
} from '@/core/repositories/quiz.repository';
import { Database, Json } from '@/infrastructure/supabase/database.types';
import {
  mapPublicQuestionRowToEntity,
  mapQuestionRowToEntity,
  mapQuizAttemptRowToEntity,
  mapQuizRowToEntity,
} from './mappers/quiz.mapper';

export class SupabaseQuizRepository implements IQuizRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findPublishedQuizzes(filter?: QuizFilter): Promise<Quiz[]> {
    let query = this.supabase
      .from('quizzes')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (filter?.goal) {
      query = query.eq('goal', filter.goal);
    }
    if (filter?.skill) {
      query = query.eq('skill', filter.skill);
    }
    if (filter?.cefrLevel) {
      query = query.eq('cefr_level', filter.cefrLevel);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapQuizRowToEntity);
  }

  async findById(quizId: string): Promise<Quiz | null> {
    const { data, error } = await this.supabase
      .from('quizzes')
      .select('*')
      .eq('id', quizId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapQuizRowToEntity(data) : null;
  }
}

export class SupabaseQuestionRepository implements IQuestionRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async findPublicByQuizId(quizId: string): Promise<QuestionPublicView[]> {
    const { data, error } = await this.supabase
      .from('quiz_questions_public')
      .select('*')
      .eq('quiz_id', quizId)
      .order('order_index', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapPublicQuestionRowToEntity);
  }

  async findWithAnswersByQuizId(quizId: string): Promise<Question[]> {
    const { data, error } = await this.supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', quizId)
      .order('order_index', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapQuestionRowToEntity);
  }
}

export class SupabaseQuizAttemptRepository implements IQuizAttemptRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async createCompletedAttempt(
    input: CreateCompletedAttemptInput
  ): Promise<QuizAttempt> {
    const { data, error } = await this.supabase
      .from('quiz_attempts')
      .insert({
        user_id: input.userId,
        quiz_id: input.quizId,
        status: 'completed',
        earned_points: input.earnedPoints,
        max_points: input.maxPoints,
        score_percent: input.scorePercent,
        is_passed: input.isPassed,
        correct_count: input.correctCount,
        wrong_count: input.wrongCount,
        time_spent_seconds: input.timeSpentSeconds,
        started_at: input.startedAt.toISOString(),
        completed_at: input.completedAt.toISOString(),
        answers: input.answers as unknown as Json,
        wrong_answers: input.wrongAnswers as unknown as Json,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapQuizAttemptRowToEntity(data);
  }

  async findByIdForUser(
    attemptId: string,
    userId: string
  ): Promise<QuizAttempt | null> {
    const { data, error } = await this.supabase
      .from('quiz_attempts')
      .select('*')
      .eq('id', attemptId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapQuizAttemptRowToEntity(data) : null;
  }

  async findAttemptsWithMistakes(
    userId: string,
    limit = 20
  ): Promise<QuizAttempt[]> {
    const { data, error } = await this.supabase
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gt('wrong_count', 0)
      .order('completed_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapQuizAttemptRowToEntity);
  }

  async markWrongAnswerReviewed(
    attemptId: string,
    userId: string,
    questionId: string,
    reviewed: boolean
  ): Promise<QuizAttempt> {
    const existing = await this.findByIdForUser(attemptId, userId);
    if (!existing) {
      throw new NotFoundError('QuizAttempt', attemptId);
    }

    const updatedWrongAnswers = existing.wrongAnswers.map((item) =>
      item.questionId === questionId ? { ...item, reviewed } : item
    );

    const { data, error } = await this.supabase
      .from('quiz_attempts')
      .update({
        wrong_answers: updatedWrongAnswers as unknown as Json,
      })
      .eq('id', attemptId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapQuizAttemptRowToEntity(data);
  }
}

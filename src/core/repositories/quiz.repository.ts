import { CEFRLevel, LearningGoal } from '../entities/flashcard.entity';
import {
  GradedAnswerRecord,
  Question,
  QuestionPublicView,
  Quiz,
  QuizAttempt,
  QuizSkill,
  WrongAnswerRecord,
} from '../entities/quiz.entity';

export interface QuizFilter {
  goal?: LearningGoal;
  skill?: QuizSkill;
  cefrLevel?: CEFRLevel;
}

export interface CreateCompletedAttemptInput {
  userId: string;
  quizId: string;
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  timeSpentSeconds: number;
  startedAt: Date;
  completedAt: Date;
  answers: GradedAnswerRecord[];
  wrongAnswers: WrongAnswerRecord[];
}

export interface IQuizRepository {
  findPublishedQuizzes(filter?: QuizFilter): Promise<Quiz[]>;
  findById(quizId: string): Promise<Quiz | null>;
}

export interface IQuestionRepository {
  findPublicByQuizId(quizId: string): Promise<QuestionPublicView[]>;
  findWithAnswersByQuizId(quizId: string): Promise<Question[]>;
}

export interface IQuizAttemptRepository {
  createCompletedAttempt(input: CreateCompletedAttemptInput): Promise<QuizAttempt>;
  findByIdForUser(attemptId: string, userId: string): Promise<QuizAttempt | null>;
  findAttemptsWithMistakes(userId: string, limit?: number): Promise<QuizAttempt[]>;
  markWrongAnswerReviewed(
    attemptId: string,
    userId: string,
    questionId: string,
    reviewed: boolean
  ): Promise<QuizAttempt>;
}

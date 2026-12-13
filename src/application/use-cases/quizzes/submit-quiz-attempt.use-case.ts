import { QuizAttempt } from '@/core/entities/quiz.entity';
import { NotFoundError, ValidationError } from '@/core/errors/domain.error';
import {
  IQuestionRepository,
  IQuizAttemptRepository,
  IQuizRepository,
} from '@/core/repositories/quiz.repository';
import { QuizGraderService } from '@/core/services/quiz-grader.service';
import { SubmitQuizAttemptDTO } from '@/application/dtos/quiz.dto';

export class SubmitQuizAttemptUseCase {
  constructor(
    private readonly quizRepository: IQuizRepository,
    private readonly questionRepository: IQuestionRepository,
    private readonly attemptRepository: IQuizAttemptRepository,
    private readonly graderService: QuizGraderService
  ) {}

  async execute(input: SubmitQuizAttemptDTO): Promise<QuizAttempt> {
    const quiz = await this.quizRepository.findById(input.quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz', input.quizId);
    }

    const questions = await this.questionRepository.findWithAnswersByQuizId(quiz.id);
    if (questions.length === 0) {
      throw new ValidationError('Cannot submit an attempt for a quiz with no questions.');
    }

    const graded = this.graderService.gradeQuiz(
      questions,
      input.answers,
      quiz.passScorePercent
    );

    return this.attemptRepository.createCompletedAttempt({
      userId: input.userId,
      quizId: quiz.id,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
      scorePercent: graded.scorePercent,
      isPassed: graded.isPassed,
      correctCount: graded.correctCount,
      wrongCount: graded.wrongCount,
      timeSpentSeconds: input.timeSpentSeconds,
      startedAt: input.startedAt,
      completedAt: new Date(),
      answers: graded.answers,
      wrongAnswers: graded.wrongAnswers,
    });
  }
}

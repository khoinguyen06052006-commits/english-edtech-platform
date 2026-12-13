import { QuizAttempt } from '@/core/entities/quiz.entity';
import { IQuizAttemptRepository } from '@/core/repositories/quiz.repository';

export class GetWrongAnswersReviewUseCase {
  constructor(private readonly attemptRepository: IQuizAttemptRepository) {}

  async execute(userId: string, limit = 20): Promise<QuizAttempt[]> {
    return this.attemptRepository.findAttemptsWithMistakes(userId, limit);
  }
}

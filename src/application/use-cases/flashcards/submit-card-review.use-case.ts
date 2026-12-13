import { UserCardProgress } from '@/core/entities/flashcard.entity';
import { NotFoundError } from '@/core/errors/domain.error';
import {
  ICardRepository,
  IUserCardProgressRepository,
} from '@/core/repositories/flashcard.repository';
import { SM2AlgorithmService } from '@/core/services/sm2-algorithm.service';
import { SubmitCardReviewDTO } from '@/application/dtos/flashcard.dto';

export class SubmitCardReviewUseCase {
  constructor(
    private readonly cardRepository: ICardRepository,
    private readonly progressRepository: IUserCardProgressRepository,
    private readonly sm2Service: SM2AlgorithmService
  ) {}

  async execute(input: SubmitCardReviewDTO): Promise<UserCardProgress> {
    const card = await this.cardRepository.findById(input.cardId);
    if (!card) {
      throw new NotFoundError('Card', input.cardId);
    }

    const existingProgress = await this.progressRepository.findByUserAndCard(
      input.userId,
      input.cardId
    );

    const previousState = existingProgress
      ? {
          repetitions: existingProgress.repetitions,
          easeFactor: existingProgress.easeFactor,
          intervalDays: existingProgress.intervalDays,
          totalReviews: existingProgress.totalReviews,
          lapseCount: existingProgress.lapseCount,
          status: existingProgress.status,
        }
      : this.sm2Service.createInitialState();

    const quality = this.sm2Service.ratingToQuality(input.rating);
    const nextState = this.sm2Service.calculateNextReview(
      previousState,
      quality,
      new Date()
    );

    return this.progressRepository.upsertProgress({
      userId: input.userId,
      cardId: card.id,
      deckId: card.deckId,
      ...nextState,
    });
  }
}

import { DueFlashcardItem } from '@/core/entities/flashcard.entity';
import { NotFoundError } from '@/core/errors/domain.error';
import {
  IDeckRepository,
  IUserCardProgressRepository,
} from '@/core/repositories/flashcard.repository';
import { GetDueCardsDTO } from '@/application/dtos/flashcard.dto';

export class GetDueCardsUseCase {
  constructor(
    private readonly deckRepository: IDeckRepository,
    private readonly progressRepository: IUserCardProgressRepository
  ) {}

  async execute(input: GetDueCardsDTO): Promise<DueFlashcardItem[]> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck) {
      throw new NotFoundError('Deck', input.deckId);
    }

    return this.progressRepository.findDueQueueForDeck(
      input.userId,
      input.deckId,
      input.limit,
      new Date()
    );
  }

  async executeFullDeck(input: {
    userId: string;
    deckId: string;
  }): Promise<{
    dueQueue: DueFlashcardItem[];
    allCardsQueue: DueFlashcardItem[];
  }> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck) {
      throw new NotFoundError('Deck', input.deckId);
    }

    return this.progressRepository.findAllDeckStudyItems(
      input.userId,
      deck.id,
      new Date()
    );
  }
}

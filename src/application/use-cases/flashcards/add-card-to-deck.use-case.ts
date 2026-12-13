import { Card } from '@/core/entities/flashcard.entity';
import { ForbiddenError, NotFoundError } from '@/core/errors/domain.error';
import {
  ICardRepository,
  IDeckRepository,
} from '@/core/repositories/flashcard.repository';
import { AddCardToDeckDTO } from '@/application/dtos/flashcard.dto';

export class AddCardToDeckUseCase {
  constructor(
    private readonly deckRepository: IDeckRepository,
    private readonly cardRepository: ICardRepository
  ) {}

  async execute(
    input: AddCardToDeckDTO & { isAdmin?: boolean }
  ): Promise<Card> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck) {
      throw new NotFoundError('Deck', input.deckId);
    }

    const isOwner = deck.createdBy === input.userId;
    if (!isOwner && !input.isAdmin) {
      throw new ForbiddenError(
        'Bạn chỉ có thể thêm từ vựng vào bộ thẻ do chính bạn tạo.'
      );
    }

    return this.cardRepository.createCardIfNotExists({
      deckId: deck.id,
      frontText: input.word,
      backText: input.meaningVi,
      partOfSpeech: input.partOfSpeech || null,
      ipa: input.ipa || null,
      exampleSentence: input.exampleEn || null,
      exampleTranslation: input.exampleVi || null,
      synonyms: input.synonyms,
      usageNote: input.usageNote || null,
    });
  }
}

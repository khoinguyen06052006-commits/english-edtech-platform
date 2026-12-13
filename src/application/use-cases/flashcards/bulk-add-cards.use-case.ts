import { ForbiddenError, NotFoundError } from '@/core/errors/domain.error';
import {
  BatchCreateCardsResult,
  ICardRepository,
  IDeckRepository,
} from '@/core/repositories/flashcard.repository';
import { BulkAddCardsDTO } from '@/application/dtos/flashcard.dto';

export class BulkAddCardsUseCase {
  constructor(
    private readonly deckRepository: IDeckRepository,
    private readonly cardRepository: ICardRepository
  ) {}

  async execute(
    input: BulkAddCardsDTO & { isAdmin?: boolean }
  ): Promise<BatchCreateCardsResult> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck) {
      throw new NotFoundError('Deck', input.deckId);
    }

    const isOwner = deck.createdBy === input.userId;
    if (!isOwner && !input.isAdmin) {
      throw new ForbiddenError(
        'Bạn chỉ có thể nhập từ vựng vào bộ thẻ do chính bạn tạo.'
      );
    }

    return this.cardRepository.createCardsBatch(
      deck.id,
      input.cards.map((c) => ({
        deckId: deck.id,
        frontText: c.word,
        backText: c.meaningVi,
        partOfSpeech: c.partOfSpeech || null,
        ipa: c.ipa || null,
        exampleSentence: c.exampleEn || null,
        exampleTranslation: c.exampleVi || null,
        synonyms: c.synonyms,
      }))
    );
  }
}

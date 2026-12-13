import { Card, Deck } from '@/core/entities/flashcard.entity';
import {
  ICardRepository,
  IDeckRepository,
} from '@/core/repositories/flashcard.repository';
import { SaveMistakeToFlashcardDTO } from '@/application/dtos/mistake-flashcard.dto';

export interface SaveMistakeResult {
  deck: Deck;
  card: Card;
}

export class SaveMistakeToFlashcardUseCase {
  constructor(
    private readonly deckRepository: IDeckRepository,
    private readonly cardRepository: ICardRepository
  ) {}

  async execute(input: SaveMistakeToFlashcardDTO): Promise<SaveMistakeResult> {
    const slug = `mistake-bank-${input.userId.slice(0, 8)}`;

    const deck = await this.deckRepository.findOrCreatePersonalDeck({
      slug,
      title: 'Từ & Câu Sai Cần Ôn Tập',
      description:
        'Bộ thẻ SRS tự động tổng hợp từ các câu bạn làm sai trong bài kiểm tra.',
      goal: 'exam_prep',
      topic: input.topic ?? 'Mistake Review',
      cefrLevel: 'ALL',
      isPublic: false,
      createdBy: input.userId,
    });

    const card = await this.cardRepository.createCardIfNotExists({
      deckId: deck.id,
      frontText: input.frontText,
      backText: input.backText,
      partOfSpeech: 'mistake_review',
      ipa: input.ipa ?? null,
      exampleSentence: input.exampleSentence ?? null,
      exampleTranslation: input.exampleTranslation ?? null,
      usageNote: input.usageNote ?? null,
    });

    return { deck, card };
  }
}

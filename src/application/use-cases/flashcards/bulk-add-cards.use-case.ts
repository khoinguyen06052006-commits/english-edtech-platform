import { ForbiddenError, NotFoundError } from '@/core/errors/domain.error';
import {
  BatchCreateCardsResult,
  ICardRepository,
  IDeckRepository,
} from '@/core/repositories/flashcard.repository';
import { BulkAddCardsDTO } from '@/application/dtos/flashcard.dto';
import { normalizeCanonicalPos } from '@/domain/vocabulary/card-quality-validator';

function sanitizeIpa(raw: string | undefined): string | null {
  const trimmed = (raw ?? '').trim().replace(/^\/+|\/+$/g, '').replace(/[\[\]]/g, '').trim();
  if (!trimmed) return null;
  return `/${trimmed}/`;
}

function sanitizeSynonyms(raw: string[] | undefined, frontText: string): string[] {
  const frontLower = frontText.trim().toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw ?? []) {
    for (const part of item.split(/[,;|]/)) {
      const clean = part.trim();
      const lower = clean.toLowerCase();
      if (!clean || lower === frontLower || seen.has(lower)) continue;
      seen.add(lower);
      out.push(clean);
    }
  }
  return out.slice(0, 6);
}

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
      input.cards.map((c) => {
        const word = c.word.trim().replace(/\s+/g, ' ');
        return {
          deckId: deck.id,
          frontText: word,
          backText: c.meaningVi.trim().replace(/\s+/g, ' '),
          partOfSpeech: normalizeCanonicalPos(c.partOfSpeech, word) || c.partOfSpeech || null,
          ipa: sanitizeIpa(c.ipa),
          exampleSentence: c.exampleEn?.trim() || null,
          exampleTranslation: c.exampleVi?.trim() || null,
          synonyms: sanitizeSynonyms(c.synonyms, word),
        };
      })
    );
  }
}

import crypto from 'crypto';
import { Deck, LearningGoal } from '@/core/entities/flashcard.entity';
import { IDeckRepository } from '@/core/repositories/flashcard.repository';
import { CreateDeckDTO, DeckCategory } from '@/application/dtos/flashcard.dto';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

function mapCategoryToDeckMeta(category: DeckCategory): {
  goal: LearningGoal;
  topic: string;
  examTag: string | null;
} {
  switch (category) {
    case 'IELTS':
      return { goal: 'exam_prep', topic: 'IELTS', examTag: 'IELTS' };
    case 'TOEIC':
      return { goal: 'exam_prep', topic: 'TOEIC', examTag: 'TOEIC' };
    case 'Giao tiếp':
      return { goal: 'vocabulary', topic: 'Giao tiếp', examTag: null };
    case 'Cá nhân':
      return { goal: 'vocabulary', topic: 'Cá nhân', examTag: null };
  }
}

export class CreateDeckUseCase {
  constructor(private readonly deckRepository: IDeckRepository) {}

  async execute(input: CreateDeckDTO): Promise<Deck> {
    const meta = mapCategoryToDeckMeta(input.category);
    const baseSlug = slugify(input.title) || 'flashcard-deck';
    const uniqueSuffix = crypto.randomUUID().slice(0, 6);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    return this.deckRepository.createDeck({
      slug,
      title: input.title,
      description: input.description || null,
      goal: meta.goal,
      topic: meta.topic,
      cefrLevel: input.cefrLevel,
      examTag: meta.examTag,
      isPublic: input.isPublic,
      createdBy: input.userId,
    });
  }
}

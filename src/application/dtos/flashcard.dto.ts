import { z } from 'zod';
import { PART_OF_SPEECH_VALUES } from '@/core/entities/flashcard.entity';

export const PartOfSpeechSchema = z.enum(PART_OF_SPEECH_VALUES);

export const StudyRatingSchema = z.enum(['again', 'hard', 'good', 'easy']);

export const SubmitCardReviewSchema = z.object({
  userId: z.string().uuid(),
  cardId: z.string().uuid(),
  rating: StudyRatingSchema,
});

export type SubmitCardReviewDTO = z.infer<typeof SubmitCardReviewSchema>;

export const GetDueCardsSchema = z.object({
  userId: z.string().uuid(),
  deckId: z.string().uuid(),
  limit: z.number().int().min(1).max(10000).optional(),
});

export type GetDueCardsDTO = z.infer<typeof GetDueCardsSchema>;

export const DeckCategorySchema = z.enum([
  'IELTS',
  'TOEIC',
  'Giao tiếp',
  'Cá nhân',
]);

export type DeckCategory = z.infer<typeof DeckCategorySchema>;

export const DeckCEFRLevelSchema = z.enum([
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
]);

export const CreateDeckSchema = z.object({
  userId: z.string().uuid(),
  title: z.string().trim().min(2, 'Tên bộ thẻ phải có ít nhất 2 ký tự.').max(120),
  description: z.string().trim().max(500).optional().default(''),
  cefrLevel: DeckCEFRLevelSchema,
  category: DeckCategorySchema,
  isPublic: z.boolean().default(false),
});

export type CreateDeckDTO = z.infer<typeof CreateDeckSchema>;

export const AddCardToDeckSchema = z.object({
  userId: z.string().uuid(),
  deckId: z.string().uuid(),
  word: z.string().trim().min(1, 'Vui lòng nhập từ vựng.').max(200),
  ipa: z.string().trim().max(150).optional().default(''),
  partOfSpeech: PartOfSpeechSchema.optional().default('noun'),
  meaningVi: z.string().trim().min(1, 'Vui lòng nhập nghĩa tiếng Việt.').max(500),
  exampleEn: z.string().trim().max(1000).optional().default(''),
  exampleVi: z.string().trim().max(1000).optional().default(''),
  synonyms: z.array(z.string().trim().min(1)).max(15).optional().default([]),
  usageNote: z.string().trim().max(1000).optional().default(''),
});

export type AddCardToDeckDTO = z.infer<typeof AddCardToDeckSchema>;

export const BulkCardItemSchema = z.object({
  word: z.string().trim().min(1, 'Từ vựng không được để trống.').max(200),
  ipa: z.string().trim().max(150).optional().default(''),
  partOfSpeech: PartOfSpeechSchema.optional().default('noun'),
  meaningVi: z.string().trim().min(1, 'Nghĩa tiếng Việt không được để trống.').max(500),
  exampleEn: z.string().trim().max(1000).optional().default(''),
  exampleVi: z.string().trim().max(1000).optional().default(''),
  synonyms: z.array(z.string().trim().min(1)).max(15).optional().default([]),
});

export const BulkAddCardsSchema = z.object({
  userId: z.string().uuid(),
  deckId: z.string().uuid(),
  cards: z
    .array(BulkCardItemSchema)
    .min(1, 'Cần ít nhất 1 thẻ để lưu.')
    .max(30, 'Chỉ được phép nhập tối đa 30 thẻ mỗi lần.'),
});

export type BulkAddCardsDTO = z.infer<typeof BulkAddCardsSchema>;

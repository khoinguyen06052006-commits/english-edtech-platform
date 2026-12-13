import { z } from 'zod';

export const SaveMistakeToFlashcardSchema = z.object({
  userId: z.string().uuid(),
  frontText: z.string().min(1).max(500),
  backText: z.string().min(1).max(1000),
  ipa: z.string().max(150).nullable().optional(),
  exampleSentence: z.string().max(1000).nullable().optional(),
  exampleTranslation: z.string().max(1000).nullable().optional(),
  usageNote: z.string().max(1500).nullable().optional(),
  topic: z.string().max(100).optional(),
});

export type SaveMistakeToFlashcardDTO = z.infer<
  typeof SaveMistakeToFlashcardSchema
>;

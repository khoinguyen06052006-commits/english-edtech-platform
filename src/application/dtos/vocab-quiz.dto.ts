import { z } from 'zod';
import type { QuestionPublicView } from '@/core/entities/quiz.entity';

export const VocabQuizSourceModeSchema = z.enum([
  'decks',
  'levels',
  'learned_and_mistakes',
]);

export const VocabQuizQuestionModeSchema = z.enum([
  'mixed',
  'multiple_choice',
  'fill_in_blank',
]);

export const VocabQuizLocalMistakeSchema = z.object({
  frontText: z.string().min(1),
  backText: z.string().min(1),
  exampleSentence: z.string().nullable().optional(),
  usageNote: z.string().nullable().optional(),
  topic: z.string().optional(),
});

export const GenerateVocabQuizRequestSchema = z.object({
  sourceMode: VocabQuizSourceModeSchema.default('decks'),
  deckIds: z.array(z.string().min(1)).optional().default([]),
  cefrLevels: z
    .array(z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']))
    .optional()
    .default([]),
  questionMode: VocabQuizQuestionModeSchema.default('mixed'),
  questionCount: z
    .union([z.number().int().min(1).max(100), z.literal('all')])
    .default(10),
  localMistakes: z.array(VocabQuizLocalMistakeSchema).optional().default([]),
  semanticDistractorMap: z
    .record(
      z.string(),
      z.object({
        en: z.array(z.string().min(1)).max(6).default([]),
        vi: z.array(z.string().min(1)).max(6).default([]),
      })
    )
    .optional(),
});

export type VocabQuizSourceMode = z.infer<typeof VocabQuizSourceModeSchema>;
export type VocabQuizQuestionMode = z.infer<typeof VocabQuizQuestionModeSchema>;
export type GenerateVocabQuizRequestDTO = z.infer<
  typeof GenerateVocabQuizRequestSchema
>;

export interface VocabQuizSessionResponse {
  quizId: string;
  title: string;
  description: string | null;
  timeLimitSeconds: number;
  passScorePercent: number;
  source: 'vocab_generator' | 'database_cache';
  persistedToDb: boolean;
  gradingToken?: string;
  questions: QuestionPublicView[];
}

export type GeneratedQuizSession = VocabQuizSessionResponse;

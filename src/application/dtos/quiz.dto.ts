import { z } from 'zod';

export const SubmittedAnswerSchema = z.discriminatedUnion('questionType', [
  z.object({
    questionId: z.string().uuid(),
    questionType: z.literal('multiple_choice'),
    selectedOptionId: z.string().nullable(),
  }),
  z.object({
    questionId: z.string().uuid(),
    questionType: z.literal('fill_in_blank'),
    blanks: z.array(z.string()),
  }),
  z.object({
    questionId: z.string().uuid(),
    questionType: z.literal('sentence_order'),
    orderedTokenIds: z.array(z.string()),
  }),
]);

export const SubmitQuizAttemptSchema = z.object({
  userId: z.string().uuid(),
  quizId: z.string().uuid(),
  startedAt: z.coerce.date(),
  timeSpentSeconds: z.number().int().min(0),
  answers: z.array(SubmittedAnswerSchema),
});

export type SubmitQuizAttemptDTO = z.infer<typeof SubmitQuizAttemptSchema>;

export const SubmitQuizApiSchema = z.object({
  quizId: z.string().min(1),
  quizTitle: z.string().min(1).optional(),
  passScorePercent: z.number().min(0).max(100).optional().default(70),
  startedAt: z.coerce.date(),
  timeSpentSeconds: z.number().int().min(0),
  answers: z.array(SubmittedAnswerSchema),
  gradingToken: z.string().optional(),
});

export type SubmitQuizApiDTO = z.infer<typeof SubmitQuizApiSchema>;

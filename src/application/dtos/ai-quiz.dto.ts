import { z } from 'zod';
import { SubmittedAnswerSchema } from './quiz.dto';

export const TargetGoalSchema = z.enum([
  'IELTS',
  'TOEIC',
  'Giao tiếp',
  'Ngữ pháp',
]);

export const TestLevelSchema = z.enum([
  'Mất gốc',
  'Trung cấp',
  'Nâng cao',
]);

export const QuestionCountSchema = z.union([
  z.literal(10),
  z.literal(20),
  z.literal(30),
]);

export const GenerateQuizRequestSchema = z.object({
  targetGoal: TargetGoalSchema,
  level: TestLevelSchema,
  topic: z.string().trim().max(120).optional().default(''),
  questionCount: QuestionCountSchema,
});

export type TargetGoal = z.infer<typeof TargetGoalSchema>;
export type TestLevel = z.infer<typeof TestLevelSchema>;
export type GenerateQuizRequestDTO = z.infer<typeof GenerateQuizRequestSchema>;

export const GeneratedMultipleChoiceSchema = z.object({
  questionType: z.literal('multiple_choice'),
  prompt: z.string().min(5),
  passage: z.string().nullable().optional(),
  options: z
    .array(
      z.object({
        id: z.enum(['A', 'B', 'C', 'D']),
        text: z.string().min(1),
      })
    )
    .length(4),
  correctOptionId: z.enum(['A', 'B', 'C', 'D']),
  explanationVi: z.string().min(5),
  grammarTopic: z.string().min(2),
  vocabTarget: z.string().optional(),
  vocabMeaningVi: z.string().optional(),
});

export const GeneratedFillInBlankSchema = z.object({
  questionType: z.literal('fill_in_blank'),
  prompt: z.string().min(5),
  passage: z.string().nullable().optional(),
  hint: z.string().optional(),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  explanationVi: z.string().min(5),
  grammarTopic: z.string().min(2),
  vocabTarget: z.string().optional(),
  vocabMeaningVi: z.string().optional(),
});

export const GeneratedQuestionItemSchema = z.discriminatedUnion('questionType', [
  GeneratedMultipleChoiceSchema,
  GeneratedFillInBlankSchema,
]);

export const AIQuizOutputSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(5),
  questions: z.array(GeneratedQuestionItemSchema).min(5),
});

export type GeneratedQuestionItem = z.infer<typeof GeneratedQuestionItemSchema>;
export type AIQuizOutput = z.infer<typeof AIQuizOutputSchema>;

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

export const TutorChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(2000),
});

export const AiTutorRequestSchema = z.object({
  questionPrompt: z.string().min(1),
  userAnswerText: z.string().min(1),
  correctAnswerText: z.string().min(1),
  baseExplanation: z.string().nullable().optional(),
  grammarTopic: z.string().nullable().optional(),
  userQuestion: z.string().min(1).max(1000),
  history: z.array(TutorChatMessageSchema).max(12).optional().default([]),
});

export type AiTutorRequestDTO = z.infer<typeof AiTutorRequestSchema>;

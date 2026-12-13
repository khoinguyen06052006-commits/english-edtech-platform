import { CEFRLevel, LearningGoal } from './flashcard.entity';

export type QuizSkill =
  | 'vocabulary'
  | 'grammar'
  | 'reading'
  | 'listening'
  | 'mixed';

export type QuestionType =
  | 'multiple_choice'
  | 'fill_in_blank'
  | 'sentence_order';

export type QuizAttemptStatus = 'in_progress' | 'completed' | 'abandoned';

export interface Quiz {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  goal: LearningGoal;
  skill: QuizSkill;
  cefrLevel: CEFRLevel;
  examTag: string | null;
  topic: string | null;
  deckId: string | null;
  timeLimitSeconds: number | null;
  passScorePercent: number;
  questionsCount: number;
  isPublished: boolean;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MultipleChoiceOption {
  id: string;
  text: string;
}

export interface MultipleChoiceData {
  options: [
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
  ];
}

export interface MultipleChoiceCorrectAnswer {
  optionId: string;
}

export interface FillInBlankData {
  blanksCount: number;
  caseSensitive?: boolean;
  hint?: string;
  wordBank?: string[];
}

export interface FillInBlankCorrectAnswer {
  blanks: string[][];
}

export interface SentenceToken {
  id: string;
  text: string;
}

export interface SentenceOrderData {
  tokens: SentenceToken[];
}

export interface SentenceOrderCorrectAnswer {
  orderedTokenIds: string[];
  expectedSentence?: string;
}

export interface QuestionSourceCard {
  cardId: string;
  deckId: string;
  frontText: string;
  backText: string;
  ipa?: string | null;
  partOfSpeech?: string | null;
  exampleSentence?: string | null;
  exampleTranslation?: string | null;
  usageNote?: string | null;
}

interface BaseQuestion {
  id: string;
  quizId: string;
  prompt: string;
  passage: string | null;
  audioUrl: string | null;
  explanation: string | null;
  grammarTopic: string | null;
  points: number;
  orderIndex: number;
  sourceCard?: QuestionSourceCard;
  createdAt: Date;
  updatedAt: Date;
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  questionType: 'multiple_choice';
  questionData: MultipleChoiceData;
  correctAnswer: MultipleChoiceCorrectAnswer;
}

export interface FillInBlankQuestion extends BaseQuestion {
  questionType: 'fill_in_blank';
  questionData: FillInBlankData;
  correctAnswer: FillInBlankCorrectAnswer;
}

export interface SentenceOrderQuestion extends BaseQuestion {
  questionType: 'sentence_order';
  questionData: SentenceOrderData;
  correctAnswer: SentenceOrderCorrectAnswer;
}

export type Question =
  | MultipleChoiceQuestion
  | FillInBlankQuestion
  | SentenceOrderQuestion;

export type QuestionPublicView =
  | Omit<MultipleChoiceQuestion, 'correctAnswer' | 'explanation' | 'sourceCard'>
  | Omit<FillInBlankQuestion, 'correctAnswer' | 'explanation' | 'sourceCard'>
  | Omit<SentenceOrderQuestion, 'correctAnswer' | 'explanation' | 'sourceCard'>;

export type SubmittedQuestionAnswer =
  | {
      questionId: string;
      questionType: 'multiple_choice';
      selectedOptionId: string | null;
    }
  | {
      questionId: string;
      questionType: 'fill_in_blank';
      blanks: string[];
    }
  | {
      questionId: string;
      questionType: 'sentence_order';
      orderedTokenIds: string[];
    };

export interface GradedAnswerRecord {
  questionId: string;
  questionType: QuestionType;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
  userAnswer: SubmittedQuestionAnswer;
}

export interface WrongAnswerRecord {
  questionId: string;
  questionType: QuestionType;
  prompt: string;
  grammarTopic: string | null;
  userAnswer: SubmittedQuestionAnswer;
  correctAnswer:
    | MultipleChoiceCorrectAnswer
    | FillInBlankCorrectAnswer
    | SentenceOrderCorrectAnswer;
  explanation: string | null;
  reviewed: boolean;
  sourceCard?: QuestionSourceCard;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  status: QuizAttemptStatus;
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  timeSpentSeconds: number;
  startedAt: Date;
  completedAt: Date | null;
  answers: GradedAnswerRecord[];
  wrongAnswers: WrongAnswerRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface QuestionReviewDetail {
  questionId: string;
  questionType: QuestionType;
  prompt: string;
  passage: string | null;
  grammarTopic: string | null;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
  userAnswerText: string;
  correctAnswerText: string;
  explanation: string | null;
  /** Extracted study flashcard fields for 1-click Save to Flashcard */
  flashcardSuggestion: {
    frontText: string;
    backText: string;
    ipa?: string | null;
    exampleSentence: string | null;
    exampleTranslation?: string | null;
    usageNote: string | null;
    topic: string;
  };
}

export interface QuizSubmissionResult {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  timeSpentSeconds: number;
  persistedToDb: boolean;
  syncedWrongCardsCount?: number;
  questionReviews: QuestionReviewDetail[];
}

import {
  GradedAnswerRecord,
  MultipleChoiceOption,
  Question,
  QuestionPublicView,
  QuestionSourceCard,
  Quiz,
  QuizAttempt,
  SentenceToken,
  WrongAnswerRecord,
} from '@/core/entities/quiz.entity';
import { Database, Json } from '@/infrastructure/supabase/database.types';

type QuizRow = Database['public']['Tables']['quizzes']['Row'];
type QuestionRow = Database['public']['Tables']['questions']['Row'];
type PublicQuestionRow = Database['public']['Views']['quiz_questions_public']['Row'];
type QuizAttemptRow = Database['public']['Tables']['quiz_attempts']['Row'];

export function mapQuizRowToEntity(row: QuizRow): Quiz {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    goal: row.goal,
    skill: row.skill,
    cefrLevel: row.cefr_level,
    examTag: row.exam_tag,
    topic: row.topic,
    deckId: row.deck_id,
    timeLimitSeconds: row.time_limit_seconds,
    passScorePercent: Number(row.pass_score_percent),
    questionsCount: row.questions_count,
    isPublished: row.is_published,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

function mapQuestionPayload(
  row: Pick<
    QuestionRow,
    | 'id'
    | 'quiz_id'
    | 'question_type'
    | 'prompt'
    | 'passage'
    | 'audio_url'
    | 'question_data'
    | 'grammar_topic'
    | 'points'
    | 'order_index'
  >
): QuestionPublicView {
  const data = row.question_data as Record<string, unknown>;
  const base = {
    id: row.id,
    quizId: row.quiz_id,
    prompt: row.prompt,
    passage: row.passage,
    audioUrl: row.audio_url,
    grammarTopic: row.grammar_topic,
    points: row.points,
    orderIndex: row.order_index,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  switch (row.question_type) {
    case 'multiple_choice':
      return {
        ...base,
        questionType: 'multiple_choice',
        questionData: {
          options: data.options as [
            MultipleChoiceOption,
            MultipleChoiceOption,
            MultipleChoiceOption,
            MultipleChoiceOption,
          ],
        },
      };

    case 'fill_in_blank':
      return {
        ...base,
        questionType: 'fill_in_blank',
        questionData: {
          blanksCount: Number(data.blanks_count ?? 1),
          caseSensitive: Boolean(data.case_sensitive ?? false),
          hint: typeof data.hint === 'string' ? data.hint : undefined,
          wordBank: Array.isArray(data.word_bank)
            ? (data.word_bank as string[])
            : undefined,
        },
      };

    case 'sentence_order':
      return {
        ...base,
        questionType: 'sentence_order',
        questionData: {
          tokens: (data.tokens ?? []) as SentenceToken[],
        },
      };
  }
}

export function mapPublicQuestionRowToEntity(
  row: PublicQuestionRow
): QuestionPublicView {
  return mapQuestionPayload(row);
}

function parseSourceCard(raw: unknown): QuestionSourceCard | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.cardId !== 'string' ||
    typeof obj.deckId !== 'string' ||
    typeof obj.frontText !== 'string' ||
    typeof obj.backText !== 'string'
  ) {
    return undefined;
  }
  return {
    cardId: obj.cardId,
    deckId: obj.deckId,
    frontText: obj.frontText,
    backText: obj.backText,
    ipa: typeof obj.ipa === 'string' ? obj.ipa : null,
    partOfSpeech: typeof obj.partOfSpeech === 'string' ? obj.partOfSpeech : null,
    exampleSentence:
      typeof obj.exampleSentence === 'string' ? obj.exampleSentence : null,
    exampleTranslation:
      typeof obj.exampleTranslation === 'string'
        ? obj.exampleTranslation
        : null,
    usageNote: typeof obj.usageNote === 'string' ? obj.usageNote : null,
  };
}

export function mapQuestionRowToEntity(row: QuestionRow): Question {
  const publicView = mapQuestionPayload(row);
  const answer = row.correct_answer as Record<string, unknown>;
  const sourceCard = parseSourceCard(answer.source_card);

  switch (publicView.questionType) {
    case 'multiple_choice':
      return {
        ...publicView,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        explanation: row.explanation,
        ...(sourceCard ? { sourceCard } : {}),
        correctAnswer: {
          optionId: String(answer.option_id ?? ''),
        },
      };

    case 'fill_in_blank':
      return {
        ...publicView,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        explanation: row.explanation,
        ...(sourceCard ? { sourceCard } : {}),
        correctAnswer: {
          blanks: (answer.blanks ?? []) as string[][],
        },
      };

    case 'sentence_order':
      return {
        ...publicView,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        explanation: row.explanation,
        ...(sourceCard ? { sourceCard } : {}),
        correctAnswer: {
          orderedTokenIds: (answer.ordered_token_ids ?? []) as string[],
          expectedSentence:
            typeof answer.expected_sentence === 'string'
              ? answer.expected_sentence
              : undefined,
        },
      };
  }
}

export function mapQuizAttemptRowToEntity(row: QuizAttemptRow): QuizAttempt {
  return {
    id: row.id,
    userId: row.user_id,
    quizId: row.quiz_id,
    status: row.status,
    earnedPoints: row.earned_points,
    maxPoints: row.max_points,
    scorePercent: Number(row.score_percent),
    isPassed: row.is_passed,
    correctCount: row.correct_count,
    wrongCount: row.wrong_count,
    timeSpentSeconds: row.time_spent_seconds,
    startedAt: new Date(row.started_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
    answers: (row.answers ?? []) as unknown as GradedAnswerRecord[],
    wrongAnswers: (row.wrong_answers ?? []) as unknown as WrongAnswerRecord[],
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export function toPublicQuestionView(q: Question): QuestionPublicView {
  const base = {
    id: q.id,
    quizId: q.quizId,
    prompt: q.prompt,
    passage: q.passage,
    audioUrl: q.audioUrl,
    grammarTopic: q.grammarTopic,
    points: q.points,
    orderIndex: q.orderIndex,
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
  };

  switch (q.questionType) {
    case 'multiple_choice':
      return {
        ...base,
        questionType: 'multiple_choice',
        questionData: q.questionData,
      };
    case 'fill_in_blank':
      return {
        ...base,
        questionType: 'fill_in_blank',
        questionData: q.questionData,
      };
    case 'sentence_order':
      return {
        ...base,
        questionType: 'sentence_order',
        questionData: q.questionData,
      };
  }
}

export function mapQuestionEntityToInsertRow(
  q: Question,
  quizId: string
): Database['public']['Tables']['questions']['Insert'] {
  const sourceCardExtra = q.sourceCard ? { source_card: q.sourceCard } : {};

  if (q.questionType === 'multiple_choice') {
    return {
      id: q.id,
      quiz_id: quizId,
      question_type: 'multiple_choice',
      prompt: q.prompt,
      passage: q.passage,
      audio_url: q.audioUrl,
      question_data: {
        options: q.questionData.options,
      } as unknown as Json,
      correct_answer: {
        option_id: q.correctAnswer.optionId,
        ...sourceCardExtra,
      } as unknown as Json,
      explanation: q.explanation,
      grammar_topic: q.grammarTopic,
      points: q.points,
      order_index: q.orderIndex,
    };
  }

  if (q.questionType === 'fill_in_blank') {
    return {
      id: q.id,
      quiz_id: quizId,
      question_type: 'fill_in_blank',
      prompt: q.prompt,
      passage: q.passage,
      audio_url: q.audioUrl,
      question_data: {
        blanks_count: q.questionData.blanksCount,
        case_sensitive: Boolean(q.questionData.caseSensitive),
        ...(q.questionData.hint ? { hint: q.questionData.hint } : {}),
        ...(q.questionData.wordBank
          ? { word_bank: q.questionData.wordBank }
          : {}),
      } as unknown as Json,
      correct_answer: {
        blanks: q.correctAnswer.blanks,
        ...sourceCardExtra,
      } as unknown as Json,
      explanation: q.explanation,
      grammar_topic: q.grammarTopic,
      points: q.points,
      order_index: q.orderIndex,
    };
  }

  return {
    id: q.id,
    quiz_id: quizId,
    question_type: 'sentence_order',
    prompt: q.prompt,
    passage: q.passage,
    audio_url: q.audioUrl,
    question_data: q.questionData as unknown as Json,
    correct_answer: {
      ordered_token_ids: q.correctAnswer.orderedTokenIds,
      ...(q.correctAnswer.expectedSentence
        ? { expected_sentence: q.correctAnswer.expectedSentence }
        : {}),
      ...sourceCardExtra,
    } as unknown as Json,
    explanation: q.explanation,
    grammar_topic: q.grammarTopic,
    points: q.points,
    order_index: q.orderIndex,
  };
}

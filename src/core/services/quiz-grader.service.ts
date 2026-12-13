import {
  GradedAnswerRecord,
  Question,
  SubmittedQuestionAnswer,
  WrongAnswerRecord,
} from '../entities/quiz.entity';

export interface GradeQuizResult {
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  answers: GradedAnswerRecord[];
  wrongAnswers: WrongAnswerRecord[];
}

function normalizeBlankText(input: string, caseSensitive: boolean): string {
  const collapsed = input.trim().replace(/\s+/g, ' ');
  return caseSensitive ? collapsed : collapsed.toLowerCase();
}

export class QuizGraderService {
  gradeQuiz(
    questions: Question[],
    submittedAnswers: SubmittedQuestionAnswer[],
    passScorePercent: number
  ): GradeQuizResult {
    const answerByQuestionId = new Map<string, SubmittedQuestionAnswer>();
    for (const answer of submittedAnswers) {
      answerByQuestionId.set(answer.questionId, answer);
    }

    let earnedPoints = 0;
    let maxPoints = 0;
    let correctCount = 0;
    let wrongCount = 0;

    const gradedAnswers: GradedAnswerRecord[] = [];
    const wrongAnswers: WrongAnswerRecord[] = [];

    for (const question of questions) {
      maxPoints += question.points;
      const submitted = answerByQuestionId.get(question.id);
      const isCorrect = submitted ? this.isQuestionCorrect(question, submitted) : false;

      const normalizedSubmission: SubmittedQuestionAnswer =
        submitted ?? this.createEmptySubmission(question);

      if (isCorrect) {
        earnedPoints += question.points;
        correctCount += 1;
      } else {
        wrongCount += 1;
        wrongAnswers.push({
          questionId: question.id,
          questionType: question.questionType,
          prompt: question.prompt,
          grammarTopic: question.grammarTopic,
          userAnswer: normalizedSubmission,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          reviewed: false,
          ...(question.sourceCard ? { sourceCard: question.sourceCard } : {}),
        });
      }

      gradedAnswers.push({
        questionId: question.id,
        questionType: question.questionType,
        isCorrect,
        pointsEarned: isCorrect ? question.points : 0,
        maxPoints: question.points,
        userAnswer: normalizedSubmission,
      });
    }

    const scorePercent =
      maxPoints > 0 ? Number(((earnedPoints / maxPoints) * 100).toFixed(2)) : 0;

    return {
      earnedPoints,
      maxPoints,
      scorePercent,
      isPassed: scorePercent >= passScorePercent,
      correctCount,
      wrongCount,
      answers: gradedAnswers,
      wrongAnswers,
    };
  }

  private isQuestionCorrect(
    question: Question,
    submitted: SubmittedQuestionAnswer
  ): boolean {
    if (question.questionType !== submitted.questionType) {
      return false;
    }

    switch (question.questionType) {
      case 'multiple_choice': {
        if (submitted.questionType !== 'multiple_choice') return false;
        return submitted.selectedOptionId === question.correctAnswer.optionId;
      }

      case 'fill_in_blank': {
        if (submitted.questionType !== 'fill_in_blank') return false;
        const expectedBlanks = question.correctAnswer.blanks;
        if (submitted.blanks.length !== expectedBlanks.length) {
          return false;
        }
        const caseSensitive = Boolean(question.questionData.caseSensitive);
        return expectedBlanks.every((acceptedList, idx) => {
          const userValue = normalizeBlankText(submitted.blanks[idx] ?? '', caseSensitive);
          return acceptedList.some(
            (accepted) => normalizeBlankText(accepted, caseSensitive) === userValue
          );
        });
      }

      case 'sentence_order': {
        if (submitted.questionType !== 'sentence_order') return false;
        const expectedIds = question.correctAnswer.orderedTokenIds;
        if (submitted.orderedTokenIds.length !== expectedIds.length) {
          return false;
        }

        // Exact token-ID match
        const idMatched = expectedIds.every(
          (tokenId, idx) => submitted.orderedTokenIds[idx] === tokenId
        );
        if (idMatched) {
          return true;
        }

        // Fallback text match when duplicate word tokens exist in the same sentence
        const tokenMap = new Map(
          question.questionData.tokens.map((token) => [token.id, token.text])
        );
        const userSentence = submitted.orderedTokenIds
          .map((id) => tokenMap.get(id) ?? '')
          .join(' ')
          .trim();
        const expectedSentence = expectedIds
          .map((id) => tokenMap.get(id) ?? '')
          .join(' ')
          .trim();

        return userSentence.length > 0 && userSentence === expectedSentence;
      }
    }
  }

  private createEmptySubmission(question: Question): SubmittedQuestionAnswer {
    switch (question.questionType) {
      case 'multiple_choice':
        return {
          questionId: question.id,
          questionType: 'multiple_choice',
          selectedOptionId: null,
        };
      case 'fill_in_blank':
        return {
          questionId: question.id,
          questionType: 'fill_in_blank',
          blanks: Array(question.questionData.blanksCount).fill(''),
        };
      case 'sentence_order':
        return {
          questionId: question.id,
          questionType: 'sentence_order',
          orderedTokenIds: [],
        };
    }
  }
}

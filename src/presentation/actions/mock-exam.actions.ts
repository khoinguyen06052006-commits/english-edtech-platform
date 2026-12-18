'use server';

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { ReadingComprehensionQuestion, ReadingParagraph } from '@/core/entities/reading.entity';
import { ADVANCED_GRAMMAR_TOPICS } from '@/data/grammar-advanced';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';
import { CURATED_READING_PASSAGES } from '@/shared/data/graded-reading-passages';
import { CURATED_GRAMMAR_TOPICS } from '@/shared/data/grammar-curriculum-116';

export type MockExamFormatId =
  | 'KET'
  | 'PET'
  | 'FCE'
  | 'IELTS'
  | 'TOEIC'
  | 'VSTEP';

export interface MockExamPassage {
  id: string;
  title: string;
  cefrLevel: string;
  paragraphs: string[];
}

export interface MockExamQuestion {
  id: string;
  order: number;
  part: 'reading' | 'use_of_english';
  partLabelVi: string;
  passageId?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
  sourceTerm?: string;
  sourceMeaning?: string;
}

export interface GeneratedMockExam {
  formatId: MockExamFormatId;
  formatTitle: string;
  cefrBadge: string;
  durationSeconds: number;
  passages: MockExamPassage[];
  questions: MockExamQuestion[];
}

const FORMAT_CONFIG: Record<
  MockExamFormatId,
  { title: string; cefrBadge: string; levels: CEFRLevel[] }
> = {
  KET: { title: 'KET (A2 Key Simulation)', cefrBadge: 'A2', levels: ['A1', 'A2'] },
  PET: { title: 'PET (B1 Preliminary Simulation)', cefrBadge: 'B1', levels: ['A2', 'B1'] },
  FCE: { title: 'FCE (B2 First Simulation)', cefrBadge: 'B2', levels: ['B1', 'B2'] },
  IELTS: { title: 'IELTS Academic Mini-Mock', cefrBadge: 'B2–C1', levels: ['B2', 'C1'] },
  TOEIC: { title: 'TOEIC Reading & Use Simulation', cefrBadge: 'B1–B2', levels: ['B1', 'B2'] },
  VSTEP: { title: 'VSTEP B1–C1 Mini-Mock', cefrBadge: 'B1–C1', levels: ['B1', 'B2', 'C1'] },
};

function shuffle<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function generateMockExamAction(input: {
  formatId: MockExamFormatId;
}): Promise<{ ok: boolean; exam?: GeneratedMockExam; error?: string }> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const cfg = FORMAT_CONFIG[input.formatId] ?? FORMAT_CONFIG.PET;

  try {
    const container = createServerContainer();
    const { supabase } = container;

    const [readingRes, grammarRes, cardsPool] = await Promise.all([
      supabase
        .from('reading_passages')
        .select('id, slug, title, cefr_level, paragraphs, comprehension_questions')
        .eq('is_public', true)
        .in('cefr_level', cfg.levels)
        .limit(24),
      supabase
        .from('grammar_topics')
        .select('id, code, title_vi, cefr_level, exercises')
        .eq('is_public', true)
        .in('cefr_level', cfg.levels)
        .limit(30),
      container.repositories.cardRepository.findPublicByLevels(cfg.levels, 60),
    ]);

    // ── PART 1: Reading Passages & Comprehension Questions ──────────────────
    interface RawPassageCandidate {
      id: string;
      title: string;
      cefrLevel: string;
      paragraphs: string[];
      questions: Array<{
        prompt: string;
        options: string[];
        correctIndex: number;
        explanationVi: string;
      }>;
    }

    const passageCandidates: RawPassageCandidate[] = [];

    for (const row of readingRes.data ?? []) {
      const rawParas = Array.isArray(row.paragraphs)
        ? (row.paragraphs as unknown as ReadingParagraph[])
        : [];
      const rawQs = Array.isArray(row.comprehension_questions)
        ? (row.comprehension_questions as unknown as ReadingComprehensionQuestion[])
        : [];
      const validQs = rawQs
        .filter(
          (q) =>
            Boolean(q?.prompt) &&
            Array.isArray(q.options) &&
            q.options.length >= 3
        )
        .map((q) => {
          const optionTexts = q.options.slice(0, 4).map((o) =>
            typeof o === 'string' ? o : o.text
          );
          const foundIdx = q.options.findIndex(
            (o) => typeof o !== 'string' && o.id === q.correctOptionId
          );
          const correctIndex =
            foundIdx >= 0 && foundIdx < optionTexts.length ? foundIdx : 0;
          return {
            prompt: q.prompt,
            options: optionTexts,
            correctIndex,
            explanationVi:
              q.explanation_vi || 'Dựa vào thông tin trực tiếp trong bài đọc.',
          };
        });

      if (rawParas.length > 0 && validQs.length >= 2) {
        passageCandidates.push({
          id: row.id,
          title: row.title,
          cefrLevel: row.cefr_level,
          paragraphs: rawParas.map((p) => p.text).filter(Boolean),
          questions: validQs,
        });
      }
    }

    // Fallback to project's own curated reading passages if DB returns < 2
    if (passageCandidates.length < 2) {
      const curatedMatching = CURATED_READING_PASSAGES.filter((p) =>
        cfg.levels.includes(p.cefrLevel)
      );
      const sourcePool =
        curatedMatching.length > 0 ? curatedMatching : CURATED_READING_PASSAGES;
      for (const p of shuffle(sourcePool).slice(0, 3)) {
        if (passageCandidates.some((c) => c.title === p.title)) continue;
        passageCandidates.push({
          id: p.slug,
          title: p.title,
          cefrLevel: p.cefrLevel,
          paragraphs: p.paragraphs.map((para) => para.text),
          questions: p.comprehensionQuestions.map((q) => {
            const optionTexts = q.options.slice(0, 4).map((o) => o.text);
            const foundIdx = q.options.findIndex(
              (o) => o.id === q.correctOptionId
            );
            return {
              prompt: q.prompt,
              options: optionTexts,
              correctIndex:
                foundIdx >= 0 && foundIdx < optionTexts.length ? foundIdx : 0,
              explanationVi: q.explanation_vi,
            };
          }),
        });
      }
    }

    const chosenPassages = shuffle(passageCandidates).slice(0, 2);
    const passages: MockExamPassage[] = chosenPassages.map((p) => ({
      id: p.id,
      title: p.title,
      cefrLevel: p.cefrLevel,
      paragraphs: p.paragraphs,
    }));

    const questions: MockExamQuestion[] = [];
    let qSeq = 0;

    for (const p of chosenPassages) {
      for (const q of p.questions.slice(0, 3)) {
        qSeq += 1;
        questions.push({
          id: `mock-r-${qSeq}`,
          order: qSeq,
          part: 'reading',
          partLabelVi: 'Phần 1: Đọc hiểu',
          passageId: p.id,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctIndex,
          explanationVi: q.explanationVi,
          sourceTerm: q.prompt.slice(0, 90),
          sourceMeaning: q.options[q.correctIndex] ?? '',
        });
      }
    }

    // ── PART 2A: Grammar Application Questions (from public.grammar_topics + curated) ─
    interface RawGrammarQ {
      prompt: string;
      options: string[];
      correctAnswer: string;
      explanationVi: string;
      topicLabel: string;
    }

    const grammarCandidates: RawGrammarQ[] = [];

    for (const row of grammarRes.data ?? []) {
      const exList = Array.isArray(row.exercises)
        ? (row.exercises as Array<{
            prompt?: string;
            options?: string[];
            correct_answer?: string;
            explanation_vi?: string;
          }>)
        : [];
      for (const ex of exList) {
        if (
          ex.prompt &&
          Array.isArray(ex.options) &&
          ex.options.length >= 3 &&
          ex.correct_answer &&
          ex.options.includes(ex.correct_answer)
        ) {
          grammarCandidates.push({
            prompt: ex.prompt,
            options: ex.options.slice(0, 4),
            correctAnswer: ex.correct_answer,
            explanationVi:
              ex.explanation_vi || `Chủ điểm ${row.code}: ${row.title_vi}.`,
            topicLabel: `${row.code} · ${row.title_vi}`,
          });
        }
      }
    }

    if (grammarCandidates.length < 5) {
      const localTopics = [
        ...CURATED_GRAMMAR_TOPICS,
        ...ADVANCED_GRAMMAR_TOPICS,
      ].filter((t) => cfg.levels.includes(t.cefrLevel));
      for (const topic of shuffle(localTopics).slice(0, 14)) {
        for (const ex of topic.exercises) {
          if (
            Array.isArray(ex.options) &&
            ex.options.length >= 3 &&
            ex.options.includes(ex.correct_answer)
          ) {
            grammarCandidates.push({
              prompt: ex.prompt,
              options: ex.options.slice(0, 4),
              correctAnswer: ex.correct_answer,
              explanationVi: ex.explanation_vi,
              topicLabel: `${topic.code} · ${topic.titleVi}`,
            });
            break;
          }
        }
      }
    }

    for (const gq of shuffle(grammarCandidates).slice(0, 5)) {
      const shuffledOpts = shuffle(gq.options);
      const correctIdx = shuffledOpts.indexOf(gq.correctAnswer);
      if (correctIdx < 0) continue;
      qSeq += 1;
      questions.push({
        id: `mock-g-${qSeq}`,
        order: qSeq,
        part: 'use_of_english',
        partLabelVi: 'Phần 2: Từ vựng & Ngữ pháp ứng dụng',
        prompt: gq.prompt,
        options: shuffledOpts,
        correctIndex: correctIdx,
        explanationVi: `[${gq.topicLabel}] ${gq.explanationVi}`,
        sourceTerm: gq.prompt.slice(0, 90),
        sourceMeaning: `${gq.correctAnswer} — ${gq.topicLabel}`,
      });
    }

    // ── PART 2B: Contextual Vocabulary Questions (from public.cards) ────────
    const usableCards = shuffle(cardsPool).filter(
      (c) => Boolean(c.frontText) && Boolean(c.backText)
    );
    const chosenVocabCards = usableCards.slice(0, 5);

    for (const card of chosenVocabCards) {
      const distractors = shuffle(
        usableCards.filter(
          (other) =>
            other.id !== card.id &&
            other.backText.toLowerCase() !== card.backText.toLowerCase()
        )
      ).slice(0, 3);

      if (distractors.length < 3) continue;

      // Prefer cloze sentence if exampleSentence contains frontText
      const escapedWord = card.frontText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRe = new RegExp(`\\b${escapedWord}\\b`, 'i');
      const canCloze =
        Boolean(card.exampleSentence) && wordRe.test(card.exampleSentence!);

      if (canCloze) {
        const blankedSentence = card.exampleSentence!.replace(wordRe, '________');
        const rawOpts = shuffle([
          card.frontText,
          ...distractors.map((d) => d.frontText),
        ]);
        const correctIdx = rawOpts.indexOf(card.frontText);
        qSeq += 1;
        questions.push({
          id: `mock-v-${qSeq}`,
          order: qSeq,
          part: 'use_of_english',
          partLabelVi: 'Phần 2: Từ vựng & Ngữ pháp ứng dụng',
          prompt: `Chọn từ phù hợp nhất điền vào chỗ trống:\n"${blankedSentence}"`,
          options: rawOpts,
          correctIndex: correctIdx,
          explanationVi: `"${card.frontText}" ${card.ipa ? `(${card.ipa})` : ''}: ${card.backText}.${
            card.exampleTranslation ? ` Dịch câu: "${card.exampleTranslation}".` : ''
          }`,
          sourceTerm: card.frontText,
          sourceMeaning: card.backText,
        });
      } else {
        const rawOpts = shuffle([
          card.backText,
          ...distractors.map((d) => d.backText),
        ]);
        const correctIdx = rawOpts.indexOf(card.backText);
        qSeq += 1;
        questions.push({
          id: `mock-v-${qSeq}`,
          order: qSeq,
          part: 'use_of_english',
          partLabelVi: 'Phần 2: Từ vựng & Ngữ pháp ứng dụng',
          prompt: `Chọn nghĩa tiếng Việt chính xác nhất của từ "${card.frontText}"${
            card.partOfSpeech ? ` (${card.partOfSpeech})` : ''
          }:`,
          options: rawOpts,
          correctIndex: correctIdx,
          explanationVi: `"${card.frontText}" ${card.ipa ? `(${card.ipa})` : ''}: ${card.backText}.${
            card.exampleSentence ? ` Ví dụ: "${card.exampleSentence}".` : ''
          }`,
          sourceTerm: card.frontText,
          sourceMeaning: card.backText,
        });
      }
    }

    return {
      ok: true,
      exam: {
        formatId: input.formatId,
        formatTitle: cfg.title,
        cefrBadge: cfg.cefrBadge,
        durationSeconds: 15 * 60,
        passages,
        questions,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể khởi tạo đề thi thử lúc này.',
    };
  }
}

export async function completeMockExamAction(input: {
  formatId: MockExamFormatId;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  try {
    const stats = await recordStudyActivity(
      auth.user.id,
      Math.max(3, input.correctCount),
      Math.round(input.scorePercent)
    );
    return {
      ok: true as const,
      currentStreak: stats?.currentStreak ?? null,
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể lưu kết quả thi thử.',
    };
  }
}

import { CEFRLevel, PartOfSpeech } from '@/core/entities/flashcard.entity';

export type ReadingCategory =
  | 'short_story'
  | 'science_tech'
  | 'culture_travel'
  | 'psychology_mindset'
  | 'business_economics'
  | 'exam_prep';

export type ReadingProgressStatus = 'in_progress' | 'completed';

export type GrammarHighlightColorTag =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'sky';

export interface ReadingParagraph {
  id: string;
  text: string;
  translation_vi: string;
}

export interface ReadingVocabularyNote {
  word: string;
  lemma: string;
  ipa: string;
  part_of_speech: PartOfSpeech;
  meaning_vi: string;
  context_meaning_vi: string;
  example_en: string;
  example_vi: string;
  synonyms: string[];
}

export interface ReadingGrammarHighlight {
  id: string;
  paragraph_id: string;
  phrase: string;
  grammar_point: string;
  grammar_code?: string;
  grammar_slug?: string;
  formula: string;
  explanation_vi: string;
  examples: Array<{ en: string; vi: string }>;
  color_tag: GrammarHighlightColorTag;
}

export interface ReadingQuestionOption {
  id: string;
  text: string;
}

export interface ReadingComprehensionQuestion {
  id: string;
  prompt: string;
  options: ReadingQuestionOption[];
  correctOptionId: string;
  explanation_vi: string;
}

export interface ReadingPassage {
  id: string;
  slug: string;
  title: string;
  titleVi: string;
  cefrLevel: CEFRLevel;
  category: ReadingCategory;
  summaryVi: string;
  estimatedMinutes: number;
  wordCount: number;
  paragraphs: ReadingParagraph[];
  vocabularyNotes: ReadingVocabularyNote[];
  grammarHighlights: ReadingGrammarHighlight[];
  comprehensionQuestions: ReadingComprehensionQuestion[];
  isPublic: boolean;
  createdAt: string;
}

export interface UserReadingProgress {
  id: string;
  userId: string;
  passageId: string;
  status: ReadingProgressStatus;
  quizScore: number | null;
  savedWordsCount: number;
  completedAt: string | null;
}

export const READING_CATEGORIES: ReadingCategory[] = [
  'short_story',
  'science_tech',
  'culture_travel',
  'psychology_mindset',
  'business_economics',
  'exam_prep',
];

export const READING_CATEGORY_LABELS: Record<ReadingCategory, string> = {
  short_story: 'Truyện ngắn & Đời sống',
  science_tech: 'Khoa học & Công nghệ',
  culture_travel: 'Văn hóa & Du lịch',
  psychology_mindset: 'Tâm lý học & Kỹ năng sống',
  business_economics: 'Kinh doanh & Kinh tế',
  exam_prep: 'Luyện thi Học thuật IELTS/TOEIC',
};

export const READING_LEVEL_META: Array<{
  level: CEFRLevel;
  label: string;
  badgeClass: string;
}> = [
  {
    level: 'A1',
    label: 'A1 Sơ cấp',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  {
    level: 'A2',
    label: 'A2 Cơ bản',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
  },
  {
    level: 'B1',
    label: 'B1 Trung cấp',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  },
  {
    level: 'B2',
    label: 'B2 Trung cao',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  {
    level: 'C1',
    label: 'C1 Cao cấp',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  },
  {
    level: 'C2',
    label: 'C2 Thành thạo',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  },
];

export function computePassageWordCount(paragraphs: ReadingParagraph[]): number {
  return paragraphs.reduce((sum, p) => {
    const tokens = p.text.trim().split(/\s+/).filter(Boolean);
    return sum + tokens.length;
  }, 0);
}

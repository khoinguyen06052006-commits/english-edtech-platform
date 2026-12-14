import { CEFRLevel } from '@/core/entities/flashcard.entity';

export const GRAMMAR_CATEGORIES = [
  '1. Từ loại & Cụm từ',
  '2. Hệ thống Thì & Thể',
  '3. Động từ khuyết thiếu & Thức',
  '4. Dạng động từ (V-ing / To-V / Phân từ)',
  '5. Câu điều kiện & Câu điều ước',
  '6. Bị động, Cầu khiến & Tường thuật',
  '7. Cấu trúc câu & Mệnh đề',
  '8. Nhấn mạnh, Đảo ngữ & Liên kết',
  '9. Dấu câu, Chính tả & Sắc thái',
] as const;

export type GrammarCategory = (typeof GRAMMAR_CATEGORIES)[number];

/**
 * Strips leading numeric index prefix ("1. ", "2. ", ...) for clean UI display
 * while preserving canonical category keys stored in Supabase.
 */
export function formatGrammarCategoryLabel(category: string): string {
  return category.replace(/^\d+\.\s*/, '').trim();
}

export type GrammarProgressStatus = 'not_started' | 'learning' | 'mastered';

export type GrammarExerciseType =
  | 'fill_blank'
  | 'error_correction'
  | 'sentence_order';

export interface GrammarExample {
  en: string;
  vi: string;
  highlight_phrase: string;
}

export interface GrammarExercise {
  id: string;
  type: GrammarExerciseType;
  prompt: string;
  options: string[];
  correct_answer: string;
  explanation_vi: string;
}

export interface GrammarTopic {
  id: string;
  code: string;
  cefrLevel: CEFRLevel;
  category: GrammarCategory;
  slug: string;
  titleEn: string;
  titleVi: string;
  formula: string;
  explanationVi: string;
  examples: GrammarExample[];
  commonMistakes: string;
  exercises: GrammarExercise[];
  relatedVocabSlugs: string[];
  position: number;
  isPublic: boolean;
  createdAt: string;
}

export interface UserGrammarProgress {
  id: string;
  userId: string;
  topicId: string;
  status: GrammarProgressStatus;
  bestScore: number;
  attemptsCount: number;
  lastPracticedAt: string;
}

export const GRAMMAR_LEVEL_META: Array<{
  level: CEFRLevel;
  label: string;
  expectedCount: number;
  badgeClass: string;
  progressFillClass: string;
}> = [
  {
    level: 'A1',
    label: 'A1 Sơ cấp',
    expectedCount: 24,
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    progressFillClass: 'bg-emerald-500',
  },
  {
    level: 'A2',
    label: 'A2 Cơ bản',
    expectedCount: 22,
    badgeClass:
      'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    progressFillClass: 'bg-teal-500',
  },
  {
    level: 'B1',
    label: 'B1 Trung cấp',
    expectedCount: 22,
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    progressFillClass: 'bg-sky-500',
  },
  {
    level: 'B2',
    label: 'B2 Trung cao',
    expectedCount: 20,
    badgeClass:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    progressFillClass: 'bg-indigo-500',
  },
  {
    level: 'C1',
    label: 'C1 Cao cấp',
    expectedCount: 16,
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
    progressFillClass: 'bg-violet-500',
  },
  {
    level: 'C2',
    label: 'C2 Thành thạo',
    expectedCount: 12,
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    progressFillClass: 'bg-rose-500',
  },
];

export interface VocabTreeLinkMeta {
  slug: string;
  title: string;
  branchId: string;
}

/**
 * Maps Group 1 grammar slugs ("1. Từ loại & Cụm từ") directly to related Branch 8 Mindmap leaves.
 */
export const GRAMMAR_VOCAB_LINKS: Record<string, VocabTreeLinkMeta[]> = {
  'prepositions-time-place-in-on-at': [
    {
      slug: 'mm-prepositions-place',
      title: 'Giới từ chỉ nơi chốn & phương hướng',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-prepositions-time-cause',
      title: 'Giới từ chỉ thời gian & nguyên nhân',
      branchId: 'grammar-idioms',
    },
  ],
  'prepositions-position-basic': [
    {
      slug: 'mm-prepositions-place',
      title: 'Giới từ chỉ nơi chốn & phương hướng',
      branchId: 'grammar-idioms',
    },
  ],
  'prepositions-movement-a2': [
    {
      slug: 'mm-prepositions-place',
      title: 'Giới từ chỉ nơi chốn & phương hướng',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-action-movement-verbs',
      title: 'Động từ chuyển động & hành động tay',
      branchId: 'grammar-idioms',
    },
  ],
  'time-during-while-for-since': [
    {
      slug: 'mm-prepositions-time-cause',
      title: 'Giới từ chỉ thời gian & nguyên nhân',
      branchId: 'grammar-idioms',
    },
  ],
  'dependent-prepositions-b1': [
    {
      slug: 'mm-complex-prepositions',
      title: 'Giới từ kép & Cụm giới từ học thuật',
      branchId: 'grammar-idioms',
    },
  ],
  'prepositions-abstract-trailing-c1': [
    {
      slug: 'mm-complex-prepositions',
      title: 'Giới từ kép & Cụm giới từ học thuật',
      branchId: 'grammar-idioms',
    },
  ],
  'conjunctions-basic-a1': [
    {
      slug: 'mm-linking-conjunctions',
      title: 'Từ nối & Liên từ học thuật',
      branchId: 'grammar-idioms',
    },
  ],
  'correlative-conjunctions-b1': [
    {
      slug: 'mm-linking-conjunctions',
      title: 'Từ nối & Liên từ học thuật',
      branchId: 'grammar-idioms',
    },
  ],
  'discourse-markers-b2': [
    {
      slug: 'mm-linking-conjunctions',
      title: 'Từ nối & Liên từ học thuật',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-adverbs-time-certainty',
      title: 'Trạng từ thời gian & độ chắc chắn',
      branchId: 'grammar-idioms',
    },
  ],
  'countable-uncountable-quantifiers-a1': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'too-enough-quantifiers': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-adverbs-frequency-degree',
      title: 'Trạng từ chỉ tần suất & mức độ',
      branchId: 'grammar-idioms',
    },
  ],
  'other-another-all-every-each': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'pronouns-subject-object': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'possessive-adjectives-and-s': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'demonstratives-this-that-these-those': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'reflexive-reciprocal-pronouns-a2': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'indefinite-pronouns-a2': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'one-ones-it-vs-there': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'articles-a-an-the-zero-a1': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
  ],
  'articles-generic-reference-c2': [
    {
      slug: 'mm-determiners-quantifiers',
      title: 'Đại từ, Từ hạn định & Lượng từ',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-advanced-adjectives',
      title: 'Tính từ nâng cao B2–C1',
      branchId: 'grammar-idioms',
    },
  ],
  'singular-plural-nouns': [
    {
      slug: 'mm-numbers-measurements',
      title: 'Số đếm, Thứ tự & Đơn vị đo lường',
      branchId: 'home-lifestyle',
    },
  ],
  'comparatives-superlatives-a1': [
    {
      slug: 'mm-descriptive-adjectives',
      title: 'Tính từ miêu tả kích thước & chất lượng',
      branchId: 'grammar-idioms',
    },
  ],
  'adjective-order-and-ed-ing': [
    {
      slug: 'mm-descriptive-adjectives',
      title: 'Tính từ miêu tả kích thước & chất lượng',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-advanced-adjectives',
      title: 'Tính từ nâng cao B2–C1',
      branchId: 'grammar-idioms',
    },
  ],
  'phrasal-verbs-intro-a2': [
    {
      slug: 'mm-work-study-phrasal-verbs',
      title: 'Cụm động từ công sở & học tập',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-social-phrasal-verbs',
      title: 'Cụm động từ giao tiếp & cảm xúc',
      branchId: 'grammar-idioms',
    },
  ],
  'phrasal-verbs-three-word-polysemy': [
    {
      slug: 'mm-work-study-phrasal-verbs',
      title: 'Cụm động từ công sở & học tập',
      branchId: 'grammar-idioms',
    },
    {
      slug: 'mm-essential-collocations',
      title: 'Cụm từ cố định (Essential Collocations)',
      branchId: 'grammar-idioms',
    },
  ],
};

export function resolveVocabLinksForGrammarTopic(
  topic: Pick<GrammarTopic, 'slug' | 'category' | 'relatedVocabSlugs'>
): VocabTreeLinkMeta[] {
  const mapped = GRAMMAR_VOCAB_LINKS[topic.slug];
  if (mapped && mapped.length > 0) return mapped;

  if (topic.category === '1. Từ loại & Cụm từ') {
    return [
      {
        slug: 'mm-linking-conjunctions',
        title: 'Từ nối & Liên từ học thuật',
        branchId: 'grammar-idioms',
      },
      {
        slug: 'mm-essential-collocations',
        title: 'Cụm từ cố định (Essential Collocations)',
        branchId: 'grammar-idioms',
      },
    ];
  }

  return [];
}

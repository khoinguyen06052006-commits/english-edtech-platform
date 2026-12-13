import {
  Card,
  Deck,
  DueFlashcardItem,
} from '@/core/entities/flashcard.entity';
import {
  Question,
  QuestionPublicView,
  QuestionReviewDetail,
  Quiz,
} from '@/core/entities/quiz.entity';

export const DEMO_DECKS: Deck[] = [
  {
    id: 'demo-deck-ielts',
    slug: 'ielts-academic-core-vocab',
    title: 'IELTS Academic Core Vocabulary',
    description: 'Từ vựng học thuật thiết yếu cho Reading & Writing Band 7.0+.',
    goal: 'exam_prep',
    topic: 'IELTS Academic',
    cefrLevel: 'B2',
    examTag: 'IELTS',
    coverImageUrl: null,
    cardsCount: 4,
    isPublic: true,
    createdBy: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
  {
    id: 'demo-deck-communication',
    slug: 'daily-communication-phrasal-verbs',
    title: 'Giao tiếp hàng ngày: Cụm động từ thực chiến',
    description:
      'Những phrasal verbs tự nhiên nhất trong hội thoại công sở & đời sống.',
    goal: 'vocabulary',
    topic: 'Daily Conversation',
    cefrLevel: 'B1',
    examTag: null,
    coverImageUrl: null,
    cardsCount: 3,
    isPublic: true,
    createdBy: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
  {
    id: 'demo-deck-essentials',
    slug: 'essential-core-vocabulary-a1-b1',
    title: 'Từ vựng nền tảng A1–B1',
    description:
      'Bộ từ vựng cốt lõi kèm phiên âm IPA giúp xây gốc tiếng Anh vững chắc.',
    goal: 'vocabulary',
    topic: 'Core Essentials',
    cefrLevel: 'A2',
    examTag: null,
    coverImageUrl: null,
    cardsCount: 3,
    isPublic: true,
    createdBy: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
];

export const DEMO_FLASHCARDS: DueFlashcardItem[] = [
  {
    card: {
      id: 'demo-card-1',
      deckId: 'demo-deck-ielts',
      frontText: 'ubiquitous',
      backText: 'có mặt ở khắp mọi nơi, phổ biến rộng rãi',
      partOfSpeech: 'adjective',
      ipa: '/juːˈbɪk.wɪ.təs/',
      exampleSentence:
        'Smartphones have become ubiquitous in modern classrooms.',
      exampleTranslation:
        'Điện thoại thông minh đã trở nên phổ biến ở khắp các lớp học hiện đại.',
      synonyms: ['omnipresent', 'pervasive', 'widespread'],
      usageNote: 'Hay kết hợp: ubiquitous presence, ubiquitous technology.',
      audioUrl: null,
      imageUrl: null,
      position: 1,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
    },
    progress: null,
  },
  {
    card: {
      id: 'demo-card-2',
      deckId: 'demo-deck-ielts',
      frontText: 'mitigate',
      backText: 'làm giảm nhẹ, làm dịu bớt (rủi ro / tác động xấu)',
      partOfSpeech: 'verb',
      ipa: '/ˈmɪt.ɪ.ɡeɪt/',
      exampleSentence:
        'Governments must act quickly to mitigate the effects of climate change.',
      exampleTranslation:
        'Chính phủ cần hành động nhanh chóng để giảm nhẹ tác động của biến đổi khí hậu.',
      synonyms: ['alleviate', 'lessen', 'reduce'],
      usageNote: 'Collocation chuẩn: mitigate risk / impact / damage.',
      audioUrl: null,
      imageUrl: null,
      position: 2,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
    },
    progress: null,
  },
  {
    card: {
      id: 'demo-card-3',
      deckId: 'demo-deck-ielts',
      frontText: 'figure out',
      backText: 'tìm ra cách giải quyết, hiểu ra vấn đề',
      partOfSpeech: 'phrasal verb',
      ipa: '/ˈfɪɡ.ər aʊt/',
      exampleSentence:
        'We need to figure out how to reduce onboarding time for new users.',
      exampleTranslation:
        'Chúng ta cần tìm ra cách rút ngắn thời gian làm quen cho người dùng mới.',
      synonyms: ['work out', 'solve', 'determine'],
      usageNote: 'Dùng rất tự nhiên trong giao tiếp công sở và TOEIC Speaking.',
      audioUrl: null,
      imageUrl: null,
      position: 3,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
    },
    progress: null,
  },
  {
    card: {
      id: 'demo-card-4',
      deckId: 'demo-deck-ielts',
      frontText: 'resilient',
      backText: 'kiên cường, có khả năng phục hồi nhanh sau khó khăn',
      partOfSpeech: 'adjective',
      ipa: '/rɪˈzɪl.jənt/',
      exampleSentence:
        'Local communities proved remarkably resilient after the economic downturn.',
      exampleTranslation:
        'Các cộng đồng địa phương cho thấy khả năng phục hồi đáng kinh ngạc sau suy thoái.',
      synonyms: ['adaptable', 'tough', 'buoyant'],
      usageNote: 'Danh từ tương ứng: resilience (/rɪˈzɪl.jəns/).',
      audioUrl: null,
      imageUrl: null,
      position: 4,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
    },
    progress: null,
  },
];

export const DEMO_QUIZ: Quiz = {
  id: 'demo-quiz-b2-mix',
  slug: 'b2-grammar-vocabulary-focus-check',
  title: 'Kiểm tra tổng hợp Ngữ pháp & Từ vựng (B2 · IELTS/TOEIC)',
  description:
    'Bài test tập trung gồm câu hỏi trắc nghiệm 4 đáp án và điền từ vào chỗ trống, có giải thích chi tiết.',
  goal: 'exam_prep',
  skill: 'mixed',
  cefrLevel: 'B2',
  examTag: 'IELTS',
  topic: 'Conditionals & Inversion',
  deckId: 'demo-deck-ielts',
  timeLimitSeconds: 300,
  passScorePercent: 70,
  questionsCount: 4,
  isPublished: true,
  createdBy: null,
  createdAt: new Date('2026-11-01T00:00:00Z'),
  updatedAt: new Date('2026-11-01T00:00:00Z'),
};

export const DEMO_QUIZ_QUESTIONS: Question[] = [
  {
    id: 'demo-q-1',
    quizId: 'demo-quiz-b2-mix',
    questionType: 'multiple_choice',
    prompt: 'Hardly _____ the station when the express train departed.',
    passage:
      'Inversion (đảo ngữ) thường xuất hiện ở dạng trạng từ phủ định đầu câu trong bài thi IELTS Grammar & TOEIC Part 5.',
    audioUrl: null,
    questionData: {
      options: [
        { id: 'A', text: 'I had reached' },
        { id: 'B', text: 'had I reached' },
        { id: 'C', text: 'did I reached' },
        { id: 'D', text: 'I reached' },
      ],
    },
    correctAnswer: { optionId: 'B' },
    explanation:
      'Cấu trúc đảo ngữ quá khứ hoàn thành: Hardly + had + S + V3/ed + when + S + V2/ed ("Vừa mới... thì...").',
    grammarTopic: 'Inversion',
    points: 1,
    orderIndex: 1,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
  {
    id: 'demo-q-2',
    quizId: 'demo-quiz-b2-mix',
    questionType: 'fill_in_blank',
    prompt:
      'If the team _____ (launch) the prototype earlier, they would have gathered more feedback.',
    passage: null,
    audioUrl: null,
    questionData: {
      blanksCount: 1,
      caseSensitive: false,
      hint: 'Câu điều kiện loại 3 (giả định trái ngược quá khứ)',
    },
    correctAnswer: {
      blanks: [['had launched', "'d launched"]],
    },
    explanation:
      'Câu điều kiện loại 3 dùng thì Quá khứ hoàn thành ở mệnh đề If: If + S + had + V3/ed, S + would have + V3/ed.',
    grammarTopic: 'Conditionals',
    points: 1,
    orderIndex: 2,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
  {
    id: 'demo-q-3',
    quizId: 'demo-quiz-b2-mix',
    questionType: 'multiple_choice',
    prompt:
      'New policies were introduced to _____ the financial impact on small businesses.',
    passage: null,
    audioUrl: null,
    questionData: {
      options: [
        { id: 'A', text: 'exaggerate' },
        { id: 'B', text: 'mitigate' },
        { id: 'C', text: 'provoke' },
        { id: 'D', text: 'neglect' },
      ],
    },
    correctAnswer: { optionId: 'B' },
    explanation:
      '"mitigate" (/ˈmɪt.ɪ.ɡeɪt/) nghĩa là làm giảm nhẹ tác động xấu; thường đi với "impact", "risk", "effects".',
    grammarTopic: 'Academic Vocabulary',
    points: 1,
    orderIndex: 3,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
  {
    id: 'demo-q-4',
    quizId: 'demo-quiz-b2-mix',
    questionType: 'fill_in_blank',
    prompt:
      'Despite the heavy rain, she insisted on _____ (attend) the morning workshop.',
    passage: null,
    audioUrl: null,
    questionData: {
      blanksCount: 1,
      caseSensitive: false,
      hint: 'Sau giới từ "on" dùng dạng động từ nào?',
    },
    correctAnswer: {
      blanks: [['attending']],
    },
    explanation:
      'Cụm động từ "insist on + V-ing" (khăng khăng làm gì). Sau giới từ luôn dùng danh động từ (Gerund).',
    grammarTopic: 'Gerund & Prepositions',
    points: 1,
    orderIndex: 4,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  },
];

export const SAVED_MISTAKES_STORAGE_KEY = 'linguacore_saved_mistake_cards';
export const LOCAL_QUIZ_ATTEMPTS_STORAGE_KEY = 'linguacore_quiz_attempt_history';
export const EPHEMERAL_VOCAB_QUIZ_PREFIX = 'linguacore_ephemeral_vocab_quiz_';

export interface SavedMistakeCard {
  id: string;
  frontText: string;
  backText: string;
  ipa?: string | null;
  exampleSentence?: string | null;
  exampleTranslation?: string | null;
  usageNote?: string | null;
  topic?: string;
  savedAt: string;
}

export interface LocalQuizAttemptRecord {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  scorePercent: number;
  correctCount: number;
  wrongCount: number;
  timeSpentSeconds: number;
  completedAt: string;
  wrongReviews: QuestionReviewDetail[];
}

export interface EphemeralVocabQuizPayload {
  quizId: string;
  title: string;
  description: string | null;
  timeLimitSeconds: number;
  passScorePercent: number;
  gradingToken?: string;
  questions: QuestionPublicView[];
}

export function loadLocalQuizAttempts(): LocalQuizAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_QUIZ_ATTEMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistLocalQuizAttempt(record: LocalQuizAttemptRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadLocalQuizAttempts().filter(
      (item) => item.attemptId !== record.attemptId
    );
    const next = [record, ...existing].slice(0, 20);
    window.localStorage.setItem(
      LOCAL_QUIZ_ATTEMPTS_STORAGE_KEY,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage quota errors safely
  }
}

export function saveEphemeralVocabQuiz(payload: EphemeralVocabQuizPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${EPHEMERAL_VOCAB_QUIZ_PREFIX}${payload.quizId}`,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage errors safely
  }
}

export function loadEphemeralVocabQuiz(
  quizId: string
): EphemeralVocabQuizPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(
      `${EPHEMERAL_VOCAB_QUIZ_PREFIX}${quizId}`
    );
    if (!raw) return null;
    return JSON.parse(raw) as EphemeralVocabQuizPayload;
  } catch {
    return null;
  }
}

export function loadSavedMistakeCards(): SavedMistakeCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_MISTAKES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedMistakeCard(
  card: Omit<SavedMistakeCard, 'id' | 'savedAt'>
): SavedMistakeCard[] {
  const current = loadSavedMistakeCards();
  const exists = current.some(
    (item) =>
      item.frontText.trim().toLowerCase() ===
      card.frontText.trim().toLowerCase()
  );
  if (exists) return current;

  const next: SavedMistakeCard[] = [
    {
      ...card,
      id: `mistake-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
    },
    ...current,
  ];

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(
      SAVED_MISTAKES_STORAGE_KEY,
      JSON.stringify(next)
    );
  }
  return next;
}

export function toDemoDueItemsFromSaved(
  saved: SavedMistakeCard[]
): DueFlashcardItem[] {
  return saved.map((item, idx) => {
    const card: Card = {
      id: item.id,
      deckId: 'demo-deck-mistakes',
      frontText: item.frontText,
      backText: item.backText,
      partOfSpeech: item.topic ?? 'Ôn lỗi sai',
      ipa: item.ipa ?? null,
      exampleSentence: item.exampleSentence ?? null,
      exampleTranslation: item.exampleTranslation ?? null,
      synonyms: [],
      usageNote: item.usageNote ?? null,
      audioUrl: null,
      imageUrl: null,
      position: idx + 1,
      createdAt: new Date(item.savedAt),
      updatedAt: new Date(item.savedAt),
    };
    return { card, progress: null };
  });
}

import crypto from 'crypto';
import {
  Card,
  CEFRLevel,
  Deck,
  DeckLevel,
  LearningGoal,
} from '@/core/entities/flashcard.entity';
import {
  MultipleChoiceOption,
  Question,
  QuestionSourceCard,
} from '@/core/entities/quiz.entity';
import { ValidationError } from '@/core/errors/domain.error';
import {
  ICardRepository,
  IDeckRepository,
  IUserCardProgressRepository,
} from '@/core/repositories/flashcard.repository';
import { IQuizAttemptRepository } from '@/core/repositories/quiz.repository';
import {
  DEMO_DECKS,
  DEMO_FLASHCARDS,
} from '@/shared/data/demo-learning-data';
import {
  VocabQuizQuestionMode,
  VocabQuizSourceMode,
} from '@/application/dtos/vocab-quiz.dto';
import {
  cleanSynonymsForCard,
  normalizePartOfSpeechTag,
  ValidPartOfSpeech,
} from '@/core/services/vocab-sanitization.service';

type VocabQuestionFormat = 'en_to_vi' | 'vi_to_en' | 'example_blank' | 'synonym';

export interface GenerateVocabQuizInput {
  userId?: string | null;
  sourceMode: VocabQuizSourceMode;
  deckIds?: string[];
  cefrLevels?: CEFRLevel[];
  questionMode: VocabQuizQuestionMode;
  questionCount: number | 'all';
  localMistakes?: Array<{
    frontText: string;
    backText: string;
    exampleSentence?: string | null;
    usageNote?: string | null;
    topic?: string;
  }>;
  /** Optional MiniLM client-computed near-meaning same-POS distractors (Cosine 0.45–0.82) */
  semanticDistractorMap?: Record<string, { en: string[]; vi: string[] }>;
}

export interface GeneratedVocabQuizOutput {
  quizId: string;
  title: string;
  description: string;
  goal: LearningGoal;
  cefrLevel: CEFRLevel;
  deckId: string | null;
  topic: string;
  timeLimitSeconds: number;
  passScorePercent: number;
  questions: Question[];
  sourceCardCount: number;
}

const FALLBACK_VI_DISTRACTORS = [
  'sự trì hoãn không cần thiết',
  'nâng cao hiệu suất công việc',
  'có tính tạm thời, dễ thay đổi',
  'khả năng thích ứng nhanh chóng',
  'phân tích dữ liệu chuyên sâu',
  'sự hợp tác chặt chẽ',
];

const FALLBACK_EN_DISTRACTORS = [
  'implement',
  'sustainable',
  'consequence',
  'allocate',
  'pragmatic',
  'elaborate',
  'crucial',
  'endeavor',
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskKeywordInSentence(
  sentence: string,
  keyword: string
): { masked: string; matched: boolean } {
  const cleanWord = keyword.trim();
  if (!cleanWord) return { masked: sentence, matched: false };

  const wordBoundaryRegex = new RegExp(`\\b${escapeRegExp(cleanWord)}\\b`, 'gi');
  if (wordBoundaryRegex.test(sentence)) {
    return {
      masked: sentence.replace(wordBoundaryRegex, '________'),
      matched: true,
    };
  }

  const fallbackRegex = new RegExp(escapeRegExp(cleanWord), 'gi');
  if (fallbackRegex.test(sentence)) {
    return {
      masked: sentence.replace(fallbackRegex, '________'),
      matched: true,
    };
  }

  return { masked: sentence, matched: false };
}

export function buildCardExplanationVi(card: {
  frontText: string;
  backText: string;
  ipa: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  usageNote: string | null;
}): string {
  const metaParts = [card.ipa, card.partOfSpeech].filter(
    (v): v is string => Boolean(v && v.trim())
  );

  const header =
    metaParts.length > 0
      ? `${card.frontText} (${metaParts.join(' - ')}): ${card.backText}.`
      : `${card.frontText}: ${card.backText}.`;

  const examplePart = card.exampleSentence
    ? ` Ví dụ: '${card.exampleSentence}'${
        card.exampleTranslation ? ` (${card.exampleTranslation})` : ''
      }.`
    : '';

  const notePart = card.usageNote ? ` Ghi chú: ${card.usageNote}` : '';
  return `${header}${examplePart}${notePart}`.trim();
}

export interface SynonymCardLike {
  id: string;
  frontText: string;
  backText: string;
  ipa: string | null;
  partOfSpeech: string | null;
  cefrLevel?: CEFRLevel | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  usageNote: string | null;
  synonyms: string[];
}

export interface SynonymContextMaps {
  wordPosLookup: Map<string, Set<ValidPartOfSpeech>>;
  cardByWordMap: Map<string, SynonymCardLike[]>;
  sharedSynonymLookup: Map<string, Set<string>>;
}

const CEFR_ORDER: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

function expandSimpleWordForms(word: string): string[] {
  const w = word.trim().toLowerCase();
  if (!w) return [];
  const forms = new Set<string>([w]);
  forms.add(`${w}s`);
  forms.add(`${w}es`);
  forms.add(`${w}ed`);
  forms.add(`${w}d`);
  forms.add(`${w}ing`);
  if (w.endsWith('e') && w.length > 2) {
    forms.add(`${w.slice(0, -1)}ing`);
  }
  if (w.endsWith('s') && w.length > 3) forms.add(w.slice(0, -1));
  if (w.endsWith('es') && w.length > 4) forms.add(w.slice(0, -2));
  if (w.endsWith('ed') && w.length > 4) forms.add(w.slice(0, -2));
  if (w.endsWith('ing') && w.length > 5) forms.add(w.slice(0, -3));
  return Array.from(forms);
}

export function buildSynonymContextMaps(
  cards: SynonymCardLike[]
): SynonymContextMaps {
  const wordPosLookup = new Map<string, Set<ValidPartOfSpeech>>();
  const cardByWordMap = new Map<string, SynonymCardLike[]>();
  const sharedSynonymLookup = new Map<string, Set<string>>();

  for (const card of cards) {
    const key = card.frontText.trim().toLowerCase();
    if (!key) continue;

    const pos = normalizePartOfSpeechTag(card.partOfSpeech, card.frontText);
    if (pos) {
      let posSet = wordPosLookup.get(key);
      if (!posSet) {
        posSet = new Set<ValidPartOfSpeech>();
        wordPosLookup.set(key, posSet);
      }
      posSet.add(pos);
    }

    const existingList = cardByWordMap.get(key) ?? [];
    existingList.push(card);
    cardByWordMap.set(key, existingList);

    for (const rawSyn of card.synonyms || []) {
      const synKey = rawSyn.trim().toLowerCase();
      if (!synKey) continue;
      let owners = sharedSynonymLookup.get(synKey);
      if (!owners) {
        owners = new Set<string>();
        sharedSynonymLookup.set(synKey, owners);
      }
      owners.add(key);
    }
  }

  return { wordPosLookup, cardByWordMap, sharedSynonymLookup };
}

export interface ValidatedSynonymQuestionData {
  correctSynonym: string;
  distractorTexts: string[];
  prompt: string;
  explanation: string;
}

export function buildValidatedSynonymQuestionData(params: {
  card: SynonymCardLike;
  distractorPoolCards: SynonymCardLike[];
  wordPosLookup: Map<string, Set<ValidPartOfSpeech>>;
  cardByWordMap: Map<string, SynonymCardLike[]>;
  sharedSynonymLookup?: Map<string, Set<string>>;
}): ValidatedSynonymQuestionData | null {
  const { card, distractorPoolCards, wordPosLookup, cardByWordMap, sharedSynonymLookup } =
    params;

  const cardPos = normalizePartOfSpeechTag(card.partOfSpeech, card.frontText);
  if (!cardPos) return null;

  const validSyns = cleanSynonymsForCard({
    frontText: card.frontText,
    partOfSpeech: cardPos,
    synonyms: card.synonyms || [],
    wordPosLookup,
  });

  if (validSyns.length === 0) return null;

  // Prefer a synonym that also exists in our card lookup so we can show its Vietnamese meaning
  const synsWithKnownMeaning = validSyns.filter((s) =>
    cardByWordMap.has(s.trim().toLowerCase())
  );
  const candidateCorrectPool =
    synsWithKnownMeaning.length > 0 ? synsWithKnownMeaning : validSyns;
  const pickedSynonym =
    candidateCorrectPool[Math.floor(Math.random() * candidateCorrectPool.length)]!;

  // Build strict exclusion set to prevent multiple correct answers or root-word leaks
  const excludedLower = new Set<string>();
  for (const f of expandSimpleWordForms(card.frontText)) {
    excludedLower.add(f);
  }
  for (const rawSyn of card.synonyms || []) {
    for (const f of expandSimpleWordForms(rawSyn)) {
      excludedLower.add(f);
    }
  }
  for (const syn of validSyns) {
    const synLower = syn.trim().toLowerCase();
    excludedLower.add(synLower);
    const owners = sharedSynonymLookup?.get(synLower);
    if (owners) {
      owners.forEach((ownerWord) => excludedLower.add(ownerWord));
    }
  }
  const reverseOwners = sharedSynonymLookup?.get(
    card.frontText.trim().toLowerCase()
  );
  if (reverseOwners) {
    reverseOwners.forEach((ownerWord) => excludedLower.add(ownerWord));
  }

  const cardSynSet = new Set(
    [...validSyns, card.frontText].map((s) => s.trim().toLowerCase())
  );

  // Filter distractors: MUST have same partOfSpeech and no overlapping synonyms
  const closeLevelCandidates: SynonymCardLike[] = [];
  const samePosCandidates: SynonymCardLike[] = [];
  const seenCandidateWords = new Set<string>();

  const cardLevelRank = card.cefrLevel ? CEFR_ORDER[card.cefrLevel] : null;

  for (const candidate of shuffleArray(distractorPoolCards)) {
    const candWord = candidate.frontText.trim();
    const candLower = candWord.toLowerCase();
    if (!candWord || !candidate.backText.trim()) continue;
    if (excludedLower.has(candLower) || seenCandidateWords.has(candLower)) continue;

    const candPos = normalizePartOfSpeechTag(
      candidate.partOfSpeech,
      candidate.frontText
    );
    if (candPos !== cardPos) continue;

    // Exclude candidate if its own synonyms overlap with target word or validSyns
    const candSynsOverlap = (candidate.synonyms || []).some((cs) =>
      cardSynSet.has(cs.trim().toLowerCase())
    );
    if (candSynsOverlap) continue;

    seenCandidateWords.add(candLower);

    const candLevelRank = candidate.cefrLevel
      ? CEFR_ORDER[candidate.cefrLevel]
      : null;
    if (
      cardLevelRank !== null &&
      candLevelRank !== null &&
      Math.abs(cardLevelRank - candLevelRank) <= 1
    ) {
      closeLevelCandidates.push(candidate);
    } else {
      samePosCandidates.push(candidate);
    }
  }

  const orderedCandidates = [...closeLevelCandidates, ...samePosCandidates];
  if (orderedCandidates.length < 3) {
    return null;
  }

  const pickedDistractors = orderedCandidates.slice(0, 3);
  const distractorTexts = pickedDistractors.map((d) => d.frontText.trim());

  const contextSnippet = card.exampleSentence
    ? `\nNgữ cảnh: "${card.exampleSentence}"`
    : '';
  const prompt = `Chọn từ/cụm từ ĐỒNG NGHĨA với từ sau: "${card.frontText}" (${cardPos}${
    card.ipa ? ` ${card.ipa}` : ''
  } — nghĩa: ${card.backText})${contextSnippet}`;

  const baseExplanation = buildCardExplanationVi(card);
  const synMatches = cardByWordMap.get(pickedSynonym.trim().toLowerCase()) ?? [];
  const matchingPosSynCard =
    synMatches.find(
      (m) => normalizePartOfSpeechTag(m.partOfSpeech, m.frontText) === cardPos
    ) ?? synMatches[0];

  const correctSynExplain = matchingPosSynCard
    ? `Đáp án đúng "${pickedSynonym}" (${
        normalizePartOfSpeechTag(
          matchingPosSynCard.partOfSpeech,
          matchingPosSynCard.frontText
        ) ?? cardPos
      }): ${matchingPosSynCard.backText}.`
    : `Đáp án đúng "${pickedSynonym}" là từ đồng nghĩa với "${card.frontText}" (${card.backText}).`;

  const distractorsExplain = pickedDistractors
    .map((d) => `"${d.frontText.trim()}" (${d.backText.trim()})`)
    .join('; ');

  const explanation = `${baseExplanation} ${correctSynExplain} Phân biệt các phương án nhiễu: ${distractorsExplain}.`;

  return {
    correctSynonym: pickedSynonym,
    distractorTexts,
    prompt,
    explanation,
  };
}

function toSourceCardRef(card: Card): QuestionSourceCard {
  return {
    cardId: card.id,
    deckId: card.deckId,
    frontText: card.frontText,
    backText: card.backText,
    ipa: card.ipa,
    partOfSpeech: card.partOfSpeech,
    exampleSentence: card.exampleSentence,
    exampleTranslation: card.exampleTranslation,
    usageNote: card.usageNote,
  };
}

function pickDistinctDistractors(
  pool: string[],
  excluded: string[],
  fallbacks: string[],
  count = 3,
  preferredFirst?: string[]
): string[] {
  const excludedSet = new Set(
    excluded.map((item) => item.trim().toLowerCase()).filter(Boolean)
  );
  const picked: string[] = [];
  const pickedSet = new Set<string>();

  if (preferredFirst && preferredFirst.length > 0) {
    for (const candidate of preferredFirst) {
      const clean = candidate.trim();
      const norm = clean.toLowerCase();
      if (!clean || excludedSet.has(norm) || pickedSet.has(norm)) continue;
      pickedSet.add(norm);
      picked.push(clean);
      if (picked.length >= count) return picked;
    }
  }

  for (const candidate of shuffleArray(pool)) {
    const clean = candidate.trim();
    const norm = clean.toLowerCase();
    if (!clean || excludedSet.has(norm) || pickedSet.has(norm)) continue;
    pickedSet.add(norm);
    picked.push(clean);
    if (picked.length >= count) return picked;
  }

  for (const fb of shuffleArray(fallbacks)) {
    const clean = fb.trim();
    const norm = clean.toLowerCase();
    if (!clean || excludedSet.has(norm) || pickedSet.has(norm)) continue;
    pickedSet.add(norm);
    picked.push(clean);
    if (picked.length >= count) return picked;
  }

  return picked;
}

function buildFourMcOptions(correctText: string, distractors: string[]): {
  options: [
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
  ];
  correctOptionId: string;
} {
  const labels = ['A', 'B', 'C', 'D'] as const;
  const combined = shuffleArray([
    { text: correctText, isCorrect: true },
    ...distractors.slice(0, 3).map((d) => ({ text: d, isCorrect: false })),
  ]);

  let correctOptionId = 'A';
  const options = labels.map((label, idx) => {
    const item = combined[idx] ?? { text: `Option ${label}`, isCorrect: false };
    if (item.isCorrect) {
      correctOptionId = label;
    }
    return {
      id: label,
      text: item.text,
    };
  }) as [
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
    MultipleChoiceOption,
  ];

  return { options, correctOptionId };
}

function buildTypingHint(card: Card): string {
  const trimmed = card.frontText.trim();
  const charCount = trimmed.replace(/\s+/g, '').length;
  const firstLetter = trimmed.charAt(0).toUpperCase();
  const posPart = card.partOfSpeech ? ` (${card.partOfSpeech})` : '';
  return `Nghĩa: "${card.backText}"${posPart} · Gồm ${charCount} ký tự, bắt đầu bằng "${firstLetter}"`;
}

export class GenerateVocabQuizUseCase {
  constructor(
    private readonly deckRepository: IDeckRepository,
    private readonly cardRepository: ICardRepository,
    private readonly progressRepository: IUserCardProgressRepository,
    private readonly attemptRepository: IQuizAttemptRepository
  ) {}

  async execute(
    input: GenerateVocabQuizInput
  ): Promise<GeneratedVocabQuizOutput> {
    const { targetCards, selectedDecks, cefrLevels } =
      await this.resolveSourceCards(input);

    if (targetCards.length === 0) {
      throw new ValidationError(
        'Không tìm thấy thẻ từ vựng phù hợp để tạo đề. Vui lòng chọn bộ thẻ hoặc trình độ khác.'
      );
    }

    // Fetch broad distractor pool from matching CEFR levels / public decks
    const excludeDeckIds = selectedDecks.map((d) => d.id);
    const dbDistractors = await this.cardRepository
      .findDistractorPool({
        excludeDeckIds,
        levels: cefrLevels.length > 0 ? cefrLevels : undefined,
        limit: 160,
      })
      .catch(() => [] as Card[]);

    const demoPool = DEMO_FLASHCARDS.map((item) => item.card);
    const fullDistractorCards = [...targetCards, ...dbDistractors, ...demoPool];
    const synonymContext = buildSynonymContextMaps(fullDistractorCards);

    const viDistractorPool = fullDistractorCards
      .map((c) => c.backText)
      .filter(Boolean);
    const enDistractorPool = fullDistractorCards
      .map((c) => c.frontText)
      .filter(Boolean);

    const requestedCount =
      input.questionCount === 'all'
        ? targetCards.length
        : Math.max(1, input.questionCount);

    // Cap synonym questions to at most 25% of total questions (0 if < 4 questions and other formats exist, or floor(0.25 * n))
    const maxSynonymQuestions = Math.floor(requestedCount * 0.25);
    let synonymQuestionCount = 0;

    const quizId = crypto.randomUUID();
    const shuffledCards = shuffleArray(targetCards);
    const questions: Question[] = [];
    const usedCardFormatPairs = new Set<string>();

    // Pass 1 & 2: pick distinct cards first, then vary formats if deck size < requestedCount
    const maxRounds = Math.max(2, Math.ceil(requestedCount / shuffledCards.length) + 1);

    for (
      let round = 0;
      round < maxRounds && questions.length < requestedCount;
      round++
    ) {
      const roundCards = round === 0 ? shuffledCards : shuffleArray(shuffledCards);

      for (const card of roundCards) {
        if (questions.length >= requestedCount) break;

        let validatedSynonymData: ValidatedSynonymQuestionData | null = null;
        const canTrySynonym = synonymQuestionCount < maxSynonymQuestions;
        if (canTrySynonym) {
          validatedSynonymData = buildValidatedSynonymQuestionData({
            card,
            distractorPoolCards: fullDistractorCards,
            wordPosLookup: synonymContext.wordPosLookup,
            cardByWordMap: synonymContext.cardByWordMap,
            sharedSynonymLookup: synonymContext.sharedSynonymLookup,
          });
        }

        const eligibleFormats = this.getEligibleFormats(
          card,
          input.questionMode,
          Boolean(validatedSynonymData)
        );
        const availableFormats = eligibleFormats.filter(
          (fmt) => !usedCardFormatPairs.has(`${card.id}:${fmt}`)
        );

        const pickedFormat =
          availableFormats.length > 0
            ? availableFormats[
                Math.floor(Math.random() * availableFormats.length)
              ]!
            : null;

        if (!pickedFormat) continue;

        usedCardFormatPairs.add(`${card.id}:${pickedFormat}`);
        if (pickedFormat === 'synonym') {
          synonymQuestionCount++;
        }

        const semanticEntry =
          input.semanticDistractorMap?.[card.frontText.trim().toLowerCase()];

        const built = this.buildQuestionForCard({
          quizId,
          card,
          format: pickedFormat,
          questionMode: input.questionMode,
          orderIndex: questions.length + 1,
          viDistractorPool,
          enDistractorPool,
          validatedSynonymData,
          preferredViDistractors: semanticEntry?.vi,
          preferredEnDistractors: semanticEntry?.en,
        });

        questions.push(built);
      }
    }

    if (questions.length === 0) {
      throw new ValidationError(
        'Bộ thẻ hiện có chưa đủ dữ liệu hợp lệ để sinh câu hỏi.'
      );
    }

    const title = this.buildQuizTitle(input, selectedDecks, cefrLevels);
    const primaryLevel: CEFRLevel =
      this.resolvePrimaryCefrLevel(selectedDecks, cefrLevels);
    const singleDeckId =
      selectedDecks.length === 1 && !selectedDecks[0]!.id.startsWith('demo-')
        ? selectedDecks[0]!.id
        : null;

    return {
      quizId,
      title,
      description: `Bài kiểm tra ${questions.length} câu được tạo tự động từ kho từ vựng (${selectedDecks.length > 0 ? selectedDecks.map((d) => d.title).slice(0, 2).join(', ') : cefrLevels.join(', ') || 'Tổng hợp'}).`,
      goal: 'vocabulary',
      cefrLevel: primaryLevel,
      deckId: singleDeckId,
      topic:
        selectedDecks.length === 1
          ? selectedDecks[0]!.topic
          : input.sourceMode === 'learned_and_mistakes'
          ? 'Ôn tập từ vựng yếu & lỗi sai'
          : 'Từ vựng tổng hợp',
      timeLimitSeconds: Math.max(60, questions.length * 45),
      passScorePercent: 70,
      questions,
      sourceCardCount: targetCards.length,
    };
  }

  private async resolveSourceCards(input: GenerateVocabQuizInput): Promise<{
    targetCards: Card[];
    selectedDecks: Deck[];
    cefrLevels: DeckLevel[];
  }> {
    if (input.sourceMode === 'decks') {
      const requestedIds = Array.from(new Set(input.deckIds ?? []));
      if (requestedIds.length === 0) {
        throw new ValidationError('Vui lòng chọn ít nhất 1 bộ thẻ để tạo đề.');
      }

      const demoMatches = DEMO_DECKS.filter(
        (d) => requestedIds.includes(d.id) || requestedIds.includes(d.slug)
      );
      const nonDemoIds = requestedIds.filter(
        (id) => !DEMO_DECKS.some((d) => d.id === id || d.slug === id)
      );

      const resolvedDecks: Deck[] = [...demoMatches];
      const collectedCards: Card[] = [];

      if (demoMatches.length > 0) {
        const matchedDemoCards = DEMO_FLASHCARDS.filter((item) =>
          demoMatches.some((d) => d.id === item.card.deckId)
        ).map((item) => item.card);

        collectedCards.push(
          ...(matchedDemoCards.length > 0
            ? matchedDemoCards
            : DEMO_FLASHCARDS.map((i) => i.card))
        );
      }

      if (nonDemoIds.length > 0) {
        const dbDeckResults = await Promise.all(
          nonDemoIds.map((id) => this.deckRepository.findById(id))
        );
        const foundDecks = dbDeckResults.filter(
          (d): d is Deck => d !== null
        );
        resolvedDecks.push(...foundDecks);

        const actualDeckIds = foundDecks.map((d) => d.id);
        if (actualDeckIds.length > 0) {
          const dbCards = await this.cardRepository.findByDeckIds(actualDeckIds);
          collectedCards.push(...dbCards);
        }
      }

      const uniqueCards = this.deduplicateCards(collectedCards);
      const levels = Array.from(
        new Set(
          resolvedDecks
            .map((d) => d.cefrLevel)
            .filter((lvl) => lvl !== 'ALL')
        )
      );

      return {
        targetCards: uniqueCards,
        selectedDecks: resolvedDecks,
        cefrLevels: levels,
      };
    }

    if (input.sourceMode === 'levels') {
      const levels = Array.from(new Set(input.cefrLevels ?? []));
      if (levels.length === 0) {
        throw new ValidationError(
          'Vui lòng chọn ít nhất 1 trình độ CEFR (A1–C2).'
        );
      }

      let dbCards: Card[] = [];
      try {
        dbCards = await this.cardRepository.findPublicByLevels(levels, 250);
      } catch {
        dbCards = [];
      }

      if (dbCards.length === 0) {
        const matchingDemoDeckIds = new Set(
          DEMO_DECKS.filter(
            (d) =>
              d.cefrLevel !== 'ALL' &&
              levels.includes(d.cefrLevel as CEFRLevel)
          ).map((d) => d.id)
        );
        const demoCards = DEMO_FLASHCARDS.map((i) => i.card).filter((c) =>
          matchingDemoDeckIds.has(c.deckId)
        );
        dbCards =
          demoCards.length > 0
            ? demoCards
            : DEMO_FLASHCARDS.map((i) => i.card);
      }

      return {
        targetCards: this.deduplicateCards(dbCards),
        selectedDecks: [],
        cefrLevels: levels,
      };
    }

    // Special mode: 'learned_and_mistakes'
    const gathered: Card[] = [];

    if (input.userId) {
      const [progressList, mistakeAttempts] = await Promise.all([
        this.progressRepository
          .findWeakOrStudiedProgress(input.userId, 70)
          .catch(() => []),
        this.attemptRepository
          .findAttemptsWithMistakes(input.userId, 25)
          .catch(() => []),
      ]);

      const cardIdsFromAttempts: string[] = [];
      const frontTextsFromAttempts: string[] = [];

      for (const attempt of mistakeAttempts) {
        for (const wrong of attempt.wrongAnswers) {
          if (wrong.sourceCard?.cardId) {
            cardIdsFromAttempts.push(wrong.sourceCard.cardId);
          }
          if (wrong.sourceCard?.frontText) {
            frontTextsFromAttempts.push(wrong.sourceCard.frontText);
          }
        }
      }

      const priorityCardIds = Array.from(
        new Set([
          ...cardIdsFromAttempts,
          ...progressList.map((p) => p.cardId),
        ])
      );

      if (priorityCardIds.length > 0) {
        const dbCardsById = await this.cardRepository
          .findByIds(priorityCardIds)
          .catch(() => []);
        const byId = new Map(dbCardsById.map((c) => [c.id, c]));
        for (const cid of priorityCardIds) {
          const found = byId.get(cid);
          if (found) gathered.push(found);
        }
      }

      if (frontTextsFromAttempts.length > 0) {
        const matchedWords = await this.cardRepository
          .findByFrontTexts(frontTextsFromAttempts)
          .catch(() => []);
        gathered.push(...matchedWords);
      }

      // Also include user's personal mistake-bank deck if present
      const mistakeDeck = await this.deckRepository
        .findById(`mistake-bank-${input.userId.slice(0, 8)}`)
        .catch(() => null);
      if (mistakeDeck) {
        const mistakeCards = await this.cardRepository
          .findByDeckId(mistakeDeck.id)
          .catch(() => []);
        gathered.push(
          ...mistakeCards.filter((c) => c.partOfSpeech !== 'mistake_review')
        );
      }
    }

    // Merge localStorage saved mistake cards passed from client (useful for guests)
    if (input.localMistakes && input.localMistakes.length > 0) {
      const localWords = input.localMistakes.map((m) =>
        m.frontText.replace(/\s*\([^)]*\)\s*$/, '').trim()
      );
      const matchedInDb = await this.cardRepository
        .findByFrontTexts(localWords)
        .catch(() => []);
      gathered.push(...matchedInDb);

      const dbWordKeys = new Set(
        gathered.map((c) => c.frontText.trim().toLowerCase())
      );

      input.localMistakes.forEach((m, idx) => {
        const cleanWord = m.frontText.replace(/\s*\([^)]*\)\s*$/, '').trim();
        if (!cleanWord || dbWordKeys.has(cleanWord.toLowerCase())) return;
        dbWordKeys.add(cleanWord.toLowerCase());
        gathered.push({
          id: `local-mistake-card-${idx}-${Date.now()}`,
          deckId: 'demo-deck-mistakes',
          frontText: cleanWord,
          backText: m.backText.trim(),
          partOfSpeech: m.topic ?? 'vocabulary',
          ipa: null,
          exampleSentence: m.exampleSentence ?? null,
          exampleTranslation: null,
          synonyms: [],
          usageNote: m.usageNote ?? null,
          audioUrl: null,
          imageUrl: null,
          position: idx + 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });
    }

    const uniqueLearned = this.deduplicateCards(gathered);
    if (uniqueLearned.length === 0) {
      throw new ValidationError(
        'Bạn chưa có từ vựng đã học hoặc câu làm sai nào trong lịch sử. Hãy học một bộ Flashcard hoặc chọn nguồn từ Bộ thẻ / Trình độ nhé!'
      );
    }

    return {
      targetCards: uniqueLearned,
      selectedDecks: [],
      cefrLevels: [],
    };
  }

  private deduplicateCards(cards: Card[]): Card[] {
    const seen = new Set<string>();
    const unique: Card[] = [];
    for (const card of cards) {
      const key = card.frontText.trim().toLowerCase();
      if (!key || !card.backText.trim() || seen.has(key)) continue;
      seen.add(key);
      unique.push(card);
    }
    return unique;
  }

  private getEligibleFormats(
    card: Card,
    questionMode: VocabQuizQuestionMode,
    allowSynonym: boolean
  ): VocabQuestionFormat[] {
    const hasMaskedExample = Boolean(
      card.exampleSentence &&
        maskKeywordInSentence(card.exampleSentence, card.frontText).matched
    );

    if (questionMode === 'fill_in_blank') {
      return ['example_blank'];
    }

    const formats: VocabQuestionFormat[] = ['en_to_vi', 'vi_to_en'];
    if (hasMaskedExample) {
      formats.push('example_blank');
    }
    if (allowSynonym) {
      formats.push('synonym');
    }
    return formats;
  }

  private buildQuestionForCard(params: {
    quizId: string;
    card: Card;
    format: VocabQuestionFormat;
    questionMode: VocabQuizQuestionMode;
    orderIndex: number;
    viDistractorPool: string[];
    enDistractorPool: string[];
    validatedSynonymData?: ValidatedSynonymQuestionData | null;
    preferredViDistractors?: string[];
    preferredEnDistractors?: string[];
  }): Question {
    const { card, format, questionMode, orderIndex, quizId } = params;
    const id = crypto.randomUUID();
    const now = new Date();
    const explanation = buildCardExplanationVi(card);
    const sourceCard = toSourceCardRef(card);
    const grammarTopic = card.partOfSpeech
      ? `Từ vựng · ${card.partOfSpeech}`
      : 'Từ vựng';

    // Fill-in-blank mode (for explicit typing mode OR mixed mode when example_blank is chosen ~45% of the time)
    const shouldRenderBlankTyping =
      questionMode === 'fill_in_blank' ||
      (questionMode === 'mixed' &&
        format === 'example_blank' &&
        orderIndex % 2 === 0);

    if (format === 'example_blank') {
      const exampleCheck = card.exampleSentence
        ? maskKeywordInSentence(card.exampleSentence, card.frontText)
        : { masked: '', matched: false };

      if (shouldRenderBlankTyping) {
        const prompt = exampleCheck.matched
          ? `Điền từ tiếng Anh thích hợp vào chỗ trống: "${exampleCheck.masked}"${
              card.exampleTranslation
                ? ` — Dịch gợi ý: "${card.exampleTranslation}"`
                : ''
            }`
          : `Gõ từ vựng tiếng Anh có nghĩa là: "${card.backText}"${
              card.ipa ? ` ${card.ipa}` : ''
            }${card.partOfSpeech ? ` (${card.partOfSpeech})` : ''}`;

        return {
          id,
          quizId,
          questionType: 'fill_in_blank',
          prompt,
          passage:
            exampleCheck.matched && card.exampleTranslation
              ? `Câu dịch gợi ý: "${card.exampleTranslation}"`
              : null,
          audioUrl: card.audioUrl,
          questionData: {
            blanksCount: 1,
            caseSensitive: false,
            hint: buildTypingHint(card),
          },
          correctAnswer: {
            blanks: [[card.frontText.trim()]],
          },
          explanation,
          grammarTopic,
          points: 1,
          orderIndex,
          sourceCard,
          createdAt: now,
          updatedAt: now,
        };
      }

      const distractors = pickDistinctDistractors(
        params.enDistractorPool,
        [card.frontText],
        FALLBACK_EN_DISTRACTORS,
        3,
        params.preferredEnDistractors
      );
      const { options, correctOptionId } = buildFourMcOptions(
        card.frontText.trim(),
        distractors
      );

      return {
        id,
        quizId,
        questionType: 'multiple_choice',
        prompt: `Chọn từ đúng điền vào chỗ trống: "${exampleCheck.masked}"${
          card.exampleTranslation
            ? ` (Gợi ý: ${card.exampleTranslation})`
            : ''
        }`,
        passage: card.exampleTranslation
          ? `Câu dịch gợi ý: "${card.exampleTranslation}"`
          : null,
        audioUrl: card.audioUrl,
        questionData: { options },
        correctAnswer: { optionId: correctOptionId },
        explanation,
        grammarTopic,
        points: 1,
        orderIndex,
        sourceCard,
        createdAt: now,
        updatedAt: now,
      };
    }

    if (format === 'vi_to_en') {
      const distractors = pickDistinctDistractors(
        params.enDistractorPool,
        [card.frontText],
        FALLBACK_EN_DISTRACTORS,
        3,
        params.preferredEnDistractors
      );
      const { options, correctOptionId } = buildFourMcOptions(
        card.frontText.trim(),
        distractors
      );

      return {
        id,
        quizId,
        questionType: 'multiple_choice',
        prompt: `Từ tiếng Anh nào mang nghĩa: "${card.backText}"${
          card.partOfSpeech ? ` (${card.partOfSpeech})` : ''
        }?`,
        passage: null,
        audioUrl: null,
        questionData: { options },
        correctAnswer: { optionId: correctOptionId },
        explanation,
        grammarTopic,
        points: 1,
        orderIndex,
        sourceCard,
        createdAt: now,
        updatedAt: now,
      };
    }

    if (format === 'synonym' && params.validatedSynonymData) {
      const { correctSynonym, distractorTexts, prompt, explanation: synExplanation } =
        params.validatedSynonymData;
      const { options, correctOptionId } = buildFourMcOptions(
        correctSynonym,
        distractorTexts
      );

      return {
        id,
        quizId,
        questionType: 'multiple_choice',
        prompt,
        passage: null,
        audioUrl: card.audioUrl,
        questionData: { options },
        correctAnswer: { optionId: correctOptionId },
        explanation: synExplanation,
        grammarTopic: 'Từ đồng nghĩa (Synonyms)',
        points: 1,
        orderIndex,
        sourceCard,
        createdAt: now,
        updatedAt: now,
      };
    }

    // Default Format 1: En -> Vi multiple_choice
    const distractors = pickDistinctDistractors(
      params.viDistractorPool,
      [card.backText],
      FALLBACK_VI_DISTRACTORS,
      3,
      params.preferredViDistractors
    );
    const { options, correctOptionId } = buildFourMcOptions(
      card.backText.trim(),
      distractors
    );

    const phoneticSuffix = [card.ipa, card.partOfSpeech]
      .filter((v): v is string => Boolean(v && v.trim()))
      .join(' · ');

    return {
      id,
      quizId,
      questionType: 'multiple_choice',
      prompt: `Nghĩa tiếng Việt của "${card.frontText}"${
        phoneticSuffix ? ` (${phoneticSuffix})` : ''
      } là gì?`,
      passage: null,
      audioUrl: card.audioUrl,
      questionData: { options },
      correctAnswer: { optionId: correctOptionId },
      explanation,
      grammarTopic,
      points: 1,
      orderIndex,
      sourceCard,
      createdAt: now,
      updatedAt: now,
    };
  }

  private buildQuizTitle(
    input: GenerateVocabQuizInput,
    decks: Deck[],
    levels: DeckLevel[]
  ): string {
    if (input.sourceMode === 'learned_and_mistakes') {
      return 'Ôn tập Từ vựng Đã học & Hay làm sai';
    }
    if (input.sourceMode === 'levels') {
      return `Kiểm tra Từ vựng Trình độ ${levels.join(' · ')}`;
    }
    if (decks.length === 1) {
      return `Kiểm tra: ${decks[0]!.title}`;
    }
    if (decks.length > 1) {
      return `Kiểm tra tổng hợp (${decks.length} bộ thẻ từ vựng)`;
    }
    return 'Kiểm tra Từ vựng';
  }

  private resolvePrimaryCefrLevel(
    decks: Deck[],
    levels: DeckLevel[]
  ): CEFRLevel {
    const candidate =
      decks.find((d) => d.cefrLevel !== 'ALL')?.cefrLevel ??
      levels.find((l) => l !== 'ALL');

    if (
      candidate === 'A1' ||
      candidate === 'A2' ||
      candidate === 'B1' ||
      candidate === 'B2' ||
      candidate === 'C1' ||
      candidate === 'C2'
    ) {
      return candidate;
    }
    return 'B1';
  }
}

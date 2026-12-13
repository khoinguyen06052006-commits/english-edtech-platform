import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import {
  CEFRLevel,
  PART_OF_SPEECH_VALUES,
} from '@/core/entities/flashcard.entity';
import {
  computePassageWordCount,
  GrammarHighlightColorTag,
  READING_CATEGORY_LABELS,
  ReadingCategory,
  ReadingGrammarHighlight,
  ReadingPassage,
  ReadingVocabularyNote,
} from '@/core/entities/reading.entity';
import {
  cleanSynonymsForCard,
  normalizePartOfSpeechTag,
} from '@/core/services/vocab-sanitization.service';
import {
  attachGrammarLinksToHighlights,
  getGrammarCatalogReferenceForLevel,
} from '@/shared/utils/grammar-matcher';

const COLOR_TAGS: GrammarHighlightColorTag[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'violet',
  'sky',
];

const GeneratedParagraphSchema = z.object({
  id: z.string().trim().min(1),
  text: z.string().trim().min(15),
  translation_vi: z.string().trim().min(10),
});

const GeneratedVocabularyNoteSchema = z.object({
  word: z.string().trim().min(1),
  lemma: z.string().trim().min(1),
  ipa: z.string().trim().min(2),
  part_of_speech: z.string().trim().min(1),
  meaning_vi: z.string().trim().min(1),
  context_meaning_vi: z.string().trim().min(1),
  example_en: z.string().trim().min(5),
  example_vi: z.string().trim().min(5),
  synonyms: z.array(z.string().trim()).default([]),
});

const GeneratedGrammarHighlightSchema = z.object({
  id: z.string().trim().min(1),
  paragraph_id: z.string().trim().min(1),
  phrase: z.string().trim().min(3),
  grammar_point: z.string().trim().min(2),
  grammar_code: z.string().trim().optional(),
  grammar_slug: z.string().trim().optional(),
  formula: z.string().trim().min(2),
  explanation_vi: z.string().trim().min(8),
  examples: z
    .array(
      z.object({
        en: z.string().trim().min(4),
        vi: z.string().trim().min(4),
      })
    )
    .min(1)
    .max(3),
  color_tag: z
    .enum(['indigo', 'emerald', 'amber', 'rose', 'violet', 'sky'])
    .optional(),
});

const GeneratedQuestionSchema = z.object({
  id: z.string().trim().min(1),
  prompt: z.string().trim().min(6),
  options: z
    .array(
      z.object({
        id: z.enum(['A', 'B', 'C', 'D']),
        text: z.string().trim().min(1),
      })
    )
    .length(4),
  correctOptionId: z.enum(['A', 'B', 'C', 'D']),
  explanation_vi: z.string().trim().min(8),
});

const GeneratedReadingPayloadSchema = z.object({
  title: z.string().trim().min(3),
  titleVi: z.string().trim().min(3),
  summaryVi: z.string().trim().min(10),
  paragraphs: z.array(GeneratedParagraphSchema).min(3).max(7),
  vocabularyNotes: z.array(GeneratedVocabularyNoteSchema).min(5),
  grammarHighlights: z.array(GeneratedGrammarHighlightSchema).min(2),
  comprehensionQuestions: z.array(GeneratedQuestionSchema).min(3).max(5),
});

const LEVEL_GUIDELINES: Record<
  CEFRLevel,
  { wordRange: string; paragraphCount: number; estMinutes: number; grammarFocus: string }
> = {
  A1: {
    wordRange: '105-155 English words total (strictly within 100-160 words)',
    paragraphCount: 3,
    estMinutes: 2,
    grammarFocus:
      'Present simple, basic past simple, simple prepositions of place/time, there is/are, basic modals (can)',
  },
  A2: {
    wordRange: '165-230 English words total (strictly within 160-240 words)',
    paragraphCount: 4,
    estMinutes: 3,
    grammarFocus:
      'Past continuous, present perfect intro, comparative/superlative, going to / will, first conditional',
  },
  B1: {
    wordRange: '245-330 English words total (strictly within 240-340 words)',
    paragraphCount: 4,
    estMinutes: 4,
    grammarFocus:
      'Present perfect vs past simple, defining relative clauses, second conditional, passive voice, although/despite',
  },
  B2: {
    wordRange: '345-440 English words total (strictly within 340-450 words)',
    paragraphCount: 4,
    estMinutes: 5,
    grammarFocus:
      'Non-defining relative clauses, third/mixed conditionals, passive reporting structures, participle phrases, modal deduction',
  },
  C1: {
    wordRange: '455-580 English words total (strictly within 450-600 words)',
    paragraphCount: 5,
    estMinutes: 6,
    grammarFocus:
      'Negative inversion (Not only..., Seldom...), cleft sentences, reduced relative clauses, nuanced academic hedging',
  },
  C2: {
    wordRange: '560-680 English words total (strictly within 550-700 words)',
    paragraphCount: 5,
    estMinutes: 8,
    grammarFocus:
      'Inverted conditionals (Were..., Had...), subjunctive mood, fronted adverbials, sophisticated nominalization & discourse markers',
  },
};

export function hasValidGeminiApiKey(): boolean {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!key) return false;
  if (key.includes('your_') || key.includes('placeholder')) return false;
  return key.startsWith('AIza') && key.length >= 25;
}

export function slugifyReadingTitle(text: string, suffix?: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!suffix) return base || `reading-${Date.now()}`;
  return `${base || 'reading'}-${suffix}`.slice(0, 80);
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export interface GenerateReadingPassageOptions {
  level: CEFRLevel;
  category: ReadingCategory;
  topicHint: string;
  targetWords?: string[];
  existingSlugs?: Set<string>;
  slugPrefix?: string;
}

export async function generateReadingPassageWithGemini(
  options: GenerateReadingPassageOptions
): Promise<ReadingPassage> {
  if (!hasValidGeminiApiKey()) {
    throw new Error(
      'GEMINI_API_KEY chưa được cấu hình hợp lệ (bắt đầu bằng AIza...).'
    );
  }

  const guide = LEVEL_GUIDELINES[options.level];
  const categoryLabel = READING_CATEGORY_LABELS[options.category];
  const grammarRefHint = getGrammarCatalogReferenceForLevel(options.level);
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const modelName = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

  const targetWordsSection =
    options.targetWords && options.targetWords.length > 0
      ? `MANDATORY TARGET WORDS TO WEAVE NATURALLY INTO THE PASSAGE (and include in vocabularyNotes): ${options.targetWords
          .slice(0, 10)
          .join(', ')}.`
      : '';

  const prompt = `You are a world-class English linguist and EdTech curriculum designer creating interactive graded reading passages for Vietnamese learners.

Create ONE original, engaging reading passage with these strict specifications:
- CEFR Level: ${options.level}
- Category: ${options.category} (${categoryLabel})
- Topic / Prompt: ${options.topicHint}
- Target length: ${guide.wordRange}, divided into ${guide.paragraphCount} paragraphs with IDs "p1", "p2", ...
- Grammar focus suitable for ${options.level}: ${guide.grammarFocus}
${targetWordsSection}

CRITICAL RULES FOR INTERACTIVE PARSING:
1. "paragraphs": Each item has { "id": "p1", "text": "...", "translation_vi": "Natural Vietnamese translation of this paragraph" }.
2. "vocabularyNotes": Include 8 to 14 key words actually appearing in the passage. Each item MUST have:
   - "word": exact surface word form as it appears in the passage
   - "lemma": base dictionary form lowercase
   - "ipa": accurate US IPA e.g. "/ˈstʌd.i/"
   - "part_of_speech": STRICTLY one of: ${PART_OF_SPEECH_VALUES.join(', ')}
   - "meaning_vi": concise dictionary meaning in Vietnamese matching that exact part of speech
   - "context_meaning_vi": meaning specifically in this passage's context (Vietnamese)
   - "example_en": short natural example sentence
   - "example_vi": Vietnamese translation of example_en
   - "synonyms": 1-3 clean English synonyms of the SAME part of speech (empty array if none)
3. "grammarHighlights": Include 4 to 6 high-value grammar highlights. EVERY "phrase" MUST BE AN EXACT VERBATIM SUBSTRING copied character-for-character from the "text" of its matching "paragraph_id" so an exact substring highlighter matches it cleanly!
   - Include "id" ("g1", "g2"...), "paragraph_id" ("p1", ...), "phrase", "grammar_point" (Vietnamese + concise English tag), "grammar_code", "grammar_slug" (choose the closest matching code/slug from our ${options.level} Grammar Curriculum: ${grammarRefHint}), "formula", "explanation_vi", "examples" (exact 2 { en, vi } pairs), and "color_tag" (one of indigo, emerald, amber, rose, violet, sky).
4. "comprehensionQuestions": 3 to 5 thoughtful multiple-choice questions testing main idea, detail, or inference. Options MUST have IDs "A", "B", "C", "D". "explanation_vi" explains why the answer is right and distractors are wrong in Vietnamese.

Return ONLY valid raw JSON with shape:
{
  "title": "Engaging English title",
  "titleVi": "Tiêu đề tiếng Việt tự nhiên",
  "summaryVi": "Tóm tắt 1-2 câu tiếng Việt hấp dẫn",
  "paragraphs": [...],
  "vocabularyNotes": [...],
  "grammarHighlights": [...],
  "comprehensionQuestions": [...]
}`;

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json',
    },
  });

  const result = await model.generateContent(prompt);
  const rawText = result.response.text();
  if (!rawText) {
    throw new Error('Gemini API returned empty text.');
  }

  const parsedJson = JSON.parse(stripJsonFences(rawText));
  const payload = GeneratedReadingPayloadSchema.parse(parsedJson);

  // Build lookup of paragraphs by ID for verbatim grammar phrase verification
  const paragraphMap = new Map(payload.paragraphs.map((p) => [p.id, p]));

  const sanitizedHighlights: ReadingGrammarHighlight[] = [];
  payload.grammarHighlights.forEach((gh, idx) => {
    const para = paragraphMap.get(gh.paragraph_id);
    if (!para) return;

    let matchedPhrase = gh.phrase;
    if (!para.text.includes(matchedPhrase)) {
      const lowerIdx = para.text
        .toLowerCase()
        .indexOf(matchedPhrase.toLowerCase());
      if (lowerIdx === -1) return;
      matchedPhrase = para.text.slice(lowerIdx, lowerIdx + matchedPhrase.length);
    }

    const paddedExamples =
      gh.examples.length >= 2
        ? gh.examples.slice(0, 2)
        : [
            gh.examples[0]!,
            {
              en: matchedPhrase,
              vi: gh.explanation_vi,
            },
          ];

    sanitizedHighlights.push({
      id: gh.id || `g${idx + 1}`,
      paragraph_id: para.id,
      phrase: matchedPhrase,
      grammar_point: gh.grammar_point,
      grammar_code: gh.grammar_code,
      grammar_slug: gh.grammar_slug,
      formula: gh.formula,
      explanation_vi: gh.explanation_vi,
      examples: paddedExamples,
      color_tag: gh.color_tag ?? COLOR_TAGS[idx % COLOR_TAGS.length]!,
    });
  });

  const linkedHighlights = attachGrammarLinksToHighlights(
    sanitizedHighlights,
    options.level
  );

  const seenVocab = new Set<string>();
  const sanitizedVocab: ReadingVocabularyNote[] = [];
  for (const note of payload.vocabularyNotes) {
    const key = note.word.toLowerCase();
    if (seenVocab.has(key)) continue;
    seenVocab.add(key);

    const pos = normalizePartOfSpeechTag(note.part_of_speech, note.word);
    const cleanSyn = cleanSynonymsForCard({
      frontText: note.lemma || note.word,
      partOfSpeech: pos,
      synonyms: note.synonyms,
    });

    sanitizedVocab.push({
      word: note.word,
      lemma: note.lemma.toLowerCase(),
      ipa: note.ipa,
      part_of_speech: pos,
      meaning_vi: note.meaning_vi,
      context_meaning_vi: note.context_meaning_vi,
      example_en: note.example_en,
      example_vi: note.example_vi,
      synonyms: cleanSyn,
    });
  }

  let candidateSlug = slugifyReadingTitle(
    `${options.level}-${payload.title}`,
    options.slugPrefix
  );
  if (options.existingSlugs?.has(candidateSlug)) {
    candidateSlug = `${candidateSlug.slice(0, 68)}-${Date.now().toString(36).slice(-4)}`;
  }

  const wordCount = computePassageWordCount(payload.paragraphs);
  const estimatedMinutes = Math.max(
    guide.estMinutes,
    Math.ceil(wordCount / 110)
  );

  return {
    id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug: candidateSlug,
    title: payload.title,
    titleVi: payload.titleVi,
    cefrLevel: options.level,
    category: options.category,
    summaryVi: payload.summaryVi,
    estimatedMinutes,
    wordCount,
    paragraphs: payload.paragraphs,
    vocabularyNotes: sanitizedVocab,
    grammarHighlights: linkedHighlights,
    comprehensionQuestions: payload.comprehensionQuestions.map((q, qIdx) => ({
      id: q.id || `q${qIdx + 1}`,
      prompt: q.prompt,
      options: q.options,
      correctOptionId: q.correctOptionId,
      explanation_vi: q.explanation_vi,
    })),
    isPublic: true,
    createdAt: new Date().toISOString(),
  };
}

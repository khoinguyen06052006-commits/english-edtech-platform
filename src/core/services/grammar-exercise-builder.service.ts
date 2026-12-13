import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  GRAMMAR_CATEGORIES,
  GrammarCategory,
  GrammarExample,
  GrammarExercise,
  GrammarTopic,
  resolveVocabLinksForGrammarTopic,
} from '@/core/entities/grammar.entity';

export interface RawGrammarExcelRow {
  code: string;
  cefrLevel: CEFRLevel;
  category: GrammarCategory;
  slug: string;
  titleEn: string;
  titleVi: string;
  formula: string;
  explanationVi: string;
  exampleEn: string;
  exampleVi: string;
  commonMistakes: string;
  position: number;
}

/**
 * Deterministic hash so shuffling distractors/chunks is reproducible across SSR/seeding runs.
 */
function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let state = deterministicHash(seed) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function normalizeGrammarCategory(raw: string): GrammarCategory {
  const trimmed = raw.trim();
  const exact = GRAMMAR_CATEGORIES.find((c) => c === trimmed);
  if (exact) return exact;
  const numPrefix = trimmed.match(/^([1-9])\./)?.[1];
  if (numPrefix) {
    const byNum = GRAMMAR_CATEGORIES.find((c) =>
      c.startsWith(`${numPrefix}.`)
    );
    if (byNum) return byNum;
  }
  return '7. Cấu trúc câu & Mệnh đề';
}

export function normalizeCefrLevel(raw: string): CEFRLevel {
  const upper = raw.trim().toUpperCase();
  if (
    upper === 'A1' ||
    upper === 'A2' ||
    upper === 'B1' ||
    upper === 'B2' ||
    upper === 'C1' ||
    upper === 'C2'
  ) {
    return upper;
  }
  return 'B1';
}

/**
 * Cleans an example line into a pure speakable English sentence (extracting "Đúng:" / target side if contrastive).
 */
function extractCleanEnglishSentence(raw: string): string {
  let text = raw.trim();
  if (text.includes('->')) {
    const parts = text.split('->').map((p) => p.trim());
    text = parts[parts.length - 1] ?? text;
  }
  if (/^(Sai|BrE|AmE|Informal|Formal):/i.test(text)) {
    text = text.replace(/^(Sai|Đúng|BrE|AmE|Informal|Formal):\s*/i, '').trim();
  }
  text = text.replace(/^Đúng:\s*/i, '').trim();
  // Strip inline parenthetical Vietnamese annotations for clean exercise stems
  text = text
    .replace(/\([^)]*[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ][^)]*\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();
  return text;
}

const GRAMMAR_PHRASE_CANDIDATES: Array<{
  pattern: RegExp;
  preferSlugPrefix?: RegExp;
}> = [
  { pattern: /\b(?:was|were)\s+going\s+to\s+[a-z]+\b/i },
  { pattern: /\b(?:am|is|are)\s+going\s+to\s+[a-z]+\b/i },
  { pattern: /\b(?:had\s+been|has\s+been|have\s+been)\s+[a-z]+ing\b/i },
  { pattern: /\b(?:will\s+have|'ll\s+have)\s+[a-z]+ed\b/i },
  { pattern: /\b(?:will\s+be|'ll\s+be)\s+[a-z]+ing\b/i },
  { pattern: /\b(?:must|can't|couldn't|might|may|should|needn't)\s+have\s+[a-z]+\b/i },
  { pattern: /\b(?:would|could)\s+have\s+[a-z]+\b/i },
  { pattern: /\b(?:No\s+sooner|Hardly|Scarcely)\s+had\s+[A-Za-z]+\s+[a-z]+\b/ },
  { pattern: /\bNot\s+only\s+(?:did|do|does|was|were|have|has|had|can|will)\s+[A-Za-z]+\s+[a-z]+\b/ },
  { pattern: /\bNever\s+have\s+I\s+[a-z]+\b/i },
  { pattern: /\bOnly\s+(?:when|after|by)\s+[^,]+(?:did|do|does|can|will)\b/i },
  { pattern: /\b(?:So\s+[a-z]+\s+(?:was|were|is|are)|Such\s+(?:was|were|is|are))\b/i },
  { pattern: /\bLittle\s+did\s+[A-Za-z]+\s+[a-z]+\b/i },
  { pattern: /\b(?:It\s+is\s+believed|is\s+thought|was\s+built|was\s+turned\s+down|were\s+given|was\s+given|got\s+promoted)\b/i },
  { pattern: /\b(?:had|have|are\s+getting)\s+(?:my|the)\s+[a-z]+\s+[a-z]+(?:ed|cut|painted)\b/i },
  { pattern: /\b(?:used\s+to|didn't\s+use\s+to|am\s+used\s+to|get\s+used\s+to)\s+[a-z]+(?:ing)?\b/i },
  { pattern: /\b(?:had\s+better|'d\s+better|would\s+rather|'d\s+rather)\b/i },
  { pattern: /\bIt's\s+high\s+time\b/i },
  { pattern: /\bBut\s+for\s+[a-z\s]+/i },
  { pattern: /\b(?:Were\s+it\s+not\s+for|Should\s+you\s+[a-z]+|Had\s+I\s+known)\b/i },
  { pattern: /\b(?:Neither|Either)\s+[A-Za-z]+\s+(?:nor|or)\s+[A-Za-z\s]+?\b(?:are|is|were|was)\b/i },
  { pattern: /\b(?:such\s+a|so\s+[a-z]+\s+that)\b/i },
  { pattern: /\bThe\s+more\b[^,]+,\s*the\s+[a-z]+\b/i },
  { pattern: /\b(?:Although|Despite|In\s+spite\s+of|Because\s+of|Due\s+to|so\s+that|in\s+case|unless|lest|albeit)\b/i },
  { pattern: /\b(?:nevertheless|nonetheless|moreover|furthermore|consequently|therefore|however|meanwhile)\b/i },
  { pattern: /\b(?:There\s+is|There\s+are)\b/ },
  { pattern: /\b(?:have\s+got|has\s+got)\b/i },
  { pattern: /\b(?:am|is|are|was|were)\s+[a-z]+ing\b/i },
  { pattern: /\b(?:have|has|had)\s+[a-z]+(?:ed|en)\b/i },
  { pattern: /\b(?:who|which|that|where|whose)\b/i },
  { pattern: /\b(?:in|on|at|between|opposite|across|through|into|during|while|since|for)\b/i },
];

export function detectHighlightPhrase(
  sentenceEn: string,
  topic: Pick<RawGrammarExcelRow, 'formula' | 'titleEn' | 'slug'>
): string {
  // 1. Try matching explicit quoted keywords from formula first
  const formulaQuoted = Array.from(
    topic.formula.matchAll(/['"`]([A-Za-z\s'-]{2,28})['"`]/g)
  ).map((m) => m[1]!.trim());

  for (const kw of formulaQuoted) {
    const idx = sentenceEn.toLowerCase().indexOf(kw.toLowerCase());
    if (idx !== -1) {
      return sentenceEn.slice(idx, idx + kw.length);
    }
  }

  // 2. Match rich grammar regex library against the example sentence
  for (const rule of GRAMMAR_PHRASE_CANDIDATES) {
    const m = sentenceEn.match(rule.pattern);
    if (m && m[0]) {
      return m[0];
    }
  }

  // 3. Match words appearing in titleEn inside parentheses e.g. "(am / is / are)" or "(who, which, that)"
  const parenMatches = Array.from(topic.titleEn.matchAll(/\(([^)]+)\)/g));
  for (const pm of parenMatches) {
    const parts = pm[1]!
      .split(/[,/|]/)
      .map((s) => s.trim())
      .filter((s) => /^[A-Za-z\s'-]{2,24}$/.test(s));
    for (const part of parts) {
      const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = sentenceEn.match(new RegExp(`\\b${escaped}\\b`, 'i'));
      if (m && m[0]) return m[0];
    }
  }

  // 4. Fallback: first two meaningful words
  const words = sentenceEn.split(/\s+/).slice(0, 3).join(' ');
  return words.replace(/[.,;!?]+$/, '');
}

export function buildExamplesFromExcelRow(
  row: RawGrammarExcelRow
): GrammarExample[] {
  const rawEn = row.exampleEn.trim();
  const rawVi = row.exampleVi.trim();

  // Split by pipe '|' if formatted as distinct contrasting examples (e.g., BrE | AmE or Informal | Formal)
  if (rawEn.includes('|')) {
    const enParts = rawEn.split('|').map((s) => s.trim()).filter(Boolean);
    const viParts = rawVi.split('|').map((s) => s.trim()).filter(Boolean);
    return enParts.map((en, idx) => ({
      en,
      vi: viParts[idx] ?? viParts[0] ?? rawVi,
      highlight_phrase: detectHighlightPhrase(extractCleanEnglishSentence(en), row),
    }));
  }

  // If example compares two options with "vs" at sentence level (excluding "Sai: ... -> Đúng: ...")
  if (rawEn.includes(' vs ') && !rawEn.includes('->')) {
    const enParts = rawEn.split(/\s+vs\s+/).map((s) => s.trim()).filter(Boolean);
    const viParts = rawVi.split(/\s+vs\s+/).map((s) => s.trim()).filter(Boolean);
    if (enParts.length === 2 && viParts.length === 2) {
      return enParts.map((en, idx) => ({
        en,
        vi: viParts[idx]!,
        highlight_phrase: detectHighlightPhrase(extractCleanEnglishSentence(en), row),
      }));
    }
  }

  return [
    {
      en: rawEn,
      vi: rawVi,
      highlight_phrase: detectHighlightPhrase(extractCleanEnglishSentence(rawEn), row),
    },
  ];
}

interface ClozeRule {
  slugMatch?: RegExp;
  regex: RegExp;
  distractors: (answer: string) => string[];
  explainSuffix: string;
}

const GRAMMAR_CLOZE_RULES: ClozeRule[] = [
  {
    slugMatch: /present-simple-to-be/,
    regex: /\b(is|are|am)\b/,
    distractors: (ans) =>
      ans.toLowerCase() === 'is'
        ? ['are', 'do', 'be']
        : ans.toLowerCase() === 'are'
        ? ['is', 'am', 'do']
        : ['is', 'are', 'does'],
    explainSuffix: 'Động từ to be phải hòa hợp đúng với chủ ngữ ngôi số ít hoặc số nhiều.',
  },
  {
    slugMatch: /to-have-got|have-got/,
    regex: /\b(have got|has got|has|have)\b/i,
    distractors: (ans) =>
      ans.toLowerCase().includes('has')
        ? ['have got', 'is having', 'had got']
        : ['has got', 'are having', 'having'],
    explainSuffix: 'Dùng have/has (+ got) đúng ngôi để diễn đạt sở hữu ở hiện tại.',
  },
  {
    slugMatch: /present-simple-verbs|present-simple-vs/,
    regex: /\b(studies|rises|drinks|drink|live|lives|works|work|plays|play)\b/i,
    distractors: (ans) => {
      if (ans === 'studies') return ['study', 'studying', 'is study'];
      if (ans === 'rises') return ['rise', 'rising', 'rose'];
      return [`${ans.replace(/s$/, '')}ing`, `to ${ans.replace(/s$/, '')}`, 'do ' + ans.replace(/s$/, '')];
    },
    explainSuffix: 'Hiện tại đơn với ngôi thứ 3 số ít cần thêm -s/-es/-ies.',
  },
  {
    slugMatch: /articles-/,
    regex: /\b(an|the|a)\b/i,
    distractors: (ans) => {
      const lower = ans.toLowerCase();
      return ['a', 'an', 'the', 'Ø (không dùng mạo từ)'].filter(
        (d) => d.toLowerCase() !== lower
      );
    },
    explainSuffix:
      'Chọn a/an theo âm đầu danh từ đếm được số ít lần đầu nhắc tới, và the khi đã xác định.',
  },
  {
    slugMatch: /past-simple-was-were/,
    regex: /\b(was|were)\b/i,
    distractors: (ans) =>
      ans.toLowerCase() === 'was'
        ? ['were', 'is', 'did']
        : ['was', 'are', 'did'],
    explainSuffix: 'Was đi với I/he/she/it; Were đi với you/we/they trong quá khứ đơn.',
  },
  {
    slugMatch: /used-to/,
    regex: /\b(am used to getting|used to live|didn't use to|used to)\b/i,
    distractors: (ans) =>
      ans.toLowerCase().includes('getting')
        ? ['used to get', 'am used to get', 'did use to getting']
        : ["didn't used to", 'using to', 'am use to'],
    explainSuffix: "Phân biệt used to + V-inf (thói quen cũ), didn't use to, và be used to + V-ing (quen với).",
  },
  {
    slugMatch: /passive|causative/,
    regex: /\b(was built|was turned down|were given|got promoted|had my hair cut|getting the house painted|is believed|is thought to have left|is now expected)\b/i,
    distractors: (ans) => [
      ans.replace(/\b(was|were|is)\b/i, 'did').replace(/ed\b|built|given|cut/, 'doing'),
      `to ${ans.split(' ').slice(-1)[0]}`,
      `${ans.split(' ')[0]}ing`,
    ],
    explainSuffix: 'Thể bị động/cầu khiến dùng đúng cấu trúc be + P2 hoặc have/get + O + P2.',
  },
  {
    slugMatch: /conditional|wish|inverted-conditionals/,
    regex: /\b(had studied|would have passed|would have acted|would be|would have missed|hadn't said|Had I known|Should you need|Were it not for|Unless|unless)\b/,
    distractors: () => ['would had', 'will have', 'did knew'],
    explainSuffix: 'Chú ý chia đúng thì giữa mệnh đề điều kiện và mệnh đề chính.',
  },
  {
    slugMatch: /inversion|cleft|fronting|ellipsis/,
    regex: /\b(Never have I|Not only did he|No sooner had she|Only when he left did I|Tired as he was|It was Maria who|What we need|All I ask for|So profound was|Little did they|do appreciate|than that of|please do so)\b/,
    distractors: () => ['Never I have', 'Not only he did', 'Tired although he was'],
    explainSuffix: 'Cấu trúc nhấn mạnh và đảo ngữ đòi hỏi đưa trợ động từ lên trước chủ ngữ ở vế chính.',
  },
  {
    regex: /\b(between|opposite|across|through|into|during|while|since|although|despite|nevertheless|furthermore|therefore|consequently|unless|although|lest|albeit|than|where|which|who)\b/i,
    distractors: (ans) => {
      const lower = ans.toLowerCase();
      if (lower === 'although') return ['Despite', 'Because of', 'However'];
      if (lower === 'despite') return ['Although', 'Even though', 'Because'];
      if (lower === 'during') return ['while', 'when', 'since'];
      if (lower === 'while') return ['during', 'for', 'because of'];
      if (lower === 'across') return ['through', 'into', 'between'];
      if (lower === 'through') return ['across', 'opposite', 'onto'];
      if (lower === 'between') return ['among', 'during', 'through'];
      if (lower === 'nevertheless') return ['although', 'despite', 'because of'];
      if (lower === 'lest') return ['albeit', 'unless not', 'in case not'];
      if (lower === 'albeit') return ['although he', 'despite of', 'lest'];
      if (lower === 'which') return ['that', 'who', 'what'];
      return ['during', 'despite', 'unless'];
    },
    explainSuffix: 'Lựa chọn đúng liên từ/giới từ/từ nối tương thích với cấu trúc danh từ hoặc mệnh đề phía sau.',
  },
  {
    regex: /\b(am|is|are|was|were|have|has|had|will|would|must|can't|couldn't|might|should|needn't|can)\b/i,
    distractors: (ans) => {
      const pool = ['is', 'are', 'was', 'were', 'has', 'have', 'had', 'will', 'would', 'must', 'can', "can't", 'did', 'do'];
      return pool.filter((w) => w !== ans.toLowerCase()).slice(0, 3);
    },
    explainSuffix: 'Chọn đúng trợ động từ / động từ khuyết thiếu phù hợp thì và sắc thái câu.',
  },
];

function extractWrongRightFromMistakeNote(
  commonMistakes: string,
  row: RawGrammarExcelRow
): { wrong: string; right: string } | null {
  // Match pattern: sai: 'A' -> đúng: 'B'
  const arrowMatch = commonMistakes.match(
    /sai:\s*['"]([^'"]+)['"]\s*->\s*(?:đúng|chuẩn|phải[^:'"]*):\s*['"]([^'"]+)['"]/i
  );
  if (arrowMatch && arrowMatch[1] && arrowMatch[2]) {
    return { wrong: arrowMatch[1].trim(), right: arrowMatch[2].trim() };
  }

  // Match pattern: sai: 'A' alone, pair with clean example
  const saiOnly = commonMistakes.match(/sai:\s*['"]([^'"]+)['"]/i);
  if (saiOnly && saiOnly[1]) {
    const clean = extractCleanEnglishSentence(row.exampleEn);
    return {
      wrong: saiOnly[1].trim(),
      right: clean,
    };
  }
  return null;
}

function buildSentenceChunks(sentence: string, seed: string): string[] | null {
  const clean = sentence.trim().replace(/\s+/g, ' ');
  const words = clean.split(' ');
  if (words.length < 4 || words.length > 26) return null;

  const targetChunks = words.length <= 7 ? 4 : words.length <= 13 ? 5 : 6;
  const chunkSize = Math.max(1, Math.floor(words.length / targetChunks));
  const chunks: string[] = [];

  for (let i = 0; i < words.length; i += chunkSize) {
    if (chunks.length === targetChunks - 1) {
      chunks.push(words.slice(i).join(' '));
      break;
    }
    chunks.push(words.slice(i, i + chunkSize).join(' '));
  }

  if (chunks.length < 3) return null;
  // Verify shuffled order isn't accidentally identical to exact answer
  let shuffled = deterministicShuffle(chunks, seed);
  if (shuffled.join(' ') === chunks.join(' ')) {
    shuffled = [...chunks.slice(1), chunks[0]!];
  }
  return shuffled;
}

/**
 * Splits a clean compound English example into candidate standalone practice sentences.
 */
function extractCandidateSentences(row: RawGrammarExcelRow): string[] {
  const out: string[] = [];
  const pieces = row.exampleEn
    .split('|')
    .flatMap((part) => {
      if (part.includes('->')) {
        const rhs = part.split('->').pop()?.trim() ?? '';
        return [rhs];
      }
      if (part.includes(' vs ')) {
        return part.split(/\s+vs\s+/).map((x) => x.trim());
      }
      return part.split(/(?<=[.!?])\s+(?=[A-Z])/);
    })
    .map(extractCleanEnglishSentence)
    .filter((s) => s.length >= 12 && /[a-zA-Z]/.test(s));

  for (const s of pieces) {
    if (!out.includes(s)) out.push(s);
  }

  return out;
}

function mutateSentenceWithPlausibleError(
  sentence: string,
  row: RawGrammarExcelRow
): string {
  const s = sentence;
  // Common rule-based realistic learner errors paired cleanly to sentence tokens
  const mutations: Array<[RegExp, string]> = [
    [/\bShe is\b/, 'She are'],
    [/\bHe is\b/, 'He are'],
    [/\bThey are\b/i, 'They is'],
    [/\bwe were\b/i, 'we was'],
    [/\bYesterday was\b/, 'Yesterday were'],
    [/\bstudies\b/, 'study'],
    [/\brises\b/, 'rise'],
    [/\bhas got\b/i, 'have got'],
    [/\bhave got\b/i, 'has got'],
    [/\bdidn't use to\b/i, "didn't used to"],
    [/\bam used to getting\b/i, 'am used to get'],
    [/\bam used to\b/i, 'am use to'],
    [/\bbetween the\b/i, 'among the'],
    [/\bacross the\b/i, 'through the'],
    [/\bthrough the\b/i, 'across the'],
    [/\bAlthough\b/, 'Despite'],
    [/\bDespite\b/, 'Although'],
    [/\bDuring\b/i, 'While'],
    [/\bin the morning\b/i, 'on the morning'],
    [/\bon Monday\b/i, 'in Monday'],
    [/\benjoy cooking\b/i, 'enjoy to cook'],
    [/\bwould like to order\b/i, 'would like order'],
    [/\binterested in\b/i, 'interested on'],
    [/\bdepends on\b/i, 'depends of'],
    [/\bproud of\b/i, 'proud for'],
    [/\bhad studied\b/, 'would have studied'],
    [/\bhad known\b/i, 'would know'],
    [/\bcan't be\b/i, "mustn't be"],
    [/\bmustn't\b/i, "don't must"],
    [/\bNever have I\b/, 'Never I have'],
    [/\bNot only did he\b/, 'Not only he did'],
    [/\bNo sooner had she\b/, 'No sooner she had'],
    [/\bLittle did they\b/, 'Little they did'],
    [/\bSo profound was the\b/, 'So profound the'],
    [/\bWere it not for\b/, 'Were it not'],
    [/\bHad I known\b/, "Hadn't I known"],
    [/\bwas built\b/, 'was build'],
    [/\bwere given\b/, 'was gave'],
    [/\bmany souvenirs\b/i, 'much souvenirs'],
    [/\bmuch milk\b/i, 'many milk'],
    [/\ba university\b/i, 'an university'],
    [/\bis bigger than\b/i, 'is more bigger than'],
    [/\bthe most comfortable\b/i, 'most comfortable'],
    [/\bwould rather stay\b/i, 'would rather to stay'],
    [/\bhad better take\b/i, "had better to take"],
    [/\bwill be\b/, 'is'],
    [/\bwould\b/, 'will'],
    [/\bhave\b/, 'has'],
    [/\bhas\b/, 'have'],
  ];

  for (const [regex, replacement] of mutations) {
    if (regex.test(s)) {
      return s.replace(regex, replacement);
    }
  }

  // Fallback realistic mistake: insert redundant preposition or wrong auxiliary on main verb
  if (/\b(is|are|was|were)\b/.test(s)) {
    return s.replace(/\b(is|are|was|were)\b/, (m) =>
      m === 'is' ? 'be' : m === 'are' ? 'is' : 'be'
    );
  }
  return `${row.titleEn.split(':')[0]?.trim() ?? 'Sentence'}: ${s.replace(/\b(to|for|of|in|on|at)\b/i, 'at')}`;
}

function makeFillBlankQuestion(
  id: string,
  sentence: string,
  row: RawGrammarExcelRow,
  indexOffset: number
): GrammarExercise | null {
  const applicableRules = GRAMMAR_CLOZE_RULES.filter(
    (r) => !r.slugMatch || r.slugMatch.test(row.slug)
  );

  for (const rule of applicableRules) {
    const match = sentence.match(rule.regex);
    if (!match || !match[0]) continue;

    const answer = match[0];
    const promptSentence = sentence.replace(answer, '_____');
    const rawDistractors = rule.distractors(answer);
    const uniqueOptions = new Set<string>([answer]);
    for (const d of rawDistractors) {
      if (d && d.toLowerCase() !== answer.toLowerCase()) {
        uniqueOptions.add(d);
      }
      if (uniqueOptions.size >= 4) break;
    }

    // Pad safely if needed
    for (const pad of ['been', 'being', 'having', 'doing']) {
      if (uniqueOptions.size >= 4) break;
      uniqueOptions.add(pad);
    }

    const options = deterministicShuffle(
      Array.from(uniqueOptions),
      `${row.slug}-fb-${id}-${indexOffset}`
    );

    return {
      id,
      type: 'fill_blank',
      prompt: `Chọn đáp án chính xác để hoàn thành câu (${row.titleVi}):\n"${promptSentence}"`,
      options,
      correct_answer: answer,
      explanation_vi: `Đáp án đúng là "${answer}". ${rule.explainSuffix} (${row.formula})`,
    };
  }

  // Generic token cloze fallback: blank first clean alphabetical token >= 2 chars
  const tokens = sentence.split(/\s+/);
  let candidateIdx = Math.max(
    1,
    Math.min(tokens.length - 1, Math.floor(tokens.length / 2))
  );
  const cleanedAtDefault = (tokens[candidateIdx] ?? '').replace(/[.,;!?]+$/, '');
  if (cleanedAtDefault.length < 2) {
    const foundIdx = tokens.findIndex(
      (t, i) => i >= 1 && /^[A-Za-z]{2,}/.test(t.replace(/[.,;!?]+$/, ''))
    );
    if (foundIdx !== -1) candidateIdx = foundIdx;
  }
  const rawToken = tokens[candidateIdx]?.replace(/[.,;!?]+$/, '') ?? '';
  if (!rawToken || rawToken.length < 1) return null;

  const cloned = [...tokens];
  cloned[candidateIdx] = tokens[candidateIdx]!.replace(rawToken, '_____');

  const distractors = [
    rawToken.endsWith('s') ? rawToken.slice(0, -1) : `${rawToken}s`,
    rawToken.endsWith('ed') ? rawToken.slice(0, -2) : `${rawToken}ing`,
    rawToken.toLowerCase() === 'the' ? 'an' : 'does',
  ];
  const opts = Array.from(new Set([rawToken, ...distractors])).slice(0, 4);
  while (opts.length < 4) opts.push(`option-${opts.length}`);

  return {
    id,
    type: 'fill_blank',
    prompt: `Điền thành phần đúng vào chỗ trống (${row.titleVi}):\n"${cloned.join(' ')}"`,
    options: deterministicShuffle(opts, `${row.slug}-fb-gen-${id}`),
    correct_answer: rawToken,
    explanation_vi: `Cấu trúc đúng theo "${row.formula}": điền "${rawToken}". ${row.explanationVi}`,
  };
}

function buildFourDistinctOptions(
  correct: string,
  initialDistractors: string[],
  fallbackPerturbations: string[]
): string[] {
  const result: string[] = [correct];
  const seenLower = new Set<string>([correct.trim().toLowerCase()]);

  for (const cand of [...initialDistractors, ...fallbackPerturbations]) {
    const clean = cand.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seenLower.has(lower)) continue;
    seenLower.add(lower);
    result.push(clean);
    if (result.length >= 4) break;
  }

  let padIndex = 1;
  while (result.length < 4) {
    const fallback = `${correct.replace(/[.!?]+$/, '')} (${padIndex === 1 ? 'sai trợ từ' : padIndex === 2 ? 'sai thì' : 'sai giới từ'})`;
    if (!seenLower.has(fallback.toLowerCase())) {
      seenLower.add(fallback.toLowerCase());
      result.push(fallback);
    }
    padIndex += 1;
  }

  return result;
}

function makeSentenceFallbackDistractors(sentence: string): string[] {
  const trimmed = sentence.replace(/[.!?]+$/, '').trim();
  const words = trimmed.split(/\s+/);
  const swapAux =
    words.length >= 2
      ? `${words[0]} don't ${words.slice(1).join(' ')}.`
      : `Not ${trimmed}.`;
  const wrongTense = `${trimmed} yesterday already.`;
  const wrongBe =
    words.length >= 2
      ? `${words[0]} being ${words.slice(1).join(' ')}.`
      : `${trimmed} being.`;
  const wrongPrep = trimmed.replace(/\b(to|in|on|at|for|with|by)\b/i, 'into');

  return [swapAux, wrongTense, wrongBe, wrongPrep];
}

/**
 * Builds deterministic examples + 5 interactive exercises (2 fill_blank, 2 error_correction, 1 sentence_order)
 * for any Excel grammar topic row without requiring an AI key.
 */
export function buildDeterministicGrammarContent(row: RawGrammarExcelRow): {
  examples: GrammarExample[];
  exercises: GrammarExercise[];
  relatedVocabSlugs: string[];
} {
  const examples = buildExamplesFromExcelRow(row);
  const sentences = extractCandidateSentences(row);
  const mainSentence =
    sentences[0] ?? extractCleanEnglishSentence(row.exampleEn);
  const secondarySentence = sentences[1] ?? mainSentence;

  const exercises: GrammarExercise[] = [];

  // 1. Fill-in-the-blank #1 (formula-targeted cloze on main sentence)
  const fb1 = makeFillBlankQuestion('ex-1', mainSentence, row, 1);
  if (fb1) exercises.push(fb1);

  // 2. Fill-in-the-blank #2 (secondary sentence or formula recognition drill)
  const fb2Candidate =
    secondarySentence !== mainSentence
      ? makeFillBlankQuestion('ex-2', secondarySentence, row, 2)
      : null;

  if (fb2Candidate && fb2Candidate.prompt !== fb1?.prompt) {
    exercises.push(fb2Candidate);
  } else {
    const cleanRight = mainSentence;
    const wrongSample = mutateSentenceWithPlausibleError(cleanRight, row);
    const anotherWrong = wrongSample.includes('?')
      ? wrongSample.replace('?', ' now?')
      : wrongSample.replace(/\.$/, '') + ' yesterday always.';
    const thirdWrong = cleanRight.replace(/\b(is|are|was|were|have|has|had|will|would)\b/i, 'do');

    const optList = buildFourDistinctOptions(
      cleanRight,
      [wrongSample, anotherWrong, thirdWrong],
      makeSentenceFallbackDistractors(cleanRight)
    );

    exercises.push({
      id: 'ex-2',
      type: 'fill_blank',
      prompt: `Câu nào dưới đây áp dụng ĐÚNG cấu trúc "${row.titleEn}"?`,
      options: deterministicShuffle(optList, `${row.slug}-ex2`),
      correct_answer: cleanRight,
      explanation_vi: `Cấu trúc chuẩn: ${row.formula}. Lưu ý bẫy sai: ${row.commonMistakes}`,
    });
  }

  // 3. Error Correction #1 (grounded directly in Excel's Lỗi sai thường gặp!)
  const mistakePair = extractWrongRightFromMistakeNote(row.commonMistakes, row);
  if (mistakePair) {
    const { wrong, right } = mistakePair;
    const altWrong1 = wrong.includes(' ')
      ? `${wrong} very`
      : `do ${wrong}`;
    const altWrong2 = `not ${wrong}`;
    const ecOptions = deterministicShuffle(
      buildFourDistinctOptions(
        right,
        [wrong, altWrong1, altWrong2],
        makeSentenceFallbackDistractors(right)
      ),
      `${row.slug}-ec1`
    );
    exercises.push({
      id: 'ex-3',
      type: 'error_correction',
      prompt: `Chọn cách viết ĐÚNG để sửa lỗi sai kinh điển sau:\n❌ Lỗi sai: "${wrong}"`,
      options: ecOptions,
      correct_answer: right,
      explanation_vi: `Đáp án chuẩn là "${right}". ${row.commonMistakes}`,
    });
  } else {
    const mutated = mutateSentenceWithPlausibleError(mainSentence, row);
    const opts = deterministicShuffle(
      buildFourDistinctOptions(
        mainSentence,
        [
          mutated,
          mutated.replace(/\b(the|a|an)\b/i, 'many'),
          `${mutated.replace(/\.$/, '')} did.`,
        ],
        makeSentenceFallbackDistractors(mainSentence)
      ),
      `${row.slug}-ec1-fallback`
    );
    exercises.push({
      id: 'ex-3',
      type: 'error_correction',
      prompt: `Tìm phương án sửa lỗi ĐÚNG cho câu mắc bẫy sau:\n❌ Câu sai: "${mutated}"`,
      options: opts,
      correct_answer: mainSentence,
      explanation_vi: `Câu chuẩn xác là: "${mainSentence}". Tránh lỗi: ${row.commonMistakes}`,
    });
  }

  // 4. Error Correction #2 (Spot & fix mistake around Vietnamese translation intent)
  const mutated2 = mutateSentenceWithPlausibleError(secondarySentence, row);
  const distractors2 = buildFourDistinctOptions(
    secondarySentence,
    [
      mutated2,
      secondarySentence.toLowerCase().includes('not ')
        ? secondarySentence.replace(/\bnot\b/i, 'no')
        : `${secondarySentence.replace(/\.$/, '')} did.`,
      secondarySentence.replace(/\b(is|are|was|were|has|have|had)\b/i, 'being'),
    ],
    makeSentenceFallbackDistractors(secondarySentence)
  );

  exercises.push({
    id: 'ex-4',
    type: 'error_correction',
    prompt: `Chọn câu diễn đạt đúng ngữ pháp ứng với nghĩa tiếng Việt:\n"${row.exampleVi}"`,
    options: deterministicShuffle(distractors2, `${row.slug}-ec2`),
    correct_answer: secondarySentence,
    explanation_vi: `"${secondarySentence}" áp dụng đúng quy tắc ${row.formula}. Lỗi cần tránh: ${row.commonMistakes}`,
  });

  // 5. Sentence Order #1 (Clause chunking of main grammatical example)
  const chunks =
    buildSentenceChunks(mainSentence, `${row.slug}-so`) ??
    mainSentence.split(/\s+/);
  exercises.push({
    id: 'ex-5',
    type: 'sentence_order',
    prompt: `Sắp xếp các cụm từ sau thành câu hoàn chỉnh đúng ngữ pháp:\nGợi ý nghĩa: "${row.exampleVi.split('|')[0]?.trim() ?? row.exampleVi}"`,
    options: chunks,
    correct_answer: mainSentence.trim().replace(/\s+/g, ' '),
    explanation_vi: `Trật tự chuẩn xác: "${mainSentence}". Công thức: ${row.formula}`,
  });

  const vocabLinks = resolveVocabLinksForGrammarTopic({
    slug: row.slug,
    category: row.category,
    relatedVocabSlugs: [],
  });

  return {
    examples,
    exercises,
    relatedVocabSlugs: vocabLinks.map((v) => v.slug),
  };
}

export function rawRowToGrammarTopic(
  row: RawGrammarExcelRow,
  overrideExercises?: GrammarExercise[],
  overrideExamples?: GrammarExample[]
): GrammarTopic {
  const deterministic = buildDeterministicGrammarContent(row);
  return {
    id: `local-${row.code.toLowerCase()}`,
    code: row.code,
    cefrLevel: row.cefrLevel,
    category: row.category,
    slug: row.slug,
    titleEn: row.titleEn,
    titleVi: row.titleVi,
    formula: row.formula,
    explanationVi: row.explanationVi,
    examples: overrideExamples ?? deterministic.examples,
    commonMistakes: row.commonMistakes,
    exercises:
      overrideExercises && overrideExercises.length > 0
        ? overrideExercises
        : deterministic.exercises,
    relatedVocabSlugs: deterministic.relatedVocabSlugs,
    position: row.position,
    isPublic: true,
    createdAt: '2026-12-13T00:00:00.000Z',
  };
}

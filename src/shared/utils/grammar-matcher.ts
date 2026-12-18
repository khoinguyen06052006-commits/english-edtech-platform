import { CEFRLevel } from '@/core/entities/flashcard.entity';
import { ReadingGrammarHighlight } from '@/core/entities/reading.entity';
import { ADVANCED_GRAMMAR_TOPICS } from '@/data/grammar-advanced';
import { CURATED_GRAMMAR_TOPICS } from '@/shared/data/grammar-curriculum-116';

const ALL_MATCHABLE_GRAMMAR_TOPICS = [
  ...CURATED_GRAMMAR_TOPICS,
  ...ADVANCED_GRAMMAR_TOPICS,
];

export interface MatchedGrammarTopicLink {
  code: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  cefrLevel: CEFRLevel;
}

const GRAMMAR_RULE_KEYWORDS: Array<{ pattern: RegExp; targetSlug: string }> = [
  { pattern: /present\s+simple.*to\s*be|hiện tại đơn.*to\s*be/i, targetSlug: 'present-simple-to-be' },
  { pattern: /present\s+simple|hiện tại đơn|every\s+morning/i, targetSlug: 'present-simple-verbs' },
  { pattern: /present\s+continuous|hiện tại tiếp diễn/i, targetSlug: 'present-continuous-basic' },
  { pattern: /past\s+continuous|quá khứ tiếp diễn/i, targetSlug: 'past-continuous-vs-past-simple' },
  { pattern: /past\s+simple.*be|was\s*\/\s*were/i, targetSlug: 'past-simple-was-were' },
  { pattern: /past\s+simple|quá khứ đơn|didn't\s+\+\s+v/i, targetSlug: 'past-simple-regular-irregular' },
  { pattern: /be\s+going\s+to|tương lai gần/i, targetSlug: 'future-be-going-to-a1' },
  { pattern: /present\s+perfect\s+continuous|hiện tại hoàn thành tiếp diễn/i, targetSlug: 'present-perfect-continuous-b1' },
  { pattern: /present\s+perfect|hiện tại hoàn thành/i, targetSlug: 'present-perfect-intro' },
  { pattern: /past\s+perfect\s+continuous|quá khứ hoàn thành tiếp diễn/i, targetSlug: 'past-perfect-continuous-b1' },
  { pattern: /past\s+perfect|quá khứ hoàn thành|had\s*\+\s*(p2|v3)/i, targetSlug: 'past-perfect-b1' },
  { pattern: /future\s+(continuous|perfect)|will\s+have|will\s+be\s*\+\s*v-ing/i, targetSlug: 'future-continuous-and-perfect-b1' },
  { pattern: /narrative\s+tense|kể chuyện/i, targetSlug: 'narrative-tenses-b1' },
  { pattern: /used\s+to/i, targetSlug: 'used-to-would-be-used-to' },
  { pattern: /stative\s+verb|động từ trạng thái/i, targetSlug: 'stative-vs-dynamic-verbs' },
  { pattern: /there\s+is|there\s+are/i, targetSlug: 'there-is-there-are' },
  { pattern: /imperative|let's|mệnh lệnh/i, targetSlug: 'imperatives-and-lets' },
  { pattern: /subjunctive|giả định/i, targetSlug: 'subjunctive-mood-formal-c1' },
  { pattern: /hedging|rào đón/i, targetSlug: 'epistemic-deontic-modal-hedging-c1' },
  { pattern: /past\s+modal|must\s+have|can't\s+have|should\s+have|needn't\s+have/i, targetSlug: 'past-modals-deduction-regret-b2' },
  { pattern: /deduction|suy đoán/i, targetSlug: 'modal-deduction-present-b1' },
  { pattern: /should|must|have\s+to|might|may|modal/i, targetSlug: 'modals-obligation-advice-possibility-a2' },
  { pattern: /had\s+better|would\s+rather/i, targetSlug: 'had-better-would-rather-b1' },
  { pattern: /inverted\s+conditional|were\s+it\s+not|had\s+i\s+known|should\s+you/i, targetSlug: 'inverted-conditionals-b2' },
  { pattern: /mixed\s+conditional|hỗn hợp/i, targetSlug: 'mixed-conditionals-b2' },
  { pattern: /third\s+conditional|loại\s*3|wish.*quá khứ/i, targetSlug: 'third-conditional-and-wish-present' },
  { pattern: /second\s+conditional|loại\s*2/i, targetSlug: 'second-conditional-intro-a2' },
  { pattern: /first\s+conditional|zero\s+conditional|loại\s*(0|1)/i, targetSlug: 'zero-first-conditional-a2' },
  { pattern: /unless|in\s+case|as\s+long\s+as/i, targetSlug: 'unless-and-conditional-linkers-b1' },
  { pattern: /reporting.*passive|is\s+believed|is\s+said|is\s+thought/i, targetSlug: 'passive-reporting-structures-b2' },
  { pattern: /causative|have.*done|get.*done|cầu khiến/i, targetSlug: 'causative-have-get-something-done' },
  { pattern: /passive|bị động/i, targetSlug: 'passive-voice-all-basic-tenses' },
  { pattern: /reported|tường thuật/i, targetSlug: 'reported-speech-questions-commands' },
  { pattern: /reduced\s+relative|rút gọn.*quan hệ/i, targetSlug: 'reduced-relative-clauses-b2' },
  { pattern: /non-defining|không xác định/i, targetSlug: 'defining-vs-non-defining-relatives' },
  { pattern: /relative\s+clause|mệnh đề quan hệ|who|which|where/i, targetSlug: 'defining-relative-clauses-a2' },
  { pattern: /participle\s+clause|phân từ/i, targetSlug: 'participle-clauses-adverbial-b2' },
  { pattern: /cleft|câu chẻ/i, targetSlug: 'cleft-sentences-b2' },
  { pattern: /not\s+only|no\s+sooner|hardly|seldom|rarely|never\s+have|only\s+when|only\s+structural/i, targetSlug: 'inversion-negative-adverbials-b2' },
  { pattern: /inversion|đảo ngữ/i, targetSlug: 'advanced-inversion-full-c1' },
  { pattern: /fronting|as\s*\/\s*though|tired\s+as/i, targetSlug: 'fronting-and-dislocation-c1' },
  { pattern: /nominalization|danh từ hóa/i, targetSlug: 'complex-noun-phrases-nominalization-c2' },
  { pattern: /comparative|superlative|so sánh hơn|so sánh nhất/i, targetSlug: 'comparatives-superlatives-a1' },
  { pattern: /so.*that|such.*that|the\s+more.*the/i, targetSlug: 'so-such-and-double-comparatives' },
  { pattern: /although|despite|in\s+spite\s+of|nhượng bộ|tương phản|so\s+that|mục đích/i, targetSlug: 'clauses-contrast-purpose-reason-b1' },
  { pattern: /nevertheless|nonetheless|however|moreover|furthermore|consequently|discourse/i, targetSlug: 'discourse-markers-b2' },
  { pattern: /neither.*nor|either.*or|both.*and/i, targetSlug: 'correlative-conjunctions-b1' },
  { pattern: /gerund.*infinitive|v-ing.*to-v|đổi nghĩa|remember|stop\s+to|stop\s+doing/i, targetSlug: 'gerund-vs-infinitive-meaning-shift' },
  { pattern: /to\s+show\s+purpose|mục đích.*to/i, targetSlug: 'infinitive-of-purpose' },
  { pattern: /v-ing|gerund|to-v|infinitive/i, targetSlug: 'verbs-to-infinitive-and-ing-a1' },
  { pattern: /parallelism|song hành/i, targetSlug: 'parallelism-and-modifiers-b2' },
  { pattern: /litotes|irony|understatement|nói giảm/i, targetSlug: 'irony-understatement-litotes-euphemism-c2' },
  { pattern: /semicolon|colon|em-dash|hyphen|gạch ngang|dấu câu/i, targetSlug: 'complex-punctuation-mechanics-c2' },
  { pattern: /preposition|giới từ|in\s*\/\s*on\s*\/\s*at/i, targetSlug: 'prepositions-time-place-in-on-at' },
  { pattern: /during|while|since|for/i, targetSlug: 'time-during-while-for-since' },
  { pattern: /article|mạo từ|\ba\s*\/\s*an\s*\/\s*the\b/i, targetSlug: 'articles-a-an-the-zero-a1' },
  { pattern: /too|enough|many|much|quantifier|lượng từ/i, targetSlug: 'countable-uncountable-quantifiers-a1' },
  { pattern: /frequency|tần suất|always|usually|often/i, targetSlug: 'basic-word-order-adverbs-frequency' },
  { pattern: /conjunction|liên từ|because|so|and|but/i, targetSlug: 'conjunctions-basic-a1' },
  { pattern: /dependent\s+preposition|cố định/i, targetSlug: 'dependent-prepositions-b1' },
  { pattern: /paronym|confusable|affect.*effect|imply.*infer|principle.*principal/i, targetSlug: 'adv-paronyms-affect-imply-principle' },
  { pattern: /may\s+well|might\s+well|could\s+arguably/i, targetSlug: 'adv-modal-hedging-may-might-well' },
  { pattern: /boosting|undeniably|markedly|compellingly/i, targetSlug: 'adv-academic-boosting-emphasis' },
  { pattern: /end-focus|end-weight/i, targetSlug: 'adv-end-focus-and-end-weight' },
  { pattern: /what-cleft|pseudo-cleft/i, targetSlug: 'adv-what-cleft-pseudo-cleft' },
  { pattern: /all-cleft|the\s+reason\s+why/i, targetSlug: 'adv-all-cleft-and-reason-clefts' },
  { pattern: /mandative\s+subjunctive|imperative\s+that|insist\s+that/i, targetSlug: 'adv-mandative-subjunctive-verbs' },
  { pattern: /extraposition|preparatory\s+it|find\s+it\s+\w+\s+to/i, targetSlug: 'adv-extraposition-preparatory-it' },
  { pattern: /delexical|have\s+a\s+look|make\s+vs\s+do|give\s+rise\s+to/i, targetSlug: 'adv-delexical-verbs-have-take' },
  { pattern: /ellipsis|substitution|do\s+so|tỉnh lược|thay thế/i, targetSlug: 'adv-substitution-one-do-so-so-not' },
];

function toLink(topic: (typeof CURATED_GRAMMAR_TOPICS)[number]): MatchedGrammarTopicLink {
  return {
    code: topic.code,
    slug: topic.slug,
    titleVi: topic.titleVi,
    titleEn: topic.titleEn,
    cefrLevel: topic.cefrLevel,
  };
}

/**
 * Matches any `ReadingGrammarHighlight` (from curated or AI-generated passages)
 * to its exact Grammar Mastery Studio topic `/grammar/[slug]`.
 * Priority: explicit `grammarSlug` / `grammarCode` -> keyword rules -> CEFR fallback.
 */
export function findMatchingGrammarTopicForHighlight(params: {
  grammarPoint: string;
  grammarCode?: string;
  grammarSlug?: string;
  formula?: string;
  phrase?: string;
  passageLevel?: CEFRLevel;
}): MatchedGrammarTopicLink {
  if (params.grammarSlug) {
    const exactSlug = ALL_MATCHABLE_GRAMMAR_TOPICS.find(
      (t) => t.slug === params.grammarSlug
    );
    if (exactSlug) return toLink(exactSlug);
  }

  if (params.grammarCode) {
    const normCode = params.grammarCode.trim().toUpperCase();
    const exactCode = ALL_MATCHABLE_GRAMMAR_TOPICS.find(
      (t) => t.code.toUpperCase() === normCode
    );
    if (exactCode) return toLink(exactCode);
  }

  const combined = `${params.grammarPoint} ${params.formula ?? ''} ${params.phrase ?? ''}`;

  for (const rule of GRAMMAR_RULE_KEYWORDS) {
    if (rule.pattern.test(combined)) {
      const matched = ALL_MATCHABLE_GRAMMAR_TOPICS.find(
        (t) => t.slug === rule.targetSlug
      );
      if (matched) return toLink(matched);
    }
  }

  const levelFallback =
    ALL_MATCHABLE_GRAMMAR_TOPICS.find(
      (t) => !params.passageLevel || t.cefrLevel === params.passageLevel
    ) ?? ALL_MATCHABLE_GRAMMAR_TOPICS[0]!;

  return toLink(levelFallback);
}

/**
 * Attaches verified `grammar_code` (GR-xx-yy) and `grammar_slug` matching `public.grammar_topics`
 * onto every highlight entry.
 */
export function attachGrammarLinksToHighlights(
  highlights: ReadingGrammarHighlight[],
  passageLevel?: CEFRLevel
): ReadingGrammarHighlight[] {
  return highlights.map((gh) => {
    const matched = findMatchingGrammarTopicForHighlight({
      grammarPoint: gh.grammar_point,
      grammarCode: gh.grammar_code,
      grammarSlug: gh.grammar_slug,
      formula: gh.formula,
      phrase: gh.phrase,
      passageLevel,
    });
    return {
      ...gh,
      grammar_code: matched.code,
      grammar_slug: matched.slug,
    };
  });
}

export function getGrammarCatalogReferenceForLevel(level: CEFRLevel): string {
  return CURATED_GRAMMAR_TOPICS.filter((t) => t.cefrLevel === level)
    .slice(0, 14)
    .map((t) => `${t.code} (${t.slug}): ${t.titleEn}`)
    .join('; ');
}

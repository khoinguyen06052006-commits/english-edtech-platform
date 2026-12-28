import {
  lintVietlishText,
  VietlishLintReport,
} from '@/domain/writing/vietlish-rules';

export type EssayTaskType = 'task1' | 'task2';

/**
 * 200+ core headwords from Coxhead's Academic Word List (AWL Sublists 1–6).
 * Matched with suffix-aware stem normalization so inflected academic forms
 * (e.g. "analyzing", "significant", "policies", "established") are recognized accurately.
 */
export const ACADEMIC_WORD_LIST: readonly string[] = [
  'achieve', 'acquire', 'adapt', 'adequate', 'adjust', 'administrate', 'advocate',
  'affect', 'allocate', 'alter', 'alternative', 'ambiguous', 'amend', 'analyse',
  'analyze', 'annual', 'anticipate', 'apparent', 'approach', 'appropriate',
  'approximate', 'area', 'aspect', 'assess', 'assign', 'assist', 'assume',
  'assure', 'attain', 'attitude', 'attribute', 'authority', 'automate',
  'available', 'aware', 'benefit', 'bias', 'brief', 'capable', 'capacity',
  'category', 'cease', 'challenge', 'channel', 'circumstance', 'cite', 'civil',
  'clarify', 'coherent', 'coincide', 'collapse', 'commence', 'commission',
  'commit', 'commodity', 'communicate', 'community', 'compatible', 'compensate',
  'compile', 'complement', 'complex', 'component', 'comprehensive', 'comprise',
  'concentrate', 'concept', 'conclude', 'concurrent', 'conduct', 'confer',
  'confine', 'confirm', 'conflict', 'conform', 'consent', 'consequent',
  'considerable', 'consist', 'consistent', 'constant', 'constitute', 'constrain',
  'construct', 'consult', 'consume', 'contemporary', 'context', 'contract',
  'contradict', 'contrary', 'contrast', 'contribute', 'controversy', 'convene',
  'conventional', 'convert', 'convince', 'cooperate', 'coordinate', 'core',
  'corporate', 'correspond', 'criteria', 'criterion', 'crucial', 'culture',
  'currency', 'cycle', 'data', 'debate', 'decade', 'decline', 'deduce', 'define',
  'definite', 'demonstrate', 'denote', 'deny', 'depress', 'derive', 'design',
  'despite', 'detect', 'deviate', 'device', 'devote', 'differentiate',
  'dimension', 'diminish', 'discrete', 'discriminate', 'displace', 'display',
  'dispose', 'distinct', 'distort', 'distribute', 'diverse', 'document',
  'domain', 'domestic', 'dominate', 'draft', 'drama', 'duration', 'dynamic',
  'economy', 'economic', 'edit', 'element', 'eliminate', 'emerge', 'emphasis',
  'emphasize', 'empirical', 'enable', 'encounter', 'energy', 'enforce', 'enhance',
  'enormous', 'ensure', 'entity', 'environment', 'equate', 'equip', 'equivalent',
  'erode', 'error', 'establish', 'estate', 'estimate', 'ethic', 'ethical',
  'ethnic', 'evaluate', 'eventual', 'evident', 'evidence', 'evolve', 'exceed',
  'exclude', 'exhibit', 'expand', 'expert', 'explicit', 'exploit', 'export',
  'expose', 'external', 'extract', 'facilitate', 'factor', 'feature', 'federal',
  'finance', 'financial', 'finite', 'flexible', 'fluctuate', 'focus', 'formula',
  'forthcoming', 'foundation', 'framework', 'function', 'fundamental', 'fund',
  'generate', 'generation', 'global', 'goal', 'grant', 'guarantee', 'guideline',
  'hence', 'hierarchy', 'highlight', 'hypothesis', 'identical', 'identify',
  'ideology', 'ignorant', 'illustrate', 'image', 'immigrate', 'impact',
  'implement', 'implicate', 'implicit', 'imply', 'impose', 'incentive',
  'incidence', 'incline', 'income', 'incorporate', 'index', 'indicate',
  'individual', 'induce', 'inevitable', 'infer', 'infrastructure', 'inherent',
  'inhibit', 'initial', 'initiate', 'injure', 'innovate', 'input', 'insert',
  'insight', 'inspect', 'instance', 'institute', 'instruct', 'integral',
  'integrate', 'integrity', 'intelligence', 'intense', 'interact', 'intermediate',
  'internal', 'interpret', 'interval', 'intervene', 'intrinsic', 'invest',
  'investigate', 'invoke', 'involve', 'isolate', 'issue', 'justify', 'label',
  'labor', 'labour', 'layer', 'lecture', 'legal', 'legislate', 'levy', 'liberal',
  'licence', 'license', 'likewise', 'link', 'locate', 'logic', 'maintain',
  'major', 'manipulate', 'manual', 'margin', 'mature', 'maximize', 'mechanism',
  'media', 'mediate', 'medical', 'medium', 'mental', 'method', 'migrate',
  'military', 'minimal', 'minimize', 'minimum', 'ministry', 'minor', 'mode',
  'modify', 'monitor', 'motive', 'mutual', 'negate', 'network', 'neutral',
  'nevertheless', 'nonetheless', 'norm', 'normal', 'notion', 'notwithstanding',
  'nuclear', 'objective', 'obtain', 'obvious', 'occupy', 'occur', 'offset',
  'ongoing', 'option', 'orient', 'outcome', 'output', 'overall', 'overlap',
  'overseas', 'panel', 'paradigm', 'paragraph', 'parallel', 'parameter',
  'participate', 'partner', 'passive', 'perceive', 'percent', 'percentage',
  'period', 'persist', 'perspective', 'phase', 'phenomenon', 'philosophy',
  'physical', 'policy', 'portion', 'pose', 'positive', 'potential', 'practitioner',
  'precede', 'precise', 'predict', 'predominant', 'preliminary', 'presume',
  'previous', 'primary', 'prime', 'principal', 'principle', 'prior', 'priority',
  'proceed', 'process', 'professional', 'prohibit', 'project', 'promote',
  'proportion', 'prospect', 'protocol', 'psychology', 'publication', 'publish',
  'purchase', 'pursue', 'qualitative', 'quantitative', 'quote', 'radical',
  'random', 'range', 'ratio', 'rational', 'react', 'recover', 'refine', 'regime',
  'region', 'register', 'regulate', 'reinforce', 'reject', 'relax', 'release',
  'relevant', 'reluctance', 'rely', 'remove', 'require', 'research', 'reside',
  'resolve', 'resource', 'respond', 'restore', 'restrain', 'restrict', 'retain',
  'reveal', 'revenue', 'reverse', 'revise', 'revolution', 'rigid', 'role',
  'route', 'scenario', 'schedule', 'scheme', 'scope', 'section', 'sector',
  'secure', 'seek', 'select', 'sequence', 'series', 'shift', 'significant',
  'similar', 'simulate', 'site', 'so-called', 'sole', 'somewhat', 'source',
  'specific', 'specify', 'sphere', 'stable', 'statistic', 'status',
  'straightforward', 'strategy', 'stress', 'structure', 'style', 'submit',
  'subordinate', 'subsequent', 'subsidy', 'substitute', 'successor', 'sufficient',
  'sum', 'summary', 'supplement', 'survey', 'survive', 'suspend', 'sustain',
  'sustainable', 'symbol', 'target', 'task', 'technical', 'technique',
  'technology', 'temporary', 'tense', 'terminate', 'text', 'theme', 'theory',
  'thereby', 'thesis', 'topic', 'trace', 'tradition', 'transfer', 'transform',
  'transit', 'transmit', 'transport', 'trend', 'trigger', 'ultimate', 'undergo',
  'underlie', 'undertake', 'uniform', 'unify', 'unique', 'utilize', 'valid',
  'vary', 'vehicle', 'version', 'via', 'violate', 'virtual', 'visible', 'vision',
  'visual', 'volume', 'voluntary', 'welfare', 'whereas', 'whereby', 'widespread',
];

const HEDGING_PHRASES: readonly string[] = [
  'it is likely that',
  'to some extent',
  'to a certain extent',
  'in many cases',
  'tends to',
  'tend to',
  'appears to',
  'appear to',
  'seems to',
  'seem to',
  'may well',
  'might well',
  'could potentially',
  'suggests that',
  'suggest that',
  'suggests',
  'arguably',
  'presumably',
  'apparently',
  'generally',
  'relatively',
  'largely',
  'primarily',
  'potentially',
  'roughly',
  'approximately',
  'likely',
  'unlikely',
];

const BOOSTING_PHRASES: readonly string[] = [
  'clearly proves',
  'clearly shows',
  'beyond doubt',
  'without a doubt',
  'without doubt',
  'in fact',
  'undoubtedly',
  'unquestionably',
  'undeniably',
  'certainly',
  'definitely',
  'absolutely',
  'obviously',
  'conclusively',
  'indeed',
  'always',
  'never',
  'proves that',
  'totally',
  'completely',
];

const OVER_HEDGING_CLUSTER_RE =
  /\b(?:could|might|may)\s+(?:perhaps|possibly|arguably|probably)\s+(?:possibly|perhaps|seem|appear|suggest|indicate)\b|\b(?:perhaps|possibly)\s+(?:maybe|possibly|arguably)\b|\b(?:it\s+could\s+perhaps\s+possibly)\b/gi;

const FORMULAIC_OPENERS: readonly string[] = [
  'moreover',
  'furthermore',
  'in addition',
  'additionally',
  'besides',
  'however',
  'nevertheless',
  'nonetheless',
  'therefore',
  'consequently',
  'hence',
  'thus',
  'firstly',
  'secondly',
  'thirdly',
  'finally',
  'lastly',
  'on the other hand',
];

const STOPWORDS = new Set<string>([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'than', 'that', 'this',
  'these', 'those', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should',
  'can', 'could', 'may', 'might', 'must', 'of', 'in', 'to', 'for', 'with', 'on',
  'at', 'from', 'by', 'about', 'as', 'into', 'like', 'through', 'after', 'over',
  'between', 'out', 'against', 'during', 'without', 'before', 'under', 'around',
  'among', 'it', 'its', 'they', 'them', 'their', 'we', 'us', 'our', 'you',
  'your', 'he', 'him', 'his', 'she', 'her', 'i', 'me', 'my', 'not', 'no', 'so',
  'up', 'down', 'also', 'very', 'more', 'most', 'less', 'least', 'many', 'much',
  'some', 'any', 'each', 'every', 'all', 'both', 'few', 'other', 'such', 'only',
  'own', 'same', 'too', 'just', 'now', 'here', 'there', 'when', 'where', 'why',
  'how', 'which', 'who', 'whom', 'whose', 'what', 'while', 'because', 'although',
  'though', 'since', 'until', 'unless', 'whether', 'however', 'therefore',
  'moreover', 'furthermore', 'well', 'even', 'still', 'yet', 'per', 'one', 'two',
  'three', 'four', 'five',
]);

const REPETITION_SYNONYM_HINTS: Record<string, string[]> = {
  people: ['individuals', 'citizens', 'residents', 'the public'],
  important: ['crucial', 'vital', 'essential', 'pivotal'],
  good: ['beneficial', 'effective', 'constructive', 'favorable'],
  bad: ['detrimental', 'adverse', 'harmful', 'counterproductive'],
  big: ['substantial', 'considerable', 'significant', 'major'],
  small: ['modest', 'marginal', 'minor', 'negligible'],
  increase: ['rise', 'surge', 'climb', 'grow'],
  decrease: ['decline', 'drop', 'fall', 'dip'],
  problem: ['issue', 'challenge', 'drawback', 'concern'],
  solution: ['measure', 'remedy', 'intervention', 'approach'],
  government: ['authorities', 'policymakers', 'the state', 'officials'],
  society: ['the community', 'modern life', 'the public'],
  technology: ['digital tools', 'innovation', 'automation'],
  children: ['youngsters', 'adolescents', 'minors', 'young learners'],
  students: ['learners', 'undergraduates', 'pupils'],
  work: ['employment', 'occupation', 'productivity', 'career'],
  money: ['funding', 'financial resources', 'expenditure', 'revenue'],
  think: ['argue', 'contend', 'maintain', 'believe'],
  make: ['generate', 'create', 'foster', 'produce'],
  use: ['utilize', 'employ', 'adopt', 'leverage'],
  help: ['assist', 'facilitate', 'enable', 'support'],
  show: ['demonstrate', 'illustrate', 'reveal', 'indicate'],
  change: ['shift', 'transform', 'alter', 'evolve'],
};

function buildAwlStemSet(): { exact: Set<string>; stems: Set<string> } {
  const exact = new Set<string>();
  const stems = new Set<string>();
  for (const raw of ACADEMIC_WORD_LIST) {
    const w = raw.toLowerCase();
    exact.add(w);
    // Create conservative stem (>= 5 chars) for suffix matching
    const base = w.replace(/(?:e|y|tion|sion|ment|al|ic|ive|ous|ize|ise|ate)$/, '');
    if (base.length >= 5) {
      stems.add(base);
    }
  }
  return { exact, stems };
}

const AWL_INDEX = buildAwlStemSet();

export function isAcademicWord(rawToken: string): boolean {
  const w = rawToken.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (w.length < 4 || STOPWORDS.has(w)) return false;
  if (AWL_INDEX.exact.has(w)) return true;

  // Strip common English inflectional & derivational endings
  const stripped = w
    .replace(/(?:ies)$/, 'y')
    .replace(/(?:ing|ied|ed|es|s|ly|er|est|al|ally|tion|sion|ment|ness|ity|ive|ize|ise|ized|ised)$/, '');
  if (stripped.length >= 4 && AWL_INDEX.exact.has(stripped)) return true;
  if (stripped.length >= 4 && AWL_INDEX.exact.has(`${stripped}e`)) return true;
  if (stripped.length >= 5 && AWL_INDEX.stems.has(stripped)) return true;

  return false;
}

export interface RepeatedWordWarning {
  word: string;
  count: number;
  suggestions: string[];
}

export interface AwlMatchItem {
  word: string;
  start: number;
  end: number;
}

export interface StanceMarkerMatch {
  phrase: string;
  kind: 'hedging' | 'boosting';
  count: number;
}

export interface ConnectorSpamCluster {
  startSentenceIndex: number;
  endSentenceIndex: number;
  openers: string[];
  suggestionVi: string;
}

export interface AcademicEssayAnalysis {
  taskType: EssayTaskType;
  targetMinWords: number;
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  paragraphCount: number;
  /** Type-Token Ratio (0..100%) */
  ttrPercent: number;
  /** Moving-Average TTR over 50-word windows (0..100%) */
  mattrPercent: number;
  repeatedWords: RepeatedWordWarning[];
  awlMatches: AwlMatchItem[];
  awlUniqueWords: string[];
  awlPercent: number;
  hedgingCount: number;
  boostingCount: number;
  hedgingMatches: StanceMarkerMatch[];
  boostingMatches: StanceMarkerMatch[];
  overHedgingMatches: string[];
  stanceStatus: 'balanced' | 'too-strong' | 'over-hedged' | 'neutral';
  stanceWarnings: string[];
  connectorSpamClusters: ConnectorSpamCluster[];
  vietlishReport: VietlishLintReport;
}

export interface EssayChecklistState {
  taskResponse: boolean;
  coherence: boolean;
  lexicalResource: boolean;
  grammarRange: boolean;
}

export interface EssayBandReadiness {
  bandLabel: string;
  scorePercent: number;
  tier: 'ready' | 'developing' | 'needs-work';
  summaryVi: string;
  tipsVi: string[];
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countPhraseOccurrences(
  lowerText: string,
  phrases: readonly string[],
  kind: 'hedging' | 'boosting'
): { total: number; matches: StanceMarkerMatch[] } {
  const matches: StanceMarkerMatch[] = [];
  let total = 0;

  for (const phrase of phrases) {
    const re = new RegExp(`\\b${escapeRegex(phrase)}\\b`, 'gi');
    const found = lowerText.match(re);
    if (found && found.length > 0) {
      total += found.length;
      matches.push({ phrase, kind, count: found.length });
    }
  }

  return { total, matches };
}

function computeMattr(words: string[], windowSize = 50): number {
  if (words.length === 0) return 0;
  if (words.length <= windowSize) {
    return (new Set(words).size / words.length) * 100;
  }

  let sumRatios = 0;
  let windows = 0;
  for (let i = 0; i <= words.length - windowSize; i += 1) {
    const slice = words.slice(i, i + windowSize);
    sumRatios += new Set(slice).size / windowSize;
    windows += 1;
  }

  return windows > 0 ? (sumRatios / windows) * 100 : 0;
}

function detectConnectorSpam(sentences: string[]): ConnectorSpamCluster[] {
  const clusters: ConnectorSpamCluster[] = [];
  const openersBySentence: Array<string | null> = sentences.map((s) => {
    const trimmed = s.trim().toLowerCase();
    for (const opener of FORMULAIC_OPENERS) {
      const re = new RegExp(`^${escapeRegex(opener)}(?:\\b|,)`, 'i');
      if (re.test(trimmed)) {
        return opener;
      }
    }
    return null;
  });

  let runStart = -1;
  let runOpeners: string[] = [];

  for (let i = 0; i <= openersBySentence.length; i += 1) {
    const op = i < openersBySentence.length ? openersBySentence[i] : null;
    if (op) {
      if (runStart === -1) runStart = i;
      runOpeners.push(op);
    } else {
      if (runOpeners.length >= 3) {
        clusters.push({
          startSentenceIndex: runStart,
          endSentenceIndex: i - 1,
          openers: [...runOpeners],
          suggestionVi:
            'Bạn đang mở đầu 3+ câu liên tiếp bằng từ nối công thức (Moreover / Furthermore / However...). Hãy đổi sang nối mạch bằng đại từ & danh từ tóm tắt như "This trend...", "Such policies...", "This shift...".',
        });
      }
      runStart = -1;
      runOpeners = [];
    }
  }

  return clusters;
}

/**
 * Pure local academic essay analyzer (zero external API calls).
 */
export function analyzeAcademicEssay(
  text: string,
  taskType: EssayTaskType = 'task2'
): AcademicEssayAnalysis {
  const targetMinWords = taskType === 'task1' ? 150 : 250;
  const trimmed = text.trim();
  const vietlishReport = lintVietlishText(text);

  if (!trimmed) {
    return {
      taskType,
      targetMinWords,
      wordCount: 0,
      sentenceCount: 0,
      avgWordsPerSentence: 0,
      paragraphCount: 0,
      ttrPercent: 0,
      mattrPercent: 0,
      repeatedWords: [],
      awlMatches: [],
      awlUniqueWords: [],
      awlPercent: 0,
      hedgingCount: 0,
      boostingCount: 0,
      hedgingMatches: [],
      boostingMatches: [],
      overHedgingMatches: [],
      stanceStatus: 'neutral',
      stanceWarnings: [],
      connectorSpamClusters: [],
      vietlishReport,
    };
  }

  // Tokenize words with character offsets for AWL highlighting
  const tokenRegex = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
  const wordsLower: string[] = [];
  const awlMatches: AwlMatchItem[] = [];
  const awlUniqueSet = new Set<string>();
  const contentCounts = new Map<string, number>();

  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(text)) !== null) {
    const raw = m[0];
    const lower = raw.toLowerCase();
    wordsLower.push(lower);

    if (lower.length >= 4 && !STOPWORDS.has(lower)) {
      contentCounts.set(lower, (contentCounts.get(lower) ?? 0) + 1);
    }

    if (isAcademicWord(raw)) {
      awlMatches.push({
        word: raw,
        start: m.index,
        end: m.index + raw.length,
      });
      awlUniqueSet.add(lower);
    }
  }

  const wordCount = wordsLower.length;
  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const paragraphCount = paragraphs.length;

  const sentences = trimmed
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => /[A-Za-z]/.test(s));
  const sentenceCount = Math.max(sentences.length, wordCount > 0 ? 1 : 0);
  const avgWordsPerSentence =
    sentenceCount > 0 ? Number((wordCount / sentenceCount).toFixed(1)) : 0;

  // Lexical diversity
  const ttrPercent =
    wordCount > 0
      ? Number(((new Set(wordsLower).size / wordCount) * 100).toFixed(1))
      : 0;
  const mattrPercent = Number(computeMattr(wordsLower, 50).toFixed(1));

  // Content words repeated > 4 times
  const repeatedWords: RepeatedWordWarning[] = [];
  contentCounts.forEach((count, word) => {
    if (count > 4) {
      repeatedWords.push({
        word,
        count,
        suggestions: REPETITION_SYNONYM_HINTS[word] ?? [
          'dùng đại từ quy chiếu (this/such)',
          'paraphrase bằng cụm danh từ khác',
        ],
      });
    }
  });
  repeatedWords.sort((a, b) => b.count - a.count);

  const awlUniqueWords = Array.from(awlUniqueSet).sort();
  const awlPercent =
    wordCount > 0
      ? Number(((awlMatches.length / wordCount) * 100).toFixed(1))
      : 0;

  // Stance balance (Hedging vs Boosting)
  const lowerText = text.toLowerCase();
  const hedgingRes = countPhraseOccurrences(lowerText, HEDGING_PHRASES, 'hedging');
  const boostingRes = countPhraseOccurrences(lowerText, BOOSTING_PHRASES, 'boosting');
  const overHedgingMatches = Array.from(text.matchAll(OVER_HEDGING_CLUSTER_RE)).map(
    (item) => item[0]
  );

  const stanceWarnings: string[] = [];
  let stanceStatus: AcademicEssayAnalysis['stanceStatus'] = 'neutral';

  if (overHedgingMatches.length > 0) {
    stanceStatus = 'over-hedged';
    stanceWarnings.push(
      `Rào đón quá rườm rà ("${overHedgingMatches[0]}") — chỉ cần 1 từ rào đón gọn như "may suggest" hoặc "tends to indicate".`
    );
  }

  const hasExtremeClaim = boostingRes.matches.some((b) =>
    ['clearly proves', 'proves that', 'always', 'never', 'undoubtedly'].includes(
      b.phrase
    )
  );
  if (
    hasExtremeClaim ||
    (boostingRes.total >= 3 && boostingRes.total > hedgingRes.total * 1.5)
  ) {
    stanceStatus = 'too-strong';
    stanceWarnings.push(
      'Bài viết khẳng định khá cực đoan (dùng "clearly proves / undoubtedly / always..."). Trong văn học thuật, nên tiết chế bằng "suggests that", "tends to", "to some extent".'
    );
  } else if (
    hedgingRes.total >= 5 &&
    boostingRes.total === 0 &&
    overHedgingMatches.length === 0
  ) {
    stanceStatus = 'over-hedged';
    stanceWarnings.push(
      'Tần suất rào đón cao làm luận điểm thiếu dứt khoát — hãy giữ lập trường rõ hơn ở câu chủ đề (Topic Sentence).'
    );
  } else if (
    overHedgingMatches.length === 0 &&
    (hedgingRes.total >= 1 || (boostingRes.total >= 1 && boostingRes.total <= 2))
  ) {
    stanceStatus = 'balanced';
  }

  const connectorSpamClusters = detectConnectorSpam(sentences);

  return {
    taskType,
    targetMinWords,
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    paragraphCount,
    ttrPercent,
    mattrPercent,
    repeatedWords,
    awlMatches,
    awlUniqueWords,
    awlPercent,
    hedgingCount: hedgingRes.total,
    boostingCount: boostingRes.total,
    hedgingMatches: hedgingRes.matches,
    boostingMatches: boostingRes.matches,
    overHedgingMatches,
    stanceStatus,
    stanceWarnings,
    connectorSpamClusters,
    vietlishReport,
  };
}

/**
 * Estimates transparent local Band Readiness from objective linguistic metrics + 4-criteria checklist.
 */
export function estimateEssayBandReadiness(
  analysis: AcademicEssayAnalysis,
  checklist: EssayChecklistState
): EssayBandReadiness {
  const tipsVi: string[] = [];
  let score = 0;

  // 1. Word count & paragraph structure (30 pts)
  const wordRatio = Math.min(1, analysis.wordCount / analysis.targetMinWords);
  score += Math.round(wordRatio * 22);
  if (analysis.wordCount < analysis.targetMinWords) {
    tipsVi.push(
      `Cần thêm khoảng ${analysis.targetMinWords - analysis.wordCount} từ để đạt chuẩn tối thiểu ${analysis.targetMinWords} từ.`
    );
  }
  if (analysis.paragraphCount >= 4) {
    score += 8;
  } else if (analysis.paragraphCount >= 3) {
    score += 5;
  } else if (analysis.wordCount > 40) {
    tipsVi.push('Nên chia rõ 4 đoạn (Mở bài · Tổng quan/Thân 1 · Thân 2 · Kết bài).');
  }

  // 2. Lexical resource: MATTR & AWL (25 pts)
  if (analysis.mattrPercent >= 74) score += 13;
  else if (analysis.mattrPercent >= 64) score += 9;
  else if (analysis.wordCount >= 60) {
    score += 4;
    tipsVi.push('Đa dạng hóa từ vựng (MATTR dưới 64%) bằng cách thay thế các từ bị lặp.');
  }

  if (analysis.awlUniqueWords.length >= 10) score += 12;
  else if (analysis.awlUniqueWords.length >= 5) score += 8;
  else if (analysis.awlUniqueWords.length >= 2) score += 4;
  else if (analysis.wordCount >= 60) {
    tipsVi.push('Bổ sung thêm 4–6 từ thuộc danh sách học thuật AWL để nâng điểm Lexical Resource.');
  }

  // 3. Coherence & Stance & Accuracy (25 pts)
  let qualityPts = 25;
  if (analysis.connectorSpamClusters.length > 0) {
    qualityPts -= 7;
    tipsVi.push('Giảm lặp từ nối đầu câu (Moreover/Furthermore) bằng đại từ quy chiếu.');
  }
  if (analysis.stanceStatus === 'too-strong' || analysis.stanceStatus === 'over-hedged') {
    qualityPts -= 5;
  }
  if (analysis.vietlishReport.totalIssues > 0) {
    qualityPts -= Math.min(10, analysis.vietlishReport.totalIssues * 2);
    tipsVi.push(
      `Sửa ${analysis.vietlishReport.totalIssues} lỗi Vietlish/ngữ pháp được phát hiện bên dưới.`
    );
  }
  if (analysis.repeatedWords.length > 0) {
    qualityPts -= Math.min(5, analysis.repeatedWords.length * 2);
  }
  score += Math.max(0, qualityPts);

  // 4. 4-criteria self-assessment checklist (20 pts)
  const checkedCount = [
    checklist.taskResponse,
    checklist.coherence,
    checklist.lexicalResource,
    checklist.grammarRange,
  ].filter(Boolean).length;
  score += checkedCount * 5;

  const finalScore = Math.max(0, Math.min(100, score));

  if (analysis.wordCount < 30) {
    return {
      bandLabel: 'Chưa đủ dữ liệu',
      scorePercent: finalScore,
      tier: 'needs-work',
      summaryVi: 'Hãy viết ít nhất 30 từ để hệ thống bắt đầu ước lượng độ sẵn sàng Band.',
      tipsVi,
    };
  }

  if (finalScore >= 82 && analysis.wordCount >= analysis.targetMinWords) {
    return {
      bandLabel: 'Sẵn sàng Band 7.0 – 8.0',
      scorePercent: finalScore,
      tier: 'ready',
      summaryVi: 'Bố cục rõ, từ vựng học thuật phong phú và giọng văn học thuật cân bằng.',
      tipsVi,
    };
  }
  if (finalScore >= 64) {
    return {
      bandLabel: 'Mức Band 6.0 – 6.5',
      scorePercent: finalScore,
      tier: 'developing',
      summaryVi: 'Nền tảng ổn định — hoàn thiện thêm độ dài, từ vựng AWL và sửa lỗi Vietlish để bứt lên 7.0+.',
      tipsVi,
    };
  }
  return {
    bandLabel: 'Mức Band 5.0 – 5.5',
    scorePercent: finalScore,
    tier: 'needs-work',
    summaryVi: 'Cần mở rộng ý đạt đủ số từ tối thiểu và chú ý chia đoạn + tránh lặp từ.',
    tipsVi,
  };
}

import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  findMatchingGrammarTopicForHighlight,
  MatchedGrammarTopicLink,
} from '@/shared/utils/grammar-matcher';

export const AUTO_MY_READER_DECK_VALUE = '__my_reader_vocab__';

// ─────────────────────────────────────────────────────────────────────────────
// Local Common Word Frequency Baseline (A1–B1 core vocabulary — zero AI needed)
// Used both for CEFR estimation and cold-start comparison when user has no SM-2 cards.
// ─────────────────────────────────────────────────────────────────────────────

const A1_A2_CORE_WORDS_LIST = `
a about above across act add after again against age ago agree air all almost alone along already also although always am among an and animal another answer any anyone anything appear apple area arm around arrive art as ask at away
back bad bag ball bank base be bear beat beautiful because become bed before begin behind believe below best better between big bird bit black blood blue board boat body book born both box boy bread break bring brother brown build burn bus business busy but buy by
call came can car card care carry case cat catch cause center century certain chair chance change check child children choice choose church city class clean clear climb clock close clothes cloud club coat coffee cold collect college color come common company compare complete computer condition consider continue control cook cool copy corner cost could count country course cover create cross cry cup cut
dad dance danger dark data date daughter day dead deal dear death decide deep degree desk develop did die difference different difficult dinner direct direction discover discuss dish do doctor dog door double down draw dream dress drink drive drop dry during
each ear early earth east easy eat edge education effect effort egg eight either else empty end enemy energy enjoy enough enter environment equal especially even evening event ever every everybody everyone everything example except excite exercise expect experience explain express eye
face fact fail fair fall family famous far farm fast fat father fear feel feet fell felt few field fight figure fill film final finally find fine finger finish fire first fish fit five fix flat floor flower fly follow food foot for force foreign forest forget form former forward four free fresh friend from front fruit full fun funny future
game garden gas gate gather general get girl give glad glass go god gold good got government great green ground group grow guess guest guide gun
had hair half hall hand happen happy hard has hat hate have he head health hear heart heat heavy held help her here herself high hill him himself his history hit hold hole holiday home hope horse hospital hot hotel hour house how however huge human hundred hungry hurry hurt husband
i ice idea if ill image imagine important impossible improve in include increase indeed industry information inside instead interest international into introduce island it its itself
job join joke journey joy judge jump just
keep kept key kick kid kill kind king kitchen knee knew knife knock know knowledge
lady lake land language large last late later laugh law lay lead learn least leave led left leg less let letter level lie life lift light like likely line lip list listen little live local lock long look lose lost lot loud love low luck lunch
machine mad made magazine mail main make man manage many map mark market marry master match matter may maybe me meal mean meaning measure meat media medical meet meeting member memory mention message metal method middle might mile milk million mind mine minute mirror miss mistake mix model modern moment money month moon more morning most mother mountain mouth move movie much music must my myself
name nation national natural nature near nearly necessary neck need neighbor neither never new news newspaper next nice night nine no nobody noise none nor normal north nose not note nothing notice now number nurse
ocean of off offer office officer often oh oil ok old on once one only open opinion opportunity opposite or order ordinary other our ourselves out outside over own
pack page paid pain paint pair paper parent park part particular party pass past path patient pay peace pen pencil people per percent perfect perhaps period person personal phone photo pick picture piece pig pilot pink place plan plane plant plastic plate play player please pleasure plenty pocket poem point police policy polite poor popular population position positive possible post pot potato pound pour power practice prepare present president press pretty prevent price pride primary print prison private prize probably problem produce product program project promise proper protect proud prove provide public pull purpose push put
quality quarter queen question quick quickly quiet quite
race radio rain raise ran range rapid rare rather reach read ready real realize really reason receive recent recognize record red reduce refer reflect refuse regard region regular relate relation relationship relative relax release remain remember remove rent repair repeat replace reply report represent request require research resource respect respond response rest restaurant result return reveal review rich ride right ring rise risk river road rock role roll roof room root rope rough round route row royal rub rule run rush
sad safe safety said sail salad sale salt same sand sat save say scale scene school science scientist score screen sea search season seat second secret section see seed seem seen sell send sense sent sentence separate series serious serve service set settle seven several severe sex shade shadow shake shall shape share sharp she sheep sheet shelf shell shine ship shirt shock shoe shoot shop shore short should shoulder shout show shut sick side sight sign signal silence silent silk silly silver similar simple simply since sing single sink sir sister sit site situation six size skill skin sky sleep slept slide slight slip slow slowly small smart smell smile smoke smooth snow so soap social society sock soft soil soldier solid solve some somebody someone something sometimes somewhere son song soon sorry sort soul sound soup source south space speak special specific speech speed spend spent spirit spite split spoke sport spot spread spring square stage stair stamp stand standard star start state station stay steal steam steel step stick still stomach stone stood stop store storm story straight strange stranger street strength stress stretch strike string strong structure struggle student study stuff stupid style subject succeed success such sudden suddenly suffer sugar suggest suit summer sun Sunday super supply support suppose sure surface surprise surround survive sweet swim symbol system
table tail take taken talk tall tank tap tape target task taste tax tea teach teacher team tear tech technology telephone television tell temperature ten tend tennis tent term terrible test text than thank that the their them themselves then there therefore these they thick thin thing think third this those though thought thousand threat three throat through throw thumb thunder Thursday ticket tie tight till time tiny tip tire tired title to today toe together told tomorrow ton tone tongue tonight too took tool tooth top topic total touch tough tour toward towards tower town toy track trade tradition traffic train training transfer transport travel treat tree trend trial trick trip trouble truck true trust truth try Tuesday turn twelve twenty twice twin two type typical
ugly uncle under understand union unit unite university unless until up upon upper upset urban us use used useful usual usually
vacation valley valuable value variety various vegetable vehicle version very victim victory video view village violence visit visitor voice volume vote
wait wake walk wall want war warm warn wash waste watch water wave way we weak wealth wear weather web wedding Wednesday week weekend weigh weight welcome well went were west western wet what whatever wheel when whenever where whereas whether which while white who whole whom whose why wide wife wild will win wind window wine wing winner winter wire wise wish with within without woman women won wonder wood wooden wool word work worker world worry worse worst worth would wound wrap write writer wrong wrote
yard yeah year yellow yes yesterday yet you young your yourself youth zero zone
`.trim().split(/\s+/);

const B1_INTERMEDIATE_WORDS_LIST = `
abandon ability abroad absence absolute academic accent accept access accident accommodation accompany accomplish account accurate achieve achievement acknowledge acquire adapt addition adequate adjust administration admire admit adopt adult advance advantage adventure advertise advice advise affair affect afford afraid agency agenda agent aggressive agriculture aid aim aircraft airline alarm album alcohol alert alike alive allege allow ally alter alternative altogether amaze ambition ambulance amend amount amuse analysis analyze ancestor ancient anger angle announce annual anonymous anticipate anxiety anxious apart apologize apparent appeal application apply appoint appreciate approach appropriate approval approve approximate architect architecture argue argument arise armed army arrange arrangement arrest arrival arrow article artificial artist artistic ash aside asleep aspect assault assert assess assessment asset assign assignment assist assistance assistant associate association assume assumption assure astonish athlete atmosphere attach attack attempt attend attention attitude attorney attract attraction attractive attribute audience author authority auto automatic autumn available average avoid awake award aware awareness awful awkward
background bacteria badge balance ban band bang bankrupcy bare barely bargain barrier baseball basic basis basket bath bathroom battery battle bay beach beam bean bear beard beast beauty bedroom beef beer behave behavior belief bell belong belt bench bend beneath benefit berry beside bet betray beyond bias bicycle bid bike bill billion bind biology birth birthday biscuit bishop bite bitter blade blame blank blanket blast bleed blend bless blind block blond bloom blow boast boat boil bold bomb bond bone bonus boom boost boot border bore boring borrow boss bother bottle bottom bounce bound boundary bow bowl brain branch brand brave breach breadth breakdown breakfast breast breath breathe breed brick bride bridge brief bright brilliant broadcast broke broken bronze broom brush bubble bucket budget bug bulb bulk bullet bunch bundle burden bureau burial burst bury bush butcher butter button buyer
cabin cabinet cable cafe cage cake calculate calendar calf calm camera camp campaign campus canal cancel cancer candidate candle candy cane canvas cap capability capable capacity cape capital captain capture carbon career careful careless cargo carpet carriage carrot cart cartoon carve cascade cash casino cast castle casual catalog catch category cattle cave cease ceiling celebrate celebration celebrity cell cemetery center central ceremony certificate chain chairman chalk challenge chamber champion championship channel chaos chapter character characteristic characterize charge charity charm chart chase chat cheap cheat cheek cheer cheese chef chemical chemistry chest chew chicken chief childhood chilly chimney chin chip chocolate choir choke cholesterol chop chorus chronic chunk cigarette cinema circle circuit circumstance cite citizen citizenship civil civilian civilization claim clap clarify clash classic classical classify classroom clause clay cleaner clear clerk clever click client cliff climate clinic clip clock clone closely closet cloth clothing clue cluster coach coal coalition coast coat cocktail code coefficient cognitive coherent coin coincide cold collapse collar colleague collection collective collector colonial colony column combat combination combine comedy comfort comfortable comic command commander comment commercial commission commit commitment committee commodity communicate communication community companion comparable comparative comparison compass compel compensate compete competition competitive competitor complain complaint complement complex complexity complicate component compose composition compound comprehensive comprise compromise conceal concede conceive concentrate concentration concept concern concert conclude conclusion concrete condemn conduct conference confess confidence confident confirm conflict confront confuse confusion congress connect connection conscious consensus consequence conservative consider considerable consideration consist consistent constant constitute construct construction consult consultant consume consumer consumption contact contain container contemporary content contest context continent continue continuous contract contrast contribute contribution control controversial controversy convenience convenient convention conventional conversation convert convey convince cook cookie cool cooperate cooperation coordinate cop cope copper copyright cord core corn corner corporate corporation correct correspond corridor corrupt cost costume cottage cotton couch cough council counsel count counter counterpart countless county couple courage course court cousin cover coverage cow crack craft crash crawl crazy cream creation creative creature credit creek crew cricket crime criminal crisis crisp criterion critic critical criticism criticize crop cross crowd crown crucial crude cruel cruise crush crust crystal cube cultural culture cup cupboard cure curiosity curious curl currency current curriculum curry curtain curve cushion custom customer cute cycle
`.trim().split(/\s+/);

const BASIC_A1_A2_SET = new Set<string>(A1_A2_CORE_WORDS_LIST);
const INTERMEDIATE_B1_SET = new Set<string>(B1_INTERMEDIATE_WORDS_LIST);

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface GrammarScanMatch {
  id: string;
  ruleKey:
    | 'passive'
    | 'present_perfect'
    | 'conditional'
    | 'inversion'
    | 'would_rather_used_to';
  labelVi: string;
  formula: string;
  phrase: string;
  start: number;
  end: number;
  paragraphIndex: number;
  colorClass: string;
  grammarLink: MatchedGrammarTopicLink;
}

export interface ReaderWordToken {
  kind: 'word' | 'separator';
  text: string;
  normalized?: string;
  start: number;
  end: number;
  isKnown?: boolean;
  grammarMatchId?: string;
}

export interface AnalyzedParagraph {
  index: number;
  rawText: string;
  tokens: ReaderWordToken[];
}

export interface CustomTextAnalysisResult {
  cleanText: string;
  totalWords: number;
  uniqueWords: number;
  sentenceCount: number;
  estimatedMinutes: number;
  avgSentenceLength: number;
  avgWordLength: number;
  knownWordsCount: number;
  unknownWordsCount: number;
  knownPercentage: number;
  comparisonSource: 'sm2_progress' | 'local_frequency_baseline';
  estimatedCefrLevel: CEFRLevel;
  cefrLabelVi: string;
  difficultyScore: number;
  paragraphs: AnalyzedParagraph[];
  grammarMatches: GrammarScanMatch[];
  topNewWords: Array<{ word: string; count: number }>;
}

export interface SrtCleanResult {
  cleanText: string;
  removedTimestamps: number;
  removedSequenceLines: number;
  removedTags: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Clean .SRT / .VTT subtitle files into natural paragraphs
// ─────────────────────────────────────────────────────────────────────────────

const SRT_TIMESTAMP_LINE_RE =
  /^\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[,.]\d{3}.*$/;
const SRT_INDEX_LINE_RE = /^\d+\s*$/;
const HTML_SUB_TAG_RE = /<\/?(?:i|b|u|font|span|div|br|c(?:\.[^>]*)?)[^>]*>/gi;
const ASS_OVERRIDE_TAG_RE = /\{\\[^}]+\}/g;

export function parseSrtToCleanText(raw: string): SrtCleanResult {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');

  let removedTimestamps = 0;
  let removedSequenceLines = 0;
  let removedTags = 0;

  const dialogueLines: string[] = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const trimmed = rawLines[i].trim();
    if (!trimmed) continue;

    if (trimmed === 'WEBVTT' || trimmed.startsWith('NOTE ')) {
      continue;
    }

    if (SRT_TIMESTAMP_LINE_RE.test(trimmed)) {
      removedTimestamps += 1;
      continue;
    }

    if (SRT_INDEX_LINE_RE.test(trimmed)) {
      // Only strip standalone integer lines when next line looks like a timestamp (or typical SRT)
      const nextLine = (rawLines[i + 1] ?? '').trim();
      if (SRT_TIMESTAMP_LINE_RE.test(nextLine) || removedTimestamps > 0) {
        removedSequenceLines += 1;
        continue;
      }
    }

    let cleanedLine = trimmed;
    const htmlMatches = cleanedLine.match(HTML_SUB_TAG_RE);
    if (htmlMatches) {
      removedTags += htmlMatches.length;
      cleanedLine = cleanedLine.replace(HTML_SUB_TAG_RE, ' ');
    }
    const assMatches = cleanedLine.match(ASS_OVERRIDE_TAG_RE);
    if (assMatches) {
      removedTags += assMatches.length;
      cleanedLine = cleanedLine.replace(ASS_OVERRIDE_TAG_RE, ' ');
    }

    cleanedLine = cleanedLine
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/^[-–—]\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanedLine.length > 0) {
      dialogueLines.push(cleanedLine);
    }
  }

  // Group into comfortable paragraphs (~3-4 sentences per paragraph)
  const paragraphs: string[] = [];
  let buffer = '';
  let sentencesInParagraph = 0;

  for (let i = 0; i < dialogueLines.length; i += 1) {
    const line = dialogueLines[i];
    buffer = buffer ? `${buffer} ${line}` : line;

    if (/[.!?]["')\]]*$/.test(line)) {
      sentencesInParagraph += 1;
      if (sentencesInParagraph >= 4) {
        paragraphs.push(buffer.trim());
        buffer = '';
        sentencesInParagraph = 0;
      }
    }
  }

  if (buffer.trim()) {
    paragraphs.push(buffer.trim());
  }

  return {
    cleanText: paragraphs.join('\n\n'),
    removedTimestamps,
    removedSequenceLines,
    removedTags,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Word Normalization & Lightweight Lemma Lookup
// ─────────────────────────────────────────────────────────────────────────────

export function normalizeWordKey(rawWord: string): string {
  return rawWord
    .toLowerCase()
    .replace(/^['’]+|['’]+$/g, '')
    .replace(/['’]s$/g, '')
    .trim();
}

export function getCandidateLemmas(word: string): string[] {
  const w = normalizeWordKey(word);
  if (!w) return [];
  const candidates = new Set<string>([w]);

  if (w.endsWith('ies') && w.length > 4) {
    candidates.add(`${w.slice(0, -3)}y`);
  }
  if (w.endsWith('es') && w.length > 3) {
    candidates.add(w.slice(0, -2));
    candidates.add(w.slice(0, -1));
  }
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) {
    candidates.add(w.slice(0, -1));
  }
  if (w.endsWith('ied') && w.length > 4) {
    candidates.add(`${w.slice(0, -3)}y`);
  }
  if (w.endsWith('ed') && w.length > 4) {
    candidates.add(w.slice(0, -2));
    candidates.add(w.slice(0, -1));
    if (w.length > 5 && w[w.length - 3] === w[w.length - 4]) {
      candidates.add(w.slice(0, -3));
    }
  }
  if (w.endsWith('ing') && w.length > 5) {
    candidates.add(w.slice(0, -3));
    candidates.add(`${w.slice(0, -3)}e`);
    if (w.length > 6 && w[w.length - 4] === w[w.length - 5]) {
      candidates.add(w.slice(0, -4));
    }
  }
  if (w.endsWith('ly') && w.length > 4) {
    candidates.add(w.slice(0, -2));
  }
  if (w.endsWith('er') && w.length > 4) {
    candidates.add(w.slice(0, -2));
    candidates.add(w.slice(0, -1));
  }

  return Array.from(candidates);
}

function isWordInKnownSet(word: string, knownSet: Set<string>): boolean {
  const lemmas = getCandidateLemmas(word);
  for (let i = 0; i < lemmas.length; i += 1) {
    if (knownSet.has(lemmas[i])) {
      return true;
    }
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Safe Bounded Regex Grammar Scanner
// ─────────────────────────────────────────────────────────────────────────────

interface GrammarRegexRule {
  ruleKey: GrammarScanMatch['ruleKey'];
  labelVi: string;
  formula: string;
  grammarPointHint: string;
  colorClass: string;
  pattern: RegExp;
}

const IRREGULAR_PAST_PARTICIPLES =
  'built|made|done|seen|known|taken|given|written|shown|found|held|kept|sent|told|paid|sold|brought|bought|caught|chosen|drawn|driven|eaten|fallen|felt|forgotten|grown|heard|hidden|left|lost|met|put|read|run|said|set|spoken|spent|stood|taught|thought|understood|won|worn|broken|begun|become|gone|been';

const SAFE_GRAMMAR_RULES: GrammarRegexRule[] = [
  {
    ruleKey: 'inversion',
    labelVi: 'Đảo ngữ nhấn mạnh',
    formula: 'Not only / Never / Seldom + Trợ ĐT + S + V',
    grammarPointHint: 'Inversion negative adverbials Not only Never Seldom',
    colorClass:
      'bg-fuchsia-100/80 text-fuchsia-900 border-fuchsia-300 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-400/40',
    pattern:
      /\b(?:Not only|Never|Seldom|Rarely|Hardly|Scarcely|No sooner|Little)\s+(?:do|does|did|have|has|had|can|could|will|would|should|is|are|was|were)\s+[A-Za-z]+(?:\s+[A-Za-z]+){0,3}\b/gi,
  },
  {
    ruleKey: 'would_rather_used_to',
    labelVi: 'Cấu trúc would rather / used to',
    formula: 'S + would rather / used to / had better + V-inf',
    grammarPointHint: 'used to would rather had better',
    colorClass:
      'bg-teal-100/80 text-teal-900 border-teal-300 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/40',
    pattern:
      /\b(?:would\s+rather|['’]d\s+rather|used\s+to|had\s+better|['’]d\s+better)\s+(?:not\s+)?[a-zA-Z]{2,20}\b/gi,
  },
  {
    ruleKey: 'conditional',
    labelVi: 'Câu điều kiện (If ... will/would)',
    formula: 'If + Mệnh đề điều kiện, S + will / would / could + V',
    grammarPointHint: 'First Second Conditional If would will',
    colorClass:
      'bg-indigo-100/80 text-indigo-900 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/40',
    pattern:
      /\bIf\s+[^.!?\n]{3,85}?\b(?:will|would|could|might|['’]ll|['’]d)\s+(?:not\s+)?[a-zA-Z]{2,20}\b/gi,
  },
  {
    ruleKey: 'present_perfect',
    labelVi: 'Thì Hiện tại Hoàn thành',
    formula: 'S + have / has + (adv) + V3/ed',
    grammarPointHint: 'Present Perfect have has V3/ed',
    colorClass:
      'bg-sky-100/80 text-sky-900 border-sky-300 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/40',
    pattern: new RegExp(
      `\\b(?:have|has|['’]ve)\\s+(?:(?:not|never|already|just|ever|always|still|often|[a-z]{3,16}ly)\\s+)?(?:[a-z]{3,16}ed|${IRREGULAR_PAST_PARTICIPLES})\\b`,
      'gi'
    ),
  },
  {
    ruleKey: 'passive',
    labelVi: 'Câu Bị động (Passive Voice)',
    formula: 'S + be + V3/ed',
    grammarPointHint: 'Passive Voice',
    colorClass:
      'bg-violet-100/80 text-violet-900 border-violet-300 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-400/40',
    pattern: new RegExp(
      `\\b(?:am|is|are|was|were|be|been|being)\\s+(?:(?:not|being|already|often|still|always|never|[a-z]{3,16}ly)\\s+)?(?:[a-z]{3,16}ed|${IRREGULAR_PAST_PARTICIPLES})\\b`,
      'gi'
    ),
  },
];

function scanParagraphGrammar(
  paragraphText: string,
  paragraphIndex: number,
  estimatedLevel: CEFRLevel
): GrammarScanMatch[] {
  const candidates: GrammarScanMatch[] = [];
  let seq = 0;

  for (const rule of SAFE_GRAMMAR_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null = regex.exec(paragraphText);
    let guard = 0;

    while (match !== null && guard < 40) {
      guard += 1;
      const phrase = match[0];
      const start = match.index;
      const end = start + phrase.length;

      // Avoid common false-positive adjective phrases like "is tired" / "was excited" / "is interested"
      const lowerPhrase = phrase.toLowerCase();
      const isCommonAdjectiveFalsePositive =
        rule.ruleKey === 'passive' &&
        /\b(?:tired|excited|interested|bored|surprised|worried|married|pleased|crowded|scared|frightened|confused|disappointed|satisfied|relaxed|amazed|annoyed|exhausted|embarrassed)\b/.test(
          lowerPhrase
        );

      if (!isCommonAdjectiveFalsePositive) {
        const explicitSlug =
          rule.ruleKey === 'passive'
            ? 'passive-voice-all-basic-tenses'
            : rule.ruleKey === 'present_perfect'
              ? 'present-perfect-intro'
              : rule.ruleKey === 'inversion'
                ? 'inversion-negative-adverbials-b2'
                : rule.ruleKey === 'would_rather_used_to'
                  ? lowerPhrase.includes('used to')
                    ? 'used-to-would-be-used-to'
                    : 'had-better-would-rather-b1'
                  : /\bwould\b|['’]d\b|\bcould\b|\bmight\b/.test(lowerPhrase)
                    ? 'second-conditional-intro-a2'
                    : 'zero-first-conditional-a2';

        const grammarLink = findMatchingGrammarTopicForHighlight({
          grammarSlug: explicitSlug,
          grammarPoint: rule.grammarPointHint,
          formula: rule.formula,
          phrase,
          passageLevel: estimatedLevel,
        });

        seq += 1;
        candidates.push({
          id: `gm-p${paragraphIndex}-${seq}`,
          ruleKey: rule.ruleKey,
          labelVi: rule.labelVi,
          formula: rule.formula,
          phrase,
          start,
          end,
          paragraphIndex,
          colorClass: rule.colorClass,
          grammarLink,
        });
      }

      if (regex.lastIndex === match.index) {
        regex.lastIndex += 1;
      }
      match = regex.exec(paragraphText);
    }
  }

  // Sort by start offset (longer match first on ties) and deduplicate overlaps
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping: GrammarScanMatch[] = [];
  let lastEnd = -1;
  for (const item of candidates) {
    if (item.start >= lastEnd) {
      nonOverlapping.push(item);
      lastEnd = item.end;
    }
  }

  return nonOverlapping;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. CEFR Difficulty Estimator (Pure Heuristic — Zero AI)
// ─────────────────────────────────────────────────────────────────────────────

const CEFR_LABELS_VI: Record<CEFRLevel, string> = {
  A1: 'A1 — Sơ cấp (Rất dễ đọc)',
  A2: 'A2 — Căn bản (Giao tiếp hàng ngày)',
  B1: 'B1 — Trung cấp (Thông dụng)',
  B2: 'B2 — Trung cao cấp (Báo chí & Công việc)',
  C1: 'C1 — Cao cấp (Học thuật & Chuyên sâu)',
  C2: 'C2 — Thành thạo (Văn chương / Học thuật đỉnh cao)',
};

function estimateCefrDifficulty(params: {
  totalWords: number;
  basicRatio: number;
  intermediateRatio: number;
  longWordRatio: number;
  avgWordLength: number;
  avgSentenceLength: number;
}): { level: CEFRLevel; labelVi: string; score: number } {
  if (params.totalWords === 0) {
    return { level: 'A1', labelVi: CEFR_LABELS_VI.A1, score: 10 };
  }

  // Rare ratio = words outside A1–B1 core lists (0..1)
  const rareRatio = Math.max(
    0,
    1 - (params.basicRatio + params.intermediateRatio)
  );

  // Weighted difficulty index (0..100)
  const rawScore =
    rareRatio * 56 +
    params.longWordRatio * 48 +
    Math.max(0, params.avgWordLength - 3.9) * 14 +
    Math.max(0, params.avgSentenceLength - 8) * 1.35;

  const score = Math.max(5, Math.min(100, Math.round(rawScore)));

  let level: CEFRLevel = 'B1';
  if (score < 22) level = 'A1';
  else if (score < 36) level = 'A2';
  else if (score < 52) level = 'B1';
  else if (score < 68) level = 'B2';
  else if (score < 83) level = 'C1';
  else level = 'C2';

  return {
    level,
    labelVi: CEFR_LABELS_VI[level],
    score,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Main Custom Text Analyzer Entry Point
// ─────────────────────────────────────────────────────────────────────────────

const WORD_OR_SEP_RE = /([A-Za-z]+(?:['’-][A-Za-z]+)*)|([^A-Za-z]+)/g;

export function analyzeCustomText(
  inputText: string,
  userKnownWords: readonly string[] | Set<string> = []
): CustomTextAnalysisResult {
  const cleanText = inputText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  const normalizedUserSet = new Set<string>();
  const rawUserList = Array.isArray(userKnownWords)
    ? userKnownWords
    : Array.from(userKnownWords);
  for (let i = 0; i < rawUserList.length; i += 1) {
    const key = normalizeWordKey(rawUserList[i]);
    if (key.length >= 2) {
      normalizedUserSet.add(key);
    }
  }

  const useUserProgress = normalizedUserSet.size >= 5;
  const effectiveKnownSet = new Set<string>(A1_A2_CORE_WORDS_LIST);
  if (useUserProgress) {
    normalizedUserSet.forEach((word) => {
      effectiveKnownSet.add(word);
    });
  }

  const rawParagraphs = cleanText
    ? cleanText
        .split(/\n{2,}/)
        .map((p) => p.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
    : [];

  let totalWords = 0;
  let totalCharLength = 0;
  let longWordsCount = 0;
  let basicWordsCount = 0;
  let intermediateWordsCount = 0;
  let knownWordsCount = 0;

  const uniqueWordSet = new Set<string>();
  const newWordFreq = new Map<string, number>();

  // First pass: aggregate stats for CEFR estimation
  for (const pText of rawParagraphs) {
    const matches = pText.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [];
    for (const rawWord of matches) {
      const key = normalizeWordKey(rawWord);
      if (!key) continue;

      totalWords += 1;
      totalCharLength += key.length;
      if (key.length >= 9) longWordsCount += 1;
      uniqueWordSet.add(key);

      if (isWordInKnownSet(key, BASIC_A1_A2_SET)) {
        basicWordsCount += 1;
      } else if (isWordInKnownSet(key, INTERMEDIATE_B1_SET)) {
        intermediateWordsCount += 1;
      }

      const isKnown =
        key.length <= 2 || isWordInKnownSet(key, effectiveKnownSet);
      if (isKnown) {
        knownWordsCount += 1;
      } else {
        newWordFreq.set(key, (newWordFreq.get(key) ?? 0) + 1);
      }
    }
  }

  // Sentence counting (handles ., !, ?, ellipsis cleanly)
  const sentences = cleanText
    ? cleanText
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => /[A-Za-z]/.test(s))
    : [];
  const sentenceCount = Math.max(totalWords > 0 ? 1 : 0, sentences.length);
  const avgSentenceLength =
    sentenceCount > 0 ? Number((totalWords / sentenceCount).toFixed(1)) : 0;
  const avgWordLength =
    totalWords > 0 ? Number((totalCharLength / totalWords).toFixed(2)) : 0;
  const estimatedMinutes = Math.max(
    totalWords > 0 ? 1 : 0,
    Math.ceil(totalWords / 170)
  );

  const basicRatio = totalWords > 0 ? basicWordsCount / totalWords : 1;
  const intermediateRatio =
    totalWords > 0 ? intermediateWordsCount / totalWords : 0;
  const longWordRatio = totalWords > 0 ? longWordsCount / totalWords : 0;

  const cefr = estimateCefrDifficulty({
    totalWords,
    basicRatio,
    intermediateRatio,
    longWordRatio,
    avgWordLength,
    avgSentenceLength,
  });

  // Second pass: grammar highlights & token stream per paragraph
  const allGrammarMatches: GrammarScanMatch[] = [];
  const paragraphs: AnalyzedParagraph[] = rawParagraphs.map(
    (pText, paragraphIndex) => {
      const pGrammar = scanParagraphGrammar(pText, paragraphIndex, cefr.level);
      allGrammarMatches.push(...pGrammar);

      const tokens: ReaderWordToken[] = [];
      const tokenRegex = new RegExp(WORD_OR_SEP_RE.source, 'g');
      let m: RegExpExecArray | null = tokenRegex.exec(pText);

      while (m !== null) {
        const text = m[0];
        const start = m.index;
        const end = start + text.length;

        const matchingGrammar = pGrammar.find(
          (gm) => start >= gm.start && end <= gm.end
        );

        if (m[1]) {
          const normalized = normalizeWordKey(text);
          const isKnown =
            normalized.length <= 2 ||
            isWordInKnownSet(normalized, effectiveKnownSet);
          tokens.push({
            kind: 'word',
            text,
            normalized,
            start,
            end,
            isKnown,
            grammarMatchId: matchingGrammar?.id,
          });
        } else {
          tokens.push({
            kind: 'separator',
            text,
            start,
            end,
            grammarMatchId: matchingGrammar?.id,
          });
        }

        m = tokenRegex.exec(pText);
      }

      return {
        index: paragraphIndex,
        rawText: pText,
        tokens,
      };
    }
  );

  const unknownWordsCount = Math.max(0, totalWords - knownWordsCount);
  const knownPercentage =
    totalWords > 0 ? Math.round((knownWordsCount / totalWords) * 100) : 0;

  const topNewWords = Array.from(newWordFreq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 24)
    .map(([word, count]) => ({ word, count }));

  return {
    cleanText,
    totalWords,
    uniqueWords: uniqueWordSet.size,
    sentenceCount,
    estimatedMinutes,
    avgSentenceLength,
    avgWordLength,
    knownWordsCount,
    unknownWordsCount,
    knownPercentage,
    comparisonSource: useUserProgress
      ? 'sm2_progress'
      : 'local_frequency_baseline',
    estimatedCefrLevel: cefr.level,
    cefrLabelVi: cefr.labelVi,
    difficultyScore: cefr.score,
    paragraphs,
    grammarMatches: allGrammarMatches,
    topNewWords,
  };
}

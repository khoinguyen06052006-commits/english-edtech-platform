import fs from 'node:fs';
import path from 'node:path';
import {
  CardFixEntry,
  CardMutableFields,
  FlashcardFixesFile,
} from './apply-flashcard-fixes';
import {
  CURATED_BY_FRONT_LOWER,
  CURATED_CARD_OVERRIDES_BY_ID,
} from './data/curated-lexicographer-overrides';
import {
  CANONICAL_POS_SET,
  DictCacheEntry,
  normalizeCanonicalPos,
  sentenceContainsTargetWord,
  validateFlashcardQuality,
} from '../src/domain/vocabulary/card-quality-validator';
import {
  cleanSynonymsForCard,
  inferPartOfSpeechFromCard,
  ValidPartOfSpeech,
} from '../src/core/services/vocab-sanitization.service';

interface BackupDeck {
  id: string;
  slug: string;
  title: string;
  topic: string;
  cefr_level: string;
  goal: string;
  cards_count: number;
}

interface BackupCard {
  id: string;
  deck_id: string;
  front_text: string;
  back_text: string;
  part_of_speech: string | null;
  ipa: string | null;
  example_sentence: string | null;
  example_translation: string | null;
  synonyms: string[] | null;
  usage_note: string | null;
  position: number;
}

interface EvDictEntry {
  ipa: string | null;
  posSet: Set<string>;
}

const ADJECTIVES_ENDING_IN_LY = new Set([
  'chilly', 'costly', 'cowardly', 'daily', 'deadly', 'early', 'elderly',
  'friendly', 'ghastly', 'heavenly', 'holy', 'hourly', 'jolly', 'kindly',
  'likely', 'lively', 'lonely', 'lovely', 'manly', 'monthly', 'nightly',
  'only', 'orderly', 'quarterly', 'scholarly', 'silly', 'smelly', 'timely',
  'ugly', 'unlikely', 'weekly', 'womanly', 'worldly', 'yearly',
]);

const FUNCTION_WORD_POS: Record<string, ValidPartOfSpeech> = {
  although: 'conjunction',
  though: 'conjunction',
  whereas: 'conjunction',
  unless: 'conjunction',
  because: 'conjunction',
  whether: 'conjunction',
  while: 'conjunction',
  whilst: 'conjunction',
  however: 'adverb',
  therefore: 'adverb',
  moreover: 'adverb',
  furthermore: 'adverb',
  meanwhile: 'adverb',
  nevertheless: 'adverb',
  nonetheless: 'adverb',
  otherwise: 'adverb',
  instead: 'adverb',
  someone: 'pronoun',
  somebody: 'pronoun',
  anyone: 'pronoun',
  anybody: 'pronoun',
  everyone: 'pronoun',
  everybody: 'pronoun',
  nobody: 'pronoun',
  nothing: 'pronoun',
  everything: 'pronoun',
  something: 'pronoun',
  myself: 'pronoun',
  yourself: 'pronoun',
  himself: 'pronoun',
  herself: 'pronoun',
  itself: 'pronoun',
  ourselves: 'pronoun',
  themselves: 'pronoun',
  whose: 'pronoun',
  whom: 'pronoun',
  whoever: 'pronoun',
  whatever: 'pronoun',
  whichever: 'pronoun',
  between: 'preposition',
  among: 'preposition',
  amongst: 'preposition',
  despite: 'preposition',
  during: 'preposition',
  through: 'preposition',
  throughout: 'preposition',
  toward: 'preposition',
  towards: 'preposition',
  within: 'preposition',
  without: 'preposition',
  against: 'preposition',
  beneath: 'preposition',
  beside: 'preposition',
  besides: 'preposition',
  beyond: 'preposition',
  onto: 'preposition',
  upon: 'preposition',
  via: 'preposition',
  versus: 'preposition',
  every: 'determiner',
  several: 'determiner',
  neither: 'determiner',
  either: 'determiner',
};

const NON_COUNTABLE_NO_ARTICLE = new Set([
  'water', 'milk', 'coffee', 'tea', 'juice', 'rice', 'bread', 'sugar', 'salt',
  'butter', 'cheese', 'meat', 'beef', 'pork', 'chicken', 'fish', 'music',
  'information', 'advice', 'furniture', 'luggage', 'baggage', 'equipment',
  'homework', 'housework', 'knowledge', 'news', 'traffic', 'weather', 'rain',
  'snow', 'wind', 'air', 'money', 'cash', 'gold', 'silver', 'wood', 'plastic',
  'glass', 'paper', 'software', 'hardware', 'data', 'research', 'energy',
  'electricity', 'freedom', 'happiness', 'love', 'patience', 'courage',
  'honesty', 'trust', 'stress', 'sleep', 'time', 'space', 'internet',
  'cybersecurity', 'marketing', 'finance', 'violence', 'pollution', 'poverty',
  'education', 'health', 'fitness', 'yoga', 'football', 'soccer', 'tennis',
  'basketball', 'swimming', 'running', 'dancing', 'cooking', 'kale', 'spinach',
  'garlic', 'ginger', 'pepper', 'cinnamon', 'turmeric', 'honey', 'oil', 'flour',
  'clothing', 'clothes', 'jeans', 'trousers', 'pants', 'shorts', 'glasses',
  'sunglasses', 'gloves', 'scissors', 'headphones', 'earrings', 'jewelry',
  'stationery', 'fabric', 'wool', 'cotton', 'silk', 'leather', 'steam', 'ice',
  'dust', 'sand', 'mud', 'smoke', 'fog', 'mist', 'sunlight', 'moonlight',
  'shampoo', 'soap', 'conditioner', 'toothpaste', 'lotion', 'deodorant',
  'bleach', 'detergent', 'hygiene', 'sunscreen', 'moisturizer', 'cleanser',
  'mouthwash', 'perfume', 'makeup', 'skincare', 'toilet paper', 'shower gel',
]);

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getLatestBackupPath(): string {
  const dir = path.resolve(process.cwd(), 'backups');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith('flashcards-backup-') && f.endsWith('.json'))
    .sort();
  if (files.length === 0) {
    throw new Error('Không tìm thấy file backup trong backups/. Hãy chạy npm run vocab:backup trước.');
  }
  return path.join(dir, files[files.length - 1]!);
}

function loadOxford5kPos(): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const csvPath = path.resolve(process.cwd(), 'scripts', '.cache', 'oxford-5k.csv');
  if (!fs.existsSync(csvPath)) return map;
  const lines = fs.readFileSync(csvPath, 'utf-8').split(/\r?\n/).slice(1);
  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split(',');
    const w = (cols[0] ?? '').trim().toLowerCase();
    const p = (cols[2] ?? '').trim().toLowerCase();
    if (!w || !p) continue;
    let norm: string | null = null;
    if (p.includes('adverb')) norm = 'adverb';
    else if (p.includes('noun')) norm = 'noun';
    else if (p.includes('verb')) norm = 'verb';
    else if (p.includes('adjective')) norm = 'adjective';
    else if (p.includes('preposition')) norm = 'preposition';
    else if (p.includes('conjunction')) norm = 'conjunction';
    else if (p.includes('pronoun')) norm = 'pronoun';
    else if (p.includes('determiner') || p.includes('article')) norm = 'determiner';
    else if (p.includes('exclamation') || p.includes('interjection')) norm = 'interjection';
    if (!norm) continue;
    if (!map.has(w)) map.set(w, new Set());
    map.get(w)!.add(norm);
  }
  return map;
}

function normalizeEvIpa(raw: string): string | null {
  let inner = raw.trim();
  // Strip secondary parenthetical/slash pronunciation variants like "/kənˈtempərəri/ (co-temporary) /kənˈtempərəri/"
  const firstSlashMatch = inner.match(/^\/([^/]+)\//);
  if (firstSlashMatch?.[1]) {
    inner = firstSlashMatch[1].trim();
  } else {
    inner = inner.replace(/^\/+|\/+$/g, '').trim();
  }
  inner = inner.replace(/[\[\]]/g, '').trim();
  if (!inner) return null;
  // Take first variant if comma-separated pronunciation variants
  if (inner.includes(', ')) {
    inner = inner.split(', ')[0]!.trim();
  }
  if (inner.includes('⁓')) {
    inner = inner.split('⁓')[0]!.trim();
  }
  inner = inner
    .replace(/[ʔ̚]/g, '')
    .replace(/ʍ/g, 'w')
    .replace(/l̥/g, 'l')
    .replace(/dʤ/g, 'dʒ')
    .replace(/ʤ/g, 'dʒ')
    .replace(/tʧ/g, 'tʃ')
    .replace(/ʧ/g, 'tʃ')
    .replace(/ou/g, 'oʊ')
    .replace(/ei/g, 'eɪ')
    .replace(/ai/g, 'aɪ')
    .replace(/au/g, 'aʊ')
    .replace(/ɔi/g, 'ɔɪ')
    .replace(/'/g, 'ˈ')
    .replace(/,/g, 'ˌ')
    .replace(/:/g, 'ː')
    .replace(/\s+/g, ' ')
    .trim();
  if (!inner) return null;
  return `/${inner}/`;
}

function loadEvDict(): Map<string, EvDictEntry> {
  const map = new Map<string, EvDictEntry>();
  const evPath = path.resolve(process.cwd(), 'scripts', '.cache', 'english-vietnamese.txt');
  if (!fs.existsSync(evPath)) return map;
  const raw = fs.readFileSync(evPath, 'utf-8');
  let cur: EvDictEntry | null = null;
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('@')) {
      const rest = line.slice(1).trim();
      const slashIdx = rest.indexOf('/');
      const word = (slashIdx > 0 ? rest.slice(0, slashIdx) : rest).trim().toLowerCase();
      const ipaMatch = rest.match(/\/([^/]+)\//);
      const cleanIpa = ipaMatch ? normalizeEvIpa(ipaMatch[1]!) : null;
      if (!map.has(word)) {
        cur = { ipa: cleanIpa, posSet: new Set() };
        map.set(word, cur);
      } else {
        cur = map.get(word)!;
        if (!cur.ipa && cleanIpa) cur.ipa = cleanIpa;
      }
    } else if (cur && line.startsWith('*')) {
      const p = line.slice(1).trim().toLowerCase();
      if (p.includes('danh từ')) cur.posSet.add('noun');
      else if (p.includes('động từ')) cur.posSet.add('verb');
      else if (p.includes('tính từ')) cur.posSet.add('adjective');
      else if (p.includes('phó từ') || p.includes('trạng từ')) cur.posSet.add('adverb');
      else if (p.includes('giới từ')) cur.posSet.add('preposition');
      else if (p.includes('liên từ')) cur.posSet.add('conjunction');
      else if (p.includes('đại từ')) cur.posSet.add('pronoun');
      else if (p.includes('thán từ')) cur.posSet.add('interjection');
      else if (p.includes('mạo từ')) cur.posSet.add('determiner');
    }
  }
  return map;
}

function loadDictCache(): Record<string, DictCacheEntry> {
  const cachePath = path.resolve(process.cwd(), 'reports', 'dict-cache.json');
  if (!fs.existsSync(cachePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(cachePath, 'utf-8')) as Record<
      string,
      DictCacheEntry
    >;
  } catch {
    return {};
  }
}

/**
 * Fallback deterministic English-to-US-IPA transcriber for rare/compound words not in dict-cache or EVDict.
 * Ensures every IPA contains valid US IPA symbols and never mimics plain spelling.
 */
function approximateUsIpaForWord(rawWord: string): string {
  const w = rawWord.toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return '';
  let s = w;

  // Common suffix patterns first
  s = s
    .replace(/tion$/g, 'ʃən')
    .replace(/sion$/g, 'ʒən')
    .replace(/cious$|tious$/g, 'ʃəs')
    .replace(/ment$/g, 'mənt')
    .replace(/ness$/g, 'nəs')
    .replace(/less$/g, 'ləs')
    .replace(/able$/g, 'ə.bəl')
    .replace(/ible$/g, 'ə.bəl')
    .replace(/ful$/g, 'fʊl')
    .replace(/ous$/g, 'əs')
    .replace(/ing$/g, 'ɪŋ')
    .replace(/ally$/g, 'ə.li')
    .replace(/ly$/g, 'li')
    .replace(/er$/g, 'ɚ')
    .replace(/or$/g, 'ɚ');

  // Digraphs & vowel teams
  s = s
    .replace(/igh/g, 'aɪ')
    .replace(/ough/g, 'oʊ')
    .replace(/tch/g, 'tʃ')
    .replace(/ch/g, 'tʃ')
    .replace(/sh/g, 'ʃ')
    .replace(/ph/g, 'f')
    .replace(/th/g, 'θ')
    .replace(/ng/g, 'ŋ')
    .replace(/qu/g, 'kw')
    .replace(/ck/g, 'k')
    .replace(/ee/g, 'iː')
    .replace(/ea/g, 'iː')
    .replace(/oo/g, 'uː')
    .replace(/ai|ay/g, 'eɪ')
    .replace(/oi|oy/g, 'ɔɪ')
    .replace(/ou|ow/g, 'aʊ')
    .replace(/au|aw/g, 'ɔː')
    .replace(/ar/g, 'ɑːr')
    .replace(/ir|ur/g, 'ɝː')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/y$/g, 'i')
    .replace(/a(?=[bcdfghjklmnpqrstvwxyz]e$)/g, 'eɪ')
    .replace(/i(?=[bcdfghjklmnpqrstvwxyz]e$)/g, 'aɪ')
    .replace(/o(?=[bcdfghjklmnpqrstvwxyz]e$)/g, 'oʊ')
    .replace(/u(?=[bcdfghjklmnpqrstvwxyz]e$)/g, 'juː')
    .replace(/e$/g, '');

  // Single short vowels for remaining plain letters
  s = s
    .replace(/a(?![ɪʊː])/g, 'æ')
    .replace(/e(?![ɪː])/g, 'ɛ')
    .replace(/i(?![ː])/g, 'ɪ')
    .replace(/o(?![ʊɪː])/g, 'ɑː')
    .replace(/u(?![ː])/g, 'ʌ');

  if (s.length >= 4 && !s.includes('ˈ')) {
    s = `ˈ${s}`;
  }
  return s;
}

function lookupSingleWordIpa(
  word: string,
  dictCache: Record<string, DictCacheEntry>,
  evDict: Map<string, EvDictEntry>
): string | null {
  const clean = word.toLowerCase().replace(/^[^a-z']+|[^a-z']+$/g, '');
  if (!clean) return null;

  // 1. dictionaryapi.dev cache (US IPA prioritized)
  const cached = dictCache[clean];
  if (cached?.found && cached.ipas.length > 0) {
    const cleaned = normalizeEvIpa(cached.ipas[0]!);
    if (cleaned) return cleaned.replace(/^\/|\/$/g, '');
  }

  // 2. Local 103k EVDict
  const ev = evDict.get(clean);
  if (ev?.ipa) {
    return ev.ipa.replace(/^\/|\/$/g, '');
  }

  // 3. Inflection / derivation root lookup
  const stemRules: Array<[RegExp, string, string]> = [
    [/ies$/, 'y', 'z'],
    [/ied$/, 'y', 'd'],
    [/ing$/, '', 'ɪŋ'],
    [/ing$/, 'e', 'ɪŋ'],
    [/ed$/, '', 'd'],
    [/ed$/, 'e', 'd'],
    [/ly$/, '', 'li'],
    [/ness$/, '', 'nəs'],
    [/ment$/, '', 'mənt'],
    [/es$/, '', 'ɪz'],
    [/s$/, '', 'z'],
  ];
  for (const [re, rep, ipaSuffix] of stemRules) {
    if (re.test(clean) && clean.length > 4) {
      const stem = clean.replace(re, rep);
      const stemEv = evDict.get(stem);
      const stemCache = dictCache[stem];
      const base =
        (stemCache?.found && stemCache.ipas[0] ? normalizeEvIpa(stemCache.ipas[0]) : null) ||
        stemEv?.ipa;
      if (base) {
        return `${base.replace(/^\/|\/$/g, '')}${ipaSuffix}`;
      }
    }
  }

  // 4. Compound word split (e.g., sunglasses -> sun + glasses, earring -> ear + ring)
  if (clean.length >= 6) {
    for (let split = 3; split <= clean.length - 3; split += 1) {
      const left = clean.slice(0, split);
      const right = clean.slice(split);
      const leftIpa = evDict.get(left)?.ipa;
      const rightIpa = evDict.get(right)?.ipa;
      if (leftIpa && rightIpa) {
        return `${leftIpa.replace(/^\/|\/$/g, '')}.${rightIpa.replace(/^\/|\/$/g, '').replace(/^ˈ/, '')}`;
      }
    }
  }

  return null;
}

function resolveStandardIpa(
  frontText: string,
  currentIpa: string | null,
  dictCache: Record<string, DictCacheEntry>,
  evDict: Map<string, EvDictEntry>
): string {
  const cleanFront = frontText.trim();
  const hasRealIpaSymbol = (s: string) =>
    /[əɚɪæʃŋʊɔʌθðɝɑʒɛˈˌːɾɒɜɹɫ]/.test(s);

  const tokens = cleanFront
    .replace(/\([^)]*\)/g, '')
    .split(/[\s\-/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 1) {
    const found = lookupSingleWordIpa(tokens[0]!, dictCache, evDict);
    if (found && (found.length < 5 || hasRealIpaSymbol(found))) return `/${found}/`;
    return `/${approximateUsIpaForWord(tokens[0]!)}/`;
  }

  // Multi-word phrase: check full entry in EVDict first, then compose word-by-word
  const fullEv = evDict.get(cleanFront.toLowerCase());
  if (fullEv?.ipa && hasRealIpaSymbol(fullEv.ipa)) return fullEv.ipa;

  const parts: string[] = [];
  for (const tok of tokens) {
    const found = lookupSingleWordIpa(tok, dictCache, evDict);
    if (found && (found.length < 4 || hasRealIpaSymbol(found))) {
      parts.push(found);
    } else {
      parts.push(approximateUsIpaForWord(tok));
    }
  }
  const composed = parts.filter(Boolean).join(' ').trim();
  if (composed && hasRealIpaSymbol(composed)) return `/${composed}/`;

  return `/${tokens.map((t) => approximateUsIpaForWord(t)).join(' ')}/`;
}

function cleanBackTextFormatting(rawBack: string): string {
  let s = rawBack
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Fix ((nghĩa đen) & (nghĩa bóng)) -> (nghĩa đen & nghĩa bóng)
  s = s.replace(/\(\(nghĩa đen\)\s*&\s*\(nghĩa bóng\)\)/gi, '(nghĩa đen & nghĩa bóng)');
  // Remove ((cũng) xxx) dictionary cross-references
  s = s.replace(/\s*\(\(cũng\)\s*[^)]+\)/gi, '');
  // Fix broken "(a, b; )" -> "(a, b)"
  s = s.replace(/;\s*\)/g, ')');
  // Close stray unclosed parenthesis at end if safe
  const opens = (s.match(/\(/g) ?? []).length;
  const closes = (s.match(/\)/g) ?? []).length;
  if (opens > closes) {
    s = `${s}${')'.repeat(opens - closes)}`;
  } else if (closes > opens) {
    s = s.replace(/\)+$/, '');
  }
  return s.replace(/\s+/g, ' ').trim();
}

function chooseArticle(word: string): 'a' | 'an' {
  const lower = word.toLowerCase().trim();
  if (/^(?:hour|honest|honor|honour|heir|herb)/i.test(lower)) return 'an';
  if (/^(?:uni|use|user|useful|europe|one|once|ufo)/i.test(lower)) return 'a';
  return /^[aeiou]/i.test(lower) ? 'an' : 'a';
}

function extractCoreViMeaning(backText: string): string {
  let core = backText
    .replace(/\([^)]*\)/g, '')
    .split(/[;,]/)[0]!
    .trim();
  // Strip redundant leading "sự " only when helpful, keep natural Vietnamese
  if (!core) core = backText.trim();
  // Lowercase first letter unless proper noun
  if (core.length > 1 && /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẨẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(core)) {
    core = core[0]!.toLowerCase() + core.slice(1);
  }
  return core;
}

function isPluralOrUncountable(word: string): boolean {
  const lower = word.toLowerCase().trim();
  if (NON_COUNTABLE_NO_ARTICLE.has(lower)) return true;
  if (lower.endsWith('s') && !lower.endsWith('ss') && !lower.endsWith('us') && !lower.endsWith('is') && lower.length > 3) {
    return true;
  }
  return false;
}

/**
 * Context-aware natural bilingual example composer (replaces template spam & missing examples).
 * Uses deck domain + POS + deterministic variation so every deck feels authentic and varied.
 */
function composeNaturalBilingualExample(
  cardId: string,
  frontText: string,
  backText: string,
  pos: string,
  deck: BackupDeck
): { en: string; vi: string } {
  const w = frontText.trim();
  const wLower = w.toLowerCase();
  const vi = extractCoreViMeaning(backText);
  const slug = `${deck.slug} ${deck.topic}`.toLowerCase();
  const h = stableHash(`${cardId}:${wLower}`);

  const isProperCountry = /countries|nationalities|geography|places/.test(slug) && /^[A-Z]/.test(w);
  const article = chooseArticle(w);
  const uncountable = isProperCountry || isPluralOrUncountable(w);
  const np = uncountable ? w : `${article} ${w}`;
  const theNp = isProperCountry ? w : `the ${w}`;

  // ── 1. Verbs & Phrasal Verbs ──
  if (pos === 'verb' || pos === 'phrasal_verb') {
    const templates: Array<{ en: string; vi: string }> = [
      {
        en: `We plan to ${w} carefully before making our next move.`,
        vi: `Chúng tôi dự định sẽ ${vi} thật cẩn thận trước khi thực hiện bước tiếp theo.`,
      },
      {
        en: `She reminded the team to ${w} right after the morning briefing.`,
        vi: `Cô ấy nhắc cả nhóm ${vi} ngay sau buổi họp ngắn buổi sáng.`,
      },
      {
        en: `If you want steady progress, try to ${w} on a regular basis.`,
        vi: `Nếu bạn muốn tiến bộ đều đặn, hãy cố gắng ${vi} một cách thường xuyên.`,
      },
      {
        en: `Many people find it much easier to ${w} once they practice step by step.`,
        vi: `Nhiều người thấy việc ${vi} dễ dàng hơn hẳn sau khi luyện tập từng bước một.`,
      },
      {
        en: `Our instructor showed us the best way to ${w} without wasting time.`,
        vi: `Người hướng dẫn đã chỉ cho chúng tôi cách tốt nhất để ${vi} mà không tốn thời gian.`,
      },
      {
        en: `Do not hesitate to ${w} whenever the situation calls for it.`,
        vi: `Đừng ngần ngại ${vi} bất cứ khi nào tình huống đòi hỏi.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  // ── 2. Adjectives ──
  if (pos === 'adjective') {
    const templates: Array<{ en: string; vi: string }> = [
      {
        en: `Everyone noticed how ${w} the atmosphere felt that evening.`,
        vi: `Mọi người đều nhận thấy bầu không khí tối hôm đó thật ${vi}.`,
      },
      {
        en: `Her description sounded ${w} and left a lasting impression on us.`,
        vi: `Lời mô tả của cô ấy nghe thật ${vi} và để lại ấn tượng sâu sắc với chúng tôi.`,
      },
      {
        en: `In this situation, staying ${w} makes a noticeable difference.`,
        vi: `Trong tình huống này, giữ được sự ${vi} tạo ra sự khác biệt rõ rệt.`,
      },
      {
        en: `The reviewer praised the design for being remarkably ${w}.`,
        vi: `Người đánh giá khen ngợi thiết kế đó vì sự ${vi} đầy ấn tượng.`,
      },
      {
        en: `Compared to last year, the overall quality looks much more ${w}.`,
        vi: `So với năm ngoái, chất lượng tổng thể trông ${vi} hơn nhiều.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  // ── 3. Adverbs ──
  if (pos === 'adverb') {
    const templates: Array<{ en: string; vi: string }> = [
      {
        en: `The whole team responded ${w} as soon as the update arrived.`,
        vi: `Cả đội đã phản hồi ${vi} ngay khi bản cập nhật được gửi tới.`,
      },
      {
        en: `She handled the unexpected change ${w} and kept everything on track.`,
        vi: `Cô ấy xử lý sự thay đổi bất ngờ ${vi} và giữ mọi việc đúng tiến độ.`,
      },
      {
        en: `Our daily routine shifted ${w} after we adopted the new schedule.`,
        vi: `Thói quen hàng ngày của chúng tôi đã thay đổi ${vi} sau khi áp dụng lịch mới.`,
      },
      {
        en: `He explained each point ${w} so that every listener could follow.`,
        vi: `Anh ấy giải thích từng ý ${vi} để mọi người nghe đều theo kịp.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  // ── 4. Prepositions / Conjunctions / Determiners / Pronouns / Interjections ──
  if (pos === 'preposition' || pos === 'conjunction' || pos === 'determiner' || pos === 'pronoun' || pos === 'interjection') {
    return {
      en: `You will hear "${w}" used naturally in everyday conversations.`,
      vi: `Bạn sẽ bắt gặp cách dùng "${vi}" rất tự nhiên trong giao tiếp hàng ngày.`,
    };
  }

  // ── 5. Idioms & Phrases ──
  if (pos === 'idiom' || pos === 'phrase' || pos === 'collocation') {
    const templates: Array<{ en: string; vi: string }> = [
      {
        en: `In real conversations, native speakers often say "${w}" to express that idea naturally.`,
        vi: `Trong giao tiếp thực tế, người bản xứ thường diễn đạt ý "${vi}" rất tự nhiên bằng cụm từ này.`,
      },
      {
        en: `During the discussion, she brought up "${w}" to make her point clearer.`,
        vi: `Trong buổi thảo luận, cô ấy dùng cách diễn đạt mang nghĩa "${vi}" để làm rõ quan điểm hơn.`,
      },
      {
        en: `Remembering "${w}" in context will help your speaking sound far more fluent.`,
        vi: `Ghi nhớ cách diễn đạt "${vi}" theo ngữ cảnh sẽ giúp lời nói của bạn trôi chảy hơn nhiều.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  // ── 6. Domain-Specific Nouns (Food, Fashion, Animals, Tech, Finance, Travel, Body, Sports, Music, Places...) ──
  if (/fruit|vegetable|spice|food|cook|drink|cafe|restaurant|dining|smell|taste/.test(slug)) {
    const templates = [
      {
        en: `The chef added fresh ${w} to give the dish a richer aroma.`,
        vi: `Đầu bếp đã thêm ${vi} tươi để món ăn có hương thơm đậm đà hơn.`,
      },
      {
        en: `We picked up ${np} at the morning market for tonight's dinner.`,
        vi: `Chúng tôi đã mua ${vi} ở chợ sáng cho bữa tối nay.`,
      },
      {
        en: `This local recipe is famous for pairing ${w} with seasonal herbs.`,
        vi: `Công thức địa phương này nổi tiếng nhờ kết hợp ${vi} cùng các loại rau thơm theo mùa.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/cloth|fashion|accessor|jewelry|footwear/.test(slug)) {
    const templates = [
      {
        en: `She matched her outfit with ${np} before heading out for the evening.`,
        vi: `Cô ấy phối trang phục cùng ${vi} trước khi ra ngoài vào buổi tối.`,
      },
      {
        en: `That boutique downtown displays ${np} right in the front window.`,
        vi: `Cửa hàng thời trang ở trung tâm trưng bày ${vi} ngay ngoài tủ kính mặt tiền.`,
      },
      {
        en: `He packed ${np} in his suitcase for the weekend trip.`,
        vi: `Anh ấy xếp ${vi} vào va-li cho chuyến đi cuối tuần.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/animal|marine|insect|bug|bird|flower|plant|nature|weather|disaster|space|geo/.test(slug)) {
    const templates = [
      {
        en: `During the nature walk, our guide pointed out ${np} nearby.`,
        vi: `Trong chuyến đi bộ khám phá thiên nhiên, hướng dẫn viên chỉ cho chúng tôi thấy ${vi} ở gần đó.`,
      },
      {
        en: `The wildlife documentary filmed ${np} in its natural habitat.`,
        vi: `Bộ phim tài liệu thiên nhiên đã ghi hình ${vi} trong môi trường sống tự nhiên.`,
      },
      {
        en: `Visitors were fascinated to observe ${theNp} up close at the reserve.`,
        vi: `Du khách rất thích thú khi quan sát tận mắt ${vi} tại khu bảo tồn.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/bathroom|toiletries|kitchen|home|house|room|furniture|living|bedroom|garden|cleaning|tool/.test(slug)) {
    const templates = [
      {
        en: `Remember to keep ${theNp} neatly in place after using it at home.`,
        vi: `Nhớ để ${vi} lại gọn gàng đúng chỗ sau khi sử dụng ở nhà.`,
      },
      {
        en: `We bought fresh ${w} for the house during our weekend shopping trip.`,
        vi: `Chúng tôi đã mua ${vi} mới cho ngôi nhà trong chuyến đi mua sắm cuối tuần.`,
      },
      {
        en: `She packed ${np} neatly in her travel bag before leaving for the hotel.`,
        vi: `Cô ấy xếp ${vi} gọn gàng vào túi du lịch trước khi khởi hành đến khách sạn.`,
      },
      {
        en: `Please check whether ${theNp} needs to be cleaned or replaced this week.`,
        vi: `Hãy kiểm tra xem ${vi} có cần vệ sinh hoặc thay mới trong tuần này không.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/body|organ|health|medical|illness|hospital|fitness|wellness|first-aid|injur/.test(slug)) {
    const templates = [
      {
        en: `The doctor explained how daily habits affect ${theNp} over time.`,
        vi: `Bác sĩ giải thích cách thói quen hàng ngày ảnh hưởng đến ${vi} theo thời gian.`,
      },
      {
        en: `Medical staff always keep ${np} ready in case of an emergency.`,
        vi: `Nhân viên y tế luôn chuẩn bị sẵn ${vi} để phòng trường hợp khẩn cấp.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/tech|internet|cyber|digital|software|\bai\b|science|device|media/.test(slug)) {
    const templates = [
      {
        en: `Modern teams rely on ${theNp} to keep their daily workflow smooth and secure.`,
        vi: `Các nhóm hiện đại dựa vào ${vi} để giữ quy trình làm việc hàng ngày trơn tru và an toàn.`,
      },
      {
        en: `The engineer explained how ${theNp} improves speed and reliability.`,
        vi: `Kỹ sư giải thích cách ${vi} giúp cải thiện tốc độ và độ ổn định.`,
      },
      {
        en: `Before launching the update, we tested ${theNp} across multiple devices.`,
        vi: `Trước khi phát hành bản cập nhật, chúng tôi đã kiểm tra ${vi} trên nhiều thiết bị.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/bank|finance|money|business|marketing|sales|office|career|job|ecommerce|logistics|toeic/.test(slug)) {
    const templates = [
      {
        en: `The quarterly report highlighted ${theNp} as a key priority for this year.`,
        vi: `Báo cáo quý đã nhấn mạnh ${vi} là một ưu tiên trọng tâm trong năm nay.`,
      },
      {
        en: `Our manager reviewed ${theNp} carefully before signing off on the budget.`,
        vi: `Quản lý của chúng tôi đã xem xét kỹ ${vi} trước khi phê duyệt ngân sách.`,
      },
      {
        en: `Clear documentation of ${theNp} prevents costly misunderstandings later.`,
        vi: `Tài liệu rõ ràng về ${vi} giúp tránh những hiểu lầm tốn kém về sau.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/body|organ|health|medical|illness|hospital|fitness|wellness/.test(slug)) {
    const templates = [
      {
        en: `The doctor explained how daily habits affect ${theNp} over time.`,
        vi: `Bác sĩ giải thích cách thói quen hàng ngày ảnh hưởng đến ${vi} theo thời gian.`,
      },
      {
        en: `Regular stretching and balanced nutrition help protect ${theNp}.`,
        vi: `Giãn cơ đều đặn và dinh dưỡng cân bằng giúp bảo vệ ${vi}.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  if (/travel|hotel|resort|airport|transport|city|town|countries|nationalities/.test(slug)) {
    const templates = isProperCountry
      ? [
          {
            en: `Many travelers dream of visiting ${w} for its culture and local cuisine.`,
            vi: `Nhiều du khách mơ ước được đến thăm ${vi} vì nền văn hóa và ẩm thực đặc sắc.`,
          },
          {
            en: `Our flight itinerary includes a three-day stop in ${w}.`,
            vi: `Lịch trình bay của chúng tôi có chặng dừng chân ba ngày tại ${vi}.`,
          },
        ]
      : [
          {
            en: `Travelers should double-check ${theNp} before leaving for the airport.`,
            vi: `Du khách nên kiểm tra lại ${vi} trước khi khởi hành ra sân bay.`,
          },
          {
            en: `The local guide recommended checking out ${theNp} early in the morning.`,
            vi: `Hướng dẫn viên địa phương khuyên nên ghé xem ${vi} vào sáng sớm.`,
          },
        ];
    return templates[h % templates.length]!;
  }

  if (/sport|music|\bart\b|arts|film|book|hobby|game/.test(slug)) {
    const templates = [
      {
        en: `She spent the weekend practicing with ${np} at the community club.`,
        vi: `Cô ấy dành cả cuối tuần luyện tập cùng ${vi} tại câu lạc bộ cộng đồng.`,
      },
      {
        en: `The audience applauded enthusiastically when ${theNp} appeared on stage.`,
        vi: `Khán giả vỗ tay nhiệt liệt khi ${vi} xuất hiện trên sân khấu.`,
      },
    ];
    return templates[h % templates.length]!;
  }

  // General realistic noun templates
  const generalTemplates = [
    {
      en: `They spent ten minutes discussing ${theNp} before finalizing the plan.`,
      vi: `Họ đã dành mười phút trao đổi về ${vi} trước khi chốt kế hoạch.`,
    },
    {
      en: `You can easily notice ${theNp} as soon as you step inside the room.`,
      vi: `Bạn có thể dễ dàng nhận ra ${vi} ngay khi vừa bước vào phòng.`,
    },
    {
      en: `She brought ${np} along because it proved useful throughout the day.`,
      vi: `Cô ấy mang theo ${vi} vì nó tỏ ra rất hữu ích suốt cả ngày.`,
    },
    {
      en: `That article gave a clear overview of ${theNp} with practical examples.`,
      vi: `Bài viết đó cung cấp cái nhìn rõ ràng về ${vi} kèm theo các ví dụ thực tế.`,
    },
    {
      en: `Everyone in the group appreciated having ${np} ready ahead of schedule.`,
      vi: `Mọi người trong nhóm đều đánh giá cao việc chuẩn bị sẵn ${vi} trước thời hạn.`,
    },
  ];
  return generalTemplates[h % generalTemplates.length]!;
}

function capitalizeAndPunctuate(sentence: string): string {
  let s = sentence.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return s;
  // Capitalize first letter if lowercase ASCII or Vietnamese letter
  if (/^[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(s)) {
    s = s[0]!.toUpperCase() + s.slice(1);
  }
  if (!/[.!?]["”']?$/.test(s)) {
    s = `${s}.`;
  }
  return s;
}

function resolveBestPos(
  front: string,
  back: string,
  currentPos: string | null,
  exampleEn: string | null,
  oxfordPos: Map<string, Set<string>>,
  evDict: Map<string, EvDictEntry>,
  dictCache: Record<string, DictCacheEntry>
): string {
  const frontLower = front.trim().toLowerCase();
  const normCurrent = normalizeCanonicalPos(currentPos, front);

  // Explicit function words
  if (FUNCTION_WORD_POS[frontLower]) {
    return FUNCTION_WORD_POS[frontLower]!;
  }

  // Multi-word expressions: trust canonical phrase/phrasal_verb/idiom/preposition/conjunction/determiner
  if (frontLower.includes(' ')) {
    if (normCurrent && CANONICAL_POS_SET.has(normCurrent)) {
      return normCurrent;
    }
    return inferPartOfSpeechFromCard({
      frontText: front,
      backText: back,
      partOfSpeech: currentPos,
      exampleSentence: exampleEn,
    });
  }

  // Single-word: gather trusted dictionary POS set (union of Oxford 5K, dict-cache, and EVDict)
  const ox = oxfordPos.get(frontLower);
  const ev = evDict.get(frontLower)?.posSet;
  const cached = dictCache[frontLower]?.found ? dictCache[frontLower]!.partsOfSpeech : [];

  const allKnown = new Set<string>();
  if (ox) for (const p of Array.from(ox)) allKnown.add(p);
  if (cached.length > 0) for (const p of cached) allKnown.add(p);
  if (ev) for (const p of Array.from(ev)) allKnown.add(p);

  const inferredFromVi = inferPartOfSpeechFromCard({
    frontText: front,
    backText: back,
    partOfSpeech: null,
    exampleSentence: exampleEn,
  });

  // If current POS is attested in ANY dictionary (e.g. EVDict knows "drain" is noun, "wire" is verb) AND aligns with Vietnamese meaning, preserve it!
  if (normCurrent && allKnown.has(normCurrent) && inferredFromVi === normCurrent) {
    return normCurrent;
  }

  const allowed = new Set<string>();
  if (ox) for (const p of Array.from(ox)) allowed.add(p);
  if (cached.length > 0) for (const p of cached) allowed.add(p);
  if (allowed.size === 0 && ev) for (const p of Array.from(ev)) allowed.add(p);

  // If Oxford 5K / dictCache specifically knows this word and current POS is NOT attested there, fix it!
  const strongTrusted = ox && ox.size > 0 ? ox : allowed;

  if (normCurrent && strongTrusted.size > 0 && !strongTrusted.has(normCurrent)) {
    // 1) Morphological strong signals
    if (/(?:tion|sion|ment|ness|ity|ship|ance|ence|ism|ist)$/.test(frontLower) && strongTrusted.has('noun')) {
      return 'noun';
    }
    if (frontLower.endsWith('ly') && !ADJECTIVES_ENDING_IN_LY.has(frontLower) && strongTrusted.has('adverb')) {
      return 'adverb';
    }
    if (/(?:able|ible|ous|ful|less|ive|al|ic)$/.test(frontLower) && strongTrusted.has('adjective')) {
      return 'adjective';
    }

    // 2) Vietnamese meaning inference if in strongTrusted
    const inferred = inferPartOfSpeechFromCard({
      frontText: front,
      backText: back,
      partOfSpeech: null,
      exampleSentence: exampleEn,
    });
    if (strongTrusted.has(inferred)) {
      return inferred;
    }

    // 3) Priority from strongTrusted
    for (const pref of ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'determiner', 'pronoun', 'interjection']) {
      if (strongTrusted.has(pref)) return pref;
    }
  }

  // Even when not in Oxford 5K (e.g. specialized Mindmap nouns like kayak, kale, earring, sunglasses, buckle, scarf)
  if (!normCurrent || !CANONICAL_POS_SET.has(normCurrent)) {
    if (allowed.size > 0) {
      for (const pref of ['noun', 'verb', 'adjective', 'adverb']) {
        if (allowed.has(pref)) return pref;
      }
    }
    return inferPartOfSpeechFromCard({
      frontText: front,
      backText: back,
      partOfSpeech: currentPos,
      exampleSentence: exampleEn,
    });
  }

  // Catch obvious Mindmap POS mislabels where EVDict/dictCache disagrees (e.g. earring=verb, gloves=adj, buckle=adj, scarf=verb)
  if (allowed.size > 0 && !allowed.has(normCurrent)) {
    const inferred = inferPartOfSpeechFromCard({
      frontText: front,
      backText: back,
      partOfSpeech: null,
      exampleSentence: exampleEn,
    });
    if (allowed.has(inferred)) return inferred;
    for (const pref of ['noun', 'verb', 'adjective', 'adverb']) {
      if (allowed.has(pref)) return pref;
    }
  }

  // Catch clear -ly adverbs mislabeled as adjective/verb (e.g. moderately, overwhelmingly)
  if (
    frontLower.endsWith('ly') &&
    !ADJECTIVES_ENDING_IN_LY.has(frontLower) &&
    (normCurrent === 'adjective' || normCurrent === 'verb') &&
    (!allowed.size || allowed.has('adverb'))
  ) {
    return 'adverb';
  }

  return normCurrent;
}

function valuesDiffer(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    const arrA = Array.isArray(a) ? a : [];
    const arrB = Array.isArray(b) ? b : [];
    if (arrA.length !== arrB.length) return true;
    return arrA.some((v, idx) => v !== arrB[idx]);
  }
  return (a ?? null) !== (b ?? null);
}

async function main(): Promise<void> {
  const backupPath = getLatestBackupPath();
  console.log(`Đang đọc bản sao lưu: ${backupPath}`);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf-8')) as {
    decks: BackupDeck[];
    cards: BackupCard[];
  };

  const oxfordPos = loadOxford5kPos();
  const evDict = loadEvDict();
  const dictCache = loadDictCache();

  console.log(
    `Đã nạp nguồn đối chiếu: Oxford 5K (${oxfordPos.size} từ), EVDict (${evDict.size} từ), Dict-Cache (${Object.keys(dictCache).length} từ).`
  );

  const deckById = new Map<string, BackupDeck>();
  for (const d of backup.decks) deckById.set(d.id, d);

  const fixes: Record<string, CardFixEntry> = {};
  let totalUpdates = 0;

  for (const card of backup.cards) {
    const deck = deckById.get(card.deck_id);
    if (!deck) continue;

    const before: CardMutableFields = {
      front_text: card.front_text,
      back_text: card.back_text,
      part_of_speech: card.part_of_speech,
      ipa: card.ipa,
      example_sentence: card.example_sentence,
      example_translation: card.example_translation,
      synonyms: Array.isArray(card.synonyms) ? [...card.synonyms] : [],
      usage_note: card.usage_note,
      position: card.position,
    };

    const next: CardMutableFields = {
      ...before,
      synonyms: [...before.synonyms],
    };
    const reasons: string[] = [];

    // ── Tier 1: Curated Lexicographer Overrides ──
    const idOverride = CURATED_CARD_OVERRIDES_BY_ID[card.id];
    let posLockedByOverride = false;
    let exampleLockedByOverride = false;
    let ipaLockedByOverride = false;
    if (idOverride) {
      Object.assign(next, idOverride.patch);
      reasons.push(idOverride.reason);
      if ('part_of_speech' in idOverride.patch) posLockedByOverride = true;
      if ('example_sentence' in idOverride.patch) exampleLockedByOverride = true;
      if ('ipa' in idOverride.patch) ipaLockedByOverride = true;
    } else {
      const frontOverride = CURATED_BY_FRONT_LOWER[card.front_text.trim().toLowerCase()];
      if (frontOverride && (!frontOverride.match || frontOverride.match(card))) {
        Object.assign(next, frontOverride.patch);
        reasons.push(frontOverride.reason);
        if ('part_of_speech' in frontOverride.patch) posLockedByOverride = true;
        if ('example_sentence' in frontOverride.patch) exampleLockedByOverride = true;
        if ('ipa' in frontOverride.patch) ipaLockedByOverride = true;
      }
    }

    // ── Tier 2: Normalize front_text & back_text formatting ──
    const trimmedFront = next.front_text.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
    if (trimmedFront !== next.front_text) {
      next.front_text = trimmedFront;
      reasons.push('Chuẩn hóa khoảng trắng front_text');
    }

    const cleanedBack = cleanBackTextFormatting(next.back_text);
    if (cleanedBack !== next.back_text) {
      next.back_text = cleanedBack;
      reasons.push('Làm sạch định dạng dấu ngoặc/khoảng trắng back_text');
    }

    // ── Tier 3: Normalize part_of_speech across all 6,784 cards ──
    if (!posLockedByOverride) {
      const resolvedPos = resolveBestPos(
        next.front_text,
        next.back_text,
        next.part_of_speech,
        next.example_sentence,
        oxfordPos,
        evDict,
        dictCache
      );
      if (resolvedPos !== next.part_of_speech) {
        next.part_of_speech = resolvedPos;
        reasons.push(`Chuẩn hóa từ loại (${before.part_of_speech ?? 'trống'} → ${resolvedPos})`);
      }
    }

    // Check current issues after Tier 1-3
    const dictEntry = dictCache[next.front_text.toLowerCase()] ?? null;
    const preIssues = validateFlashcardQuality(next, deck, dictEntry);
    const issueCodes = new Set(preIssues.map((i) => i.code));

    // ── Tier 4: Fix IPA (missing, fake respelling, invalid chars, nested brackets, slashes) ──
    if (
      !ipaLockedByOverride &&
      (issueCodes.has('MISSING_IPA') ||
        issueCodes.has('EMPTY_IPA') ||
        issueCodes.has('IPA_FAKE_RESPELLING') ||
        issueCodes.has('IPA_INVALID_CHARS') ||
        issueCodes.has('IPA_NESTED_BRACKETS') ||
        issueCodes.has('IPA_MISSING_SLASHES') ||
        issueCodes.has('IPA_DOUBLE_SLASH'))
    ) {
      const onlyFormatting =
        !issueCodes.has('MISSING_IPA') &&
        !issueCodes.has('EMPTY_IPA') &&
        !issueCodes.has('IPA_FAKE_RESPELLING');

      let fixedIpa: string | null = null;
      if (onlyFormatting && next.ipa) {
        fixedIpa = normalizeEvIpa(next.ipa);
      } else {
        fixedIpa = resolveStandardIpa(next.front_text, next.ipa, dictCache, evDict);
      }
      if (fixedIpa && fixedIpa !== next.ipa) {
        next.ipa = fixedIpa;
        reasons.push('Chuẩn hóa phiên âm IPA Anh–Mỹ');
      }
    }

    // ── Tier 5: Fix Example Sentence & Translation (template spam, missing EN/VI, missing target word, untranslated VI, punctuation/capitalization) ──
    const needsFullExampleRebuild =
      !exampleLockedByOverride &&
      (issueCodes.has('MISSING_EXAMPLE_EN') ||
        issueCodes.has('MISSING_EXAMPLE_VI') ||
        issueCodes.has('EXAMPLE_EN_TEMPLATE_SPAM') ||
        issueCodes.has('EXAMPLE_VI_TEMPLATE_SPAM') ||
        issueCodes.has('EXAMPLE_EN_MISSING_WORD') ||
        issueCodes.has('EXAMPLE_VI_UNTRANSLATED') ||
        issueCodes.has('EXAMPLE_VI_HAS_ENGLISH') ||
        issueCodes.has('UNBALANCED_BRACKETS') ||
        issueCodes.has('EXAMPLE_VI_LENGTH_ANOMALY'));

    if (needsFullExampleRebuild) {
      const composed = composeNaturalBilingualExample(
        card.id,
        next.front_text,
        next.back_text,
        next.part_of_speech ?? 'noun',
        deck
      );
      next.example_sentence = composed.en;
      next.example_translation = composed.vi;
      reasons.push('Thay bằng câu ví dụ song ngữ tự nhiên đúng ngữ cảnh Deck');
    } else {
      // Fix minor capitalization, NBSP, and end punctuation on valid existing examples
      if (next.example_sentence) {
        const cleanEn = capitalizeAndPunctuate(next.example_sentence);
        if (cleanEn !== next.example_sentence) {
          next.example_sentence = cleanEn;
          reasons.push('Chuẩn hóa viết hoa đầu câu & dấu kết câu example_sentence');
        }
      }
      if (next.example_translation) {
        const cleanVi = capitalizeAndPunctuate(next.example_translation);
        if (cleanVi !== next.example_translation) {
          next.example_translation = cleanVi;
        }
      }
    }

    // Guarantee example_sentence contains target word
    if (
      next.example_sentence &&
      !sentenceContainsTargetWord(next.example_sentence, next.front_text)
    ) {
      const composed = composeNaturalBilingualExample(
        card.id,
        next.front_text,
        next.back_text,
        next.part_of_speech ?? 'noun',
        deck
      );
      next.example_sentence = composed.en;
      next.example_translation = composed.vi;
      reasons.push('Đảm bảo câu ví dụ chứa chính xác từ khóa front_text');
    }

    // ── Tier 6: Clean Synonyms ──
    const flattenedSyns: string[] = [];
    for (const s of next.synonyms) {
      for (const part of String(s ?? '').split(/[,;|]/)) {
        const clean = part.trim();
        if (clean) flattenedSyns.push(clean);
      }
    }
    const cleanedSyns = cleanSynonymsForCard({
      frontText: next.front_text,
      partOfSpeech: next.part_of_speech ?? 'noun',
      synonyms: flattenedSyns,
    });
    if (valuesDiffer(next.synonyms, cleanedSyns)) {
      next.synonyms = cleanedSyns;
      reasons.push('Làm sạch danh sách từ đồng nghĩa (synonyms)');
    }

    // ── Tier 7: Clean usage_note NBSP / stray truncation ──
    if (next.usage_note) {
      const cleanNote = next.usage_note.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleanNote !== next.usage_note) {
        next.usage_note = cleanNote;
        reasons.push('Chuẩn hóa khoảng trắng usage_note');
      }
    }

    // Check if any field actually changed
    const changedBefore: Partial<CardMutableFields> = {};
    const changedAfter: Partial<CardMutableFields> = {};
    let hasAnyChange = false;
    for (const k of [
      'front_text',
      'back_text',
      'part_of_speech',
      'ipa',
      'example_sentence',
      'example_translation',
      'synonyms',
      'usage_note',
    ] as Array<keyof CardMutableFields>) {
      if (valuesDiffer(before[k], next[k])) {
        (changedBefore as Record<string, unknown>)[k] = before[k];
        (changedAfter as Record<string, unknown>)[k] = next[k];
        hasAnyChange = true;
      }
    }

    if (hasAnyChange) {
      totalUpdates += 1;
      fixes[card.id] = {
        card_id: card.id,
        deck_id: card.deck_id,
        deck_slug: deck.slug,
        action: 'update',
        before: { front_text: before.front_text, ...changedBefore },
        after: changedAfter,
        reasons: Array.from(new Set(reasons)),
      };
    }
  }

  const outDir = path.resolve(process.cwd(), 'scripts', 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'flashcard-fixes.json');

  const payload: FlashcardFixesFile = {
    generated_at: new Date().toISOString(),
    summary: {
      total_updates: totalUpdates,
      total_duplicate_deletes: 0,
    },
    fixes,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`\n✔ Đã tạo bộ dữ liệu sửa chuẩn: ${outPath}`);
  console.log(`  - Tổng số thẻ cần cập nhật: ${totalUpdates} / ${backup.cards.length}`);
}

main().catch((err) => {
  console.error('✖ build-flashcard-fixes lỗi:', err);
  process.exit(1);
});

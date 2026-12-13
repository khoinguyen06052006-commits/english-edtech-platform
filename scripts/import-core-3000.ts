import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { config as loadEnv } from 'dotenv';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../src/infrastructure/supabase/database.types';
import { PartOfSpeech } from '../src/core/entities/flashcard.entity';

loadEnv({ path: '.env.local' });
loadEnv();

// ----------------------------------------------------------------------------
// 1. CONSTANTS & TYPES
// ----------------------------------------------------------------------------

type CoreCEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
type NormalizedPos = PartOfSpeech;

const CORE_LEVELS: CoreCEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

// Balanced distribution summing to 1.00 across A1 -> C1 (~700/700/650/550/400 at 3,000 words)
const LEVEL_QUOTA_WEIGHTS: Record<CoreCEFRLevel, number> = {
  A1: 700 / 3000,
  A2: 700 / 3000,
  B1: 650 / 3000,
  B2: 550 / 3000,
  C1: 400 / 3000,
};

const SOURCE_URLS = {
  oxford5k:
    'https://raw.githubusercontent.com/nalgeon/words/main/data/oxford-5k.csv',
  ngsl: 'https://raw.githubusercontent.com/koba-ninkigumi/ngsl/master/NGSL-1.01.csv',
  dnizfor:
    'https://raw.githubusercontent.com/dnizfor/vocabulary-flashcard-dataset/main/data/data.json',
  manhminnoEnVi:
    'https://raw.githubusercontent.com/manhminno/English-Vietnamese-Dictionary/master/data/english-vietnamese.txt',
} as const;

const CACHE_DIR = path.join(process.cwd(), 'scripts', '.cache');
const CHECKPOINT_FILE = path.join(CACHE_DIR, 'import-core-3000-state.json');

interface WordCandidate {
  word: string;
  key: string;
  level: CoreCEFRLevel;
  posHint: NormalizedPos | null;
  ngslRank: number | null;
  sourcePriority: number;
}

interface BilingualExample {
  en: string;
  vi: string;
  isSentence: boolean;
}

interface ManhminnoEntry {
  ipa: string | null;
  meaningsByPos: Partial<Record<NormalizedPos, string>>;
  generalMeaning: string | null;
  examples: BilingualExample[];
}

interface DnizforEntry {
  word: string;
  level: CoreCEFRLevel | null;
  pos: NormalizedPos | null;
  viMean: string;
  enMean: string | null;
}

interface PlannedDeck {
  slug: string;
  title: string;
  description: string;
  cefrLevel: CoreCEFRLevel;
  partNumber: number;
  words: Array<{
    word: string;
    level: CoreCEFRLevel;
    posHint: NormalizedPos | null;
    ngslRank: number | null;
  }>;
}

interface ImportCheckpointState {
  version: 1;
  createdAt: string;
  updatedAt: string;
  limit: number;
  chunkSize: number;
  levels: CoreCEFRLevel[];
  decks: PlannedDeck[];
  completedSlugs: string[];
}

interface DictionaryApiMeaning {
  partOfSpeech?: string;
  synonyms?: string[];
  definitions?: Array<{
    definition?: string;
    example?: string;
    synonyms?: string[];
  }>;
}

interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{
    text?: string;
    audio?: string;
  }>;
  meanings?: DictionaryApiMeaning[];
}

interface EnrichedCardRecord {
  front_text: string;
  back_text: string;
  part_of_speech: NormalizedPos;
  ipa: string | null;
  example_sentence: string | null;
  example_translation: string | null;
  synonyms: string[];
  usage_note: string;
  audio_url: string | null;
}

interface TranslatorStatus {
  disabled: boolean;
  reason: string | null;
  apiTranslatedCount: number;
  cache: Map<string, string>;
}

// ----------------------------------------------------------------------------
// 2. STRING, NORMALIZATION & HTTP HELPERS
// ----------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeWordKey(word: string): string {
  return word.trim().replace(/\s+/g, ' ').toLowerCase();
}

function isValidVocabularyWord(raw: string): boolean {
  const cleaned = normalizeWordKey(raw);
  if (cleaned.length < 2 || cleaned.length > 40) return false;
  return /^[a-z][a-z\s\-']*[a-z]$/i.test(cleaned);
}

function normalizeLevel(raw: string | undefined | null): CoreCEFRLevel | null {
  const upper = (raw ?? '').trim().toUpperCase();
  if (
    upper === 'A1' ||
    upper === 'A2' ||
    upper === 'B1' ||
    upper === 'B2' ||
    upper === 'C1'
  ) {
    return upper;
  }
  return null;
}

function levelOrderIndex(level: CoreCEFRLevel): number {
  return CORE_LEVELS.indexOf(level);
}

function normalizePartOfSpeech(
  raw: string | undefined | null,
  word?: string
): NormalizedPos {
  const s = (raw ?? '').trim().toLowerCase();
  if (s.includes('phrasal') || s.includes('cụm động từ')) return 'phrasal_verb';
  if (s.includes('collocation') || s.includes('kết hợp từ')) return 'collocation';
  if (s.includes('idiom') || s.includes('thành ngữ')) return 'idiom';
  if (s.includes('prep') || s.includes('giới từ')) return 'preposition';
  if (s.includes('conj') || s.includes('liên từ')) return 'conjunction';
  if (s.includes('pron') || s.includes('đại từ')) return 'pronoun';
  if (s.includes('interj') || s.includes('thán từ') || s.includes('exclamation')) {
    return 'interjection';
  }
  if (s.includes('det') || s.includes('article') || s.includes('hạn định') || s.includes('mạo từ')) {
    return 'determiner';
  }
  if (s.includes('adv') || s.includes('phó từ') || s.includes('trạng từ')) {
    return 'adverb';
  }
  if (s.includes('adj') || s.includes('tính từ')) return 'adjective';
  if (s.includes('verb') || s.includes('động từ')) return 'verb';
  if (s.includes('noun') || s.includes('danh từ')) return 'noun';
  if (word && word.trim().includes(' ')) return 'phrase';
  return 'phrase';
}

function formatIpa(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw
    .trim()
    .split(',')[0]
    ?.trim()
    .replace(/'/g, 'ˈ');
  if (!trimmed) return null;
  const unwrapped = trimmed.replace(/^\/+|\/+$/g, '').trim();
  if (!unwrapped) return null;
  return `/${unwrapped}/`;
}

function formatSentenceCase(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  if (/[.!?]$/.test(capitalized)) return capitalized;
  return `${capitalized}.`;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m${secs.toString().padStart(2, '0')}s`;
}

function renderProgressBar(params: {
  completedDecks: number;
  sessionProcessedDecks: number;
  totalDecks: number;
  totalCardsDone: number;
  targetCards: number;
  label: string;
  startedAtMs: number;
}) {
  const width = 26;
  const ratio =
    params.totalDecks > 0 ? params.completedDecks / params.totalDecks : 1;
  const filled = Math.round(ratio * width);
  const bar = `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, width - filled))}`;
  const pct = Math.round(ratio * 100);

  const elapsed = Date.now() - params.startedAtMs;
  const remainingDecks = Math.max(0, params.totalDecks - params.completedDecks);
  const eta =
    params.sessionProcessedDecks > 0
      ? formatDuration((elapsed / params.sessionProcessedDecks) * remainingDecks)
      : '--';

  const line = `[${bar}] ${params.completedDecks}/${params.totalDecks} (${pct}%) | Cards: ${params.totalCardsDone}/${params.targetCards} | ETA: ${eta} | ${params.label}`;

  if (process.stdout.isTTY) {
    process.stdout.write(`\r\x1b[K${line.slice(0, process.stdout.columns || 120)}`);
  } else {
    console.log(line);
  }
}

async function fetchWithRetry(
  url: string,
  options?: {
    timeoutMs?: number;
    maxRetries?: number;
    accept404?: boolean;
  }
): Promise<Response> {
  const timeoutMs = options?.timeoutMs ?? 12000;
  const maxRetries = options?.maxRetries ?? 3;
  const accept404 = options?.accept404 ?? false;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'LinguaCore-EdTech-Importer/1.0',
          Accept: 'application/json, text/plain, */*',
        },
      });
      clearTimeout(timer);

      if (res.ok || (accept404 && res.status === 404)) {
        return res;
      }

      if (res.status === 429 || res.status >= 500) {
        const retryAfterHeader = res.headers.get('retry-after');
        const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
        const backoffMs =
          !Number.isNaN(retryAfterSec) && retryAfterSec > 0
            ? Math.min(20000, retryAfterSec * 1000)
            : (res.status === 429 ? 2500 : 1000) * Math.pow(2, attempt - 1) +
              Math.floor(Math.random() * 400);

        if (attempt < maxRetries) {
          await sleep(backoffMs);
          continue;
        }
      }

      throw new Error(`HTTP ${res.status} (${res.statusText})`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        const backoffMs =
          900 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 350);
        await sleep(backoffMs);
      }
    }
  }

  throw lastError ?? new Error(`Fetch thất bại cho ${url}`);
}

async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= items.length) break;
      results[current] = await worker(items[current]!, current);
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

// ----------------------------------------------------------------------------
// 3. CACHED OPEN-SOURCE DOWNLOADERS & PARSERS
// ----------------------------------------------------------------------------

async function loadCachedOrDownload(params: {
  fileName: string;
  url: string;
  refresh: boolean;
  label: string;
}): Promise<string> {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const filePath = path.join(CACHE_DIR, params.fileName);

  if (!params.refresh && fs.existsSync(filePath)) {
    const stat = fs.statSync(filePath);
    if (stat.size > 0) {
      return fs.readFileSync(filePath, 'utf8');
    }
  }

  console.log(`⬇️  Đang tải ${params.label}...`);
  const res = await fetchWithRetry(params.url, {
    timeoutMs: 45000,
    maxRetries: 3,
  });
  const text = await res.text();
  if (!text.trim()) {
    throw new Error(`Tệp tải về rỗng: ${params.url}`);
  }
  fs.writeFileSync(filePath, text, 'utf8');
  return text;
}

function parseNgslRanks(csvText: string): {
  rankMap: Map<string, number>;
  orderedWords: string[];
} {
  const rankMap = new Map<string, number>();
  const orderedWords: string[] = [];

  const lines = csvText.split(/\r?\n/);
  let rank = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const firstComma = trimmed.indexOf(',');
    const headword = (
      firstComma >= 0 ? trimmed.slice(0, firstComma) : trimmed
    ).trim();
    const key = normalizeWordKey(headword);
    if (!isValidVocabularyWord(key)) continue;

    rank += 1;
    if (!rankMap.has(key)) {
      rankMap.set(key, rank);
      orderedWords.push(headword.trim());
    }
  }

  return { rankMap, orderedWords };
}

function parseOxford5kCsv(
  csvText: string,
  ngslRanks: Map<string, number>
): Map<string, WordCandidate> {
  const map = new Map<string, WordCandidate>();
  const lines = csvText.split(/\r?\n/);
  let seq = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('word,')) continue;

    const parts = trimmed.split(',');
    if (parts.length < 3) continue;

    const rawWord = parts[0]?.trim() ?? '';
    const level = normalizeLevel(parts[1]);
    const rawPos = parts[2]?.trim() ?? '';

    if (!level || !isValidVocabularyWord(rawWord)) continue;

    seq += 1;
    const key = normalizeWordKey(rawWord);
    const posHint = rawPos ? normalizePartOfSpeech(rawPos, rawWord) : null;
    const ngslRank = ngslRanks.get(key) ?? null;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        word: key,
        key,
        level,
        posHint,
        ngslRank,
        sourcePriority: 10000 + seq,
      });
    } else if (levelOrderIndex(level) < levelOrderIndex(existing.level)) {
      existing.level = level;
      if (posHint) existing.posHint = posHint;
    }
  }

  return map;
}

function parseDnizforJson(rawJson: string): Map<string, DnizforEntry> {
  const map = new Map<string, DnizforEntry>();
  const parsed = JSON.parse(rawJson) as Array<{
    word?: string;
    level?: string;
    type?: string;
    mean?: string;
    translations?: Array<{ language?: string; translation?: string }>;
  }>;

  if (!Array.isArray(parsed)) return map;

  for (const item of parsed) {
    if (!item.word || !isValidVocabularyWord(item.word)) continue;
    const key = normalizeWordKey(item.word);
    const viObj = item.translations?.find((t) => t.language === 'vi');
    const viMean = viObj?.translation?.trim();
    if (!viMean) continue;

    if (!map.has(key)) {
      map.set(key, {
        word: key,
        level: normalizeLevel(item.level),
        pos: item.type ? normalizePartOfSpeech(item.type, key) : null,
        viMean,
        enMean: item.mean?.trim() ?? null,
      });
    }
  }

  return map;
}

function cleanManhminnoMeaningLine(rawLine: string): string | null {
  let text = rawLine.replace(/^-\s*/, '').trim();
  if (!text) return null;

  // Skip cross-references like "(như) ..." or "(xem) ..."
  if (/^\((như|xem|cũng|viết tắt)/i.test(text)) return null;

  // Skip purely domain-specific jargon unless nothing else exists
  text = text
    .replace(/^\(\([^)]*\)\s*\+?\s*[^)]*\)\s*/g, '')
    .replace(/^(\([^)]+\)\s*)+/g, '')
    .replace(/\(đ\)\s*$/g, '')
    .trim();

  if (!text || text.length < 2) return null;

  const clauses = text
    .split(/[;.]/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0 && !c.startsWith('('));

  if (clauses.length === 0) return null;

  let combined = clauses[0]!;
  if (clauses[1] && combined.length + clauses[1].length + 2 <= 78) {
    combined = `${combined}; ${clauses[1]}`;
  }

  if (combined.length > 90) {
    const subParts = combined.split(',').map((s) => s.trim());
    combined = subParts.slice(0, 2).join(', ').slice(0, 90).trim();
  }

  return combined || null;
}

function parseManhminnoDict(rawText: string): Map<string, ManhminnoEntry> {
  const dict = new Map<string, ManhminnoEntry>();
  const lines = rawText.split(/\r?\n/);

  let currentKey: string | null = null;
  let currentEntry: ManhminnoEntry | null = null;
  let currentPos: NormalizedPos | null = null;
  let ignoreSubBlock = false;

  const commitCurrent = () => {
    if (!currentKey || !currentEntry) return;
    if (!dict.has(currentKey)) {
      dict.set(currentKey, currentEntry);
      return;
    }
    // Keep main dictionary block; only fill missing IPA/meaning/examples from secondary blocks
    const existing = dict.get(currentKey)!;
    if (!existing.ipa && currentEntry.ipa) existing.ipa = currentEntry.ipa;
    if (!existing.generalMeaning && currentEntry.generalMeaning) {
      existing.generalMeaning = currentEntry.generalMeaning;
    }
    if (existing.examples.length === 0 && currentEntry.examples.length > 0) {
      existing.examples.push(...currentEntry.examples.slice(0, 2));
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('@')) {
      commitCurrent();

      const afterAt = line.slice(1).trim();
      const slashIdx = afterAt.indexOf('/');
      const rawHeadword = (
        slashIdx >= 0 ? afterAt.slice(0, slashIdx) : afterAt
      ).trim();
      const rawIpa = slashIdx >= 0 ? afterAt.slice(slashIdx).trim() : null;

      const key = normalizeWordKey(rawHeadword);
      if (isValidVocabularyWord(key)) {
        currentKey = key;
        currentEntry = {
          ipa: formatIpa(rawIpa),
          meaningsByPos: {},
          generalMeaning: null,
          examples: [],
        };
        currentPos = null;
        ignoreSubBlock = false;
      } else {
        currentKey = null;
        currentEntry = null;
      }
      continue;
    }

    if (!currentEntry) continue;

    if (line.startsWith('*')) {
      const posLabel = line.slice(1).trim().toLowerCase();
      // Deprioritize niche/archaic/military/law blocks if we already have general meaning
      if (
        posLabel.startsWith('(') &&
        (posLabel.includes('pháp lý') ||
          posLabel.includes('quân sự') ||
          posLabel.includes('kỹ thuật'))
      ) {
        ignoreSubBlock = true;
        continue;
      }
      ignoreSubBlock = false;
      currentPos = normalizePartOfSpeech(posLabel, currentKey ?? undefined);
      continue;
    }

    if (line.startsWith('-') && !ignoreSubBlock) {
      // Skip explicit tech-only jargon lines when we already captured a clean meaning
      if (/^-\s*\((Tech|Toán|Lý|Hoá|Sinh|Y học|Quân sự|Hàng hải)/i.test(line)) {
        if (currentEntry.generalMeaning) continue;
      }
      const cleaned = cleanManhminnoMeaningLine(line);
      if (!cleaned) continue;

      if (!currentEntry.generalMeaning) {
        currentEntry.generalMeaning = cleaned;
      }
      if (currentPos && !currentEntry.meaningsByPos[currentPos]) {
        currentEntry.meaningsByPos[currentPos] = cleaned;
      }
      continue;
    }

    if (line.startsWith('=') && currentEntry.examples.length < 4) {
      const plusIdx = line.indexOf('+');
      if (plusIdx <= 1) continue;

      const rawEn = line.slice(1, plusIdx).trim();
      const rawVi = line.slice(plusIdx + 1).trim().replace(/[;,]$/, '');

      if (
        rawEn.length < 8 ||
        rawEn.length > 160 ||
        rawVi.length < 4 ||
        rawEn.includes('...')
      ) {
        continue;
      }

      const wordCount = rawEn.split(/\s+/).length;
      const isSentence =
        wordCount >= 4 &&
        !/^(to|for|in|on|at|with|of)\s+[a-z]/i.test(rawEn);

      currentEntry.examples.push({
        en: isSentence ? formatSentenceCase(rawEn) : rawEn,
        vi: isSentence ? formatSentenceCase(rawVi) : rawVi,
        isSentence,
      });
    }
  }

  commitCurrent();
  return dict;
}

// ----------------------------------------------------------------------------
// 4. CEFR WORD SELECTION & RESUMABLE DECK PLANNER
// ----------------------------------------------------------------------------

function computeLevelQuotas(
  limit: number,
  selectedLevels: CoreCEFRLevel[]
): Record<CoreCEFRLevel, number> {
  const quotas: Record<CoreCEFRLevel, number> = {
    A1: 0,
    A2: 0,
    B1: 0,
    B2: 0,
    C1: 0,
  };

  let weightSum = 0;
  for (const lvl of selectedLevels) {
    weightSum += LEVEL_QUOTA_WEIGHTS[lvl];
  }

  let allocated = 0;
  selectedLevels.forEach((lvl, idx) => {
    if (idx === selectedLevels.length - 1) {
      quotas[lvl] = Math.max(0, limit - allocated);
    } else {
      const rawQuota = Math.round(
        (limit * LEVEL_QUOTA_WEIGHTS[lvl]) / (weightSum || 1)
      );
      quotas[lvl] = rawQuota;
      allocated += rawQuota;
    }
  });

  return quotas;
}

function buildCoreDeckPlan(params: {
  limit: number;
  chunkSize: number;
  selectedLevels: CoreCEFRLevel[];
  oxfordMap: Map<string, WordCandidate>;
  ngsl: { rankMap: Map<string, number>; orderedWords: string[] };
  dnizforMap: Map<string, DnizforEntry>;
  existingGlobalWords: Set<string>;
  existingCoreDecks: Array<{
    slug: string;
    cefrLevel: CoreCEFRLevel;
    partNumber: number;
    existingWords: Set<string>;
  }>;
}): PlannedDeck[] {
  const pools: Record<CoreCEFRLevel, WordCandidate[]> = {
    A1: [],
    A2: [],
    B1: [],
    B2: [],
    C1: [],
  };

  const addedKeys = new Set<string>();
  params.existingGlobalWords.forEach((k) => addedKeys.add(k));

  // 1. Primary source: Oxford 5000 CEFR-tagged words
  params.oxfordMap.forEach((candidate) => {
    if (addedKeys.has(candidate.key)) return;
    if (params.selectedLevels.indexOf(candidate.level) === -1) return;
    addedKeys.add(candidate.key);
    pools[candidate.level].push(candidate);
  });

  // 2. Supplemental CEFR source: dnizfor dataset (3,357 words)
  let fallbackSeq = 50000;
  params.dnizforMap.forEach((entry) => {
    if (!entry.level || addedKeys.has(entry.word)) return;
    if (params.selectedLevels.indexOf(entry.level) === -1) return;
    addedKeys.add(entry.word);
    fallbackSeq += 1;
    pools[entry.level].push({
      word: entry.word,
      key: entry.word,
      level: entry.level,
      posHint: entry.pos,
      ngslRank: params.ngsl.rankMap.get(entry.word) ?? null,
      sourcePriority: fallbackSeq,
    });
  });

  // 3. Supplemental high-frequency words from NGSL mapped by frequency band
  params.ngsl.orderedWords.forEach((rawWord, idx) => {
    const key = normalizeWordKey(rawWord);
    if (addedKeys.has(key)) return;
    const rank = idx + 1;
    const inferredLevel: CoreCEFRLevel =
      rank <= 600
        ? 'A1'
        : rank <= 1200
        ? 'A2'
        : rank <= 1850
        ? 'B1'
        : rank <= 2400
        ? 'B2'
        : 'C1';
    if (params.selectedLevels.indexOf(inferredLevel) === -1) return;
    addedKeys.add(key);
    pools[inferredLevel].push({
      word: key,
      key,
      level: inferredLevel,
      posHint: null,
      ngslRank: rank,
      sourcePriority: 80000 + rank,
    });
  });

  // Sort each level pool: NGSL frequency rank first, then dnizfor availability, then source order
  for (const level of params.selectedLevels) {
    pools[level].sort((a, b) => {
      const aRank = a.ngslRank ?? Number.MAX_SAFE_INTEGER;
      const bRank = b.ngslRank ?? Number.MAX_SAFE_INTEGER;
      if (aRank !== bRank) return aRank - bRank;

      const aInDict = params.dnizforMap.has(a.key) ? 0 : 1;
      const bInDict = params.dnizforMap.has(b.key) ? 0 : 1;
      if (aInDict !== bInDict) return aInDict - bInDict;

      return a.sourcePriority - b.sourcePriority;
    });
  }

  // Allocate up to `limit` words across selected CEFR levels
  const quotas = computeLevelQuotas(params.limit, params.selectedLevels);
  const selectedByLevel: Record<CoreCEFRLevel, WordCandidate[]> = {
    A1: [],
    A2: [],
    B1: [],
    B2: [],
    C1: [],
  };

  let totalSelected = 0;
  for (const level of params.selectedLevels) {
    const take = pools[level].slice(0, quotas[level]);
    selectedByLevel[level] = take;
    totalSelected += take.length;
  }

  // Top up any shortfall up to `limit` from remaining unused candidates
  if (totalSelected < params.limit) {
    for (const level of params.selectedLevels) {
      if (totalSelected >= params.limit) break;
      const already = selectedByLevel[level].length;
      const remainingPool = pools[level].slice(already);
      const needed = params.limit - totalSelected;
      const extra = remainingPool.slice(0, needed);
      selectedByLevel[level].push(...extra);
      totalSelected += extra.length;
    }
  }

  // Determine existing incomplete decks / next part numbers per level
  const plannedDecks: PlannedDeck[] = [];

  for (const level of params.selectedLevels) {
    const words = selectedByLevel[level];
    if (words.length === 0) continue;

    const levelExisting = params.existingCoreDecks
      .filter((d) => d.cefrLevel === level)
      .sort((a, b) => a.partNumber - b.partNumber);

    let cursor = 0;
    let maxPart = 0;

    for (const ex of levelExisting) {
      if (ex.partNumber > maxPart) maxPart = ex.partNumber;
      const remainingSlots = Math.max(0, params.chunkSize - ex.existingWords.size);
      if (remainingSlots > 0 && cursor < words.length) {
        const slice = words.slice(cursor, cursor + remainingSlots);
        cursor += slice.length;
        plannedDecks.push({
          slug: ex.slug,
          title: `Core Vocabulary ${level} - Part ${ex.partNumber}`,
          description: `Bộ từ vựng tiếng Anh cốt lõi tần suất cao trình độ ${level} (Phần ${ex.partNumber}), tổng hợp chuẩn CEFR/NGSL kèm phát âm IPA, ví dụ và nghĩa tiếng Việt.`,
          cefrLevel: level,
          partNumber: ex.partNumber,
          words: slice.map((w) => ({
            word: w.word,
            level: w.level,
            posHint: w.posHint,
            ngslRank: w.ngslRank,
          })),
        });
      }
    }

    let nextPart = maxPart + 1;
    while (cursor < words.length) {
      const slice = words.slice(cursor, cursor + params.chunkSize);
      cursor += slice.length;
      const partNumber = nextPart;
      nextPart += 1;

      plannedDecks.push({
        slug: `core-vocabulary-${level.toLowerCase()}-part-${partNumber}`,
        title: `Core Vocabulary ${level} - Part ${partNumber}`,
        description: `Bộ ${slice.length} từ vựng tiếng Anh cốt lõi tần suất cao trình độ ${level} (Phần ${partNumber}), tổng hợp chuẩn CEFR/NGSL kèm phát âm IPA, ví dụ và nghĩa tiếng Việt.`,
        cefrLevel: level,
        partNumber,
        words: slice.map((w) => ({
          word: w.word,
          level: w.level,
          posHint: w.posHint,
          ngslRank: w.ngslRank,
        })),
      });
    }
  }

  return plannedDecks;
}

// ----------------------------------------------------------------------------
// 5. DICTIONARYAPI + FREE OPEN VIETNAMESE TRANSLATION ENRICHMENT
// ----------------------------------------------------------------------------

async function translateEnToViFree(
  text: string,
  translator: TranslatorStatus,
  email?: string
): Promise<string | null> {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;

  const cached = translator.cache.get(normalized);
  if (cached) return cached;

  if (translator.disabled) return null;

  const params = new URLSearchParams({
    q: normalized,
    langpair: 'en|vi',
  });
  if (email && email.includes('@')) {
    params.set('de', email);
  }

  const url = `https://api.mymemory.translated.net/get?${params.toString()}`;

  try {
    const res = await fetchWithRetry(url, { timeoutMs: 10000, maxRetries: 2 });
    const data = (await res.json()) as {
      responseStatus?: number;
      responseDetails?: string;
      responseData?: { translatedText?: string };
    };

    const translated = data?.responseData?.translatedText?.trim() ?? '';
    const upper = translated.toUpperCase();

    if (
      data?.responseStatus === 429 ||
      upper.includes('MYMEMORY WARNING') ||
      upper.includes('QUERY LENGTH LIMIT') ||
      upper.includes('PLEASE SELECT TWO DISTINCT LANGUAGES')
    ) {
      translator.disabled = true;
      translator.reason =
        data?.responseDetails || 'Đã chạm hạn mức miễn phí tạm thời của MyMemory API';
      return null;
    }

    if (
      !translated ||
      normalizeWordKey(translated) === normalizeWordKey(normalized)
    ) {
      return null;
    }

    translator.apiTranslatedCount += 1;
    translator.cache.set(normalized, translated);
    return translated;
  } catch {
    return null;
  }
}

async function fetchDictionaryApi(
  word: string,
  delayMs: number
): Promise<DictionaryApiEntry[] | null> {
  if (delayMs > 0) {
    await sleep(delayMs);
  }

  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  try {
    const res = await fetchWithRetry(url, {
      timeoutMs: 10000,
      maxRetries: 4,
      accept404: true,
    });
    if (res.status === 404) {
      return null;
    }
    const json = (await res.json()) as unknown;
    if (!Array.isArray(json) || json.length === 0) {
      return null;
    }
    return json as DictionaryApiEntry[];
  } catch {
    return null;
  }
}

function extractDictionaryMetadata(
  entries: DictionaryApiEntry[] | null,
  word: string,
  posHint: NormalizedPos | null
): {
  ipa: string | null;
  audioUrl: string | null;
  pos: NormalizedPos | null;
  exampleSentence: string | null;
  englishDefinition: string | null;
  synonyms: string[];
} {
  if (!entries || entries.length === 0) {
    return {
      ipa: null,
      audioUrl: null,
      pos: posHint,
      exampleSentence: null,
      englishDefinition: null,
      synonyms: [],
    };
  }

  let ipa: string | null = null;
  let audioUrl: string | null = null;

  // Prefer US phonetic text & audio first
  for (const entry of entries) {
    for (const p of entry.phonetics ?? []) {
      const audio = p.audio?.trim() ?? '';
      const text = formatIpa(p.text);
      if (audio.includes('-us.') && text && !ipa) {
        ipa = text;
      }
      if (audio.includes('-us.') && audio.startsWith('https://') && !audioUrl) {
        audioUrl = audio;
      }
    }
  }

  if (!ipa) {
    for (const entry of entries) {
      if (entry.phonetic) {
        ipa = formatIpa(entry.phonetic);
        if (ipa) break;
      }
      for (const p of entry.phonetics ?? []) {
        const text = formatIpa(p.text);
        if (text) {
          ipa = text;
          break;
        }
      }
      if (ipa) break;
    }
  }

  if (!audioUrl) {
    for (const entry of entries) {
      for (const p of entry.phonetics ?? []) {
        const audio = p.audio?.trim() ?? '';
        if (audio.startsWith('https://')) {
          audioUrl = audio;
          break;
        }
      }
      if (audioUrl) break;
    }
  }

  const allMeanings: DictionaryApiMeaning[] = [];
  for (const entry of entries) {
    for (const m of entry.meanings ?? []) {
      allMeanings.push(m);
    }
  }

  // Pick best meaning: prefer posHint with an example, then any with example, then matching posHint
  let chosenMeaning: DictionaryApiMeaning | null = null;
  if (posHint) {
    chosenMeaning =
      allMeanings.find(
        (m) =>
          normalizePartOfSpeech(m.partOfSpeech, word) === posHint &&
          m.definitions?.some((d) => Boolean(d.example?.trim()))
      ) ?? null;
  }
  if (!chosenMeaning) {
    chosenMeaning =
      allMeanings.find((m) =>
        m.definitions?.some((d) => Boolean(d.example?.trim()))
      ) ?? null;
  }
  if (!chosenMeaning && posHint) {
    chosenMeaning =
      allMeanings.find(
        (m) => normalizePartOfSpeech(m.partOfSpeech, word) === posHint
      ) ?? null;
  }
  if (!chosenMeaning) {
    chosenMeaning = allMeanings[0] ?? null;
  }

  const pos = chosenMeaning?.partOfSpeech
    ? normalizePartOfSpeech(chosenMeaning.partOfSpeech, word)
    : posHint;

  let exampleSentence: string | null = null;
  let englishDefinition: string | null = null;

  const prioritizedMeanings = chosenMeaning
    ? [chosenMeaning, ...allMeanings.filter((m) => m !== chosenMeaning)]
    : allMeanings;

  for (const m of prioritizedMeanings) {
    for (const d of m.definitions ?? []) {
      if (!englishDefinition && d.definition?.trim()) {
        englishDefinition = d.definition.trim();
      }
      if (!exampleSentence && d.example?.trim()) {
        const cleaned = formatSentenceCase(d.example);
        if (cleaned.length >= 8 && cleaned.length <= 220) {
          exampleSentence = cleaned;
        }
      }
      if (exampleSentence && englishDefinition) break;
    }
    if (exampleSentence && englishDefinition) break;
  }

  const wordKey = normalizeWordKey(word);
  const synonymSet = new Set<string>();
  const synonyms: string[] = [];

  const pushSynonym = (cand: string) => {
    const clean = cand.trim().toLowerCase();
    if (
      clean.length >= 2 &&
      clean.length <= 32 &&
      clean !== wordKey &&
      /^[a-z\s\-']+$/i.test(clean) &&
      !synonymSet.has(clean)
    ) {
      synonymSet.add(clean);
      synonyms.push(clean);
    }
  };

  for (const m of prioritizedMeanings) {
    for (const s of m.synonyms ?? []) {
      pushSynonym(s);
      if (synonyms.length >= 5) break;
    }
    if (synonyms.length >= 5) break;
    for (const d of m.definitions ?? []) {
      for (const s of d.synonyms ?? []) {
        pushSynonym(s);
        if (synonyms.length >= 5) break;
      }
      if (synonyms.length >= 5) break;
    }
    if (synonyms.length >= 5) break;
  }

  return {
    ipa,
    audioUrl,
    pos,
    exampleSentence,
    englishDefinition,
    synonyms,
  };
}

function pickBestManhminnoExample(
  entry: ManhminnoEntry | undefined
): BilingualExample | null {
  if (!entry || entry.examples.length === 0) return null;
  return entry.examples.find((e) => e.isSentence) ?? entry.examples[0] ?? null;
}

async function enrichWord(params: {
  word: string;
  level: CoreCEFRLevel;
  posHint: NormalizedPos | null;
  ngslRank: number | null;
  dnizfor: DnizforEntry | undefined;
  manhminno: ManhminnoEntry | undefined;
  translator: TranslatorStatus;
  myMemoryEmail?: string;
  useTranslateApi: boolean;
  delayMs: number;
}): Promise<EnrichedCardRecord> {
  const dictEntries = await fetchDictionaryApi(params.word, params.delayMs);
  const dictMeta = extractDictionaryMetadata(
    dictEntries,
    params.word,
    params.posHint ?? params.dnizfor?.pos ?? null
  );

  const partOfSpeech: NormalizedPos =
    dictMeta.pos ?? params.posHint ?? params.dnizfor?.pos ?? 'noun';

  const ipa = dictMeta.ipa ?? params.manhminno?.ipa ?? null;

  // Resolve concise Vietnamese meaning (back_text)
  let backText =
    params.dnizfor?.viMean ??
    params.manhminno?.meaningsByPos[partOfSpeech] ??
    params.manhminno?.generalMeaning ??
    null;

  if (!backText && params.useTranslateApi) {
    backText = await translateEnToViFree(
      params.word,
      params.translator,
      params.myMemoryEmail
    );
  }

  if (!backText) {
    backText =
      dictMeta.englishDefinition?.slice(0, 120) ??
      params.dnizfor?.enMean?.slice(0, 120) ??
      params.word;
  }

  // Resolve bilingual example_sentence + example_translation
  let exampleSentence: string | null = dictMeta.exampleSentence;
  let exampleTranslation: string | null = null;
  const localExample = pickBestManhminnoExample(params.manhminno);

  if (exampleSentence && params.useTranslateApi) {
    exampleTranslation = await translateEnToViFree(
      exampleSentence,
      params.translator,
      params.myMemoryEmail
    );
  }

  // If DictionaryAPI had no example OR free translation endpoint couldn't translate it,
  // use matched bilingual example from the open EN-VI dictionary when available.
  if (localExample && (!exampleSentence || !exampleTranslation)) {
    exampleSentence = localExample.en;
    exampleTranslation = localExample.vi;
  }

  const frequencyTag = params.ngslRank
    ? `NGSL #${params.ngslRank}`
    : 'Oxford Core';

  return {
    front_text: params.word,
    back_text: backText,
    part_of_speech: partOfSpeech,
    ipa,
    example_sentence: exampleSentence,
    example_translation: exampleTranslation,
    synonyms: dictMeta.synonyms,
    usage_note: `CEFR ${params.level} · ${frequencyTag}`,
    audio_url: dictMeta.audioUrl,
  };
}

// ----------------------------------------------------------------------------
// 6. SUPABASE PAGINATED LOADERS & RESUMABLE WRITERS
// ----------------------------------------------------------------------------

async function fetchAllExistingCardWords(
  supabase: SupabaseClient<Database>
): Promise<Set<string>> {
  const seen = new Set<string>();
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('cards')
      .select('front_text')
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(
        `Không thể tải danh sách từ hiện có trong public.cards: ${error.message}`
      );
    }

    const rows = data ?? [];
    for (const row of rows) {
      seen.add(normalizeWordKey(row.front_text));
    }

    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return seen;
}

async function fetchExistingCoreDecks(
  supabase: SupabaseClient<Database>
): Promise<
  Array<{
    id: string;
    slug: string;
    cefrLevel: CoreCEFRLevel;
    partNumber: number;
    existingWords: Set<string>;
    maxPosition: number;
  }>
> {
  const { data: deckRows, error: deckErr } = await supabase
    .from('decks')
    .select('id, slug, cefr_level, cards_count')
    .like('slug', 'core-vocabulary-%');

  if (deckErr) {
    throw new Error(
      `Không thể kiểm tra các deck Core Vocabulary hiện có: ${deckErr.message}`
    );
  }

  const result: Array<{
    id: string;
    slug: string;
    cefrLevel: CoreCEFRLevel;
    partNumber: number;
    existingWords: Set<string>;
    maxPosition: number;
  }> = [];

  for (const row of deckRows ?? []) {
    const match = /^core-vocabulary-(a1|a2|b1|b2|c1)-part-(\d+)$/i.exec(
      row.slug
    );
    if (!match) continue;
    const cefrLevel = normalizeLevel(match[1]);
    const partNumber = Number(match[2]);
    if (!cefrLevel || !Number.isFinite(partNumber)) continue;

    const { data: cardsRows, error: cardsErr } = await supabase
      .from('cards')
      .select('front_text, position')
      .eq('deck_id', row.id);

    if (cardsErr) {
      throw new Error(
        `Không thể đọc thẻ của deck ${row.slug}: ${cardsErr.message}`
      );
    }

    const existingWords = new Set<string>();
    let maxPosition = 0;
    for (const c of cardsRows ?? []) {
      existingWords.add(normalizeWordKey(c.front_text));
      if (c.position > maxPosition) maxPosition = c.position;
    }

    result.push({
      id: row.id,
      slug: row.slug,
      cefrLevel,
      partNumber,
      existingWords,
      maxPosition,
    });
  }

  return result;
}

async function ensureDeckAndLoadState(
  supabase: SupabaseClient<Database>,
  deck: PlannedDeck
): Promise<{
  deckId: string;
  existingKeys: Set<string>;
  maxPosition: number;
}> {
  const { data: existingDeck, error: findErr } = await supabase
    .from('decks')
    .select('id')
    .eq('slug', deck.slug)
    .maybeSingle();

  if (findErr) {
    throw new Error(`Không thể tìm deck ${deck.slug}: ${findErr.message}`);
  }

  let deckId = existingDeck?.id ?? null;

  if (!deckId) {
    const { data: createdDeck, error: createErr } = await supabase
      .from('decks')
      .insert({
        slug: deck.slug,
        title: deck.title,
        description: deck.description,
        goal: 'vocabulary',
        topic: 'Core 3000 Vocabulary',
        cefr_level: deck.cefrLevel,
        exam_tag: null,
        is_public: true,
      })
      .select('id')
      .single();

    if (createErr || !createdDeck) {
      throw new Error(
        `Không thể tạo deck ${deck.slug}: ${createErr?.message ?? 'Unknown'}`
      );
    }
    deckId = createdDeck.id;
  }

  const { data: cardRows, error: cardErr } = await supabase
    .from('cards')
    .select('front_text, position')
    .eq('deck_id', deckId);

  if (cardErr) {
    throw new Error(
      `Không thể đọc thẻ hiện có của ${deck.slug}: ${cardErr.message}`
    );
  }

  const existingKeys = new Set<string>();
  let maxPosition = 0;

  for (const row of cardRows ?? []) {
    existingKeys.add(normalizeWordKey(row.front_text));
    if (row.position > maxPosition) maxPosition = row.position;
  }

  return { deckId, existingKeys, maxPosition };
}

function saveCheckpoint(state: ImportCheckpointState) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  state.updatedAt = new Date().toISOString();
  const tempPath = `${CHECKPOINT_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempPath, CHECKPOINT_FILE);
}

function loadCheckpoint(params: {
  limit: number;
  chunkSize: number;
  levels: CoreCEFRLevel[];
}): ImportCheckpointState | null {
  if (!fs.existsSync(CHECKPOINT_FILE)) return null;
  try {
    const raw = fs.readFileSync(CHECKPOINT_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ImportCheckpointState;
    if (
      parsed.version === 1 &&
      parsed.limit === params.limit &&
      parsed.chunkSize === params.chunkSize &&
      Array.isArray(parsed.decks) &&
      parsed.decks.length > 0 &&
      JSON.stringify(parsed.levels) === JSON.stringify(params.levels)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------------------
// 7. MAIN RUNNER
// ----------------------------------------------------------------------------

async function main() {
  const { values } = parseArgs({
    options: {
      limit: { type: 'string', default: '3000' },
      'chunk-size': { type: 'string', default: '50' },
      concurrency: { type: 'string', default: '4' },
      delay: { type: 'string', default: '120' },
      levels: { type: 'string', default: 'A1,A2,B1,B2,C1' },
      'dry-run': { type: 'boolean', default: false },
      fresh: { type: 'boolean', default: false },
      'refresh-sources': { type: 'boolean', default: false },
      'no-translate-api': { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });

  const limit = Math.max(1, Math.min(5000, Number(values.limit) || 3000));
  const chunkSize = Math.max(
    1,
    Math.min(100, Number(values['chunk-size']) || 50)
  );
  const concurrency = Math.max(1, Math.min(8, Number(values.concurrency) || 4));
  const delayMs = Math.max(0, Number(values.delay) || 120);
  const dryRun = Boolean(values['dry-run']);
  const fresh = Boolean(values.fresh);
  const refreshSources = Boolean(values['refresh-sources']);
  const useTranslateApi = !values['no-translate-api'];

  const selectedLevels = (values.levels ?? 'A1,A2,B1,B2,C1')
    .split(',')
    .map((l) => normalizeLevel(l))
    .filter((l): l is CoreCEFRLevel => l !== null);

  if (selectedLevels.length === 0) {
    console.error('❌ Tham số --levels không hợp lệ (chỉ hỗ trợ A1,A2,B1,B2,C1).');
    process.exit(1);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const myMemoryEmail = process.env.MYMEMORY_EMAIL?.trim();

  if (!dryRun && (!supabaseUrl || !serviceRoleKey)) {
    console.error(
      '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
    );
    process.exit(1);
  }

  const supabase =
    !dryRun && supabaseUrl && serviceRoleKey
      ? createClient<Database>(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

  console.log('====================================================================');
  console.log('🚀 LinguaCore Core 3000 Vocabulary Importer (No Gemini API Key)');
  console.log(`🎯 Mục tiêu    : ${limit} từ (${selectedLevels.join(' → ')})`);
  console.log(`📦 Chia bộ thẻ : ${chunkSize} từ / deck (is_public = true, goal = vocabulary)`);
  console.log(`⚡ Concurrency : ${concurrency} luồng | Delay: ${delayMs}ms`);
  console.log(`🧪 Chế độ      : ${dryRun ? 'Dry-run (không ghi Supabase)' : 'Live Insert Supabase (Resumable)'}`);
  console.log('====================================================================\n');

  // 1. Load open-source word lists & bilingual dictionaries
  const [oxfordCsv, ngslCsv, dnizforRaw, manhminnoRaw] = await Promise.all([
    loadCachedOrDownload({
      fileName: 'oxford-5k.csv',
      url: SOURCE_URLS.oxford5k,
      refresh: refreshSources,
      label: 'Oxford 5000 CEFR list',
    }),
    loadCachedOrDownload({
      fileName: 'ngsl-1.01.csv',
      url: SOURCE_URLS.ngsl,
      refresh: refreshSources,
      label: 'NGSL 1.01 high-frequency list',
    }),
    loadCachedOrDownload({
      fileName: 'dnizfor-data.json',
      url: SOURCE_URLS.dnizfor,
      refresh: refreshSources,
      label: 'Open CEFR multilingual dictionary',
    }),
    loadCachedOrDownload({
      fileName: 'english-vietnamese.txt',
      url: SOURCE_URLS.manhminnoEnVi,
      refresh: refreshSources,
      label: 'Open English-Vietnamese dictionary',
    }),
  ]);

  const ngsl = parseNgslRanks(ngslCsv);
  const oxfordMap = parseOxford5kCsv(oxfordCsv, ngsl.rankMap);
  const dnizforMap = parseDnizforJson(dnizforRaw);
  const manhminnoMap = parseManhminnoDict(manhminnoRaw);

  console.log(
    `📚 Đã nạp từ điển mở: Oxford (${oxfordMap.size}), NGSL (${ngsl.rankMap.size}), VI-CEFR (${dnizforMap.size}), Anh-Việt (${manhminnoMap.size}).`
  );

  // 2. Load existing Supabase cards & Core decks for deduplication and resume
  const existingGlobalWords = supabase
    ? await fetchAllExistingCardWords(supabase)
    : new Set<string>();
  const existingCoreDecks = supabase
    ? await fetchExistingCoreDecks(supabase)
    : [];

  if (supabase) {
    console.log(
      `🔎 Đã đồng bộ ${existingGlobalWords.size} từ hiện có trong public.cards & ${existingCoreDecks.length} deck Core hiện có.`
    );
  }

  // 3. Load checkpoint if resuming, or generate fresh deterministic deck plan
  let checkpoint: ImportCheckpointState | null =
    !dryRun && !fresh
      ? loadCheckpoint({ limit, chunkSize, levels: selectedLevels })
      : null;

  if (checkpoint) {
    const remainingCount = checkpoint.decks.filter(
      (d) => checkpoint!.completedSlugs.indexOf(d.slug) === -1
    ).length;
    console.log(
      `♻️  Tiếp tục từ checkpoint (${checkpoint.completedSlugs.length}/${checkpoint.decks.length} deck đã xong, còn ${remainingCount} deck).\n`
    );
  } else {
    const decks = buildCoreDeckPlan({
      limit,
      chunkSize,
      selectedLevels,
      oxfordMap,
      ngsl,
      dnizforMap,
      existingGlobalWords,
      existingCoreDecks,
    });

    checkpoint = {
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      limit,
      chunkSize,
      levels: selectedLevels,
      decks,
      completedSlugs: [],
    };

    if (!dryRun) {
      saveCheckpoint(checkpoint);
    }

    const totalPlannedWords = decks.reduce((sum, d) => sum + d.words.length, 0);
    console.log(
      `🗂️  Đã lập kế hoạch ${decks.length} bộ thẻ (${totalPlannedWords} từ mới chưa trùng lặp).\n`
    );
  }

  if (checkpoint.decks.length === 0) {
    console.log('✅ Tất cả từ vựng cốt lõi đã được nạp vào Supabase trước đó.');
    return;
  }

  // 4. Process each deck with per-deck resumability
  const startedAtMs = Date.now();
  const completedSet = new Set<string>(checkpoint.completedSlugs);
  const existingDeckMap = new Map(existingCoreDecks.map((d) => [d.slug, d]));

  const translator: TranslatorStatus = {
    disabled: !useTranslateApi,
    reason: null,
    apiTranslatedCount: 0,
    cache: new Map<string, string>(),
  };

  const targetTotalCards = checkpoint.decks.reduce(
    (sum, d) => sum + d.words.length,
    0
  );
  let completedDecks = 0;
  let sessionProcessedDecks = 0;
  let preCompletedCards = 0;
  let totalInsertedNow = 0;
  let totalSkippedDuplicates = 0;

  for (const deck of checkpoint.decks) {
    // Skip decks already confirmed finished both in checkpoint and DB
    const dbDeckSnapshot = existingDeckMap.get(deck.slug);
    if (
      completedSet.has(deck.slug) &&
      dbDeckSnapshot &&
      dbDeckSnapshot.existingWords.size >= deck.words.length
    ) {
      completedDecks += 1;
      preCompletedCards += deck.words.length;
      continue;
    }

    renderProgressBar({
      completedDecks,
      sessionProcessedDecks,
      totalDecks: checkpoint.decks.length,
      totalCardsDone: preCompletedCards + totalInsertedNow,
      targetCards: targetTotalCards,
      label: `Đang nạp [${deck.cefrLevel}] ${deck.title}`,
      startedAtMs,
    });

    let deckId: string | null = null;
    let deckExistingKeys = new Set<string>();
    let maxPosition = 0;

    if (supabase) {
      const state = await ensureDeckAndLoadState(supabase, deck);
      deckId = state.deckId;
      deckExistingKeys = state.existingKeys;
      maxPosition = state.maxPosition;
    }

    // Filter out any word already present in this deck or another deck in DB
    const wordsToEnrich: PlannedDeck['words'] = [];
    for (const item of deck.words) {
      const key = normalizeWordKey(item.word);
      if (deckExistingKeys.has(key) || existingGlobalWords.has(key)) {
        totalSkippedDuplicates += 1;
        continue;
      }
      wordsToEnrich.push(item);
    }

    if (wordsToEnrich.length > 0) {
      const insertBatchSize = 25;

      for (let i = 0; i < wordsToEnrich.length; i += insertBatchSize) {
        const subBatch = wordsToEnrich.slice(i, i + insertBatchSize);

        const enrichedBatch = await runWithConcurrency(
          subBatch,
          concurrency,
          (item) =>
            enrichWord({
              word: item.word,
              level: item.level,
              posHint: item.posHint,
              ngslRank: item.ngslRank,
              dnizfor: dnizforMap.get(item.word),
              manhminno: manhminnoMap.get(item.word),
              translator,
              myMemoryEmail,
              useTranslateApi,
              delayMs,
            })
        );

        if (dryRun) {
          if (completedDecks === 0 && i === 0) {
            if (process.stdout.isTTY) process.stdout.write('\n');
            console.log('\n--- DRY RUN SAMPLE (3 thẻ đầu) ---');
            console.log(JSON.stringify(enrichedBatch.slice(0, 3), null, 2));
          }
          totalInsertedNow += enrichedBatch.length;
        } else if (supabase && deckId) {
          const payload: Database['public']['Tables']['cards']['Insert'][] =
            enrichedBatch.map((card, idx) => ({
              deck_id: deckId!,
              front_text: card.front_text,
              back_text: card.back_text,
              part_of_speech: card.part_of_speech,
              ipa: card.ipa,
              example_sentence: card.example_sentence,
              example_translation: card.example_translation,
              synonyms: card.synonyms,
              usage_note: card.usage_note,
              audio_url: card.audio_url,
              position: maxPosition + idx + 1,
            }));

          const { error: insertErr } = await supabase
            .from('cards')
            .insert(payload);

          if (insertErr) {
            throw new Error(
              `Lỗi insert thẻ vào ${deck.slug}: ${insertErr.message}`
            );
          }

          maxPosition += payload.length;
          totalInsertedNow += payload.length;
          for (const card of enrichedBatch) {
            const key = normalizeWordKey(card.front_text);
            deckExistingKeys.add(key);
            existingGlobalWords.add(key);
          }
        }
      }
      sessionProcessedDecks += 1;
    }

    if (!dryRun && !completedSet.has(deck.slug)) {
      completedSet.add(deck.slug);
      checkpoint.completedSlugs.push(deck.slug);
      saveCheckpoint(checkpoint);
    }

    completedDecks += 1;
  }

  renderProgressBar({
    completedDecks,
    sessionProcessedDecks,
    totalDecks: checkpoint.decks.length,
    totalCardsDone: preCompletedCards + totalInsertedNow,
    targetCards: targetTotalCards,
    label: 'Hoàn tất!',
    startedAtMs,
  });

  if (process.stdout.isTTY) {
    process.stdout.write('\n');
  }

  console.log('\n====================================================================');
  console.log('🎉 HOÀN THÀNH IMPORT CORE 3000 VOCABULARY!');
  console.log(`  • Số deck xử lý         : ${completedDecks}/${checkpoint.decks.length}`);
  console.log(`  • Số thẻ mới đã nạp     : ${totalInsertedNow}`);
  console.log(`  • Từ trùng bỏ qua       : ${totalSkippedDuplicates}`);
  console.log(`  • Câu dịch qua API mở   : ${translator.apiTranslatedCount}`);
  if (translator.reason) {
    console.log(`  • Ghi chú dịch thuật    : ${translator.reason} (đã chuyển sang ví dụ song ngữ từ điển mở)`);
  }
  if (!dryRun) {
    console.log(`  • Checkpoint            : ${CHECKPOINT_FILE}`);
  }
  console.log(`  • Tổng thời gian        : ${formatDuration(Date.now() - startedAtMs)}`);
  console.log('====================================================================');
}

main().catch((err) => {
  if (process.stdout.isTTY) {
    process.stdout.write('\n');
  }
  console.error(
    '\n❌ import-core-3000 thất bại (bạn có thể chạy lại lệnh để tiếp tục từ checkpoint):',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});

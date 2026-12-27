import fs from 'node:fs';
import path from 'node:path';
import { DictCacheEntry } from '../src/domain/vocabulary/card-quality-validator';

interface DictionaryApiMeaning {
  partOfSpeech?: string;
  synonyms?: string[];
  definitions?: Array<{ synonyms?: string[] }>;
}

interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: DictionaryApiMeaning[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeDictPos(raw: string | undefined): string | null {
  if (!raw) return null;
  const k = raw.trim().toLowerCase();
  if (
    [
      'noun',
      'verb',
      'adjective',
      'adverb',
      'preposition',
      'conjunction',
      'pronoun',
      'interjection',
      'determiner',
    ].includes(k)
  ) {
    return k;
  }
  return null;
}

async function lookupWord(word: string): Promise<DictCacheEntry> {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'LinguaCoreLexicographerAudit/1.0',
          Accept: 'application/json',
        },
      });
      if (res.status === 404) {
        return { word, found: false, ipas: [], partsOfSpeech: [], synonyms: [] };
      }
      if (res.status === 429) {
        await sleep(1800 * (attempt + 1));
        continue;
      }
      if (!res.ok) {
        return { word, found: false, ipas: [], partsOfSpeech: [], synonyms: [] };
      }

      const data = (await res.json()) as DictionaryApiEntry[];
      const ipas = new Set<string>();
      const usIpas: string[] = [];
      const posSet = new Set<string>();
      const synSet = new Set<string>();
      let meaningsCount = 0;

      for (const entry of data) {
        if (entry.phonetic && entry.phonetic.trim()) {
          ipas.add(entry.phonetic.trim());
        }
        for (const p of entry.phonetics ?? []) {
          const text = p.text?.trim();
          if (!text) continue;
          const wrapped = text.startsWith('/') ? text : `/${text.replace(/^\[|\]$/g, '')}/`;
          if (p.audio && /-us\.mp3/i.test(p.audio)) {
            usIpas.push(wrapped);
          }
          ipas.add(wrapped);
        }
        for (const m of entry.meanings ?? []) {
          meaningsCount += 1;
          const pNorm = normalizeDictPos(m.partOfSpeech);
          if (pNorm) posSet.add(pNorm);
          for (const s of m.synonyms ?? []) {
            const clean = s.trim().toLowerCase();
            if (clean && clean !== word && /^[a-z][a-z\s'-]+$/.test(clean)) {
              synSet.add(clean);
            }
          }
          for (const d of m.definitions ?? []) {
            for (const s of d.synonyms ?? []) {
              const clean = s.trim().toLowerCase();
              if (clean && clean !== word && /^[a-z][a-z\s'-]+$/.test(clean)) {
                synSet.add(clean);
              }
            }
          }
        }
      }

      const orderedIpas = Array.from(new Set([...usIpas, ...Array.from(ipas)]));
      return {
        word,
        found: true,
        ipas: orderedIpas.slice(0, 4),
        partsOfSpeech: Array.from(posSet),
        synonyms: Array.from(synSet).slice(0, 12),
        meaningsCount,
      };
    } catch {
      await sleep(700);
    }
  }
  return { word, found: false, ipas: [], partsOfSpeech: [], synonyms: [] };
}

async function main(): Promise<void> {
  const reportsDir = path.resolve(process.cwd(), 'reports');
  const perDeckDir = path.join(reportsDir, 'flashcard-issues-by-deck');
  const cachePath = path.join(reportsDir, 'dict-cache.json');

  const limitArg = process.argv.find((a) => a.startsWith('--limit='));
  const maxWords = limitArg ? Number(limitArg.split('=')[1]) : 1500;

  let cache: Record<string, DictCacheEntry> = {};
  if (fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, 'utf-8')) as Record<
        string,
        DictCacheEntry
      >;
    } catch {
      cache = {};
    }
  }

  // Collect single-word flagged terms (prioritize IPA / POS / Synonym issues)
  const targetWords = new Set<string>();
  if (fs.existsSync(perDeckDir)) {
    for (const file of fs.readdirSync(perDeckDir)) {
      if (!file.endsWith('.json')) continue;
      const raw = JSON.parse(
        fs.readFileSync(path.join(perDeckDir, file), 'utf-8')
      ) as {
        cards_with_issues?: Array<{
          card?: { front_text?: string };
          issues?: Array<{ code: string; field: string }>;
        }>;
      };
      for (const item of raw.cards_with_issues ?? []) {
        const w = (item.card?.front_text ?? '').trim().toLowerCase();
        if (!w || w.includes(' ') || !/^[a-z'-]+$/.test(w)) continue;
        if (!cache[w]) {
          targetWords.add(w);
        }
      }
    }
  }

  const queue = Array.from(targetWords).slice(0, maxWords);
  console.log(
    `=== Enrich Dictionary Cache (dictionaryapi.dev) ===\nĐã có sẵn trong cache: ${Object.keys(cache).length} từ | Cần tra thêm: ${queue.length} từ`
  );

  if (queue.length === 0) {
    console.log('Không có từ mới cần tra cứu.');
    return;
  }

  let processed = 0;
  let foundCount = 0;
  const concurrency = 3;

  const worker = async (): Promise<void> => {
    while (queue.length > 0) {
      const word = queue.shift();
      if (!word) break;
      const entry = await lookupWord(word);
      cache[word] = entry;
      processed += 1;
      if (entry.found) foundCount += 1;
      if (processed % 30 === 0 || queue.length === 0) {
        fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf-8');
        console.log(`  Tiến độ: ${processed} từ đã xử lý (tìm thấy: ${foundCount})`);
      }
      await sleep(220);
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf-8');
  console.log(
    `✔ Hoàn tất cập nhật dict-cache: tổng ${Object.keys(cache).length} từ lưu tại ${cachePath}`
  );
}

main().catch((err) => {
  console.error('✖ Lỗi enrich-dict-cache:', err);
  process.exit(1);
});

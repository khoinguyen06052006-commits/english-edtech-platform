export interface ParsedImportRow {
  word: string;
  meaning_vi?: string;
  ipa?: string;
  part_of_speech?: string;
  example_en?: string;
  example_vi?: string;
  synonyms?: string[];
}

/**
 * Parses pasted plain text where each line is either:
 *   - "ubiquitous"
 *   - "ubiquitous - có mặt ở khắp mọi nơi"
 * Uses spaced separators (" - ", " – ", " — ", " : ", or tab) so hyphenated
 * words like "check-in" or "round-trip" stay intact.
 */
export function parsePastedVocabularyLines(rawText: string): ParsedImportRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const separatorRegex = /\s+[–—-]\s+|\t+|\s+:\s+/;
  const rows: ParsedImportRow[] = [];

  for (const line of lines) {
    const match = separatorRegex.exec(line);
    if (match && match.index !== undefined) {
      const word = line.slice(0, match.index).trim();
      const meaning = line.slice(match.index + match[0].length).trim();
      if (word) {
        rows.push({
          word,
          ...(meaning ? { meaning_vi: meaning } : {}),
        });
      }
    } else {
      rows.push({ word: line });
    }
  }

  return rows;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i]!;
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

const HEADER_ALIASES: Record<string, keyof ParsedImportRow> = {
  word: 'word',
  front: 'word',
  front_text: 'word',
  english: 'word',
  term: 'word',
  meaning: 'meaning_vi',
  meaning_vi: 'meaning_vi',
  back: 'meaning_vi',
  back_text: 'meaning_vi',
  vietnamese: 'meaning_vi',
  ipa: 'ipa',
  phonetic: 'ipa',
  pos: 'part_of_speech',
  part_of_speech: 'part_of_speech',
  example: 'example_en',
  example_en: 'example_en',
  example_sentence: 'example_en',
  example_vi: 'example_vi',
  example_translation: 'example_vi',
  synonyms: 'synonyms',
};

/**
 * Parses CSV text (supports UTF-8 BOM, quoted fields, and optional header row).
 */
export function parseCsvVocabulary(csvContent: string): ParsedImportRow[] {
  const cleaned = csvContent.replace(/^\uFEFF/, '');
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstCells = splitCsvLine(lines[0]!);
  const normalizedHeaderKeys = firstCells.map(
    (c) => HEADER_ALIASES[c.toLowerCase().replace(/\s+/g, '_')]
  );
  const hasHeader = normalizedHeaderKeys.some((k) => k === 'word');

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const rows: ParsedImportRow[] = [];

  for (const line of dataLines) {
    const cells = splitCsvLine(line);
    if (cells.every((c) => !c)) continue;

    if (hasHeader) {
      const row: Partial<ParsedImportRow> = {};
      normalizedHeaderKeys.forEach((fieldKey, idx) => {
        const value = cells[idx]?.trim();
        if (!fieldKey || !value) return;
        if (fieldKey === 'synonyms') {
          row.synonyms = value
            .split(/[;|,]/)
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          row[fieldKey] = value;
        }
      });
      if (row.word) {
        rows.push(row as ParsedImportRow);
      }
    } else {
      const word = cells[0]?.trim();
      if (!word) continue;
      rows.push({
        word,
        ...(cells[1] ? { meaning_vi: cells[1] } : {}),
        ...(cells[2] ? { ipa: cells[2] } : {}),
        ...(cells[3] ? { part_of_speech: cells[3] } : {}),
        ...(cells[4] ? { example_en: cells[4] } : {}),
        ...(cells[5] ? { example_vi: cells[5] } : {}),
        ...(cells[6]
          ? {
              synonyms: cells[6]
                .split(/[;|]/)
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
      });
    }
  }

  return rows;
}

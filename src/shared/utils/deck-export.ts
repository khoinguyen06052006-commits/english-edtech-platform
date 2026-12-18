import { Card as FlashcardEntity } from '@/core/entities/flashcard.entity';

/**
 * Escapes a single CSV field strictly per RFC 4180.
 */
export function escapeCsvField(raw: string | null | undefined): string {
  const str = (raw ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an Anki & Microsoft Excel compatible CSV string prefixed with UTF-8 BOM (\uFEFF)
 * so Vietnamese diacritics always render cleanly without mojibake.
 */
export function buildAnkiCsvContent(cards: readonly FlashcardEntity[]): string {
  const UTF8_BOM = '\uFEFF';
  const header = [
    'front_text',
    'back_text',
    'part_of_speech',
    'ipa',
    'example_sentence',
    'example_translation',
    'synonyms',
  ].join(',');

  const rows = cards.map((card) =>
    [
      escapeCsvField(card.frontText),
      escapeCsvField(card.backText),
      escapeCsvField(card.partOfSpeech ?? ''),
      escapeCsvField(card.ipa ?? ''),
      escapeCsvField(card.exampleSentence ?? ''),
      escapeCsvField(card.exampleTranslation ?? ''),
      escapeCsvField((card.synonyms ?? []).join('; ')),
    ].join(',')
  );

  return `${UTF8_BOM}${[header, ...rows].join('\r\n')}\r\n`;
}

export function triggerAnkiCsvDownload(
  deckSlugOrTitle: string,
  cards: readonly FlashcardEntity[]
): void {
  if (typeof window === 'undefined') return;
  const csv = buildAnkiCsvContent(cards);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const safeName = deckSlugOrTitle
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'linguacore-deck';

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}-anki.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

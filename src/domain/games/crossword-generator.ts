export interface CrosswordWordInput {
  id: string;
  word: string;
  clueVi: string;
  ipa?: string | null;
  partOfSpeech?: string | null;
}

export type CrosswordDirection = 'across' | 'down';

export interface PlacedCrosswordWord {
  id: string;
  number: number;
  direction: CrosswordDirection;
  word: string;
  clueVi: string;
  ipa?: string | null;
  partOfSpeech?: string | null;
  row: number;
  col: number;
  length: number;
}

export interface CrosswordCell {
  row: number;
  col: number;
  letter: string | null;
  clueNumber: number | null;
  acrossWordId: string | null;
  downWordId: string | null;
}

export interface CrosswordPuzzle {
  rows: number;
  cols: number;
  grid: CrosswordCell[][];
  words: PlacedCrosswordWord[];
  acrossClues: PlacedCrosswordWord[];
  downClues: PlacedCrosswordWord[];
}

export interface CrosswordGenerationResult {
  ok: boolean;
  puzzle?: CrosswordPuzzle;
  reasonVi?: string;
}

interface InternalPlacement {
  input: CrosswordWordInput;
  word: string;
  row: number;
  col: number;
  direction: CrosswordDirection;
}

const ASCII_WORD_REGEX = /^[A-Za-z]{3,12}$/;

function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

function deterministicOrder<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  let s = (seed + 1) * 1103515245 + 12345;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Deterministic, bounded-time local crossword generator.
 * Picks 8–14 clean ASCII words (3–12 chars), finds valid orthogonal intersections
 * with strict adjacency checks, and returns a numbered Across/Down crossword grid.
 */
export function generateCrosswordPuzzle(
  rawInputs: readonly CrosswordWordInput[],
  options?: { maxWords?: number; seed?: number; minWords?: number }
): CrosswordGenerationResult {
  const maxWords = Math.max(6, Math.min(14, options?.maxWords ?? 12));
  const minWords = Math.max(3, Math.min(maxWords, options?.minWords ?? 4));
  const seed = options?.seed ?? 0;

  // 1. Clean, filter ASCII 3..12 single words, deduplicate case-insensitively
  const seen = new Set<string>();
  const cleaned: Array<{ input: CrosswordWordInput; word: string }> = [];

  for (const item of rawInputs) {
    const trimmed = item.word.trim();
    if (!ASCII_WORD_REGEX.test(trimmed)) continue;
    const upper = trimmed.toUpperCase();
    if (seen.has(upper)) continue;
    seen.add(upper);
    cleaned.push({ input: item, word: upper });
  }

  if (cleaned.length < minWords) {
    return {
      ok: false,
      reasonVi: `Nguồn từ này chỉ có ${cleaned.length} từ đơn hợp lệ (3–12 chữ cái không dấu cách). Hãy chọn bộ thẻ có ít nhất ${minWords} từ đơn để xếp ô chữ.`,
    };
  }

  // Deterministic variety when user clicks "Xếp lại" while keeping longer anchor words near top
  const pool =
    seed === 0
      ? [...cleaned].sort((a, b) => b.word.length - a.word.length)
      : deterministicOrder(cleaned, seed)
          .slice(0, Math.min(cleaned.length, 32))
          .sort((a, b) => b.word.length - a.word.length);

  const candidates = pool.slice(0, 28);
  const startTimeMs = Date.now();
  const TIME_BUDGET_MS = 35;

  const board = new Map<string, string>();
  const placements: InternalPlacement[] = [];

  const placeWordOnBoard = (p: InternalPlacement) => {
    for (let i = 0; i < p.word.length; i += 1) {
      const r = p.direction === 'across' ? p.row : p.row + i;
      const c = p.direction === 'across' ? p.col + i : p.col;
      board.set(cellKey(r, c), p.word[i]!);
    }
    placements.push(p);
  };

  const canPlace = (
    word: string,
    row: number,
    col: number,
    direction: CrosswordDirection
  ): { valid: boolean; intersections: number } => {
    const dr = direction === 'down' ? 1 : 0;
    const dc = direction === 'across' ? 1 : 0;

    // Cell immediately before start and after end MUST be empty
    if (board.has(cellKey(row - dr, col - dc))) {
      return { valid: false, intersections: 0 };
    }
    if (board.has(cellKey(row + dr * word.length, col + dc * word.length))) {
      return { valid: false, intersections: 0 };
    }

    let intersections = 0;

    for (let i = 0; i < word.length; i += 1) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = board.get(cellKey(r, c));

      if (existing !== undefined) {
        if (existing !== word[i]) {
          return { valid: false, intersections: 0 };
        }
        // Prevent overlapping two words in the exact same direction
        const prevSame = board.has(cellKey(r - dr, c - dc));
        const nextSame = board.has(cellKey(r + dr, c + dc));
        if (i === 0 && prevSame) return { valid: false, intersections: 0 };
        if (i === word.length - 1 && nextSame) {
          return { valid: false, intersections: 0 };
        }
        intersections += 1;
      } else {
        // Empty cell must NOT touch perpendicular letters (avoids accidental side-by-side non-words)
        const perpDr = direction === 'across' ? 1 : 0;
        const perpDc = direction === 'down' ? 1 : 0;
        if (
          board.has(cellKey(r - perpDr, c - perpDc)) ||
          board.has(cellKey(r + perpDr, c + perpDc))
        ) {
          return { valid: false, intersections: 0 };
        }
      }
    }

    return { valid: intersections > 0, intersections };
  };

  // Seed first backbone word horizontally at (0, 0)
  placeWordOnBoard({
    input: candidates[0]!.input,
    word: candidates[0]!.word,
    row: 0,
    col: 0,
    direction: 'across',
  });

  const remaining = candidates.slice(1);

  // Two greedy passes so words that couldn't intersect early can intersect newly placed words
  for (let pass = 0; pass < 2; pass += 1) {
    for (let idx = 0; idx < remaining.length; idx += 1) {
      if (placements.length >= maxWords) break;
      if (Date.now() - startTimeMs > TIME_BUDGET_MS) break;

      const cand = remaining[idx];
      if (!cand) continue;
      if (placements.some((p) => p.word === cand.word)) continue;

      let bestOption: {
        row: number;
        col: number;
        direction: CrosswordDirection;
        score: number;
      } | null = null;

      // Try intersecting every letter of `cand.word` with every letter on existing placements
      for (const existing of placements) {
        const nextDir: CrosswordDirection =
          existing.direction === 'across' ? 'down' : 'across';

        for (let ei = 0; ei < existing.word.length; ei += 1) {
          const targetChar = existing.word[ei]!;
          const exRow =
            existing.direction === 'across' ? existing.row : existing.row + ei;
          const exCol =
            existing.direction === 'across' ? existing.col + ei : existing.col;

          for (let ci = 0; ci < cand.word.length; ci += 1) {
            if (cand.word[ci] !== targetChar) continue;

            const tryRow = nextDir === 'down' ? exRow - ci : exRow;
            const tryCol = nextDir === 'across' ? exCol - ci : exCol;

            const check = canPlace(cand.word, tryRow, tryCol, nextDir);
            if (!check.valid) continue;

            // Favor multiple intersections & compact distance from origin
            const distPenalty = (Math.abs(tryRow) + Math.abs(tryCol)) * 0.15;
            const score = check.intersections * 10 - distPenalty;

            if (!bestOption || score > bestOption.score) {
              bestOption = {
                row: tryRow,
                col: tryCol,
                direction: nextDir,
                score,
              };
            }
          }
        }
      }

      if (bestOption) {
        placeWordOnBoard({
          input: cand.input,
          word: cand.word,
          row: bestOption.row,
          col: bestOption.col,
          direction: bestOption.direction,
        });
      }
    }
  }

  if (placements.length < minWords) {
    return {
      ok: false,
      reasonVi:
        'Các từ trong bộ thẻ này có quá ít chữ cái giao nhau hợp lệ để dựng ô chữ. Hãy thử chọn một bộ thẻ khác (hoặc đổi cấp độ CEFR)!',
    };
  }

  // 2. Compute tight bounding box and normalize coordinates to [0..rows-1] x [0..cols-1]
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;

  for (const p of placements) {
    const endRow = p.direction === 'down' ? p.row + p.word.length - 1 : p.row;
    const endCol = p.direction === 'across' ? p.col + p.word.length - 1 : p.col;
    if (p.row < minRow) minRow = p.row;
    if (endRow > maxRow) maxRow = endRow;
    if (p.col < minCol) minCol = p.col;
    if (endCol > maxCol) maxCol = endCol;
  }

  const rows = maxRow - minRow + 1;
  const cols = maxCol - minCol + 1;

  const grid: CrosswordCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      letter: null,
      clueNumber: null,
      acrossWordId: null,
      downWordId: null,
    }))
  );

  // Assign standard top-to-bottom, left-to-right numbers to word start positions
  const normalizedPlacements = placements.map((p) => ({
    ...p,
    row: p.row - minRow,
    col: p.col - minCol,
  }));

  const startCoordSet = new Set(
    normalizedPlacements.map((p) => cellKey(p.row, p.col))
  );

  const coordToNumber = new Map<string, number>();
  let nextNum = 1;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const k = cellKey(r, c);
      if (startCoordSet.has(k)) {
        coordToNumber.set(k, nextNum);
        grid[r]![c]!.clueNumber = nextNum;
        nextNum += 1;
      }
    }
  }

  const words: PlacedCrosswordWord[] = normalizedPlacements.map((p) => {
    const num = coordToNumber.get(cellKey(p.row, p.col)) ?? 1;
    const wordId = `${p.direction}-${num}-${p.word}`;

    for (let i = 0; i < p.word.length; i += 1) {
      const r = p.direction === 'down' ? p.row + i : p.row;
      const c = p.direction === 'across' ? p.col + i : p.col;
      const cell = grid[r]![c]!;
      cell.letter = p.word[i]!;
      if (p.direction === 'across') {
        cell.acrossWordId = wordId;
      } else {
        cell.downWordId = wordId;
      }
    }

    return {
      id: wordId,
      number: num,
      direction: p.direction,
      word: p.word,
      clueVi: p.input.clueVi,
      ipa: p.input.ipa ?? null,
      partOfSpeech: p.input.partOfSpeech ?? null,
      row: p.row,
      col: p.col,
      length: p.word.length,
    };
  });

  const acrossClues = words
    .filter((w) => w.direction === 'across')
    .sort((a, b) => a.number - b.number);
  const downClues = words
    .filter((w) => w.direction === 'down')
    .sort((a, b) => a.number - b.number);

  return {
    ok: true,
    puzzle: {
      rows,
      cols,
      grid,
      words,
      acrossClues,
      downClues,
    },
  };
}

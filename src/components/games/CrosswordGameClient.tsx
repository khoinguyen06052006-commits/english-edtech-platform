'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Grid3X3,
  Lightbulb,
  Loader2,
  Printer,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import { Card as FlashcardEntity } from '@/core/entities/flashcard.entity';
import {
  CrosswordDirection,
  CrosswordPuzzle,
  CrosswordWordInput,
  generateCrosswordPuzzle,
  PlacedCrosswordWord,
} from '@/domain/games/crossword-generator';
import { fetchTargetRangeCardsAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { loadSavedMistakeCards } from '@/shared/data/demo-learning-data';

export interface CrosswordDeckOption {
  id: string;
  title: string;
  cefrLevel: string;
  cardsCount: number;
}

type CrosswordSource = 'deck' | 'level' | 'mistakes';
const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

function kCell(r: number, c: number): string {
  return `${r},${c}`;
}

export function CrosswordGameClient({
  decks,
  initialCards,
}: {
  decks: CrosswordDeckOption[];
  initialCards: FlashcardEntity[];
}) {
  const { accent } = useAccentPreference();
  const { speak, isSupported: ttsSupported } = useSpeech({ rate: 0.92 });

  const [source, setSource] = useState<CrosswordSource>('level');
  const [selectedLevel, setSelectedLevel] = useState<string>('A2');
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ''
  );
  const [sourceTitle, setSourceTitle] = useState<string>('Từ vựng chuẩn A2');
  const [wordInputs, setWordInputs] = useState<CrosswordWordInput[]>(() =>
    initialCards.map((c) => ({
      id: c.id,
      word: c.frontText,
      clueVi: c.backText,
      ipa: c.ipa,
      partOfSpeech: c.partOfSpeech,
    }))
  );
  const [loadingSource, setLoadingSource] = useState(false);
  const [seed, setSeed] = useState(0);

  // Interactive grid state
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [focusedCell, setFocusedCell] = useState<{ r: number; c: number } | null>(
    null
  );
  const [includePrintAnswerKey, setIncludePrintAnswerKey] = useState(true);
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const genResult = useMemo(
    () => generateCrosswordPuzzle(wordInputs, { maxWords: 12, seed }),
    [seed, wordInputs]
  );

  const puzzle: CrosswordPuzzle | null = genResult.ok
    ? (genResult.puzzle ?? null)
    : null;

  // Reset user inputs whenever puzzle regenerates
  useEffect(() => {
    setEntries({});
    setChecked(false);
    if (puzzle && puzzle.words.length > 0) {
      const first = puzzle.acrossClues[0] ?? puzzle.words[0]!;
      setActiveWordId(first.id);
      setFocusedCell({ r: first.row, c: first.col });
    } else {
      setActiveWordId(null);
      setFocusedCell(null);
    }
  }, [puzzle]);

  const activeWord: PlacedCrosswordWord | null = useMemo(() => {
    if (!puzzle || !activeWordId) return null;
    return puzzle.words.find((w) => w.id === activeWordId) ?? null;
  }, [activeWordId, puzzle]);

  const activeWordCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeWord) return set;
    for (let i = 0; i < activeWord.length; i += 1) {
      const r =
        activeWord.direction === 'down' ? activeWord.row + i : activeWord.row;
      const c =
        activeWord.direction === 'across' ? activeWord.col + i : activeWord.col;
      set.add(kCell(r, c));
    }
    return set;
  }, [activeWord]);

  const handleLoadSource = useCallback(
    async (nextSource: CrosswordSource, deckId: string, level: string) => {
      setSource(nextSource);
      setSeed(0);

      if (nextSource === 'mistakes') {
        const mistakes = loadSavedMistakeCards();
        setSourceTitle('Kho lỗi sai cá nhân');
        setWordInputs(
          mistakes.map((m) => ({
            id: m.id,
            word: m.frontText,
            clueVi: m.backText,
            ipa: m.ipa ?? null,
            partOfSpeech: null,
          }))
        );
        return;
      }

      setLoadingSource(true);
      const res = await fetchTargetRangeCardsAction(
        nextSource === 'deck'
          ? { source: 'deck', deckId }
          : { source: 'level', cefrLevel: level, limit: 80 }
      );
      setLoadingSource(false);

      if (res.ok) {
        const deckObj = decks.find((d) => d.id === deckId);
        setSourceTitle(
          nextSource === 'deck'
            ? (deckObj?.title ?? 'Bộ thẻ đã chọn')
            : `Từ vựng chuẩn ${level}`
        );
        setWordInputs(
          res.cards.map((c) => ({
            id: c.id,
            word: c.frontText,
            clueVi: c.backText,
            ipa: c.ipa,
            partOfSpeech: c.partOfSpeech,
          }))
        );
      }
    },
    [decks]
  );

  const focusCellInput = useCallback((r: number, c: number) => {
    setFocusedCell({ r, c });
    const el = inputRefs.current.get(kCell(r, c));
    el?.focus();
    el?.select();
  }, []);

  const handleSelectClue = (word: PlacedCrosswordWord) => {
    setActiveWordId(word.id);
    focusCellInput(word.row, word.col);
  };

  const handleCellClick = (r: number, c: number) => {
    if (!puzzle) return;
    const cell = puzzle.grid[r]?.[c];
    if (!cell || !cell.letter) return;

    const isSameCell = focusedCell?.r === r && focusedCell?.c === c;
    if (isSameCell && cell.acrossWordId && cell.downWordId) {
      setActiveWordId(
        activeWordId === cell.acrossWordId ? cell.downWordId : cell.acrossWordId
      );
    } else if (
      activeWordId &&
      (cell.acrossWordId === activeWordId || cell.downWordId === activeWordId)
    ) {
      // keep active direction
    } else {
      setActiveWordId(cell.acrossWordId ?? cell.downWordId);
    }
    focusCellInput(r, c);
  };

  const moveStepInActiveWord = (r: number, c: number, delta: 1 | -1) => {
    if (!puzzle) return;
    const dir: CrosswordDirection = activeWord?.direction ?? 'across';
    const nextR = dir === 'down' ? r + delta : r;
    const nextC = dir === 'across' ? c + delta : c;
    if (puzzle.grid[nextR]?.[nextC]?.letter) {
      focusCellInput(nextR, nextC);
    }
  };

  const handleCellInput = (r: number, c: number, raw: string) => {
    const letter = raw.replace(/[^A-Za-z]/g, '').slice(-1).toUpperCase();
    setChecked(false);
    setEntries((prev) => ({ ...prev, [kCell(r, c)]: letter }));
    if (letter) {
      moveStepInActiveWord(r, c, 1);
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    r: number,
    c: number
  ) => {
    if (e.key === 'Backspace') {
      const currentVal = entries[kCell(r, c)] ?? '';
      if (!currentVal) {
        e.preventDefault();
        moveStepInActiveWord(r, c, -1);
      } else {
        setEntries((prev) => ({ ...prev, [kCell(r, c)]: '' }));
      }
    } else if (e.key === 'ArrowRight' && puzzle?.grid[r]?.[c + 1]?.letter) {
      e.preventDefault();
      focusCellInput(r, c + 1);
    } else if (e.key === 'ArrowLeft' && puzzle?.grid[r]?.[c - 1]?.letter) {
      e.preventDefault();
      focusCellInput(r, c - 1);
    } else if (e.key === 'ArrowDown' && puzzle?.grid[r + 1]?.[c]?.letter) {
      e.preventDefault();
      focusCellInput(r + 1, c);
    } else if (e.key === 'ArrowUp' && puzzle?.grid[r - 1]?.[c]?.letter) {
      e.preventDefault();
      focusCellInput(r - 1, c);
    }
  };

  // Reveal 1 empty/incorrect letter inside the active word (or anywhere in puzzle)
  const handleHintOneCell = () => {
    if (!puzzle) return;
    if (activeWord) {
      for (let i = 0; i < activeWord.length; i += 1) {
        const r =
          activeWord.direction === 'down' ? activeWord.row + i : activeWord.row;
        const c =
          activeWord.direction === 'across' ? activeWord.col + i : activeWord.col;
        const key = kCell(r, c);
        const expected = puzzle.grid[r]![c]!.letter!;
        if ((entries[key] ?? '') !== expected) {
          setEntries((prev) => ({ ...prev, [key]: expected }));
          focusCellInput(r, c);
          return;
        }
      }
    }
    for (let r = 0; r < puzzle.rows; r += 1) {
      for (let c = 0; c < puzzle.cols; c += 1) {
        const expected = puzzle.grid[r]![c]!.letter;
        if (expected && (entries[kCell(r, c)] ?? '') !== expected) {
          setEntries((prev) => ({ ...prev, [kCell(r, c)]: expected }));
          focusCellInput(r, c);
          return;
        }
      }
    }
  };

  const handleRevealAll = () => {
    if (!puzzle) return;
    const filled: Record<string, string> = {};
    for (let r = 0; r < puzzle.rows; r += 1) {
      for (let c = 0; c < puzzle.cols; c += 1) {
        const expected = puzzle.grid[r]![c]!.letter;
        if (expected) filled[kCell(r, c)] = expected;
      }
    }
    setEntries(filled);
    setChecked(true);
  };

  // Compute completion stats
  const { totalLetterCells, correctLetterCells, isSolved } = useMemo(() => {
    if (!puzzle) {
      return { totalLetterCells: 0, correctLetterCells: 0, isSolved: false };
    }
    let total = 0;
    let correct = 0;
    for (let r = 0; r < puzzle.rows; r += 1) {
      for (let c = 0; c < puzzle.cols; c += 1) {
        const expected = puzzle.grid[r]![c]!.letter;
        if (!expected) continue;
        total += 1;
        if ((entries[kCell(r, c)] ?? '') === expected) correct += 1;
      }
    }
    return {
      totalLetterCells: total,
      correctLetterCells: correct,
      isSolved: total > 0 && correct === total,
    };
  }, [entries, puzzle]);

  return (
    <div className="space-y-6">
      {/* Screen Header & Controls (hidden in A4 Print Mode) */}
      <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md print:hidden sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/games"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeft className="h-3 w-3" />
                Sảnh Mini-Game
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Grid3X3 className="h-3.5 w-3.5" />
                Crossword Generator · Xếp Chữ Cục Bộ + In A4
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🧩 Trình Sinh Ô Chữ Tự Động
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Tự động tìm chữ cái giao nhau từ kho Flashcards hoặc Lỗi sai để dựng bảng ô chữ chuẩn Across/Down, giải trực tiếp hoặc in ra phiếu bài tập giấy A4 sắc nét!
            </p>
          </div>

          {/* Print A4 Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={includePrintAnswerKey}
                onChange={(e) => setIncludePrintAnswerKey(e.target.checked)}
                className="accent-emerald-600"
              />
              In kèm đáp án (Trang 2)
            </label>
            <button
              type="button"
              disabled={!puzzle}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              In phiếu A4
            </button>
          </div>
        </div>

        {/* Source Picker */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5 text-xs dark:border-white/10">
          <div className="flex gap-1.5">
            {(
              [
                { id: 'level', label: 'Theo cấp độ CEFR' },
                { id: 'deck', label: 'Chọn bộ thẻ' },
                { id: 'mistakes', label: 'Từ hay làm sai' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  void handleLoadSource(tab.id, selectedDeckId, selectedLevel)
                }
                className={`rounded-xl border px-3 py-1.5 font-extrabold transition ${
                  source === tab.id
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {source === 'level' && (
            <div className="flex flex-wrap gap-1">
              {CEFR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setSelectedLevel(lvl);
                    void handleLoadSource('level', selectedDeckId, lvl);
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-extrabold ${
                    selectedLevel === lvl
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}

          {source === 'deck' && (
            <select
              value={selectedDeckId}
              onChange={(e) => {
                setSelectedDeckId(e.target.value);
                void handleLoadSource('deck', e.target.value, selectedLevel);
              }}
              className="max-w-xs flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 dark:border-white/10 dark:bg-slate-800 dark:text-slate-100"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  [{d.cefrLevel}] {d.title} ({d.cardsCount} từ)
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Xếp bảng mới
          </button>

          {loadingSource && (
            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          )}
        </div>
      </section>

      {/* Print-Only A4 Worksheet Header */}
      <div className="hidden border-b-2 border-black pb-3 text-black print:block">
        <h1 className="text-xl font-black">
          LINGUACORE — PHIẾU Ô CHỮ TỪ VỰNG TIẾNG ANH ({sourceTitle})
        </h1>
        <p className="mt-1 text-xs">
          Họ tên: ___________________________ · Ngày: ____/____/202__ · Điền từ tiếng Anh thích hợp vào các ô Hàng ngang (Across) và Hàng dọc (Down).
        </p>
      </div>

      {/* Empty / Insufficient Words Notice */}
      {!puzzle ? (
        <div className="rounded-3xl border border-amber-300/80 bg-amber-50/80 p-6 text-center text-sm font-bold text-amber-900 dark:border-amber-400/35 dark:bg-slate-900/80 dark:text-amber-200">
          {genResult.reasonVi ?? 'Không thể tạo ô chữ từ bộ thẻ này.'}
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-12 print:block print:space-y-6">
            {/* LEFT (7 cols): Interactive Grid */}
            <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-md backdrop-blur-md lg:col-span-7 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none dark:border-white/10 dark:bg-slate-900/80">
              {/* Active Clue Banner (screen only) */}
              {activeWord && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 print:hidden dark:border-indigo-400/40 dark:bg-indigo-500/15">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      {activeWord.number}{' '}
                      {activeWord.direction === 'across'
                        ? 'Hàng ngang (Across)'
                        : 'Hàng dọc (Down)'}{' '}
                      · {activeWord.length} chữ cái
                    </span>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {activeWord.clueVi}
                    </p>
                  </div>
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => speak(activeWord.word, { lang: accent })}
                      className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-white/10 dark:bg-slate-800 dark:text-indigo-200"
                      title="Nghe gợi ý phát âm từ này"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe gợi ý
                    </button>
                  )}
                </div>
              )}

              {/* Grid Table */}
              <div className="overflow-x-auto pb-2">
                <div
                  className="mx-auto grid w-fit gap-1 rounded-2xl bg-slate-900/90 p-2.5 print:gap-0 print:rounded-none print:bg-white print:p-0"
                  style={{
                    gridTemplateColumns: `repeat(${puzzle.cols}, minmax(28px, 38px))`,
                  }}
                >
                  {puzzle.grid.map((row, rIdx) =>
                    row.map((cell, cIdx) => {
                      const key = kCell(rIdx, cIdx);
                      if (!cell.letter) {
                        return (
                          <div
                            key={key}
                            className="aspect-square rounded-md bg-slate-950/60 print:rounded-none print:bg-transparent"
                          />
                        );
                      }

                      const val = entries[key] ?? '';
                      const isInActiveWord = activeWordCellSet.has(key);
                      const isFocused =
                        focusedCell?.r === rIdx && focusedCell?.c === cIdx;
                      const isRight = checked && val === cell.letter;
                      const isWrong = checked && val !== '' && val !== cell.letter;

                      return (
                        <div
                          key={key}
                          onClick={() => handleCellClick(rIdx, cIdx)}
                          className={`relative aspect-square rounded-md border transition print:rounded-none print:border print:border-black print:bg-white ${
                            isRight
                              ? 'border-emerald-500 bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-500/30'
                              : isWrong
                                ? 'border-rose-500 bg-rose-100 dark:border-rose-400 dark:bg-rose-500/30'
                                : isFocused
                                  ? 'border-amber-400 bg-amber-100 ring-2 ring-amber-400/70 dark:bg-amber-500/35'
                                  : isInActiveWord
                                    ? 'border-indigo-400 bg-indigo-50 dark:border-indigo-400/70 dark:bg-indigo-500/25'
                                    : 'border-slate-300 bg-white dark:border-white/20 dark:bg-slate-800'
                          }`}
                        >
                          {cell.clueNumber !== null && (
                            <span className="pointer-events-none absolute top-0.5 left-1 font-mono text-[9px] font-black leading-none text-slate-600 print:text-black dark:text-slate-300">
                              {cell.clueNumber}
                            </span>
                          )}
                          <input
                            ref={(node) => {
                              if (node) inputRefs.current.set(key, node);
                              else inputRefs.current.delete(key);
                            }}
                            type="text"
                            maxLength={2}
                            value={val}
                            onChange={(e) =>
                              handleCellInput(rIdx, cIdx, e.target.value)
                            }
                            onKeyDown={(e) => handleCellKeyDown(e, rIdx, cIdx)}
                            aria-label={`Ô hàng ${rIdx + 1} cột ${cIdx + 1}`}
                            className="h-full w-full bg-transparent pt-1.5 text-center font-mono text-sm font-black uppercase text-slate-900 outline-none print:text-transparent dark:text-white"
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Action Buttons Bar (screen only) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 print:hidden dark:border-white/10">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setChecked(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Kiểm tra chữ
                  </button>
                  <button
                    type="button"
                    onClick={handleHintOneCell}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Gợi ý 1 ô
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealAll}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Hiện đáp án
                  </button>
                </div>

                <span className="font-mono text-xs font-extrabold text-slate-600 dark:text-slate-300">
                  {correctLetterCells}/{totalLetterCells} ô đúng
                </span>
              </div>

              {isSolved && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-800 print:hidden dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Xuất sắc! Bạn đã giải trọn vẹn toàn bộ {puzzle.words.length} từ trong ô chữ!
                </div>
              )}
            </div>

            {/* RIGHT (5 cols): Across & Down Clues List */}
            <aside className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 print:grid-cols-2 print:gap-6 print:text-black">
              <div className="space-y-2 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none dark:border-white/10 dark:bg-slate-900/80">
                <h2 className="text-xs font-black uppercase tracking-wider text-indigo-700 print:text-black dark:text-indigo-300">
                  → Hàng ngang (Across · {puzzle.acrossClues.length})
                </h2>
                <div className="space-y-1.5">
                  {puzzle.acrossClues.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleSelectClue(w)}
                      className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition print:border-0 print:p-0.5 print:text-black ${
                        activeWordId === w.id
                          ? 'border-indigo-400 bg-indigo-50 font-bold text-indigo-950 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-white'
                          : 'border-slate-200/70 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono font-black text-indigo-600 print:text-black dark:text-indigo-300">
                        {w.number}.
                      </span>
                      <span>
                        {w.clueVi}{' '}
                        <span className="font-mono text-[10px] opacity-65">
                          ({w.length})
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none dark:border-white/10 dark:bg-slate-900/80">
                <h2 className="text-xs font-black uppercase tracking-wider text-emerald-700 print:text-black dark:text-emerald-300">
                  ↓ Hàng dọc (Down · {puzzle.downClues.length})
                </h2>
                <div className="space-y-1.5">
                  {puzzle.downClues.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleSelectClue(w)}
                      className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition print:border-0 print:p-0.5 print:text-black ${
                        activeWordId === w.id
                          ? 'border-emerald-400 bg-emerald-50 font-bold text-emerald-950 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-white'
                          : 'border-slate-200/70 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono font-black text-emerald-600 print:text-black dark:text-emerald-300">
                        {w.number}.
                      </span>
                      <span>
                        {w.clueVi}{' '}
                        <span className="font-mono text-[10px] opacity-65">
                          ({w.length})
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>

          {/* Print-Only Page 2 Answer Key */}
          {includePrintAnswerKey && (
            <section className="hidden break-before-page pt-6 text-black print:block">
              <h2 className="border-b-2 border-black pb-2 text-lg font-black">
                TRANG 2 — ĐÁP ÁN Ô CHỮ ({sourceTitle})
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-6 text-xs">
                <div>
                  <h3 className="mb-2 font-black uppercase">Hàng ngang (Across)</h3>
                  <ul className="space-y-1">
                    {puzzle.acrossClues.map((w) => (
                      <li key={`ans-${w.id}`}>
                        <strong>{w.number}. {w.word}</strong> — {w.clueVi}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 font-black uppercase">Hàng dọc (Down)</h3>
                  <ul className="space-y-1">
                    {puzzle.downClues.map((w) => (
                      <li key={`ans-${w.id}`}>
                        <strong>{w.number}. {w.word}</strong> — {w.clueVi}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

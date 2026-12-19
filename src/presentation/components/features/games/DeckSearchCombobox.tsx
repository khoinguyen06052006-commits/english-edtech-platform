'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { DeckLevel } from '@/core/entities/flashcard.entity';

export interface ComboboxDeckItem {
  id: string;
  slug: string;
  title: string;
  cefrLevel?: string | null;
  topic?: string | null;
  cardsCount: number;
}

interface DeckSearchComboboxProps {
  decks: ComboboxDeckItem[];
  selectedDeckId: string;
  onSelectDeck: (deck: ComboboxDeckItem) => void;
  highScoresByKey?: Record<string, number>;
  onOpenChange?: (open: boolean) => void;
}

const FILTER_LEVELS: Array<'ALL' | DeckLevel> = [
  'ALL',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
];

const LEVEL_BADGE_STYLES: Record<string, string> = {
  A1: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  A2: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
  B1: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
  B2: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  C1: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
  C2: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
};

export function normalizeVietnameseSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function filterDecksForCombobox(
  decks: ComboboxDeckItem[],
  query: string,
  levelFilter: 'ALL' | DeckLevel
): ComboboxDeckItem[] {
  const normQuery = normalizeVietnameseSearch(query);
  const rawLower = query.toLowerCase().trim();

  return decks.filter((deck) => {
    if (levelFilter !== 'ALL') {
      const deckLvl = (deck.cefrLevel ?? 'A1').toUpperCase();
      if (deckLvl !== levelFilter) return false;
    }

    if (!normQuery) return true;

    const haystackNorm = normalizeVietnameseSearch(
      `${deck.title} ${deck.topic ?? ''} ${deck.cefrLevel ?? ''} ${deck.slug}`
    );
    const haystackRaw = `${deck.title} ${deck.topic ?? ''}`.toLowerCase();

    return haystackNorm.includes(normQuery) || haystackRaw.includes(rawLower);
  });
}

export function DeckSearchCombobox({
  decks,
  selectedDeckId,
  onSelectDeck,
  highScoresByKey = {},
  onOpenChange,
}: DeckSearchComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | DeckLevel>('ALL');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedDeck = useMemo(
    () => decks.find((d) => d.id === selectedDeckId) ?? decks[0] ?? null,
    [decks, selectedDeckId]
  );

  const filteredDecks = useMemo(
    () => filterDecksForCombobox(decks, query, levelFilter),
    [decks, query, levelFilter]
  );

  const setOpenSafe = (next: boolean) => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  // Focus search input when opening
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Close on click outside or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenSafe(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpenSafe(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const selectedBestScore = selectedDeck
    ? highScoresByKey[`deck:${selectedDeck.slug}`] ??
      highScoresByKey[`deck:${selectedDeck.id}`] ??
      0
    : 0;

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger Button */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setOpenSafe(!isOpen)}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
          isOpen
            ? 'border-orange-500 bg-white ring-2 ring-orange-500/20 dark:border-orange-400 dark:bg-slate-900'
            : 'border-slate-300 bg-white hover:border-orange-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-orange-400'
        }`}
      >
        {selectedDeck ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <span
              className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                LEVEL_BADGE_STYLES[(selectedDeck.cefrLevel ?? 'A1').toUpperCase()] ??
                LEVEL_BADGE_STYLES.A1
              }`}
            >
              {selectedDeck.cefrLevel ?? 'A1'}
            </span>
            <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              {selectedDeck.title}
            </span>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {selectedDeck.cardsCount} từ
            </span>
            {selectedBestScore > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                <Trophy className="h-3 w-3" />
                {selectedBestScore.toLocaleString('vi-VN')} đ
              </span>
            )}
          </div>
        ) : (
          <span className="text-sm text-slate-500 dark:text-slate-400">
            Chọn bộ Flashcard ({decks.length} bộ)...
          </span>
        )}

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
            isOpen ? 'rotate-180 text-orange-600 dark:text-orange-400' : ''
          }`}
        />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          {/* Search Bar & Level Quick Filter */}
          <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Tìm nhanh trong ${decks.length} bộ thẻ (VD: Du lịch, Fruits, A2)...`}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* CEFR Level Quick Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_LEVELS.map((lvl) => {
                const active = levelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      active
                        ? 'border border-orange-500 bg-orange-50/90 text-orange-950 dark:border-orange-400 dark:bg-orange-950/60 dark:text-orange-100'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {lvl === 'ALL' ? 'Tất cả' : lvl}
                  </button>
                );
              })}
              <span className="ml-auto text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {filteredDecks.length} bộ thẻ
              </span>
            </div>
          </div>

          {/* Options List */}
          <div
            role="listbox"
            className="max-h-72 overflow-y-auto p-1.5"
          >
            {filteredDecks.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-xs font-medium text-slate-600 dark:text-slate-400">
                <span>
                  Không tìm thấy bộ thẻ nào khớp với &ldquo;{query}&rdquo;.
                </span>
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              filteredDecks.map((deck) => {
                const isSelected = deck.id === selectedDeckId;
                const bestForDeck =
                  highScoresByKey[`deck:${deck.slug}`] ??
                  highScoresByKey[`deck:${deck.id}`] ??
                  0;
                const lvl = (deck.cefrLevel ?? 'A1').toUpperCase();

                return (
                  <button
                    key={deck.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectDeck(deck);
                      setOpenSafe(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-orange-50/90 text-orange-950 dark:bg-orange-950/50 dark:text-orange-100'
                        : 'text-slate-800 hover:bg-slate-100/80 dark:text-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                          LEVEL_BADGE_STYLES[lvl] ?? LEVEL_BADGE_STYLES.A1
                        }`}
                      >
                        {lvl}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">
                          {deck.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {bestForDeck > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                          <Trophy className="h-3 w-3" />
                          {bestForDeck.toLocaleString('vi-VN')}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {deck.cardsCount} từ
                      </span>
                      {isSelected && (
                        <Check className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

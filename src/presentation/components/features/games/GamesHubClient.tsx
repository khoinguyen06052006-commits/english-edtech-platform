'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Gamepad2,
  RotateCcw,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { HubPinnedRecentBar } from '@/presentation/components/hub/HubPinnedRecentBar';
import { HubToolCard } from '@/presentation/components/hub/HubToolCard';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { useHubPreferences } from '@/presentation/hooks/useHubPreferences';
import { CONFUSABLE_WORD_SETS } from '@/shared/constants/confusable-words';
import {
  getHubTools,
  normalizeVietnameseSearch,
} from '@/shared/constants/hub-catalog';

interface GamesHubClientProps {
  userId: string;
  userDisplayName: string;
  sentenceCount: number;
}

interface HubHighScores {
  targetRangeStandard: number;
  targetRangeSuddenDeath: number;
  sentenceBuilder: number;
  confusableWords: number;
  wordRain: number;
  trivia: number;
  grammarAuction: number;
}

type GamesTabId = 'all' | 'reflex' | 'strategy-trivia' | 'story';

const GAMES_TABS: ReadonlyArray<{ id: GamesTabId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'reflex', label: 'Phản xạ' },
  { id: 'strategy-trivia', label: 'Chiến thuật & Đố vui' },
  { id: 'story', label: 'Cốt truyện' },
];

export function GamesHubClient({
  userId,
  userDisplayName,
  sentenceCount,
}: GamesHubClientProps) {
  const [activeTab, setActiveTab] = useState<GamesTabId>('all');
  const [query, setQuery] = useState('');
  const [scores, setScores] = useState<HubHighScores>({
    targetRangeStandard: 0,
    targetRangeSuddenDeath: 0,
    sentenceBuilder: 0,
    confusableWords: 0,
    wordRain: 0,
    trivia: 0,
    grammarAuction: 0,
  });

  const { mounted, pinnedIds, recentIds, isPinned, togglePin, recordRecent } =
    useHubPreferences();

  useEffect(() => {
    try {
      const readInt = (key: string) => {
        const raw = window.localStorage.getItem(key);
        const val = raw ? Number.parseInt(raw, 10) : 0;
        return Number.isFinite(val) && val > 0 ? val : 0;
      };
      setScores({
        targetRangeStandard: readInt(`linguacore_target_range_best_${userId}`),
        targetRangeSuddenDeath: readInt(
          `linguacore_target_range_sudden_death_best_${userId}`
        ),
        sentenceBuilder: readInt(`linguacore_sentence_builder_best_${userId}`),
        confusableWords: readInt(`linguacore_confusable_best_${userId}`),
        wordRain: readInt(`linguacore_word_rain_best_${userId}`),
        trivia: readInt(`linguacore_trivia_best_${userId}`),
        grammarAuction: readInt(`linguacore_grammar_auction_best_${userId}`),
      });
    } catch {
      // Ignore storage read errors safely
    }
  }, [userId]);

  const allGameTools = useMemo(() => getHubTools('games'), []);

  const filteredTools = useMemo(() => {
    const norm = normalizeVietnameseSearch(query);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];
    return allGameTools.filter((tool) => {
      if (activeTab !== 'all' && tool.category !== activeTab) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(
        `${tool.title} ${tool.whenToUseVi} ${tool.cefrRange} ${tool.keywords.join(' ')}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allGameTools, query]);

  const overallBestScore = Math.max(
    scores.targetRangeStandard,
    scores.targetRangeSuddenDeath,
    scores.sentenceBuilder,
    scores.confusableWords,
    scores.wordRain,
    scores.trivia,
    scores.grammarAuction
  );

  const getGameMeta = (toolId: string): string | null => {
    if (toolId === 'game-target-range') {
      const best = Math.max(
        scores.targetRangeStandard,
        scores.targetRangeSuddenDeath
      );
      return best > 0 ? `Kỷ lục ${best.toLocaleString('vi-VN')}đ` : null;
    }
    if (toolId === 'game-word-rain' && scores.wordRain > 0) {
      return `Kỷ lục ${scores.wordRain.toLocaleString('vi-VN')}đ`;
    }
    if (toolId === 'game-sentence-builder') {
      if (scores.sentenceBuilder > 0) {
        return `Kỷ lục ${scores.sentenceBuilder.toLocaleString('vi-VN')}đ`;
      }
      return sentenceCount > 0 ? `${sentenceCount} câu` : null;
    }
    if (toolId === 'game-confusable-words') {
      if (scores.confusableWords > 0) {
        return `Kỷ lục ${scores.confusableWords.toLocaleString('vi-VN')}đ`;
      }
      return `${CONFUSABLE_WORD_SETS.length} bộ từ`;
    }
    if (toolId === 'game-trivia' && scores.trivia > 0) {
      return `Kỷ lục ${scores.trivia.toLocaleString('vi-VN')}đ`;
    }
    if (toolId === 'game-grammar-auction' && scores.grammarAuction > 0) {
      return `Kỷ lục $${scores.grammarAuction.toLocaleString('vi-VN')}`;
    }
    return null;
  };

  const resetFilters = () => {
    setActiveTab('all');
    setQuery('');
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Trung tâm Trò chơi Ngôn ngữ"
        badgeIcon={Gamepad2}
        title="Học tiếng Anh qua phản xạ, đấu trí & cốt truyện"
        description={`Chào ${userDisplayName.trim() || 'bạn'} — chọn trò chơi phù hợp để ôn từ vựng, bẫy ngữ pháp và đối kháng 1v1 đầy hứng khởi.`}
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Game' },
        ]}
        actions={
          <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2 dark:border-amber-400/35 dark:bg-amber-500/15">
            <Trophy
              className="h-4 w-4 text-amber-600 dark:text-amber-300"
              strokeWidth={1.75}
            />
            <div className="leading-tight">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-800/80 dark:text-amber-200/80">
                Kỷ lục cao nhất
              </span>
              <span className="font-mono text-sm font-extrabold tabular-nums text-amber-900 dark:text-amber-100">
                {overallBestScore.toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>
        }
      />

      {/* Pinned & Recent Bar */}
      <HubPinnedRecentBar
        hub="games"
        pinnedIds={pinnedIds}
        recentIds={recentIds}
        mounted={mounted}
        onOpen={recordRecent}
      />

      {/* Featured Multiplayer Party Quiz Banner */}
      <section className="lc-surface-1 flex flex-col justify-between gap-4 border-emerald-300/70 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-emerald-400/30">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Users className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Nổi bật · Chơi nhóm 3–12 người
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Mã phòng 4 ký tự · Có 3 Bot luyện tập
              </span>
            </div>
            <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
              Phòng Chơi Nhóm Party Quiz kiểu Kahoot
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Thi trắc nghiệm tốc độ từ bất kỳ bộ Flashcard nào hoặc gói Ngữ pháp Bẫy nhanh với bảng xếp hạng trực tiếp.
            </p>
          </div>
        </div>
        <Link
          href="/party-quiz"
          onClick={() => recordRecent('game-party-quiz')}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
        >
          Mở phòng chơi nhóm
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </section>

      {/* Category Tabs + Search */}
      <section className="lc-surface-2 flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Lọc thể loại trò chơi"
          className="flex flex-wrap items-center gap-1.5"
        >
          {GAMES_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                    : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm game: ban muc tieu, o chu, 1v1..."
            aria-label="Tìm trò chơi ngôn ngữ"
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>
      </section>

      {/* Games Grid or Empty State */}
      {filteredTools.length === 0 ? (
        <StudyEmptyState
          icon={Search}
          tone="amber"
          title="Không tìm thấy trò chơi phù hợp"
          description="Thử xóa bộ lọc hoặc tìm theo tên như 'dau gia', 'mua tu', 'o chu', 'trinh tham'."
          action={{
            label: 'Xóa bộ lọc',
            icon: RotateCcw,
            onClick: resetFilters,
          }}
        />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => (
            <HubToolCard
              key={tool.id}
              tool={tool}
              pinned={mounted && isPinned(tool.id)}
              onTogglePin={togglePin}
              onOpen={recordRecent}
              extraMeta={getGameMeta(tool.id)}
              highlightBadge={
                tool.id === 'game-party-quiz' ? '3–12 người' : null
              }
            />
          ))}
        </section>
      )}
    </div>
  );
}

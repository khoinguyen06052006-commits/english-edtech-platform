'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  GitBranch,
  GraduationCap,
  RotateCcw,
  Search,
  Zap,
} from 'lucide-react';
import { HubPinnedRecentBar } from '@/presentation/components/hub/HubPinnedRecentBar';
import { HubToolCard } from '@/presentation/components/hub/HubToolCard';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { useHubPreferences } from '@/presentation/hooks/useHubPreferences';
import {
  getHubTools,
  normalizeVietnameseSearch,
} from '@/shared/constants/hub-catalog';

export interface LearnHubProgressSummary {
  learnedWords: number;
  totalWords: number;
  dueCardsToday: number;
  readingCompleted: number;
  readingTotal: number;
  grammarMastered: number;
  grammarTotal: number;
}

type LearnTabId = 'all' | 'core' | 'assessment';

const LEARN_TABS: ReadonlyArray<{ id: LearnTabId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'core', label: 'Cốt lõi' },
  { id: 'assessment', label: 'Đánh giá' },
];

export function LearnHubClient({
  progress,
}: {
  progress: LearnHubProgressSummary;
}) {
  const [activeTab, setActiveTab] = useState<LearnTabId>('all');
  const [query, setQuery] = useState('');
  const { mounted, pinnedIds, recentIds, isPinned, togglePin, recordRecent } =
    useHubPreferences();

  const allLearnTools = useMemo(() => getHubTools('learn'), []);

  const filteredTools = useMemo(() => {
    const norm = normalizeVietnameseSearch(query);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];
    return allLearnTools.filter((tool) => {
      if (activeTab !== 'all' && tool.category !== activeTab) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(
        `${tool.title} ${tool.whenToUseVi} ${tool.cefrRange} ${tool.keywords.join(' ')}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allLearnTools, query]);

  const vocabPct = Math.min(
    100,
    Math.round((progress.learnedWords / Math.max(1, progress.totalWords)) * 100)
  );
  const readingPct = Math.min(
    100,
    Math.round(
      (progress.readingCompleted / Math.max(1, progress.readingTotal)) * 100
    )
  );
  const grammarPct = Math.min(
    100,
    Math.round(
      (progress.grammarMastered / Math.max(1, progress.grammarTotal)) * 100
    )
  );

  const resetFilters = () => {
    setActiveTab('all');
    setQuery('');
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Lộ trình học cốt lõi"
        badgeIcon={BookOpen}
        title="Học từ vựng, bài đọc & ngữ pháp chuẩn CEFR"
        description="Quy tụ đầy đủ 3 trụ cột kiến thức nền tảng và các công cụ đánh giá tiến độ cá nhân."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Học' },
        ]}
        actions={
          progress.dueCardsToday > 0 ? (
            <Link
              href="/flashcards?mode=due"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <Zap className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="tabular-nums">
                Ôn {progress.dueCardsToday} thẻ đến hạn
              </span>
            </Link>
          ) : (
            <Link
              href="/placement-test"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <span>Kiểm tra trình độ 3 phút</span>
            </Link>
          )
        }
      />

      {/* Compact Real Progress Strip */}
      <section
        aria-label="Tóm tắt tiến độ học tập"
        className="grid gap-3 sm:grid-cols-3"
      >
        <div className="lc-surface-2 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <GitBranch
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300"
                strokeWidth={1.75}
              />
              Từ đã học
            </span>
            <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {vocabPct}%
            </span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
            {progress.learnedWords.toLocaleString('vi-VN')}{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              / {progress.totalWords.toLocaleString('vi-VN')} từ
            </span>
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
              style={{ width: `${vocabPct}%` }}
            />
          </div>
        </div>

        <div className="lc-surface-2 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen
                className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300"
                strokeWidth={1.75}
              />
              Bài đọc đã xong
            </span>
            <span className="font-mono font-bold tabular-nums text-sky-700 dark:text-sky-300">
              {readingPct}%
            </span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
            {progress.readingCompleted}{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              / {progress.readingTotal} bài
            </span>
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
            <div
              className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
              style={{ width: `${readingPct}%` }}
            />
          </div>
        </div>

        <div className="lc-surface-2 p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap
                className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300"
                strokeWidth={1.75}
              />
              Ngữ pháp nắm vững
            </span>
            <span className="font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              {grammarPct}%
            </span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
            {progress.grammarMastered}{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              / {progress.grammarTotal} chủ điểm
            </span>
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
              style={{ width: `${grammarPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Pinned & Recent Bar */}
      <HubPinnedRecentBar
        hub="learn"
        pinnedIds={pinnedIds}
        recentIds={recentIds}
        mounted={mounted}
        onOpen={recordRecent}
      />

      {/* Filter Bar + Search */}
      <section className="lc-surface-2 flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Lọc nhóm học tập"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LEARN_TABS.map((tab) => {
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
            placeholder="Tìm từ vựng, bài đọc, ngữ pháp..."
            aria-label="Tìm công cụ học"
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>
      </section>

      {/* Tool Grid or Empty State */}
      {filteredTools.length === 0 ? (
        <StudyEmptyState
          icon={Search}
          tone="emerald"
          title="Không tìm thấy mục học phù hợp"
          description="Thử xóa bộ lọc hoặc nhập từ khóa ngắn gọn hơn (hỗ trợ tiếng Việt không dấu)."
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
            />
          ))}
        </section>
      )}
    </div>
  );
}

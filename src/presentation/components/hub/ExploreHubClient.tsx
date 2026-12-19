'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FolderOpen,
  Puzzle,
  RotateCcw,
  Search,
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

type ExploreTabId = 'all' | 'spaces' | 'culture-utilities';

const EXPLORE_TABS: ReadonlyArray<{ id: ExploreTabId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'spaces', label: 'Không gian' },
  { id: 'culture-utilities', label: 'Văn hóa & Tiện ích' },
];

export function ExploreHubClient({
  hasXrayExtension,
}: {
  hasXrayExtension: boolean;
}) {
  const [activeTab, setActiveTab] = useState<ExploreTabId>('all');
  const [query, setQuery] = useState('');
  const [extensionGuideOpen, setExtensionGuideOpen] = useState(false);

  const { mounted, pinnedIds, recentIds, isPinned, togglePin, recordRecent } =
    useHubPreferences();

  const allExploreTools = useMemo(() => getHubTools('explore'), []);

  const filteredTools = useMemo(() => {
    const norm = normalizeVietnameseSearch(query);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];
    return allExploreTools.filter((tool) => {
      if (activeTab !== 'all' && tool.category !== activeTab) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(
        `${tool.title} ${tool.whenToUseVi} ${tool.cefrRange} ${tool.keywords.join(' ')}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allExploreTools, query]);

  const showExtensionCard =
    hasXrayExtension &&
    (activeTab === 'all' || activeTab === 'culture-utilities') &&
    (!query.trim() ||
      normalizeVietnameseSearch(
        'extension linguacore x-ray chrome edge tien ich trinh duyet youtube'
      ).includes(normalizeVietnameseSearch(query)));

  const resetFilters = () => {
    setActiveTab('all');
    setQuery('');
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Không gian & Tiện ích sáng tạo"
        badgeIcon={Compass}
        title="Khám phá tiếng Anh qua không gian 3D, văn hóa & tiện ích"
        description="Vũ trụ từ vựng, lâu đài trí nhớ, phòng tự học đa âm thanh, rap nhịp điệu, truyện tin nhắn và tiện ích mở rộng."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Khám phá' },
        ]}
      />

      {/* Pinned & Recent Bar */}
      <HubPinnedRecentBar
        hub="explore"
        pinnedIds={pinnedIds}
        recentIds={recentIds}
        mounted={mounted}
        onOpen={recordRecent}
      />

      {/* Tabs + Search */}
      <section className="lc-surface-2 flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Lọc nhóm khám phá"
          className="flex flex-wrap items-center gap-1.5"
        >
          {EXPLORE_TABS.map((tab) => {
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
            placeholder="Tìm: galaxy, lau dai, study room, x-ray..."
            aria-label="Tìm không gian khám phá"
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>
      </section>

      {/* Cards Grid + Optional Extension Card */}
      {filteredTools.length === 0 && !showExtensionCard ? (
        <StudyEmptyState
          icon={Search}
          tone="indigo"
          title="Không tìm thấy không gian phù hợp"
          description="Thử xóa bộ lọc hoặc tìm theo từ khóa như 'galaxy', '3d', 'rap', 'goc tu'."
          action={{
            label: 'Xóa bộ lọc',
            icon: RotateCcw,
            onClick: resetFilters,
          }}
        />
      ) : (
        <div className="space-y-5">
          {filteredTools.length > 0 && (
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

          {/* LinguaCore X-Ray Chrome/Edge Extension Guide Card (only when folder exists in repo) */}
          {showExtensionCard && (
            <section className="lc-surface-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Puzzle className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                        Extension trình duyệt LinguaCore X-Ray
                      </h2>
                      <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                        Chrome &amp; Edge · Manifest V3
                      </span>
                    </div>
                    <p className="max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Quét từ vựng ngay khi đọc báo tiếng Anh hoặc xem phụ đề YouTube và lưu thẳng vào kho Flashcard cá nhân.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExtensionGuideOpen((v) => !v)}
                  aria-expanded={extensionGuideOpen}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <span>{extensionGuideOpen ? 'Ẩn hướng dẫn' : 'Xem cách cài đặt'}</span>
                  {extensionGuideOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {extensionGuideOpen && (
                <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                    <FolderOpen className="h-4 w-4 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
                    Cài đặt cục bộ trong 30 giây từ thư mục mã nguồn:
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed">
                    <li>
                      Mở trình duyệt Chrome hoặc Microsoft Edge và truy cập{' '}
                      <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                        chrome://extensions
                      </code>{' '}
                      (hoặc{' '}
                      <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                        edge://extensions
                      </code>
                      ).
                    </li>
                    <li>
                      Bật chế độ <strong>Developer mode</strong> ở góc trên bên phải.
                    </li>
                    <li>
                      Chọn <strong>Load unpacked</strong> và trỏ vào thư mục{' '}
                      <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                        extensions/linguacore-xray
                      </code>{' '}
                      trong dự án.
                    </li>
                  </ol>
                  <p className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Hoạt động hoàn toàn cục bộ, không yêu cầu khóa trả phí.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import type { CEFRLevel } from '@/core/entities/flashcard.entity';
import type { WeaknessDiagnosticReport } from '@/domain/diagnostics/weakness-analyzer';
import { HubPinnedRecentBar } from '@/presentation/components/hub/HubPinnedRecentBar';
import { HubToolCard } from '@/presentation/components/hub/HubToolCard';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { useHubPreferences } from '@/presentation/hooks/useHubPreferences';
import {
  getHubToolById,
  getHubTools,
  HubToolItem,
  normalizeVietnameseSearch,
} from '@/shared/constants/hub-catalog';
import {
  getOnboardingGoalMeta,
  loadLocalOnboardingPrefs,
  ONBOARDING_UPDATED_EVENT,
  OnboardingGoalId,
} from '@/shared/constants/onboarding';

type PracticeTabId =
  | 'all'
  | 'real-listening'
  | 'speaking'
  | 'reading-writing'
  | 'grammar-fixes'
  | 'exam-prep';

const PRACTICE_TABS: ReadonlyArray<{ id: PracticeTabId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'real-listening', label: 'Nghe đời thực' },
  { id: 'speaking', label: 'Luyện nói' },
  { id: 'reading-writing', label: 'Đọc & Viết' },
  { id: 'grammar-fixes', label: 'Trị lỗi ngữ pháp' },
  { id: 'exam-prep', label: 'Ôn thi' },
];

const VALID_CEFR = new Set<CEFRLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

function buildWeaknessRecommendations(params: {
  report: WeaknessDiagnosticReport | null;
  placedCefr: CEFRLevel | null;
  learningGoal: OnboardingGoalId | null;
}): Array<{ tool: HubToolItem; reason: string }> {
  const picks: Array<{ id: string; reason: string }> = [];
  const added = new Set<string>();
  const push = (id: string, reason: string) => {
    if (added.has(id) || picks.length >= 3) return;
    added.add(id);
    picks.push({ id, reason });
  };

  // 1. Analyze server weakness signals if present
  if (params.report && params.report.totalMistakeSignals > 0) {
    for (const item of params.report.topWeaknesses) {
      const lower = `${item.id} ${item.label}`.toLowerCase();
      if (lower.includes('preposition') || lower.includes('giới từ')) {
        push('practice-preposition-compass', 'Củng cố giới từ hay nhầm');
      } else if (lower.includes('phrasal') || lower.includes('cụm động từ')) {
        push('practice-phrasal-reactor', 'Luyện cụm động từ hay sai');
      } else if (lower.includes('tense') || lower.includes('thì')) {
        push('practice-tense-map', 'Phân biệt nhanh các thì');
      } else if (item.dimension === 'grammar') {
        push('practice-syntax-lab', 'Củng cố cấu trúc câu');
      } else if (lower.includes('verb') || lower.includes('động từ')) {
        push('practice-drills', 'Tăng phản xạ động từ');
      }
    }
    push('practice-linter', 'Soi & sửa lỗi diễn đạt');
  }

  // 2. Tailor to Onboarding learning goal if selected
  if (picks.length < 3 && params.learningGoal) {
    if (params.learningGoal === 'foundation_a1_a2') {
      push('practice-ipa-lab', 'Xây gốc 44 âm IPA');
      push('practice-tense-map', 'Nắm chắc 12 thì cốt lõi');
      push('practice-numbers-lab', 'Nghe con số & ngày tháng');
    } else if (params.learningGoal === 'communication') {
      push('practice-roleplay', 'Hội thoại tình huống thật');
      push('practice-connected-speech', 'Bắt nhịp nối âm bản xứ');
      push('practice-speaking', 'Luyện nói phản xạ');
    } else if (params.learningGoal === 'ielts') {
      push('practice-mock-exams', 'Thi thử chuẩn cấu trúc IELTS');
      push('practice-noun-lab', 'Cụm danh từ học thuật');
      push('practice-register-dj', 'Chuẩn hóa văn phong học thuật');
    } else if (params.learningGoal === 'work_toeic') {
      push('practice-subtext-lab', 'Sắc thái lịch sự công sở');
      push('practice-mock-exams', 'Luyện đề chuẩn nhịp TOEIC');
      push('practice-realia-lab', 'Giải mã tài liệu & email thật');
    }
  }

  // 3. Adapt to Placement Test CEFR level if available
  if (picks.length < 3 && params.placedCefr) {
    if (params.placedCefr === 'A1' || params.placedCefr === 'A2') {
      push('practice-ipa-lab', `Phù hợp bậc ${params.placedCefr}`);
      push('practice-numbers-lab', `Nghe thực tế bậc ${params.placedCefr}`);
      push('practice-tense-map', `Gốc ngữ pháp ${params.placedCefr}`);
    } else if (params.placedCefr === 'B1' || params.placedCefr === 'B2') {
      push('practice-connected-speech', `Luyện nghe nhanh ${params.placedCefr}`);
      push('practice-roleplay', `Phản xạ giao tiếp ${params.placedCefr}`);
      push('practice-mock-exams', `Chuẩn nhịp thi ${params.placedCefr}`);
    } else {
      push('practice-subtext-lab', `Sắc thái nâng cao ${params.placedCefr}`);
      push('practice-register-dj', `Văn phong học thuật ${params.placedCefr}`);
      push('practice-noun-lab', `Cụm danh từ ${params.placedCefr}`);
    }
  }

  // 3. Default starter trio for newcomers (IPA Lab, Speaking, Tense Map)
  push('practice-ipa-lab', 'Nhập môn chuẩn âm');
  push('practice-speaking', 'Luyện nói tự nhiên');
  push('practice-tense-map', 'Gốc 12 thì rõ ràng');

  return picks
    .map((p) => {
      const tool = getHubToolById(p.id);
      return tool ? { tool, reason: p.reason } : null;
    })
    .filter((x): x is { tool: HubToolItem; reason: string } => Boolean(x));
}

export function PracticeHubClient({
  userId,
  weaknessReport,
  initialLearningGoal = null,
}: {
  userId: string | null;
  weaknessReport: WeaknessDiagnosticReport | null;
  initialLearningGoal?: OnboardingGoalId | null;
}) {
  const [activeTab, setActiveTab] = useState<PracticeTabId>('all');
  const [query, setQuery] = useState('');
  const [placedCefr, setPlacedCefr] = useState<CEFRLevel | null>(null);
  const [learningGoal, setLearningGoal] = useState<OnboardingGoalId | null>(
    initialLearningGoal
  );
  const { mounted, pinnedIds, recentIds, isPinned, togglePin, recordRecent } =
    useHubPreferences();

  useEffect(() => {
    if (!userId) return;
    const syncLocal = () => {
      try {
        const onboarding = loadLocalOnboardingPrefs(userId);
        if (onboarding?.learning_goal) {
          setLearningGoal(onboarding.learning_goal);
        }
        const raw = window.localStorage.getItem(
          `linguacore_placement_result_${userId}`
        );
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          estimatedCefr?: string;
          cefrLevel?: string;
        };
        const lvl = (
          parsed.estimatedCefr ??
          parsed.cefrLevel ??
          ''
        ).toUpperCase() as CEFRLevel;
        if (VALID_CEFR.has(lvl)) {
          setPlacedCefr(lvl);
        }
      } catch {
        // Ignore storage errors
      }
    };
    syncLocal();
    window.addEventListener(ONBOARDING_UPDATED_EVENT, syncLocal);
    return () => {
      window.removeEventListener(ONBOARDING_UPDATED_EVENT, syncLocal);
    };
  }, [userId]);

  const allPracticeTools = useMemo(() => getHubTools('practice'), []);

  const recommendations = useMemo(
    () =>
      buildWeaknessRecommendations({
        report: weaknessReport,
        placedCefr,
        learningGoal,
      }),
    [weaknessReport, placedCefr, learningGoal]
  );

  const activeGoalTitle = learningGoal
    ? getOnboardingGoalMeta(learningGoal).title
    : null;

  const filteredTools = useMemo(() => {
    const norm = normalizeVietnameseSearch(query);
    const tokens = norm ? norm.split(/\s+/).filter(Boolean) : [];
    return allPracticeTools.filter((tool) => {
      if (activeTab !== 'all' && tool.category !== activeTab) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeVietnameseSearch(
        `${tool.title} ${tool.whenToUseVi} ${tool.cefrRange} ${tool.keywords.join(' ')}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [activeTab, allPracticeTools, query]);

  const dynamicGrammarTools = useMemo(
    () => filteredTools.filter((t) => t.subGroup === 'dynamic-grammar'),
    [filteredTools]
  );
  const standardPracticeTools = useMemo(
    () => filteredTools.filter((t) => t.subGroup !== 'dynamic-grammar'),
    [filteredTools]
  );

  const resetFilters = () => {
    setActiveTab('all');
    setQuery('');
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Thực hành theo nhu cầu"
        badgeIcon={Target}
        title="Phòng luyện 4 kỹ năng & Trị lỗi thực chiến"
        description="Chọn đúng phòng luyện theo tình huống bạn đang vướng — mỗi công cụ đều ghi rõ dùng khi nào."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện' },
        ]}
      />

      {/* Smart Top Recommendations: Gợi ý theo điểm yếu của bạn */}
      <section
        aria-label="Gợi ý theo điểm yếu của bạn"
        className="lc-surface-2 space-y-3 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-heading text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
                Gợi ý theo điểm yếu &amp; mục tiêu của bạn
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {weaknessReport && weaknessReport.totalMistakeSignals > 0
                  ? activeGoalTitle
                    ? `Chọn lọc từ lịch sử lỗi sai gần đây và mục tiêu "${activeGoalTitle}".`
                    : 'Chọn lọc tự động từ lịch sử lỗi sai gần đây và lộ trình của bạn.'
                  : activeGoalTitle
                    ? `Tối ưu riêng cho lộ trình "${activeGoalTitle}" của bạn.`
                    : placedCefr
                      ? `Gợi ý tối ưu cho trình độ CEFR ${placedCefr} của bạn.`
                      : '3 phòng luyện nhập môn tốt nhất để khởi động phản xạ nghe – nói – ngữ pháp.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3.5 md:grid-cols-3">
          {recommendations.map(({ tool, reason }) => (
            <HubToolCard
              key={`rec-${tool.id}`}
              tool={tool}
              pinned={mounted && isPinned(tool.id)}
              onTogglePin={togglePin}
              onOpen={recordRecent}
              highlightBadge={reason}
            />
          ))}
        </div>
      </section>

      {/* Pinned & Recent Bar */}
      <HubPinnedRecentBar
        hub="practice"
        pinnedIds={pinnedIds}
        recentIds={recentIds}
        mounted={mounted}
        onOpen={recordRecent}
      />

      {/* Need-Based Filter Tabs + Diacritic-Insensitive Search */}
      <section className="lc-surface-2 flex flex-col justify-between gap-3 p-3.5 lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="Lọc theo nhu cầu thực hành"
          className="flex flex-wrap items-center gap-1.5"
        >
          {PRACTICE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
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

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm không dấu: noi am, 12 thi, vietlish..."
            aria-label="Tìm phòng luyện tập"
            className="h-9 w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>
      </section>

      {/* Filtered Results */}
      {filteredTools.length === 0 ? (
        <StudyEmptyState
          icon={Search}
          tone="indigo"
          title="Không tìm thấy phòng luyện tập phù hợp"
          description="Thử xóa bộ lọc hoặc tìm theo nhu cầu như 'ipa', 'noi am', '12 thi', 'email'."
          action={{
            label: 'Xóa bộ lọc',
            icon: RotateCcw,
            onClick: resetFilters,
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Standard need-based tools */}
          {standardPracticeTools.length > 0 && (
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {standardPracticeTools.map((tool) => (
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

          {/* Dedicated Sub-group: Ngữ pháp động (Dynamic Grammar) */}
          {dynamicGrammarTools.length > 0 && (
            <section
              aria-label="Nhóm Ngữ pháp động"
              className="lc-surface-2 space-y-3.5 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <Wrench className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
                      Ngữ pháp động — Học trực quan bằng tương tác
                    </h2>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {dynamicGrammarTools.length} phòng mô phỏng trực quan giúp hiểu bản chất câu, 12 thì, To-V/V-ing, Câu gián tiếp, Điều kiện, Phrasal Verbs và Cụm danh từ.
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                  {dynamicGrammarTools.length} phòng tương tác
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {dynamicGrammarTools.map((tool) => (
                  <HubToolCard
                    key={tool.id}
                    tool={tool}
                    pinned={mounted && isPinned(tool.id)}
                    onTogglePin={togglePin}
                    onOpen={recordRecent}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

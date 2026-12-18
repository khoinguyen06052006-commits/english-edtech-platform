'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Filter,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  formatGrammarCategoryLabel,
  GRAMMAR_CATEGORIES,
  GRAMMAR_LEVEL_META,
  GrammarCategory,
  GrammarProgressStatus,
  GrammarTopic,
  UserGrammarProgress,
} from '@/core/entities/grammar.entity';
import { Button } from '@/presentation/components/ui/button';

export const LOCAL_GRAMMAR_PROGRESS_KEY = 'linguacore_grammar_progress_v1';

export interface LocalGrammarProgressRecord {
  status: GrammarProgressStatus;
  bestScore: number;
  attemptsCount: number;
  lastPracticedAt: string;
}

export function loadLocalGrammarProgress(): Record<
  string,
  LocalGrammarProgressRecord
> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_GRAMMAR_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LocalGrammarProgressRecord>;
  } catch {
    return {};
  }
}

export function saveLocalGrammarProgress(
  slug: string,
  record: LocalGrammarProgressRecord
): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadLocalGrammarProgress();
    const prev = current[slug];
    current[slug] = {
      status:
        prev?.status === 'mastered' || record.status === 'mastered'
          ? 'mastered'
          : record.status,
      bestScore: Math.max(prev?.bestScore ?? 0, record.bestScore),
      attemptsCount: (prev?.attemptsCount ?? 0) + 1,
      lastPracticedAt: record.lastPracticedAt,
    };
    window.localStorage.setItem(
      LOCAL_GRAMMAR_PROGRESS_KEY,
      JSON.stringify(current)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function shortenTopicTitle(title: string, maxLen = 26): string {
  const trimmed = title.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1).trimEnd()}…`;
}

interface GrammarCatalogClientProps {
  topics: GrammarTopic[];
  initialProgressBySlug: Record<string, UserGrammarProgress>;
  initialLevel?: CEFRLevel | 'ALL';
  initialCategory?: GrammarCategory | 'ALL';
}

export function GrammarCatalogClient({
  topics,
  initialProgressBySlug,
  initialLevel = 'ALL',
  initialCategory = 'ALL',
}: GrammarCatalogClientProps) {
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel | 'ALL'>(
    initialLevel
  );
  const [selectedCategory, setSelectedCategory] = useState<
    GrammarCategory | 'ALL'
  >(initialCategory);
  const [selectedStatus, setSelectedStatus] = useState<
    'ALL' | GrammarProgressStatus
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const mergedProgressBySlug = useMemo(() => {
    const combined: Record<
      string,
      { status: GrammarProgressStatus; bestScore: number }
    > = {};

    for (const [slug, sp] of Object.entries(initialProgressBySlug)) {
      combined[slug] = {
        status: sp.status,
        bestScore: sp.bestScore,
      };
    }
    return combined;
  }, [initialProgressBySlug]);

  const orderedTopics = useMemo(
    () =>
      [...topics].sort(
        (a, b) => a.position - b.position || a.code.localeCompare(b.code)
      ),
    [topics]
  );

  const levelStats = useMemo(() => {
    const stats: Record<
      string,
      { total: number; mastered: number; learning: number }
    > = {
      ALL: { total: orderedTopics.length, mastered: 0, learning: 0 },
    };

    for (const meta of GRAMMAR_LEVEL_META) {
      stats[meta.level] = { total: 0, mastered: 0, learning: 0 };
    }

    for (const t of orderedTopics) {
      const st = mergedProgressBySlug[t.slug]?.status ?? 'not_started';
      stats[t.cefrLevel]!.total += 1;
      if (st === 'mastered') {
        stats[t.cefrLevel]!.mastered += 1;
        stats.ALL!.mastered += 1;
      } else if (st === 'learning') {
        stats[t.cefrLevel]!.learning += 1;
        stats.ALL!.learning += 1;
      }
    }
    return stats;
  }, [orderedTopics, mergedProgressBySlug]);

  const categoryCountsInSelectedLevel = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    for (const cat of GRAMMAR_CATEGORIES) {
      counts[cat] = 0;
    }
    for (const t of orderedTopics) {
      if (selectedLevel !== 'ALL' && t.cefrLevel !== selectedLevel) {
        continue;
      }
      counts.ALL = (counts.ALL ?? 0) + 1;
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    }
    return counts;
  }, [orderedTopics, selectedLevel]);

  const firstCurriculumTopic = useMemo(
    () =>
      orderedTopics.find((t) => t.code === 'GR-A1-01') ??
      orderedTopics[0] ??
      null,
    [orderedTopics]
  );

  const hasStartedCurriculum =
    (levelStats.ALL?.mastered ?? 0) > 0 || (levelStats.ALL?.learning ?? 0) > 0;

  const nextUnmasteredTopic = useMemo(
    () =>
      orderedTopics.find(
        (t) =>
          (mergedProgressBySlug[t.slug]?.status ?? 'not_started') !== 'mastered'
      ) ?? null,
    [orderedTopics, mergedProgressBySlug]
  );

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedTopics.filter((t) => {
      if (selectedLevel !== 'ALL' && t.cefrLevel !== selectedLevel) {
        return false;
      }
      if (selectedCategory !== 'ALL' && t.category !== selectedCategory) {
        return false;
      }
      const status = mergedProgressBySlug[t.slug]?.status ?? 'not_started';
      if (selectedStatus !== 'ALL' && status !== selectedStatus) {
        return false;
      }
      if (q) {
        const hay = `${t.code} ${t.titleEn} ${t.titleVi} ${t.formula} ${t.explanationVi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    orderedTopics,
    selectedLevel,
    selectedCategory,
    selectedStatus,
    searchQuery,
    mergedProgressBySlug,
  ]);

  const resetFilters = () => {
    setSelectedLevel('ALL');
    setSelectedCategory('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
  };

  const overallPercent =
    levelStats.ALL!.total > 0
      ? Math.round((levelStats.ALL!.mastered / levelStats.ALL!.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <section className="aurora-keep-banner rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-indigo-50/70 p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-slate-900/55 dark:from-purple-950/40 dark:via-slate-900/75 dark:to-indigo-950/40">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800 dark:border dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200">
                <GraduationCap className="h-3.5 w-3.5" />
                Grammar Mastery Studio · {levelStats.ALL!.total} Chủ điểm A1 → C2
              </span>
              <Link
                href="/grammar/shorts"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-1 text-xs font-black text-slate-950 shadow-sm transition hover:scale-[1.03] hover:brightness-105"
              >
                <Zap className="h-3.5 w-3.5 fill-current" />
                ⚡ Shorts 60s
              </Link>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
              Lộ trình Ngữ pháp Tiếng Anh Toàn diện
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Học đúng bản chất qua <strong className="text-slate-900 dark:text-slate-100">Công thức cốt lõi</strong>, cảnh báo{' '}
              <strong className="text-rose-700 dark:text-rose-400">Bẫy lỗi sai người Việt hay gặp</strong> và thực hành 5+ câu bài tập ngay sau mỗi bài để mở khóa huy hiệu Đã nắm vững.
            </p>
          </div>

          <div className="min-w-[260px] shrink-0 rounded-2xl border border-violet-200/80 bg-white/95 p-4 shadow-sm lg:w-[320px] dark:border-white/10 dark:bg-slate-800/75">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500 dark:text-slate-400">Tiến độ nắm vững</span>
              <span className="text-violet-700 dark:text-purple-300">{overallPercent}%</span>
            </div>
            <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {levelStats.ALL!.mastered}{' '}
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-400">
                / {levelStats.ALL!.total} chủ điểm
              </span>
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900/70">
              <div
                className="h-full rounded-full bg-violet-600 transition-all dark:bg-purple-500"
                style={{ width: `${overallPercent}%` }}
              />
            </div>

            {!hasStartedCurriculum && firstCurriculumTopic ? (
              <Link
                href={`/grammar/${firstCurriculumTopic.slug}`}
                className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 dark:bg-purple-600 dark:hover:bg-purple-500"
              >
                <span className="truncate">
                  Bắt đầu bài đầu tiên ({firstCurriculumTopic.code})
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : hasStartedCurriculum && nextUnmasteredTopic ? (
              <Link
                href={`/grammar/${nextUnmasteredTopic.slug}`}
                title={`${nextUnmasteredTopic.code} — ${nextUnmasteredTopic.titleVi}`}
                className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 transition hover:border-violet-300 hover:bg-violet-100 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30"
              >
                <span className="truncate">
                  Tiếp tục: {nextUnmasteredTopic.code} —{' '}
                  {shortenTopicTitle(nextUnmasteredTopic.titleVi)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : hasStartedCurriculum && firstCurriculumTopic ? (
              <Link
                href={`/grammar/${firstCurriculumTopic.slug}`}
                className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
              >
                <span className="truncate">
                  Đã vững 100%! Ôn lại từ {firstCurriculumTopic.code}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Filters Panel: 6 CEFR Levels + Progress Bars & 9 Knowledge Categories */}
      <section className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        {/* Level Progression Cards */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
          <button
            type="button"
            onClick={() => setSelectedLevel('ALL')}
            className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
              selectedLevel === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800'
            }`}
          >
            <span className="text-xs font-extrabold">Tất cả A1–C2</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-lg font-extrabold">
                {levelStats.ALL!.total}
              </span>
              <span
                className={`text-[10px] font-bold ${
                  selectedLevel === 'ALL'
                    ? 'text-slate-300 dark:text-purple-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {levelStats.ALL!.mastered} vững
              </span>
            </div>
          </button>

          {GRAMMAR_LEVEL_META.map((meta) => {
            const st = levelStats[meta.level] ?? {
              total: meta.expectedCount,
              mastered: 0,
              learning: 0,
            };
            const pct =
              st.total > 0 ? Math.round((st.mastered / st.total) * 100) : 0;
            const active = selectedLevel === meta.level;

            return (
              <button
                key={meta.level}
                type="button"
                onClick={() => setSelectedLevel(meta.level)}
                className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-violet-600 bg-violet-600 text-white shadow-sm dark:border-purple-400/50 dark:bg-purple-500/25 dark:text-purple-100'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-violet-300 hover:bg-violet-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">
                    {meta.label} ({st.total})
                  </span>
                </div>

                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span
                      className={
                        active
                          ? 'text-violet-100 dark:text-purple-200'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {st.mastered}/{st.total} vững
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div
                    className={`h-1.5 w-full overflow-hidden rounded-full ${
                      active
                        ? 'bg-white/25 dark:bg-purple-400/25'
                        : 'bg-slate-100 dark:bg-slate-900/70'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all ${
                        active ? 'bg-white dark:bg-purple-300' : meta.progressFillClass
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 9 Knowledge Categories + Status + Search */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Nhóm kiến thức:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === 'ALL'
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                  : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
              }`}
            >
              Tất cả nhóm ({categoryCountsInSelectedLevel.ALL ?? 0})
            </button>
            {GRAMMAR_CATEGORIES.map((cat) => {
              const count = categoryCountsInSelectedLevel[cat] ?? 0;
              const isEmpty = count === 0;
              const isSelected = selectedCategory === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? isEmpty
                        ? 'border-violet-600/80 bg-violet-600/80 text-white opacity-75 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-purple-200'
                        : 'border-violet-600 bg-violet-600 text-white shadow-sm dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                      : isEmpty
                        ? 'border-transparent bg-slate-100/80 text-slate-500 opacity-50 hover:bg-slate-200/70 hover:opacity-75 dark:border-white/5 dark:bg-slate-800/45 dark:text-slate-500 dark:hover:bg-slate-800/75'
                        : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  {formatGrammarCategoryLabel(cat)} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold dark:border-white/10 dark:bg-slate-800/80">
              {(
                [
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'not_started', label: 'Mới' },
                  { id: 'learning', label: 'Đang học' },
                  { id: 'mastered', label: 'Đã nắm vững' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedStatus(tab.id)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    selectedStatus === tab.id
                      ? 'border border-transparent bg-white text-slate-900 shadow-sm dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <span className="whitespace-nowrap text-xs font-semibold text-slate-500 dark:text-slate-400">
                Hiển thị <strong className="text-slate-900 dark:text-slate-100">{filteredTopics.length}</strong> chủ điểm
              </span>
              <div className="relative w-full shrink-0 sm:w-72 lg:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã GR-, tên bài, công thức..."
                  aria-label="Tìm kiếm chủ điểm ngữ pháp"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-purple-400/60 dark:focus:ring-purple-500/20"
                />
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Topic Cards Grid */}
      {filteredTopics.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-slate-900/75">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500 dark:border dark:border-purple-400/30 dark:bg-purple-500/20 dark:text-purple-200">
            <Layers className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-slate-800 dark:text-slate-100">
            {selectedCategory !== 'ALL' &&
            selectedLevel !== 'ALL' &&
            (categoryCountsInSelectedLevel[selectedCategory] ?? 0) === 0
              ? `Không có chủ điểm "${formatGrammarCategoryLabel(selectedCategory)}" ở cấp độ ${selectedLevel}`
              : 'Không tìm thấy chủ điểm ngữ pháp phù hợp'}
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {selectedCategory !== 'ALL' &&
            selectedLevel !== 'ALL' &&
            (categoryCountsInSelectedLevel[selectedCategory] ?? 0) === 0
              ? `Nhóm kiến thức "${formatGrammarCategoryLabel(selectedCategory)}" chưa có bài học thuộc trình độ ${selectedLevel}. Bạn có thể chuyển sang xem tất cả nhóm ở ${selectedLevel} hoặc đặt lại bộ lọc.`
              : 'Sự kết hợp giữa cấp độ CEFR, nhóm kiến thức, trạng thái và từ khóa tìm kiếm hiện không có bài học khớp.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {selectedCategory !== 'ALL' && (
              <Button
                type="button"
                size="sm"
                onClick={() => setSelectedCategory('ALL')}
                className="gap-1.5 bg-violet-600 text-white hover:bg-violet-700"
              >
                Xem tất cả nhóm
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa bộ lọc
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTopics.map((topic) => {
            const levelMeta =
              GRAMMAR_LEVEL_META.find((m) => m.level === topic.cefrLevel) ??
              GRAMMAR_LEVEL_META[0]!;
            const prog = mergedProgressBySlug[topic.slug];
            const status = prog?.status ?? 'not_started';

            return (
              <Link
                key={topic.code}
                href={`/grammar/${topic.slug}`}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg border border-slate-200/90 bg-slate-100/90 px-2 py-0.5 font-mono text-[10px] font-bold tracking-tight text-slate-600 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300">
                        {topic.code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${levelMeta.badgeClass}`}
                      >
                        {topic.cefrLevel}
                      </span>
                    </div>

                    {status === 'mastered' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Đã nắm vững ({prog?.bestScore ?? 100}%)
                      </span>
                    ) : status === 'learning' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                        <Sparkles className="h-3 w-3" />
                        Đang học ({prog?.bestScore ?? 0}%)
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-900/70 dark:text-slate-400">
                        Mới
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-violet-600 dark:text-purple-300">
                      {formatGrammarCategoryLabel(topic.category)}
                    </p>
                    <h2 className="mt-0.5 line-clamp-2 text-base font-extrabold text-slate-900 group-hover:text-violet-700 dark:text-slate-100 dark:group-hover:text-purple-300">
                      {topic.titleVi}
                    </h2>
                    <p className="mt-0.5 line-clamp-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {topic.titleEn}
                    </p>
                  </div>

                  {/* Compact Formula Chip */}
                  <div className="rounded-2xl border border-indigo-100/90 bg-indigo-50/55 px-3 py-2 dark:border-indigo-400/25 dark:bg-slate-900/70">
                    <p className="line-clamp-2 font-mono text-[11px] font-semibold leading-relaxed text-indigo-950 dark:text-indigo-200">
                      {topic.formula}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-violet-700 dark:border-white/10 dark:text-purple-300">
                  <span>{topic.exercises.length} câu thực hành</span>
                  <span className="inline-flex items-center gap-1 transition group-hover:translate-x-0.5">
                    Học &amp; Luyện tập
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

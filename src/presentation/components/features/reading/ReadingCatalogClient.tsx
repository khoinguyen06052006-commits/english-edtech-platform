'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  READING_CATEGORIES,
  READING_CATEGORY_LABELS,
  READING_LEVEL_META,
  ReadingCategory,
  ReadingPassage,
  UserReadingProgress,
} from '@/core/entities/reading.entity';
import { Button } from '@/presentation/components/ui/button';
import { Modal } from '@/presentation/components/ui/modal';
import { loadSavedMistakeCards } from '@/shared/data/demo-learning-data';

const PAGE_SIZE = 12;

export const LOCAL_READING_PROGRESS_KEY = 'linguacore_reading_progress_v1';
export const LOCAL_CUSTOM_PASSAGES_KEY = 'linguacore_custom_reading_passages_v1';

export interface LocalReadingProgressRecord {
  status: 'in_progress' | 'completed';
  quizScore: number | null;
  savedWordsCount: number;
  completedAt: string | null;
}

export function loadLocalReadingProgress(): Record<
  string,
  LocalReadingProgressRecord
> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_READING_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LocalReadingProgressRecord>;
  } catch {
    return {};
  }
}

export function saveLocalReadingProgress(
  slug: string,
  record: LocalReadingProgressRecord
): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadLocalReadingProgress();
    current[slug] = record;
    window.localStorage.setItem(
      LOCAL_READING_PROGRESS_KEY,
      JSON.stringify(current)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalCustomPassages(): ReadingPassage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CUSTOM_PASSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReadingPassage[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomPassage(passage: ReadingPassage): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadLocalCustomPassages().filter(
      (p) => p.slug !== passage.slug
    );
    window.localStorage.setItem(
      LOCAL_CUSTOM_PASSAGES_KEY,
      JSON.stringify([passage, ...existing].slice(0, 20))
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface ReadingCatalogClientProps {
  passages: ReadingPassage[];
  initialProgressBySlug: Record<string, UserReadingProgress>;
  initialLevel?: CEFRLevel | 'ALL';
}

export function ReadingCatalogClient({
  passages,
  initialProgressBySlug,
  initialLevel = 'ALL',
}: ReadingCatalogClientProps) {
  const router = useRouter();

  const [customPassages, setCustomPassages] = useState<ReadingPassage[]>([]);

  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel | 'ALL'>(
    initialLevel
  );
  const [selectedCategory, setSelectedCategory] = useState<
    ReadingCategory | 'ALL'
  >('ALL');
  const [selectedStatus, setSelectedStatus] = useState<
    'ALL' | 'UNREAD' | 'IN_PROGRESS' | 'COMPLETED'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // AI Generate Modal State
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLevel, setAiLevel] = useState<CEFRLevel>('B1');
  const [aiCategory, setAiCategory] = useState<ReadingCategory>('short_story');
  const [aiTopic, setAiTopic] = useState('');
  const [aiUseMistakes, setAiUseMistakes] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestedSlug, setAiSuggestedSlug] = useState<string | null>(null);

  useEffect(() => {
    setCustomPassages(loadLocalCustomPassages());
  }, []);

  const allPassages = useMemo(() => {
    const map = new Map<string, ReadingPassage>();
    for (const p of passages) {
      map.set(p.slug, p);
    }
    for (const cp of customPassages) {
      if (!map.has(cp.slug)) {
        map.set(cp.slug, cp);
      }
    }
    return Array.from(map.values());
  }, [passages, customPassages]);

  const mergedProgressBySlug = useMemo(() => {
    const combined: Record<
      string,
      { status: 'in_progress' | 'completed'; quizScore: number | null }
    > = {};
    for (const [slug, sp] of Object.entries(initialProgressBySlug)) {
      combined[slug] = { status: sp.status, quizScore: sp.quizScore };
    }
    return combined;
  }, [initialProgressBySlug]);

  const statsByLevel = useMemo(() => {
    const map: Record<string, { total: number; completed: number }> = {
      ALL: { total: allPassages.length, completed: 0 },
    };
    for (const meta of READING_LEVEL_META) {
      map[meta.level] = { total: 0, completed: 0 };
    }

    for (const p of allPassages) {
      const done = mergedProgressBySlug[p.slug]?.status === 'completed';
      map[p.cefrLevel]!.total += 1;
      if (done) {
        map[p.cefrLevel]!.completed += 1;
        map.ALL!.completed += 1;
      }
    }
    return map;
  }, [allPassages, mergedProgressBySlug]);

  const filteredPassages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPassages.filter((p) => {
      if (selectedLevel !== 'ALL' && p.cefrLevel !== selectedLevel) {
        return false;
      }
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) {
        return false;
      }
      const status = mergedProgressBySlug[p.slug]?.status;
      if (selectedStatus === 'COMPLETED' && status !== 'completed') return false;
      if (selectedStatus === 'IN_PROGRESS' && status !== 'in_progress') {
        return false;
      }
      if (selectedStatus === 'UNREAD' && status != null) return false;

      if (q) {
        const hay = [
          p.title,
          p.titleVi,
          p.summaryVi,
          ...p.vocabularyNotes.map((n) => n.word),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allPassages,
    selectedLevel,
    selectedCategory,
    selectedStatus,
    searchQuery,
    mergedProgressBySlug,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPassages.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPassages = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPassages.slice(start, start + PAGE_SIZE);
  }, [filteredPassages, safePage]);

  const resetFilters = () => {
    setSelectedLevel('ALL');
    setSelectedCategory('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleGenerateWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    setAiError(null);
    setAiSuggestedSlug(null);

    try {
      const localMistakes = loadSavedMistakeCards()
        .map((c) => c.frontText)
        .filter((w) => w.length <= 32)
        .slice(0, 8);

      const response = await fetch('/api/reading/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: aiLevel,
          category: aiCategory,
          customTopic: aiTopic.trim(),
          useMistakes: aiUseMistakes,
          clientTargetWords: localMistakes,
        }),
      });

      const data = (await response.json()) as {
        passage?: ReadingPassage;
        error?: string;
        suggestedSlug?: string;
      };

      if (!response.ok || !data.passage) {
        setAiError(
          data.error ?? 'Không thể tạo bài đọc mới lúc này. Vui lòng thử lại.'
        );
        if (data.suggestedSlug) {
          setAiSuggestedSlug(data.suggestedSlug);
        }
        setAiGenerating(false);
        return;
      }

      saveLocalCustomPassage(data.passage);
      setCustomPassages((prev) => [
        data.passage!,
        ...prev.filter((p) => p.slug !== data.passage!.slug),
      ]);
      setAiModalOpen(false);
      router.push(`/reading/${data.passage.slug}`);
    } catch {
      setAiError('Kết nối thất bại khi gọi AI tạo bài đọc.');
      setAiGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="aurora-keep-banner rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/70 p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <BookOpen className="h-3.5 w-3.5" />
              Thư viện Bài Đọc Phân Cấp A1 → C2
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Đọc hiểu tương tác &amp; Soi ngữ pháp trực tiếp
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Chạm vào bất kỳ từ vựng nào để xem phiên âm IPA, nghĩa sát ngữ cảnh và lưu thẳng vào Flashcard SM-2. Bật{' '}
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">Soi Ngữ Pháp</span> để phân tích cấu trúc câu chuẩn xác ngay trên đoạn văn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-2.5 text-center shadow-sm dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Đã hoàn thành
              </p>
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-300">
                {statsByLevel.ALL?.completed ?? 0}{' '}
                <span className="text-xs font-semibold text-slate-400">
                  / {statsByLevel.ALL?.total ?? 0} bài
                </span>
              </p>
            </div>

            <Button
              type="button"
              onClick={() => {
                setAiError(null);
                setAiSuggestedSlug(null);
                setAiModalOpen(true);
              }}
              className="h-11 gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              ✨ AI Tạo bài đọc mới theo chủ đề
            </Button>
          </div>
        </div>
      </section>

      {/* Level Progression Tabs (A1 -> C2) */}
      <section className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedLevel('ALL');
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
              selectedLevel === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20'
            }`}
          >
            <span>Tất cả trình độ</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                selectedLevel === 'ALL'
                  ? 'bg-white/20 text-white dark:bg-indigo-400/25 dark:text-indigo-100'
                  : 'bg-white text-slate-600 dark:bg-slate-900/70 dark:text-slate-300'
              }`}
            >
              {statsByLevel.ALL?.completed ?? 0}/{statsByLevel.ALL?.total ?? 0}
            </span>
          </button>

          {READING_LEVEL_META.map((meta) => {
            const st = statsByLevel[meta.level] ?? { total: 0, completed: 0 };
            const active = selectedLevel === meta.level;
            return (
              <button
                key={meta.level}
                type="button"
                onClick={() => {
                  setSelectedLevel(meta.level);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/25 dark:text-indigo-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20'
                }`}
              >
                <span>{meta.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white dark:bg-indigo-400/25 dark:text-indigo-100' : meta.badgeClass
                  }`}
                >
                  {st.completed}/{st.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Pills + Status + Search */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Thể loại:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setCurrentPage(1);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === 'ALL'
                  ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Tất cả
            </button>
            {READING_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {READING_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold dark:border-white/10 dark:bg-slate-800/80">
              {(
                [
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'UNREAD', label: 'Chưa đọc' },
                  { id: 'IN_PROGRESS', label: 'Đang đọc' },
                  { id: 'COMPLETED', label: 'Đã hoàn thành' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedStatus(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`rounded-lg border px-2.5 py-1 transition ${
                    selectedStatus === tab.id
                      ? 'border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm tiêu đề, từ khóa..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Passage Grid */}
      {paginatedPassages.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-slate-900/75">
          <FileText className="h-10 w-10 text-slate-300 dark:text-slate-500" />
          <p className="mt-3 text-base font-bold text-slate-800">
            Không tìm thấy bài đọc phù hợp với bộ lọc hiện tại
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hãy đặt lại bộ lọc hoặc dùng AI để tạo riêng 1 bài đọc mới theo chủ đề bạn thích.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Đặt lại bộ lọc
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setAiModalOpen(true)}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Tạo bài đọc với AI
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedPassages.map((passage) => {
            const levelMeta =
              READING_LEVEL_META.find((m) => m.level === passage.cefrLevel) ??
              READING_LEVEL_META[0]!;
            const prog = mergedProgressBySlug[passage.slug];
            const isCompleted = prog?.status === 'completed';
            const isInProgress = prog?.status === 'in_progress';

            return (
              <article
                key={passage.slug}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${levelMeta.badgeClass}`}
                      >
                        {passage.cefrLevel}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                        {READING_CATEGORY_LABELS[passage.category]}
                      </span>
                    </div>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        {prog.quizScore != null ? `${prog.quizScore}%` : 'Đã hoàn thành'}
                      </span>
                    ) : isInProgress ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                        Đang đọc
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h2 className="line-clamp-2 text-base font-extrabold text-slate-900 group-hover:text-indigo-700 dark:group-hover:text-indigo-300">
                      {passage.title}
                    </h2>
                    <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      {passage.titleVi}
                    </p>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {passage.summaryVi}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-white/10">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />~
                      {passage.estimatedMinutes} phút · {passage.wordCount} từ
                    </span>
                    <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300">
                      ✦ {passage.grammarHighlights.length} cấu trúc ngữ pháp
                    </span>
                  </div>

                  <Link
                    href={`/reading/${passage.slug}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-2 text-xs font-bold text-indigo-700 transition group-hover:border-indigo-600 group-hover:bg-indigo-600 group-hover:text-white dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:group-hover:border-indigo-400 dark:group-hover:bg-indigo-600 dark:group-hover:text-white"
                  >
                    {isCompleted
                      ? 'Đọc lại & Ôn từ'
                      : isInProgress
                      ? 'Tiếp tục đọc'
                      : 'Đọc & Tương tác'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {filteredPassages.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
          <span>
            Hiển thị{' '}
            <strong className="text-slate-900">
              {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredPassages.length)}
            </strong>{' '}
            trong tổng số{' '}
            <strong className="text-slate-900">{filteredPassages.length}</strong>{' '}
            bài đọc
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-8 px-2.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .filter(
                  (pageNum) =>
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    Math.abs(pageNum - safePage) <= 1
                )
                .map((pageNum, i, arr) => {
                  const prev = arr[i - 1];
                  const showEllipsis = prev != null && pageNum - prev > 1;
                  return (
                    <span key={pageNum} className="inline-flex items-center gap-1">
                      {showEllipsis && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`h-8 min-w-[32px] rounded-lg border px-2 text-xs font-bold transition ${
                          pageNum === safePage
                            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400/50 dark:bg-indigo-500/25 dark:text-indigo-200'
                            : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {pageNum}
                      </button>
                    </span>
                  );
                })}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-2.5 text-xs"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Modal: AI Generate Custom Reading Passage */}
      <Modal
        open={aiModalOpen}
        onOpenChange={(open) => {
          if (!aiGenerating) setAiModalOpen(open);
        }}
        title="✨ AI Tạo bài đọc mới theo chủ đề"
        description="Hệ thống AI sẽ biên soạn đoạn văn đúng cấp độ CEFR, kèm chú giải từ vựng IPA và cụm ngữ pháp bấm soi trực tiếp."
      >
        <form onSubmit={handleGenerateWithAi} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Trình độ CEFR
              </label>
              <select
                value={aiLevel}
                onChange={(e) => setAiLevel(e.target.value as CEFRLevel)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
              >
                {READING_LEVEL_META.map((m) => (
                  <option key={m.level} value={m.level}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Thể loại
              </label>
              <select
                value={aiCategory}
                onChange={(e) =>
                  setAiCategory(e.target.value as ReadingCategory)
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
              >
                {READING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {READING_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 transition hover:bg-indigo-50 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/20">
            <input
              type="checkbox"
              checked={aiUseMistakes}
              onChange={(e) => setAiUseMistakes(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
                🎯 Luyện từ các từ tôi hay làm sai
              </p>
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                AI tự động lồng ghép những từ bạn từng quên trong Flashcard hoặc làm sai trong bài Test vào bài đọc mới.
              </p>
            </div>
          </label>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Chủ đề tùy chọn (tiếng Việt hoặc tiếng Anh)
            </label>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Ví dụ: Công nghệ xanh tại đô thị, Mẹo phỏng vấn tiếng Anh..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:ring-indigo-500/20"
            />
          </div>

          {aiError && (
            <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                <span>{aiError}</span>
              </div>
              {aiSuggestedSlug && (
                <Link
                  href={`/reading/${aiSuggestedSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 dark:border dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Mở ngay bài đọc chuẩn cấp độ {aiLevel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              disabled={aiGenerating}
              onClick={() => setAiModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={aiGenerating}
              className="gap-2 rounded-2xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {aiGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang biên soạn bài đọc...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Tạo bài đọc ngay
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

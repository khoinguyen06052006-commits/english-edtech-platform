'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  applyAllVietlishFixes,
  applyVietlishFix,
  lintVietlishText,
  VIETLISH_CATEGORY_META,
  VIETLISH_RULES,
  VIETLISH_SAMPLE_PARAGRAPHS,
  VietlishCategory,
  VietlishMatch,
} from '@/domain/writing/vietlish-rules';

const CATEGORY_ORDER: VietlishCategory[] = [
  'word-choice',
  'redundancy',
  'prepositions',
  'verb-forms',
  'articles-agreement',
  'punctuation',
];

function renderHighlightedSegments(
  text: string,
  matches: readonly VietlishMatch[],
  selectedMatchId: string | null,
  onSelectMatch: (match: VietlishMatch) => void
) {
  if (!text) {
    return (
      <span className="italic text-slate-400">
        Nhập hoặc dán đoạn văn tiếng Anh ở khung bên trái để kính lúp soi lỗi tức thì...
      </span>
    );
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  matches.forEach((m, idx) => {
    if (m.start > cursor) {
      nodes.push(
        <React.Fragment key={`plain-${idx}`}>
          {text.slice(cursor, m.start)}
        </React.Fragment>
      );
    }

    const catMeta = VIETLISH_CATEGORY_META[m.category];
    const isSelected = selectedMatchId === m.matchId;

    nodes.push(
      <button
        key={m.matchId}
        type="button"
        onClick={() => onSelectMatch(m)}
        className={`inline cursor-pointer rounded-md px-0.5 font-semibold underline decoration-wavy decoration-2 underline-offset-4 transition ${
          catMeta.underlineClass
        } ${isSelected ? 'ring-2 ring-indigo-500 dark:ring-indigo-400' : ''}`}
        title={m.messageVi}
      >
        {m.matchedText}
      </button>
    );
    cursor = m.end;
  });

  if (cursor < text.length) {
    nodes.push(
      <React.Fragment key="plain-tail">{text.slice(cursor)}</React.Fragment>
    );
  }

  return nodes;
}

export function VietlishLinterStudio() {
  const [text, setText] = useState<string>(VIETLISH_SAMPLE_PARAGRAPHS[0]!.text);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<
    VietlishCategory | 'all'
  >('all');

  const report = useMemo(() => lintVietlishText(text), [text]);

  const visibleMatches = useMemo(() => {
    if (activeCategoryFilter === 'all') return report.matches;
    return report.matches.filter((m) => m.category === activeCategoryFilter);
  }, [activeCategoryFilter, report.matches]);

  const selectedMatch =
    report.matches.find((m) => m.matchId === selectedMatchId) ??
    visibleMatches[0] ??
    null;

  const handleApplyOne = (match: VietlishMatch) => {
    setText((prev) => applyVietlishFix(prev, match));
    setSelectedMatchId(null);
  };

  const handleApplyAll = () => {
    if (report.matches.length === 0) return;
    setText((prev) => applyAllVietlishFixes(prev, report.matches));
    setSelectedMatchId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                <Search className="h-3.5 w-3.5" />
                Vietlish Linter · {VIETLISH_RULES.length} Quy Tắc Cục Bộ
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Zero AI Key · Chạy tức thì 0ms
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🔍 Kính Lúp Bắt Lỗi “Vietlish” Trực Tiếp
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Tự động gạch chân các lỗi dịch sát từ tiếng Việt (*I very like, open the light, although... but, depend of, many informations, didn&apos;t went...*), giải thích ngắn gọn và hỗ trợ **Sửa nhanh 1 chạm**.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {report.totalIssues > 0 && (
              <button
                type="button"
                onClick={handleApplyAll}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Wand2 className="h-4 w-4" />
                Sửa nhanh tất cả ({report.totalIssues})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setText('');
                setSelectedMatchId(null);
              }}
              className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa trắng
            </button>
          </div>
        </div>

        {/* 3 Sample Vietlish Paragraphs */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
            Thử nhanh đoạn mẫu:
          </span>
          {VIETLISH_SAMPLE_PARAGRAPHS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setText(sample.text);
                setSelectedMatchId(null);
                setActiveCategoryFilter('all');
              }}
              className="rounded-xl border border-amber-200/90 bg-amber-50/70 px-3 py-1.5 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
            >
              {sample.titleVi}
            </button>
          ))}
        </div>
      </section>

      {/* Category Statistics Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategoryFilter('all')}
          className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
            activeCategoryFilter === 'all'
              ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
              : 'border-slate-200 bg-white/85 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
          }`}
        >
          Tất cả ({report.totalIssues})
        </button>

        {CATEGORY_ORDER.map((cat) => {
          const meta = VIETLISH_CATEGORY_META[cat];
          const cnt = report.countsByCategory[cat];
          const active = activeCategoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategoryFilter(cat)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? meta.badgeClass
                  : 'border-slate-200 bg-white/85 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              } ${cnt === 0 ? 'opacity-55' : ''}`}
            >
              {meta.labelVi} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Parallel Editor + Live Wavy-Underline Preview */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Raw Text Editor */}
        <div className="space-y-2 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-6 dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex items-center justify-between">
            <label
              htmlFor="vietlish-editor-input"
              className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              1. Văn bản tiếng Anh của bạn
            </label>
            <span className="font-mono text-[11px] text-slate-400">
              {text.trim() ? text.trim().split(/\s+/).length : 0} từ
            </span>
          </div>
          <textarea
            id="vietlish-editor-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="Nhập bài viết tiếng Anh, email hoặc đoạn nhật ký của bạn vào đây..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/75 p-4 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
          />
          <p className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              Gợi ý tự động theo bộ {VIETLISH_RULES.length} quy tắc các lỗi phổ biến (kiểm tra cục bộ 100% trên trình duyệt).
            </span>
          </p>
        </div>

        {/* Right: Highlighted Preview + Active Rule Explanation */}
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-6 dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              2. Vùng soi gạch chân gợn sóng
            </span>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="text-rose-600 dark:text-rose-300">● Ngữ pháp</span>
              <span className="text-amber-600 dark:text-amber-300">
                ● Vietlish/Giới từ
              </span>
              <span className="text-purple-600 dark:text-purple-300">
                ● Dấu câu
              </span>
            </div>
          </div>

          <div className="min-h-[168px] whitespace-pre-wrap rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 text-sm leading-8 text-slate-900 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100">
            {renderHighlightedSegments(
              text,
              visibleMatches,
              selectedMatch?.matchId ?? null,
              (m) => setSelectedMatchId(m.matchId)
            )}
          </div>

          {/* Active Selected Match Popover Card */}
          {selectedMatch ? (
            <div className="space-y-2.5 rounded-2xl border border-indigo-200/90 bg-indigo-50/70 p-4 dark:border-indigo-400/40 dark:bg-slate-800/85">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                    VIETLISH_CATEGORY_META[selectedMatch.category].badgeClass
                  }`}
                >
                  {VIETLISH_CATEGORY_META[selectedMatch.category].labelVi}
                </span>

                <button
                  type="button"
                  onClick={() => handleApplyOne(selectedMatch)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-emerald-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sửa nhanh → “{selectedMatch.replacementText}”
                </button>
              </div>

              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Phát hiện:{' '}
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-800 line-through dark:bg-rose-500/20 dark:text-rose-200">
                  {selectedMatch.matchedText}
                </span>{' '}
                →{' '}
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  {selectedMatch.replacementText}
                </span>
              </p>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedMatch.messageVi}
              </p>
              <p className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                Ví dụ: {selectedMatch.exampleFix}
              </p>
            </div>
          ) : text.trim().length > 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Tuyệt vời! Không phát hiện lỗi Vietlish nào trong bộ {VIETLISH_RULES.length} quy tắc phổ biến.
            </div>
          ) : null}
        </div>
      </div>

      {/* Full Issue List Cards */}
      {visibleMatches.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Danh sách chi tiết ({visibleMatches.length} gợi ý sửa)
          </h2>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {visibleMatches.map((m) => {
              const meta = VIETLISH_CATEGORY_META[m.category];
              return (
                <div
                  key={m.matchId}
                  onClick={() => setSelectedMatchId(m.matchId)}
                  className="flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3.5 transition hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${meta.badgeClass}`}
                      >
                        {meta.labelVi}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyOne(m);
                        }}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700"
                      >
                        Sửa 1 chạm
                      </button>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      <span className="text-rose-600 line-through dark:text-rose-300">
                        {m.matchedText}
                      </span>{' '}
                      →{' '}
                      <span className="text-emerald-700 dark:text-emerald-300">
                        {m.replacementText}
                      </span>
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {m.messageVi}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Compact inline Vietlish Linter drawer embedded directly inside `/journal`.
 */
export function VietlishJournalInlinePanel({
  text,
  onApplyText,
  onClose,
}: {
  text: string;
  onApplyText: (nextText: string) => void;
  onClose: () => void;
}) {
  const report = useMemo(() => lintVietlishText(text), [text]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected =
    report.matches.find((m) => m.matchId === selectedId) ??
    report.matches[0] ??
    null;

  return (
    <div className="space-y-3 rounded-2xl border border-amber-300/80 bg-amber-50/60 p-4 dark:border-amber-400/35 dark:bg-slate-900/85">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-amber-600 dark:text-amber-300" />
          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
            Kính lúp Vietlish ({report.totalIssues} gợi ý phát hiện · kiểm tra cục bộ)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {report.totalIssues > 0 && (
            <button
              type="button"
              onClick={() =>
                onApplyText(applyAllVietlishFixes(text, report.matches))
              }
              className="rounded-xl bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700"
            >
              Sửa tất cả ({report.totalIssues})
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Đóng kính lúp Vietlish"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {report.totalIssues === 0 ? (
        <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Bài viết sạch đẹp! Không phát hiện lỗi Vietlish phổ biến nào.
        </p>
      ) : (
        <>
          <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white/90 p-3 text-xs leading-7 text-slate-900 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100">
            {renderHighlightedSegments(
              text,
              report.matches,
              selected?.matchId ?? null,
              (m) => setSelectedId(m.matchId)
            )}
          </div>

          {selected && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-white/90 p-3 text-xs dark:border-indigo-400/35 dark:bg-slate-800/80">
              <div className="space-y-0.5">
                <p className="font-bold text-slate-900 dark:text-white">
                  <span className="text-rose-600 line-through dark:text-rose-300">
                    {selected.matchedText}
                  </span>{' '}
                  →{' '}
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {selected.replacementText}
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {selected.messageVi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onApplyText(applyVietlishFix(text, selected))}
                className="shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
              >
                Sửa 1 chạm
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

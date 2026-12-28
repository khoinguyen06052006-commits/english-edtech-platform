'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  History,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  analyzeAcademicEssay,
  EssayChecklistState,
  EssayTaskType,
  estimateEssayBandReadiness,
} from '@/domain/writing/academic-essay-analyzer';
import {
  applyAllVietlishFixes,
  applyVietlishFix,
} from '@/domain/writing/vietlish-rules';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { EssayTask1ChartSvg } from '@/presentation/components/features/writing/EssayTask1ChartSvg';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import {
  ALL_ESSAY_PROMPTS,
  EssayPromptItem,
  TASK1_ESSAY_PROMPTS,
  TASK2_ESSAY_PROMPTS,
} from '@/shared/constants/essay-studio-prompts';

interface SavedEssayEntry {
  id: string;
  promptId: string;
  promptTitle: string;
  taskType: EssayTaskType;
  text: string;
  wordCount: number;
  bandLabel: string;
  awlCount: number;
  savedAtIso: string;
}

const DRAFTS_STORAGE_KEY = 'linguacore_essay_studio_drafts_v1';
const HISTORY_STORAGE_KEY = 'linguacore_essay_studio_history_v1';

function formatClock(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function EssayStudioClient() {
  const [taskFilter, setTaskFilter] = useState<EssayTaskType>('task1');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    TASK1_ESSAY_PROMPTS[0]!.id
  );
  const [draftText, setDraftText] = useState('');
  const [debouncedText, setDebouncedText] = useState('');
  const [showAwlPreview, setShowAwlPreview] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  // Countdown Timer (20m for Task 1, 40m for Task 2)
  const [timerSeconds, setTimerSeconds] = useState(20 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // 4-Criteria IELTS Self-Check
  const [checklist, setChecklist] = useState<EssayChecklistState>({
    taskResponse: false,
    coherence: false,
    lexicalResource: false,
    grammarRange: false,
  });

  // Saved history
  const [history, setHistory] = useState<SavedEssayEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const promptsForTask = useMemo(
    () => (taskFilter === 'task1' ? TASK1_ESSAY_PROMPTS : TASK2_ESSAY_PROMPTS),
    [taskFilter]
  );

  const activePrompt: EssayPromptItem = useMemo(
    () =>
      ALL_ESSAY_PROMPTS.find((p) => p.id === selectedPromptId) ??
      promptsForTask[0]!,
    [promptsForTask, selectedPromptId]
  );

  // Hydrate saved drafts & history on mount
  useEffect(() => {
    try {
      const rawHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory) as SavedEssayEntry[];
        if (Array.isArray(parsed)) setHistory(parsed);
      }
      const rawDrafts = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
      if (rawDrafts) {
        const map = JSON.parse(rawDrafts) as Record<string, string>;
        if (map && typeof map[selectedPromptId] === 'string') {
          setDraftText(map[selectedPromptId]);
          setDebouncedText(map[selectedPromptId]);
        }
      }
    } catch {
      // Ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load saved draft when switching prompt + reset timer duration
  const handleSelectPrompt = (prompt: EssayPromptItem) => {
    setSelectedPromptId(prompt.id);
    setTaskFilter(prompt.taskType);
    setTimerRunning(false);
    setTimerSeconds(prompt.recommendedMinutes * 60);
    setSaveNotice(null);
    try {
      const rawDrafts = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
      const map = rawDrafts
        ? (JSON.parse(rawDrafts) as Record<string, string>)
        : {};
      const nextText = typeof map[prompt.id] === 'string' ? map[prompt.id] : '';
      setDraftText(nextText);
      setDebouncedText(nextText);
    } catch {
      setDraftText('');
      setDebouncedText('');
    }
  };

  const handleSwitchTaskTab = (nextTask: EssayTaskType) => {
    setTaskFilter(nextTask);
    const first =
      nextTask === 'task1' ? TASK1_ESSAY_PROMPTS[0]! : TASK2_ESSAY_PROMPTS[0]!;
    handleSelectPrompt(first);
  };

  // Debounce analysis 250ms & auto-save draft to localStorage
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedText(draftText);
      try {
        const rawDrafts = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
        const map = rawDrafts
          ? (JSON.parse(rawDrafts) as Record<string, string>)
          : {};
        map[activePrompt.id] = draftText;
        window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(map));
      } catch {
        // Ignore quota errors
      }
    }, 250);
    return () => window.clearTimeout(id);
  }, [activePrompt.id, draftText]);

  // Countdown interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const analysis = useMemo(
    () => analyzeAcademicEssay(debouncedText, activePrompt.taskType),
    [debouncedText, activePrompt.taskType]
  );

  const readiness = useMemo(
    () => estimateEssayBandReadiness(analysis, checklist),
    [analysis, checklist]
  );

  const meetsMinWords = analysis.wordCount >= activePrompt.minWords;
  const wordProgressPct = Math.min(
    100,
    Math.round((analysis.wordCount / activePrompt.minWords) * 100)
  );

  const handleInsertChip = (phrase: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftText((prev) => (prev ? `${prev} ${phrase}` : phrase));
      return;
    }
    const start = el.selectionStart ?? draftText.length;
    const end = el.selectionEnd ?? draftText.length;
    const needsLeadingSpace =
      start > 0 && !/\s$/.test(draftText.slice(0, start));
    const inserted = `${needsLeadingSpace ? ' ' : ''}${phrase}`;
    const next = draftText.slice(0, start) + inserted + draftText.slice(end);
    setDraftText(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleCopyEssay = async () => {
    if (!draftText.trim()) return;
    try {
      await navigator.clipboard.writeText(draftText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleExportMarkdown = () => {
    if (!draftText.trim()) return;
    const md = [
      `# ${activePrompt.titleEn}`,
      '',
      `> **Loại đề:** ${activePrompt.taskType === 'task1' ? 'IELTS Writing Task 1' : 'IELTS Writing Task 2'} · **CEFR:** ${activePrompt.cefrLevel} · **Số từ:** ${analysis.wordCount}`,
      `> **Ước lượng mức sẵn sàng:** ${readiness.bandLabel} (${readiness.scorePercent}/100)`,
      `> **AWL sử dụng (${analysis.awlUniqueWords.length} từ):** ${analysis.awlUniqueWords.join(', ') || 'Chưa có'}`,
      '',
      '## Đề bài',
      activePrompt.promptEn,
      '',
      '## Bài viết của bạn',
      draftText.trim(),
      '',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linguacore-${activePrompt.id}-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCompleteEssay = async () => {
    if (!meetsMinWords) {
      setSaveNotice(
        `Bài viết cần đạt tối thiểu ${activePrompt.minWords} từ (hiện tại ${analysis.wordCount} từ) để ghi nhận hoàn thành.`
      );
      return;
    }

    setIsRecording(true);
    setSaveNotice(null);

    const entry: SavedEssayEntry = {
      id: `${Date.now()}`,
      promptId: activePrompt.id,
      promptTitle: activePrompt.titleEn,
      taskType: activePrompt.taskType,
      text: draftText.trim(),
      wordCount: analysis.wordCount,
      bandLabel: readiness.bandLabel,
      awlCount: analysis.awlUniqueWords.length,
      savedAtIso: new Date().toISOString(),
    };

    const nextHistory = [entry, ...history].slice(0, 25);
    setHistory(nextHistory);
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(nextHistory)
      );
    } catch {
      // Ignore storage quota errors
    }

    triggerSkyPulse('emerald');

    try {
      await recordTargetRangeSessionAction({
        correctCount: activePrompt.taskType === 'task1' ? 8 : 12,
        totalCount: activePrompt.taskType === 'task1' ? 8 : 12,
        accuracyPercent: Math.max(65, readiness.scorePercent),
        totalScore: readiness.scorePercent * 10,
      });
      setSaveNotice(
        `Đã lưu bài viết (${analysis.wordCount} từ · ${readiness.bandLabel}) và ghi nhận vào nhật ký học tập hôm nay!`
      );
    } catch {
      setSaveNotice(
        `Đã lưu bài viết (${analysis.wordCount} từ) vào lịch sử cục bộ.`
      );
    } finally {
      setIsRecording(false);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  // Render AWL highlighted text preview cleanly
  const highlightedNodes = useMemo(() => {
    if (!showAwlPreview || !debouncedText) return null;
    const matches = analysis.awlMatches;
    if (matches.length === 0) return [debouncedText];

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    matches.forEach((m, idx) => {
      if (m.start > cursor) {
        nodes.push(debouncedText.slice(cursor, m.start));
      }
      nodes.push(
        <mark
          key={`${m.start}-${idx}`}
          className="rounded bg-emerald-100 px-1 py-0.5 font-semibold text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200"
        >
          {debouncedText.slice(m.start, m.end)}
        </mark>
      );
      cursor = m.end;
    });
    if (cursor < debouncedText.length) {
      nodes.push(debouncedText.slice(cursor));
    }
    return nodes;
  }, [analysis.awlMatches, debouncedText, showAwlPreview]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Xưởng Viết Học Thuật · 100% Cục Bộ"
        badgeIcon={PenLine}
        title="Xưởng Viết Luận & IELTS Writing Studio"
        description="Phân tích trực tiếp độ đa dạng từ vựng (TTR/MATTR), từ học thuật AWL, cân bằng giọng văn Hedging/Boosting, lỗi lặp từ nối và Vietlish — không cần API trả phí."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'Xưởng Viết Luận' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <History className="h-4 w-4" strokeWidth={1.75} />
            <span>Bài đã lưu ({history.length})</span>
          </button>
        }
      />

      {/* Task Switcher + Prompt Selector Strip */}
      <section className="lc-surface-2 space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => handleSwitchTaskTab('task1')}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                taskFilter === 'task1'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Task 1 · Biểu đồ ({TASK1_ESSAY_PROMPTS.length} đề)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTaskTab('task2')}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                taskFilter === 'task2'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Task 2 · Luận B2–C1 ({TASK2_ESSAY_PROMPTS.length} đề)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 font-mono text-xs font-extrabold tabular-nums text-slate-800 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-100">
              <Clock
                className={`h-3.5 w-3.5 ${
                  timerSeconds <= 180
                    ? 'text-rose-500'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
                strokeWidth={1.75}
              />
              {formatClock(timerSeconds)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
            >
              {timerRunning ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>{timerRunning ? 'Tạm dừng' : 'Bấm giờ'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(activePrompt.recommendedMinutes * 60);
              }}
              aria-label="Đặt lại đồng hồ"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200/90 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {promptsForTask.map((p, idx) => {
            const active = p.id === activePrompt.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPrompt(p)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100'
                    : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                <p className="font-bold">
                  #{idx + 1} · {p.categoryLabel}
                </p>
                <p className="mt-0.5 max-w-[220px] truncate text-[11px] opacity-80">
                  {p.titleVi}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Collapsible Saved Essays Drawer */}
      {showHistory && (
        <section className="lc-surface-2 space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Lịch sử bài viết đã hoàn thành (lưu cục bộ trên trình duyệt)
            </h2>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Thu gọn
            </button>
          </div>
          {history.length === 0 ? (
            <StudyEmptyState
              icon={FileText}
              compact
              title="Chưa có bài luận nào được lưu"
              description="Viết đạt mốc 150 từ (Task 1) hoặc 250 từ (Task 2) rồi bấm Hoàn thành để lưu lịch sử."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="lc-surface-3 flex flex-col justify-between gap-2 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                        {item.taskType === 'task1' ? 'Task 1' : 'Task 2'} ·{' '}
                        {item.bandLabel}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {item.wordCount} từ · {item.awlCount} AWL
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                      {item.promptTitle}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
                      {item.text}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        const found = ALL_ESSAY_PROMPTS.find(
                          (p) => p.id === item.promptId
                        );
                        if (found) handleSelectPrompt(found);
                        setDraftText(item.text);
                        setDebouncedText(item.text);
                        setShowHistory(false);
                      }}
                      className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                    >
                      Mở lại trong trình soạn thảo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistoryItem(item.id)}
                      aria-label="Xóa bài đã lưu"
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Prompt + Chart + Vocab Chips + Editor */}
        <div className="space-y-4 lg:col-span-7">
          {/* Prompt Card */}
          <article className="lc-surface-3 space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                  {activePrompt.categoryLabel}
                </span>
                <span className="rounded-full border border-slate-200/90 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200">
                  CEFR {activePrompt.cefrLevel} · ≥ {activePrompt.minWords} từ ·{' '}
                  {activePrompt.recommendedMinutes}p
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowOutline((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300"
              >
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{showOutline ? 'Ẩn dàn ý 4 đoạn' : 'Xem dàn ý 4 đoạn'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                {activePrompt.titleEn}
              </h2>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {activePrompt.promptEn}
              </p>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {activePrompt.promptVi}
              </p>
            </div>

            {/* Interactive SVG Chart for Task 1 */}
            {activePrompt.chart && (
              <EssayTask1ChartSvg
                chart={activePrompt.chart}
                titleEn={activePrompt.titleEn}
              />
            )}

            {/* Clickable Trend / Collocation Chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Cụm từ &amp; Collocation gợi ý (bấm để chèn nhanh)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activePrompt.vocabChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleInsertChip(chip)}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Paragraph Outline */}
            {showOutline && (
              <div className="grid gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 sm:grid-cols-2 dark:border-white/10 dark:bg-slate-900/70">
                {activePrompt.outlineSteps.map((step) => (
                  <div key={step.section} className="space-y-0.5">
                    <p className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                      {step.section}
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {step.guideVi}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </article>

          {/* Writing Editor Card */}
          <article className="lc-surface-3 space-y-3.5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {analysis.wordCount}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  / {activePrompt.minWords} từ tối thiểu ·{' '}
                  <span className="tabular-nums">{analysis.paragraphCount}</span>{' '}
                  đoạn · TB{' '}
                  <span className="tabular-nums">
                    {analysis.avgWordsPerSentence}
                  </span>{' '}
                  từ/câu
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAwlPreview((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                    showAwlPreview
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>
                    {showAwlPreview ? 'Quay về soạn thảo' : 'Tô sáng AWL'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyEssay()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  {copiedNotice ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                  ) : (
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>{copiedNotice ? 'Đã chép' : 'Chép'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>.md</span>
                </button>
              </div>
            </div>

            {/* Word Progress Bar */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  meetsMinWords
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-sky-600 dark:bg-sky-400'
                }`}
                style={{ width: `${wordProgressPct}%` }}
              />
            </div>

            {showAwlPreview ? (
              <div className="min-h-[300px] whitespace-pre-wrap rounded-2xl border border-emerald-200/80 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:border-emerald-400/30 dark:bg-slate-900/75 dark:text-slate-100">
                {highlightedNodes && highlightedNodes.length > 0 ? (
                  highlightedNodes
                ) : (
                  <span className="text-slate-400">
                    Chưa có nội dung để tô sáng từ vựng học thuật AWL.
                  </span>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={13}
                placeholder={`Bắt đầu viết bài ${activePrompt.taskType === 'task1' ? 'Task 1 (≥ 150 từ)' : 'Task 2 (≥ 250 từ)'} của bạn tại đây... Nhớ chia đoạn rõ ràng bằng phím Enter 2 lần.`}
                className="w-full resize-y rounded-2xl border border-slate-200/90 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
              />
            )}

            {saveNotice && (
              <div
                className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                  meetsMinWords
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{saveNotice}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tự động lưu bản nháp cục bộ · Không mất dữ liệu khi tải lại trang.
              </p>
              <button
                type="button"
                disabled={isRecording}
                onClick={() => void handleCompleteEssay()}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <Award className="h-4 w-4" strokeWidth={1.75} />
                <span>
                  {isRecording
                    ? 'Đang lưu tiến độ...'
                    : 'Hoàn thành & Lưu tiến độ'}
                </span>
              </button>
            </div>
          </article>
        </div>

        {/* RIGHT COLUMN (5 cols): Real-Time Local Linguistic Diagnostics + Band Self-Check */}
        <div className="space-y-4 lg:col-span-5">
          {/* Band Readiness Summary */}
          <article className="lc-surface-3 space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <BarChart3 className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Độ sẵn sàng học thuật (Cục bộ)
                  </p>
                  <p className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                    {readiness.bandLabel}
                  </p>
                </div>
              </div>
              <span className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-1 font-mono text-sm font-extrabold tabular-nums text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
                {readiness.scorePercent}/100
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {readiness.summaryVi}
            </p>

            {/* 4 Key Live Metrics Grid */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Đa dạng từ (MATTR / TTR)
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {analysis.mattrPercent}%{' '}
                  <span className="text-[11px] font-semibold text-slate-500">
                    ({analysis.ttrPercent}%)
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Từ học thuật AWL
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {analysis.awlUniqueWords.length} từ{' '}
                  <span className="text-[11px] font-semibold text-slate-500">
                    ({analysis.awlPercent}%)
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Hedging vs Boosting
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {analysis.hedgingCount} / {analysis.boostingCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Lỗi Vietlish &amp; Nối câu
                </p>
                <p className="mt-1 font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {analysis.vietlishReport.totalIssues +
                    analysis.connectorSpamClusters.length}
                </p>
              </div>
            </div>

            {readiness.tipsVi.length > 0 && (
              <ul className="space-y-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-[11px] text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300">
                {readiness.tipsVi.map((tip) => (
                  <li key={tip} className="flex items-start gap-1.5">
                    <Sparkles
                      className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.75}
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* AWL Words Found */}
          <article className="lc-surface-3 space-y-2.5 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Từ học thuật AWL đã dùng ({analysis.awlUniqueWords.length})
            </h3>
            {analysis.awlUniqueWords.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chưa phát hiện từ AWL nào — thử thêm các từ như{' '}
                <em>significant, trend, factor, policy, sustainable, evident</em>.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {analysis.awlUniqueWords.slice(0, 24).map((w) => (
                  <span
                    key={w}
                    className="rounded-lg border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </article>

          {/* Warnings: Repetition, Stance & Connector Spam */}
          {(analysis.repeatedWords.length > 0 ||
            analysis.stanceWarnings.length > 0 ||
            analysis.connectorSpamClusters.length > 0) && (
            <article className="lc-surface-3 space-y-3 p-4">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">
                  Cảnh báo văn phong &amp; mạch lạc
                </h3>
              </div>

              {analysis.stanceWarnings.map((w, idx) => (
                <div
                  key={`stance-${idx}`}
                  className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
                >
                  {w}
                </div>
              ))}

              {analysis.connectorSpamClusters.map((c, idx) => (
                <div
                  key={`conn-${idx}`}
                  className="rounded-xl border border-rose-200/80 bg-rose-50/80 p-3 text-xs leading-relaxed text-rose-900 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  <p className="font-bold">
                    Lặp từ nối đầu câu ({c.openers.join(' → ')})
                  </p>
                  <p className="mt-1">{c.suggestionVi}</p>
                </div>
              ))}

              {analysis.repeatedWords.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Từ nội dung bị lặp &gt; 4 lần:
                  </p>
                  {analysis.repeatedWords.slice(0, 5).map((rw) => (
                    <div
                      key={rw.word}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/75"
                    >
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                        &ldquo;{rw.word}&rdquo; ({rw.count} lần)
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-300">
                        → Thay bằng: {rw.suggestions.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          )}

          {/* Reused Vietlish Linter Diagnostics */}
          {analysis.vietlishReport.totalIssues > 0 && (
            <article className="lc-surface-3 space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Kính lúp Vietlish ({analysis.vietlishReport.totalIssues} lỗi)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftText(
                      applyAllVietlishFixes(
                        debouncedText,
                        analysis.vietlishReport.matches
                      )
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                >
                  <Wand2 className="h-3 w-3" strokeWidth={1.75} />
                  <span>Sửa tất cả</span>
                </button>
              </div>

              <div className="space-y-2">
                {analysis.vietlishReport.matches.slice(0, 5).map((match) => (
                  <div
                    key={match.matchId}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold">
                        <span className="text-rose-600 line-through dark:text-rose-300">
                          {match.matchedText}
                        </span>{' '}
                        →{' '}
                        <span className="text-emerald-700 dark:text-emerald-300">
                          {match.replacementText}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftText(applyVietlishFix(debouncedText, match))
                        }
                        className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        Áp dụng
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {match.messageVi}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          )}

          {/* 4-Criteria IELTS Self-Assessment Checklist */}
          <article className="lc-surface-3 space-y-2.5 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Checklist tự chấm 4 tiêu chí IELTS
            </h3>
            <div className="space-y-2">
              {(
                [
                  {
                    key: 'taskResponse',
                    label: 'Task Response / Achievement',
                    desc:
                      activePrompt.taskType === 'task1'
                        ? 'Đã có đoạn Overview nêu xu hướng nổi bật & trích số liệu chính xác.'
                        : 'Đã trả lời trực diện toàn bộ câu hỏi và giữ lập trường xuyên suốt.',
                  },
                  {
                    key: 'coherence',
                    label: 'Coherence & Cohesion',
                    desc: 'Chia rõ 4 đoạn mạch lạc, mỗi thân bài 1 ý chính, không spam từ nối.',
                  },
                  {
                    key: 'lexicalResource',
                    label: 'Lexical Resource',
                    desc: 'Dùng được từ học thuật AWL & paraphrase thay cho từ lặp.',
                  },
                  {
                    key: 'grammarRange',
                    label: 'Grammatical Range & Accuracy',
                    desc: 'Kết hợp câu đơn, câu ghép, mệnh đề quan hệ/bị động, đã soát lỗi Vietlish.',
                  },
                ] as const
              ).map((item) => {
                const checked = checklist[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-400/40 dark:bg-emerald-500/15'
                        : 'border-slate-200/80 bg-slate-50/70 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded accent-emerald-700"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                        {item.desc}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

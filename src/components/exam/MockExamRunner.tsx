'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  Flag,
  History,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  completeMockExamAction,
  GeneratedMockExam,
  generateMockExamAction,
  MockExamFormatId,
  MockExamQuestion,
} from '@/presentation/actions/mock-exam.actions';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { persistSavedMistakeCard } from '@/shared/data/demo-learning-data';

const MOCK_HISTORY_STORAGE_KEY = 'linguacore_mock_exam_history_v1';

interface MockExamHistoryRecord {
  id: string;
  formatId: MockExamFormatId;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  readingPct: number;
  usePct: number;
  completedAt: string;
}

const FORMAT_CARDS: Array<{
  id: MockExamFormatId;
  title: string;
  level: string;
  descVi: string;
  badgeClass: string;
}> = [
  {
    id: 'KET',
    title: 'KET (A2 Key)',
    level: 'A2',
    descVi: 'Mô phỏng phòng thi A2: bài đọc ngắn thực tế + từ vựng & ngữ pháp nền tảng.',
    badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  {
    id: 'PET',
    title: 'PET (B1 Preliminary)',
    level: 'B1',
    descVi: 'Mô phỏng phòng thi B1: đọc hiểu trung cấp + ngữ pháp ứng dụng thông dụng.',
    badgeClass: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200',
  },
  {
    id: 'FCE',
    title: 'FCE (B2 First)',
    level: 'B2',
    descVi: 'Mô phỏng cấu trúc B2: đọc hiểu phân tích + Use of English học thuật.',
    badgeClass: 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  {
    id: 'IELTS',
    title: 'IELTS Academic',
    level: 'B2–C1',
    descVi: 'Chia đôi màn hình chuẩn máy tính: đọc học thuật B2–C1 + từ vựng & cấu trúc nâng cao.',
    badgeClass: 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200',
  },
  {
    id: 'TOEIC',
    title: 'TOEIC Reading',
    level: 'B1–B2',
    descVi: 'Tốc độ xử lý Part 5–7 công sở: ngữ pháp câu ngắn & đọc hiểu văn bản thực tế.',
    badgeClass: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  {
    id: 'VSTEP',
    title: 'VSTEP (B1–C1)',
    level: 'B1–C1',
    descVi: 'Mô phỏng định dạng đánh giá năng lực 3 bậc Việt Nam: đọc hiểu tổng hợp & ngôn ngữ ứng dụng.',
    badgeClass: 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-400/40 dark:bg-teal-500/20 dark:text-teal-200',
  },
];

function formatTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadMockHistory(): MockExamHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MOCK_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function saveMockHistory(records: MockExamHistoryRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      MOCK_HISTORY_STORAGE_KEY,
      JSON.stringify(records.slice(0, 12))
    );
  } catch {
    // Ignore
  }
}

export function MockExamRunner({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const [stage, setStage] = useState<'lobby' | 'exam' | 'result'>('lobby');
  const [loadingFormat, setLoadingFormat] = useState<MockExamFormatId | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exam, setExam] = useState<GeneratedMockExam | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [mobilePane, setMobilePane] = useState<'passage' | 'questions'>('questions');

  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});
  const [savingMistakeId, setSavingMistakeId] = useState<string | null>(null);
  const [history, setHistory] = useState<MockExamHistoryRecord[]>([]);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    setHistory(loadMockHistory());
  }, []);

  const handleSubmitExam = useCallback(() => {
    if (!exam || stage !== 'exam') return;
    setStage('result');

    const readingQs = exam.questions.filter((q) => q.part === 'reading');
    const useQs = exam.questions.filter((q) => q.part === 'use_of_english');

    const rCorrect = readingQs.filter((q) => answers[q.id] === q.correctIndex).length;
    const uCorrect = useQs.filter((q) => answers[q.id] === q.correctIndex).length;
    const totalCorrect = rCorrect + uCorrect;
    const totalQ = Math.max(1, exam.questions.length);
    const scorePercent = Math.round((totalCorrect / totalQ) * 100);
    const readingPct =
      readingQs.length > 0 ? Math.round((rCorrect / readingQs.length) * 100) : 0;
    const usePct =
      useQs.length > 0 ? Math.round((uCorrect / useQs.length) * 100) : 0;

    const record: MockExamHistoryRecord = {
      id: `mk-${Date.now()}`,
      formatId: exam.formatId,
      scorePercent,
      correctCount: totalCorrect,
      totalQuestions: totalQ,
      readingPct,
      usePct,
      completedAt: new Date().toISOString(),
    };

    setHistory((prev) => {
      const next = [record, ...prev].slice(0, 12);
      saveMockHistory(next);
      return next;
    });

    void completeMockExamAction({
      formatId: exam.formatId,
      correctCount: totalCorrect,
      totalQuestions: totalQ,
      scorePercent,
    }).then((res) => {
      if (res.ok) {
        setSyncNotice(
          `Đã lưu kết quả vào nhật ký học hôm nay${
            res.currentStreak ? ` · Streak ${res.currentStreak} ngày` : ''
          }!`
        );
      }
    });
  }, [answers, exam, stage]);

  // 15-minute countdown with auto-submit at 00:00
  useEffect(() => {
    if (stage !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, handleSubmitExam]);

  const handleStartExam = async (formatId: MockExamFormatId) => {
    setLoadingFormat(formatId);
    setLoadError(null);
    const res = await generateMockExamAction({ formatId });
    setLoadingFormat(null);

    if (!res.ok || !res.exam || res.exam.questions.length === 0) {
      setLoadError(res.error ?? 'Không đủ dữ liệu để tạo đề thi lúc này.');
      return;
    }

    setExam(res.exam);
    setCurrentIdx(0);
    setAnswers({});
    setFlaggedIds({});
    setSavedMistakeIds({});
    setSyncNotice(null);
    setSecondsLeft(res.exam.durationSeconds);
    setMobilePane('passage');
    setStage('exam');
  };

  const handleSaveMistake = async (q: MockExamQuestion) => {
    setSavingMistakeId(q.id);
    const correctText = q.options[q.correctIndex] ?? '';
    const frontText = q.sourceTerm || q.prompt.slice(0, 100);
    const backText = q.sourceMeaning || correctText;

    persistSavedMistakeCard({
      frontText,
      backText,
      exampleSentence: q.prompt.slice(0, 220),
      usageNote: q.explanationVi,
    });

    await saveMistakeToFlashcardAction({
      frontText,
      backText,
      exampleSentence: q.prompt.slice(0, 260),
      usageNote: q.explanationVi.slice(0, 350),
    });

    setSavingMistakeId(null);
    setSavedMistakeIds((prev) => ({ ...prev, [q.id]: true }));
  };

  const currentQuestion = exam?.questions[currentIdx] ?? null;
  const activePassage = useMemo(() => {
    if (!exam || !currentQuestion?.passageId) return null;
    return exam.passages.find((p) => p.id === currentQuestion.passageId) ?? null;
  }, [exam, currentQuestion]);

  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flaggedIds).filter(Boolean).length;

  // ───────────────────────────────────────────────────────────────────────────
  // STAGE 1: EXAM FORMAT LOBBY
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'lobby') {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Mini-Mock Exam Simulator · 15 Phút · Chia Đôi Màn Hình
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  100% Tự sinh từ kho Supabase nội bộ
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                Phòng Thi Thử Chia Đôi Màn Hình của {userDisplayName}
              </h1>
              <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                Trải nghiệm phòng thi trên máy tính với khung đọc hiểu bên trái (tắt gợi ý tra từ), câu hỏi + cắm cờ + phiếu tô đáp án 1→N bên phải và đồng hồ 15 phút tự động nộp bài. Toàn bộ bài đọc &amp; câu hỏi được tự động tổ hợp từ kho học liệu sẵn có trên Supabase (không sao chép đề thi bản quyền).
              </p>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
            {loadError}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FORMAT_CARDS.map((card) => {
            const isLoading = loadingFormat === card.id;
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${card.badgeClass}`}
                    >
                      {card.level}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      15 phút
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.descVi}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loadingFormat !== null}
                  onClick={() => void handleStartExam(card.id)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700 active:translate-y-0.5 disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang tổ hợp đề thi...
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Vào phòng thi 15 phút
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Local Mock Exam History */}
        {history.length > 0 && (
          <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Lịch sử thi thử gần đây
              </h2>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-slate-800/75"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                      {item.formatId}
                    </span>
                    <span className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-300">
                      {item.scorePercent}% ({item.correctCount}/{item.totalQuestions})
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Đọc hiểu: {item.readingPct}% · Từ vựng &amp; Ngữ pháp: {item.usePct}%
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STAGE 2: SPLIT-SCREEN ACTIVE EXAM ROOM
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'exam' && exam && currentQuestion) {
    const isRedWarning = secondsLeft <= 60;
    const isOrangeWarning = secondsLeft <= 180 && secondsLeft > 60;

    return (
      <div className="space-y-4">
        {/* Sticky Exam Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-indigo-600 px-3 py-1 text-xs font-black text-white">
              {exam.formatId}
            </span>
            <div>
              <p className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                {exam.formatTitle}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Đã trả lời: {answeredCount}/{exam.questions.length} · Cắm cờ:{' '}
                {flaggedCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 font-mono text-sm font-black ${
                isRedWarning
                  ? 'border-rose-400 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200'
                  : isOrangeWarning
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(secondsLeft)}
            </div>

            <button
              type="button"
              onClick={handleSubmitExam}
              className="rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5"
            >
              Nộp bài thi
            </button>
          </div>
        </div>

        {/* Mobile Split Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane('passage')}
            className={`rounded-2xl border py-2.5 text-xs font-extrabold ${
              mobilePane === 'passage'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            📄 Bài đọc / Ngữ cảnh
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('questions')}
            className={`rounded-2xl border py-2.5 text-xs font-extrabold ${
              mobilePane === 'questions'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            📝 Câu {currentQuestion.order}/{exam.questions.length}
          </button>
        </div>

        {/* Desktop Split-Screen Container */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* LEFT PANE: Independent Scrollable Passage / Context (Strict Exam Mode: No Lookup Hints) */}
          <section
            className={`rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-6 lg:block lg:max-h-[72vh] lg:overflow-y-auto dark:border-white/10 dark:bg-slate-900/55 ${
              mobilePane === 'passage' ? 'block' : 'hidden'
            }`}
          >
            {activePassage ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <div>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                      Phần 1 · Đọc hiểu ({activePassage.cefrLevel})
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {activePassage.title}
                    </h2>
                  </div>
                  <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                    Chế độ thi thật · Tắt tra từ
                  </span>
                </div>

                <article className="space-y-3.5 text-sm leading-7 text-slate-800 select-text dark:text-slate-200">
                  {activePassage.paragraphs.map((para, pIdx) => (
                    <p key={pIdx}>{para}</p>
                  ))}
                </article>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                    <BookOpen className="h-3.5 w-3.5" />
                    Phần 2 · Từ vựng &amp; Ngữ pháp Ứng dụng
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Hướng dẫn làm bài Phần 2 ({exam.formatId})
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Đọc kỹ ngữ cảnh từng câu bên phải để chọn đáp án chính xác nhất về cấu trúc ngữ pháp, collocation hoặc nghĩa từ vựng. Bạn có thể bấm nút <strong>Cắm cờ (Flag)</strong> ở các câu phân vân để quay lại kiểm tra trước khi hết giờ.
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 p-4 text-xs text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                  <p className="inline-flex items-center gap-1.5 font-extrabold">
                    <AlertTriangle className="h-4 w-4" />
                    Quy tắc phòng thi mô phỏng
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    <li>Đồng hồ đếm ngược 15 phút, cảnh báo khi còn 3 phút và 1 phút.</li>
                    <li>Tự động nộp bài và chấm điểm chi tiết khi đồng hồ về 00:00.</li>
                    <li>Mọi câu sai đều có giải thích tiếng Việt và nút lưu thẳng vào <code>/mistakes</code>.</li>
                  </ul>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT PANE: Active Question + Flag + Answer Sheet Palette (1->N) */}
          <section
            className={`space-y-4 lg:col-span-6 lg:block ${
              mobilePane === 'questions' ? 'block' : 'hidden'
            }`}
          >
            <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  Câu {currentQuestion.order} / {exam.questions.length} ·{' '}
                  {currentQuestion.partLabelVi}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setFlaggedIds((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    flaggedIds[currentQuestion.id]
                      ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/25 dark:text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {flaggedIds[currentQuestion.id] ? 'Đã cắm cờ' : 'Cắm cờ xem lại'}
                </button>
              </div>

              <p className="mt-4 whitespace-pre-line text-sm font-extrabold leading-relaxed text-slate-900 sm:text-base dark:text-white">
                {currentQuestion.prompt}
              </p>

              <div className="mt-4 space-y-2.5">
                {currentQuestion.options.map((opt, optIdx) => {
                  const selected = answers[currentQuestion.id] === optIdx;
                  const letter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: optIdx,
                        }))
                      }
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-white'
                          : 'border-slate-200/90 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                          selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200/90 text-slate-700 dark:bg-slate-900/80 dark:text-slate-300'
                        }`}
                      >
                        {letter}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Câu trước
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= exam.questions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-extrabold text-indigo-700 disabled:opacity-40 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                >
                  Câu tiếp
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Answer Sheet Palette (1 -> N) */}
            <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span>Phiếu câu hỏi (Answer Sheet Palette)</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Đã làm
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Cắm cờ
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8">
                {exam.questions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = answers[q.id] !== undefined;
                  const isFlagged = Boolean(flaggedIds[q.id]);

                  let pillClass =
                    'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300';
                  if (isFlagged) {
                    pillClass =
                      'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/25 dark:text-amber-200';
                  } else if (isAnswered) {
                    pillClass =
                      'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-xl border text-xs font-extrabold transition ${pillClass} ${
                        isCurrent ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                      }`}
                    >
                      {q.order}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STAGE 3: DETAILED EXAM RESULTS & SAVE MISTAKES TO /mistakes
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'result' && exam) {
    const readingQs = exam.questions.filter((q) => q.part === 'reading');
    const useQs = exam.questions.filter((q) => q.part === 'use_of_english');
    const rCorrect = readingQs.filter((q) => answers[q.id] === q.correctIndex).length;
    const uCorrect = useQs.filter((q) => answers[q.id] === q.correctIndex).length;
    const totalCorrect = rCorrect + uCorrect;
    const totalPct = Math.round(
      (totalCorrect / Math.max(1, exam.questions.length)) * 100
    );

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Award className="h-3.5 w-3.5" />
                Kết quả {exam.formatTitle}
              </span>
              <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {totalCorrect}/{exam.questions.length} câu đúng ({totalPct}%)
              </h1>
              {syncNotice && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {syncNotice}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/mistakes"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200"
              >
                Mở /mistakes ôn câu sai
              </Link>
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Thi đề khác
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Phần 1: Đọc hiểu
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-indigo-700 dark:text-indigo-300">
                {rCorrect}/{readingQs.length} câu (
                {readingQs.length > 0
                  ? Math.round((rCorrect / readingQs.length) * 100)
                  : 0}
                %)
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Phần 2: Từ vựng &amp; Ngữ pháp ứng dụng
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-emerald-700 dark:text-emerald-300">
                {uCorrect}/{useQs.length} câu (
                {useQs.length > 0 ? Math.round((uCorrect / useQs.length) * 100) : 0}
                %)
              </p>
            </div>
          </div>
        </section>

        {/* Detailed Question Review */}
        <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Giải thích chi tiết từng câu hỏi
          </h2>

          {exam.questions.map((q) => {
            const userIdx = answers[q.id];
            const isCorrect = userIdx === q.correctIndex;
            const isSaved = Boolean(savedMistakeIds[q.id]);

            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-4 ${
                  isCorrect
                    ? 'border-emerald-200/90 bg-emerald-50/60 dark:border-emerald-400/35 dark:bg-emerald-500/10'
                    : 'border-rose-200/90 bg-rose-50/60 dark:border-rose-400/35 dark:bg-rose-500/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-300" />
                      )}
                      Câu {q.order} · {q.partLabelVi}
                    </span>
                    <p className="whitespace-pre-line text-sm font-bold text-slate-900 dark:text-white">
                      {q.prompt}
                    </p>
                  </div>

                  {!isCorrect && (
                    <button
                      type="button"
                      disabled={isSaved || savingMistakeId === q.id}
                      onClick={() => void handleSaveMistake(q)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-50 disabled:opacity-65 dark:border-rose-400/40 dark:bg-slate-900/80 dark:text-rose-200"
                    >
                      {savingMistakeId === q.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      {isSaved ? 'Đã lưu vào /mistakes ✓' : 'Lưu câu sai vào /mistakes'}
                    </button>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-3 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Bạn chọn:{' '}
                    <strong>
                      {userIdx !== undefined
                        ? q.options[userIdx]
                        : '(Bỏ trống)'}
                    </strong>
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    Đáp án đúng: {q.options[q.correctIndex]}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  💡 {q.explanationVi}
                </p>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  return null;
}

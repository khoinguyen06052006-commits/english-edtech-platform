'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  GitBranch,
  GraduationCap,
  Headphones,
  Loader2,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  AdaptiveEngineState,
  PLACEMENT_CEFR_ORDER,
  PLACEMENT_TOTAL_QUESTIONS,
  PlacementAnswerRecord,
  PlacementQuestion,
  PlacementSkill,
  PlacementSummaryResult,
  advanceAdaptiveState,
  computePlacementSummary,
  createInitialAdaptiveState,
  getSkillForStep,
  selectNextPlacementQuestion,
} from '@/domain/assessment/placement-engine';
import { savePlacementResultAction } from '@/presentation/actions/placement.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

export interface PlacementTestClientProps {
  userId: string;
  userDisplayName: string;
  questionBank: PlacementQuestion[];
  sourceSummary: {
    vocabPoolCount: number;
    grammarPoolCount: number;
    listeningPoolCount: number;
  };
}

type Stage = 'intro' | 'testing' | 'result';

const SKILL_META: Record<
  PlacementSkill,
  { label: string; colorClass: string; barClass: string }
> = {
  vocab: {
    label: 'Từ vựng ngữ cảnh',
    colorClass:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    barClass: 'bg-gradient-to-r from-emerald-500 to-teal-400',
  },
  grammar: {
    label: 'Ngữ pháp thực chiến',
    colorClass:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200',
    barClass: 'bg-gradient-to-r from-indigo-500 to-violet-500',
  },
  listening: {
    label: 'Nghe hiểu nhanh',
    colorClass:
      'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200',
    barClass: 'bg-gradient-to-r from-sky-500 to-cyan-400',
  },
};

function isEditableElementFocused(target: EventTarget | null): boolean {
  const candidates = [
    target as HTMLElement | null,
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null,
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el) continue;
    if (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    ) {
      return true;
    }
  }
  return false;
}

export function PlacementTestClient({
  userId,
  userDisplayName,
  questionBank,
  sourceSummary,
}: PlacementTestClientProps) {
  const storageKey = `linguacore_placement_result_${userId}`;
  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.94,
  });

  const [stage, setStage] = useState<Stage>('intro');
  const [savedHistory, setSavedHistory] =
    useState<PlacementSummaryResult | null>(null);

  // Active CAT-lite session state
  const [adaptiveState, setAdaptiveState] = useState<AdaptiveEngineState>(() =>
    createInitialAdaptiveState()
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] =
    useState<PlacementQuestion | null>(null);
  const [chosenOption, setChosenOption] = useState<string | null>(null);
  const [lastShift, setLastShift] = useState<'up' | 'down' | 'stay'>('stay');
  const [records, setRecords] = useState<PlacementAnswerRecord[]>([]);
  const [summary, setSummary] = useState<PlacementSummaryResult | null>(null);

  // Sync status
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const usedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as PlacementSummaryResult;
        if (parsed && parsed.estimatedLevel) {
          setSavedHistory(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    return () => {
      stopSpeech();
    };
  }, [storageKey, stopSpeech]);

  const startTest = useCallback(() => {
    stopSpeech();
    const initial = createInitialAdaptiveState();
    const used = new Set<string>();
    const firstSkill = getSkillForStep(0);
    const firstLevel = PLACEMENT_CEFR_ORDER[initial.currentLevelIndex];
    const firstQ = selectNextPlacementQuestion(
      questionBank,
      firstSkill,
      firstLevel,
      used
    );
    if (!firstQ) return;
    used.add(firstQ.id);
    usedIdsRef.current = used;

    setAdaptiveState(initial);
    setStepIndex(0);
    setCurrentQuestion(firstQ);
    setChosenOption(null);
    setLastShift('stay');
    setRecords([]);
    setSummary(null);
    setSyncMessage(null);
    setStage('testing');
  }, [questionBank, stopSpeech]);

  // Auto-play Web Speech audio when entering a Listening question
  useEffect(() => {
    if (
      stage === 'testing' &&
      currentQuestion?.skill === 'listening' &&
      currentQuestion.audioText &&
      speechSupported
    ) {
      const timer = setTimeout(() => {
        speak(currentQuestion.audioText!, { rate: 0.94 });
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [stage, currentQuestion, speechSupported, speak]);

  const finalizeAssessment = useCallback(
    async (
      finalRecords: PlacementAnswerRecord[],
      finalAdaptive: AdaptiveEngineState
    ) => {
      stopSpeech();
      const computed = computePlacementSummary(finalRecords, finalAdaptive);
      setSummary(computed);
      setSavedHistory(computed);
      setStage('result');

      try {
        window.localStorage.setItem(storageKey, JSON.stringify(computed));
      } catch {
        // Ignore quota errors
      }

      setIsSyncing(true);
      const res = await savePlacementResultAction({
        estimatedLevel: computed.estimatedLevel,
        accuracyPercent: computed.overallAccuracy,
        totalAnswered: finalRecords.length,
      });
      setIsSyncing(false);

      if (res.ok) {
        const parts: string[] = [];
        if (res.profileUpdated) {
          parts.push(`Đã cập nhật bậc ${computed.estimatedLevel} vào Hồ sơ`);
        }
        if (res.streakDays !== null) {
          parts.push(`Chuỗi học: ${res.streakDays} ngày`);
        }
        setSyncMessage(
          parts.length > 0
            ? parts.join(' • ')
            : 'Đã lưu kết quả đánh giá trên trình duyệt'
        );
      }
    },
    [storageKey, stopSpeech]
  );

  const handleChooseOption = useCallback(
    (option: string) => {
      if (!currentQuestion || chosenOption !== null) return;
      setChosenOption(option);

      const isCorrect = option === currentQuestion.correctAnswer;
      const { nextState, direction } = advanceAdaptiveState(
        adaptiveState,
        isCorrect
      );

      setLastShift(direction);
      setAdaptiveState(nextState);

      const record: PlacementAnswerRecord = {
        questionId: currentQuestion.id,
        skill: currentQuestion.skill,
        levelAtQuestion: currentQuestion.cefrLevel,
        chosenAnswer: option,
        correctAnswer: currentQuestion.correctAnswer,
        isCorrect,
      };
      setRecords((prev) => [...prev, record]);
    },
    [currentQuestion, chosenOption, adaptiveState]
  );

  const handleContinue = useCallback(() => {
    if (chosenOption === null) return;
    stopSpeech();

    const nextStep = stepIndex + 1;
    if (nextStep >= PLACEMENT_TOTAL_QUESTIONS) {
      void finalizeAssessment(records, adaptiveState);
      return;
    }

    const nextSkill = getSkillForStep(nextStep);
    const nextLevel = PLACEMENT_CEFR_ORDER[adaptiveState.currentLevelIndex];
    const nextQ = selectNextPlacementQuestion(
      questionBank,
      nextSkill,
      nextLevel,
      usedIdsRef.current
    );

    if (!nextQ) {
      void finalizeAssessment(records, adaptiveState);
      return;
    }

    usedIdsRef.current.add(nextQ.id);
    setStepIndex(nextStep);
    setCurrentQuestion(nextQ);
    setChosenOption(null);
  }, [
    chosenOption,
    stepIndex,
    records,
    adaptiveState,
    questionBank,
    finalizeAssessment,
    stopSpeech,
  ]);

  // Keyboard shortcuts (1-4 pick, Enter/Space next, R replay audio) blocked in inputs
  useEffect(() => {
    if (stage !== 'testing' || !currentQuestion) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableElementFocused(event.target)) return;

      if (
        (event.key === 'r' || event.key === 'R') &&
        currentQuestion.audioText &&
        speechSupported
      ) {
        event.preventDefault();
        speak(currentQuestion.audioText, { rate: 0.94 });
        return;
      }

      if (chosenOption === null && event.key >= '1' && event.key <= '4') {
        const idx = Number.parseInt(event.key, 10) - 1;
        const opt = currentQuestion.options[idx];
        if (opt) {
          event.preventDefault();
          handleChooseOption(opt);
        }
      } else if (
        chosenOption !== null &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stage,
    currentQuestion,
    chosenOption,
    speechSupported,
    speak,
    handleChooseOption,
    handleContinue,
  ]);

  const currentCefrLevel: CEFRLevel =
    PLACEMENT_CEFR_ORDER[adaptiveState.currentLevelIndex] ?? 'B1';

  // Build SVG polyline points for adaptive CEFR journey on Result screen
  const trajectorySvgPoints = useMemo(() => {
    if (!summary || summary.levelTrajectory.length < 2) return '';
    const count = summary.levelTrajectory.length;
    return summary.levelTrajectory
      .map((lvl, idx) => {
        const x = 18 + (idx / (count - 1)) * 364;
        const lvlIdx = PLACEMENT_CEFR_ORDER.indexOf(lvl);
        const y = 104 - (lvlIdx / 5) * 86;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [summary]);

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: INTRO SCREEN
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'intro') {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-600 via-sky-600 to-emerald-600 p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Compass className="h-3.5 w-3.5 text-amber-300" />
                ADAPTIVE CAT-LITE PLACEMENT TEST · ~3–5 PHÚT
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                🧭 Đánh Giá Trình Độ CEFR &amp; Đo Vốn Từ Thích Ứng
              </h1>
              <p className="max-w-2xl text-sm text-sky-100 sm:text-base">
                Chào {userDisplayName} — Chỉ 18 câu hỏi tự điều chỉnh độ khó theo
                thời gian thực (từ B1 lên tới C2 hoặc hạ xuống A1) để tìm lộ trình
                học cá nhân hóa chính xác nhất cho bạn.
              </p>
            </div>

            {savedHistory && (
              <div className="shrink-0 rounded-2xl border border-white/25 bg-slate-950/30 px-4 py-3 text-left backdrop-blur-sm sm:text-right">
                <p className="text-[11px] font-semibold text-sky-100">
                  Kết quả gần nhất của bạn
                </p>
                <p className="mt-0.5 text-2xl font-black text-amber-300">
                  Bậc {savedHistory.estimatedLevel}
                </p>
                <p className="text-[11px] text-sky-100/90">
                  {savedHistory.vocabEstimateRange}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* How CAT-lite Works + 3 Skills */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
              <GitBranch className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
              1. Từ vựng ngữ cảnh ({sourceSummary.vocabPoolCount} câu mẫu)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Đo độ phủ từ vựng thực tế theo cấp bậc CEFR trực tiếp từ ngân hàng
              thẻ Supabase.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
              <GraduationCap className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
              2. Ngữ pháp thực chiến ({sourceSummary.grammarPoolCount} câu mẫu)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Kiểm tra phản xạ chia thì, mệnh đề, đảo ngữ từ 116 chủ điểm Ngữ pháp
              A1–C2.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
              <Headphones className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
              3. Nghe hiểu ngắn ({sourceSummary.listeningPoolCount} câu mẫu)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Nghe câu phát âm tự nhiên qua Web Speech API và chọn nghĩa tương ứng.
            </p>
          </div>
        </div>

        {/* Adaptive Ladder Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Cơ chế thích ứng CAT-lite (18 câu hỏi)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Xuất phát ở bậc <strong>B1</strong>: đúng <strong>2 câu liên tiếp</strong> tự
                nâng 1 bậc (B1 → B2 → C1 → C2), sai <strong>2 câu liên tiếp</strong> tự hạ 1
                bậc (B1 → A2 → A1).
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {PLACEMENT_CEFR_ORDER.map((lvl) => (
                <span
                  key={lvl}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-black ${
                    lvl === 'B1'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-white/10">
            {savedHistory ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSummary(savedHistory);
                  setStage('result');
                }}
                className="rounded-xl"
              >
                Xem lại kết quả bậc {savedHistory.estimatedLevel}
              </Button>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Mẹo: Bật loa hoặc đeo tai nghe để làm tốt phần Nghe hiểu!
              </span>
            )}

            <Button
              type="button"
              onClick={startTest}
              className="h-12 rounded-2xl bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-7 text-base font-extrabold text-white shadow-lg transition hover:scale-[1.02]"
            >
              <Sparkles className="h-5 w-5" />
              Bắt đầu đánh giá trình độ
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: PERSONALIZED RESULT SCREEN
  // ───────────────────────────────────────────────────────────────────────────
  if (stage === 'result' && summary) {
    const resultMeme = getMemeForQuizScore(summary.overallAccuracy);
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Personalized CEFR Hero */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Award className="h-3.5 w-3.5" />
              KẾT QUẢ ĐÁNH GIÁ TRÌNH ĐỘ CÁ NHÂN HÓA
            </span>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 via-sky-500 to-emerald-500 text-4xl font-black text-white shadow-xl">
                {summary.estimatedLevel}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Trình độ CEFR ước tính
                </p>
                <h1 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                  {summary.levelTitleVi}
                </h1>
                <p className="mt-1 text-sm font-bold text-indigo-600 dark:text-indigo-300">
                  Ước lượng vốn từ vựng: {summary.vocabEstimateRange} · Độ chính
                  xác: {summary.overallAccuracy}%
                </p>
              </div>
            </div>

            <div className="mt-4">
              {isSyncing ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang đồng bộ trình độ vào Hồ sơ học tập...
                </span>
              ) : syncMessage ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {syncMessage}
                </span>
              ) : null}
            </div>
          </div>

          {/* 3-Skill Breakdown Chart + Adaptive Level Trajectory */}
          <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 dark:border-white/10 dark:bg-slate-800/75">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Biểu đồ điểm theo 3 mảng kỹ năng
              </h2>
              {(['vocab', 'grammar', 'listening'] as PlacementSkill[]).map(
                (skill) => {
                  const stat = summary.skillScores[skill];
                  return (
                    <div key={skill} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-200">
                          {SKILL_META[skill].label}
                        </span>
                        <span className="text-slate-900 dark:text-white">
                          {stat.percent}% ({stat.correct}/{stat.total})
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-900/80">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${SKILL_META[skill].barClass}`}
                          style={{ width: `${Math.max(4, stat.percent)}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
              <p className="pt-1 text-xs text-slate-600 dark:text-slate-300">
                Điểm mạnh nhất:{' '}
                <strong className="text-emerald-600 dark:text-emerald-300">
                  {SKILL_META[summary.strongestSkill].label}
                </strong>{' '}
                · Nên ưu tiên cải thiện:{' '}
                <strong className="text-amber-600 dark:text-amber-300">
                  {SKILL_META[summary.focusSkill].label}
                </strong>
                .
              </p>
            </div>

            {/* Adaptive Level Journey SVG */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 dark:border-white/10 dark:bg-slate-800/75">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Đường cong độ khó thích ứng (CAT-lite)
              </h2>
              <svg
                viewBox="0 0 400 120"
                className="h-36 w-full overflow-visible"
                role="img"
                aria-label="Biểu đồ đường cong độ khó thích ứng theo câu hỏi"
              >
                {PLACEMENT_CEFR_ORDER.map((lvl, idx) => {
                  const y = 104 - (idx / 5) * 86;
                  return (
                    <g key={lvl}>
                      <line
                        x1={18}
                        x2={384}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity={0.12}
                        strokeDasharray="3 3"
                      />
                      <text
                        x={0}
                        y={y + 3}
                        fontSize={9}
                        fill="currentColor"
                        opacity={0.65}
                        fontWeight={700}
                      >
                        {lvl}
                      </text>
                    </g>
                  );
                })}
                {trajectorySvgPoints && (
                  <polyline
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={trajectorySvgPoints}
                  />
                )}
              </svg>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Xuất phát từ B1 và điều chỉnh qua từng cặp câu đúng/sai liên tiếp
                để hội tụ về trình độ thực của bạn.
              </p>
            </div>
          </div>

          {/* 3 Personalized Starter Cards */}
          <div className="mt-7 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              🎯 3 Gợi ý Bắt đầu ngay dành riêng cho bậc {summary.estimatedLevel}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {summary.recommendations.map((rec) => {
                const Icon =
                  rec.pillar === 'vocabulary'
                    ? GitBranch
                    : rec.pillar === 'reading'
                    ? BookOpen
                    : GraduationCap;
                const accent =
                  rec.pillar === 'vocabulary'
                    ? 'from-emerald-500 to-teal-500'
                    : rec.pillar === 'reading'
                    ? 'from-sky-500 to-indigo-500'
                    : 'from-violet-500 to-purple-500';
                return (
                  <Link
                    key={rec.pillar}
                    href={rec.href}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-indigo-400 hover:shadow-lg dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-900/75 dark:text-slate-200">
                          {rec.badge}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
                        {rec.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {rec.subtitle}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 group-hover:translate-x-0.5 transition-transform dark:text-indigo-300">
                      Bắt đầu học ngay
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Cat Meme */}
          <div className="mt-6">
            <MemeCard
              meme={resultMeme}
              heading={`Mèo chúc mừng trình độ ${summary.estimatedLevel} của bạn`}
              compact
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" asChild className="rounded-xl">
              <Link href="/dashboard">Về Trang Tổng quan</Link>
            </Button>
            <Button
              type="button"
              onClick={startTest}
              className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại bài đánh giá
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: ACTIVE ADAPTIVE EXAM
  // ───────────────────────────────────────────────────────────────────────────
  if (!currentQuestion) return null;

  const isAnswered = chosenOption !== null;
  const isCorrect = chosenOption === currentQuestion.correctAnswer;
  const progressPercent = Math.round(
    ((stepIndex + (isAnswered ? 1 : 0)) / PLACEMENT_TOTAL_QUESTIONS) * 100
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Adaptive HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-black text-slate-900 dark:text-white">
            Câu{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              {stepIndex + 1}
            </span>{' '}
            / {PLACEMENT_TOTAL_QUESTIONS}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              SKILL_META[currentQuestion.skill].colorClass
            }`}
          >
            {SKILL_META[currentQuestion.skill].label}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300 bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200">
            {lastShift === 'up' && (
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            )}
            {lastShift === 'down' && (
              <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
            )}
            Bậc thích ứng: {currentCefrLevel}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Câu hỏi bậc {currentQuestion.cefrLevel}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-extrabold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.subPrompt && (
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            {currentQuestion.subPrompt}
          </p>
        )}

        {/* Audio Player Box for Listening Questions */}
        {currentQuestion.skill === 'listening' && currentQuestion.audioText && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/75 p-4 dark:border-sky-500/40 dark:bg-sky-950/35">
            <Button
              type="button"
              disabled={!speechSupported}
              onClick={() => speak(currentQuestion.audioText!, { rate: 0.94 })}
              className="rounded-xl bg-sky-600 font-bold text-white hover:bg-sky-700"
            >
              <Volume2 className="h-4 w-4" />
              Nghe câu hỏi (R)
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!speechSupported}
              onClick={() => speak(currentQuestion.audioText!, { rate: 0.78 })}
              className="rounded-xl border-sky-300 bg-white/90 text-xs font-bold text-sky-800 dark:border-sky-500/40 dark:bg-slate-800/75 dark:text-sky-200"
            >
              Nghe chậm (0.78x)
            </Button>
            {!speechSupported && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Trình duyệt chưa hỗ trợ Web Speech — văn bản nghe:{' '}
                <em>“{currentQuestion.audioText}”</em>
              </p>
            )}
          </div>
        )}

        {/* 4 Answer Choices */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentQuestion.options.map((opt, idx) => {
            const isRightOpt = opt === currentQuestion.correctAnswer;
            const isPicked = chosenOption === opt;
            let cls =
              'border-slate-200 bg-white text-slate-900 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-indigo-400/60';
            if (isAnswered) {
              if (isRightOpt) {
                cls =
                  'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-400/35 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-100';
              } else if (isPicked) {
                cls =
                  'border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-400/35 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-100';
              } else {
                cls =
                  'opacity-50 border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-400';
              }
            }

            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                disabled={isAnswered}
                onClick={() => handleChooseOption(opt)}
                className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left text-sm font-bold transition-all ${cls}`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-black text-white dark:bg-slate-700">
                  {idx + 1}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + Next */}
        {isAnswered && (
          <div
            className={`mt-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              isCorrect
                ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-500/40 dark:bg-emerald-950/35'
                : 'border-rose-300 bg-rose-50/75 dark:border-rose-500/40 dark:bg-rose-950/35'
            }`}
          >
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-black">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-200">
                      Chính xác!
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-200">
                      Đáp án đúng: {currentQuestion.correctAnswer}
                    </span>
                  </>
                )}
              </div>
              <p className="text-slate-700 dark:text-slate-200">
                {currentQuestion.explanationVi}
              </p>
            </div>

            <Button
              type="button"
              onClick={handleContinue}
              className="shrink-0 rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
            >
              {stepIndex + 1 >= PLACEMENT_TOTAL_QUESTIONS
                ? 'Xem kết quả CEFR'
                : 'Tiếp tục (Enter)'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Headphones,
  Lightbulb,
  Loader2,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ReadingParagraph } from '@/core/entities/reading.entity';
import {
  ClozeWordGrade,
  buildDictationClozeSentences,
  gradeClozeWordChars,
} from '@/domain/reading/dictation-cloze-engine';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

export interface ReadingDictationClozeProps {
  passageTitle: string;
  paragraphs: ReadingParagraph[];
  onExitDictation: () => void;
}

type SpeedRate = 0.75 | 1.0 | 1.25;

function isEditableFocused(target: EventTarget | null): boolean {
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

export function ReadingDictationCloze({
  passageTitle,
  paragraphs,
  onExitDictation,
}: ReadingDictationClozeProps) {
  const sentences = useMemo(
    () => buildDictationClozeSentences(paragraphs),
    [paragraphs]
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [speed, setSpeed] = useState<SpeedRate>(1.0);
  const [inputsByBlank, setInputsByBlank] = useState<Record<string, string>>(
    {}
  );
  const [gradesBySentence, setGradesBySentence] = useState<
    Record<string, Record<string, ClozeWordGrade>>
  >({});
  const [showTranslation, setShowTranslation] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [streakMsg, setStreakMsg] = useState<string | null>(null);
  const syncedSummaryRef = useRef(false);

  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: speed,
  });

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const currentSentence = sentences[currentIdx] ?? null;
  const currentGrades = currentSentence
    ? gradesBySentence[currentSentence.id] ?? null
    : null;

  const playCurrentSentence = useCallback(() => {
    if (!currentSentence || !speechSupported) return;
    speak(currentSentence.fullText, { lang: 'en-US', rate: speed });
  }, [currentSentence, speechSupported, speak, speed]);

  // Shortcut R to replay sentence (strictly blocked while cursor is typing inside an input!)
  useEffect(() => {
    if (showSummary || !currentSentence) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableFocused(event.target)) return;
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        playCurrentSentence();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSummary, currentSentence, playCurrentSentence]);

  const handleRevealHint = useCallback(() => {
    if (!currentSentence) return;
    setInputsByBlank((prev) => {
      const next = { ...prev };
      currentSentence.blanks.forEach((b) => {
        const existing = (next[b.blankId] ?? '').trim();
        if (!existing) {
          next[b.blankId] = b.answer.slice(0, 1);
        } else if (
          existing.length < b.answer.length &&
          existing.toLowerCase() !== b.answer.toLowerCase()
        ) {
          const revealLen = Math.min(b.answer.length, existing.length + 1);
          next[b.blankId] = b.answer.slice(0, revealLen);
        }
      });
      return next;
    });
  }, [currentSentence]);

  const handleCheckSentence = useCallback(() => {
    if (!currentSentence) return;
    const gradeMap: Record<string, ClozeWordGrade> = {};
    currentSentence.blanks.forEach((b) => {
      gradeMap[b.blankId] = gradeClozeWordChars(
        b.blankId,
        inputsByBlank[b.blankId] ?? '',
        b.answer
      );
    });
    setGradesBySentence((prev) => ({
      ...prev,
      [currentSentence.id]: gradeMap,
    }));
  }, [currentSentence, inputsByBlank]);

  const stats = useMemo(() => {
    let totalBlanks = 0;
    let checkedBlanks = 0;
    let correctBlanks = 0;

    sentences.forEach((s) => {
      totalBlanks += s.blanks.length;
      const gMap = gradesBySentence[s.id];
      if (!gMap) return;
      s.blanks.forEach((b) => {
        const g = gMap[b.blankId];
        if (g) {
          checkedBlanks += 1;
          if (g.isCorrect) correctBlanks += 1;
        }
      });
    });

    const accuracyPercent =
      totalBlanks > 0 ? Math.round((correctBlanks / totalBlanks) * 100) : 0;

    return {
      totalBlanks,
      checkedBlanks,
      correctBlanks,
      accuracyPercent,
    };
  }, [sentences, gradesBySentence]);

  const handleFinishAndShowSummary = useCallback(async () => {
    stopSpeech();
    // Auto-grade current sentence if not yet graded
    if (currentSentence && !gradesBySentence[currentSentence.id]) {
      handleCheckSentence();
    }
    setShowSummary(true);

    if (!syncedSummaryRef.current && stats.totalBlanks > 0) {
      syncedSummaryRef.current = true;
      setIsSyncing(true);
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, stats.correctBlanks),
        totalCount: stats.totalBlanks,
        accuracyPercent: stats.accuracyPercent,
        totalScore: stats.correctBlanks * 100,
      });
      setIsSyncing(false);
      if (res.ok && res.streakStats) {
        setStreakMsg(
          `Đã lưu buổi Nghe Điền Từ • Chuỗi học: ${res.streakStats.currentStreak} ngày liên tiếp!`
        );
      }
    }
  }, [
    stopSpeech,
    currentSentence,
    gradesBySentence,
    handleCheckSentence,
    stats,
  ]);

  const handleRestart = useCallback(() => {
    stopSpeech();
    setInputsByBlank({});
    setGradesBySentence({});
    setCurrentIdx(0);
    setShowTranslation(false);
    setShowSummary(false);
    setStreakMsg(null);
    syncedSummaryRef.current = false;
  }, [stopSpeech]);

  if (sentences.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-8 text-center shadow-sm dark:border-white/10 dark:bg-slate-900/75">
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Bài đọc này hiện chưa đủ câu có từ khóa phù hợp cho chế độ Nghe Điền Từ.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onExitDictation}
          className="mt-4 rounded-xl"
        >
          Quay lại chế độ Đọc hiểu
        </Button>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SUMMARY VIEW
  // ───────────────────────────────────────────────────────────────────────────
  if (showSummary) {
    const summaryMeme = getMemeForQuizScore(stats.accuracyPercent);
    return (
      <div className="space-y-6 rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3.5 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
            <Trophy className="h-3.5 w-3.5" />
            HOÀN THÀNH NGHE ĐIỀN TỪ (DICTATION CLOZE)
          </span>
          <h2 className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {passageTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Bạn nghe đúng{' '}
            <strong className="text-emerald-600 dark:text-emerald-300">
              {stats.correctBlanks} / {stats.totalBlanks}
            </strong>{' '}
            từ khóa ({stats.accuracyPercent}%)
          </p>

          <div className="mt-4">
            {isSyncing ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang đồng bộ nhật ký học...
              </span>
            ) : streakMsg ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                {streakMsg}
              </span>
            ) : null}
          </div>
        </div>

        {/* Review Table of All Blanks */}
        <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/70">
          {sentences.map((s, sIdx) => {
            const gMap = gradesBySentence[s.id];
            return (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/90 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-slate-900/75"
              >
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Câu {sIdx + 1}:
                </span>
                <div className="flex flex-wrap gap-2">
                  {s.blanks.map((b) => {
                    const g = gMap?.[b.blankId];
                    return (
                      <span
                        key={b.blankId}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold ${
                          g?.isCorrect
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                        }`}
                      >
                        {g?.isCorrect ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {b.answer}
                        {!g?.isCorrect && g?.typed ? (
                          <span className="opacity-70"> (gõ: {g.typed})</span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <MemeCard
          meme={summaryMeme}
          heading="Mèo chấm điểm kỹ năng Nghe Điền Từ"
          compact
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onExitDictation}
            className="rounded-xl"
          >
            Quay lại Đọc hiểu
          </Button>
          <Button
            type="button"
            onClick={handleRestart}
            className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" />
            Luyện Nghe Điền Từ lại
          </Button>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ACTIVE DICTATION CLOZE VIEW
  // ───────────────────────────────────────────────────────────────────────────
  if (!currentSentence) return null;

  const isAllBlanksCorrectInSentence =
    currentGrades !== null &&
    currentSentence.blanks.every((b) => currentGrades[b.blankId]?.isCorrect);

  return (
    <div className="space-y-5 rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:p-7">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm">
            <Headphones className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              Chế độ Nghe Điền Từ Đục Lỗ (Dictation Cloze)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Câu {currentIdx + 1} / {sentences.length} · Đã nghe đúng{' '}
              <strong className="text-emerald-600 dark:text-emerald-300">
                {stats.correctBlanks}/{stats.totalBlanks}
              </strong>{' '}
              từ khóa
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onExitDictation}
          className="rounded-xl text-xs font-bold"
        >
          Về chế độ Đọc hiểu
        </Button>
      </div>

      {/* Audio & Speed Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/75 p-3.5 dark:border-sky-500/35 dark:bg-sky-950/30">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!speechSupported}
            onClick={playCurrentSentence}
            className="rounded-xl bg-sky-600 font-bold text-white hover:bg-sky-700"
          >
            <Volume2 className="h-4 w-4" />
            Nghe câu này (R)
          </Button>

          <div className="inline-flex rounded-xl border border-sky-200 bg-white/90 p-0.5 text-xs font-bold dark:border-white/10 dark:bg-slate-800/80">
            {([0.75, 1.0, 1.25] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSpeed(r)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  speed === r
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRevealHint}
            className="rounded-xl border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Gợi ý chữ đầu (Hint)
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowTranslation((v) => !v)}
            className="rounded-xl text-xs font-bold"
          >
            <Eye className="h-3.5 w-3.5" />
            {showTranslation ? 'Ẩn nghĩa Việt' : 'Gợi ý nghĩa Việt'}
          </Button>
        </div>
      </div>

      {/* Inline Interactive Sentence Cloze Box */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 dark:border-white/10 dark:bg-slate-800/75 sm:p-6">
        <div className="flex flex-wrap items-baseline gap-y-3 text-lg font-medium leading-loose text-slate-900 dark:text-slate-100">
          {currentSentence.segments.map((seg, idx) => {
            if (seg.type === 'text') {
              return (
                <span key={`txt-${idx}`} className="whitespace-pre-wrap">
                  {seg.value}
                </span>
              );
            }

            const value = inputsByBlank[seg.blankId] ?? '';
            const grade = currentGrades?.[seg.blankId] ?? null;
            const widthCh = Math.max(8, seg.answer.length + 3);

            return (
              <span
                key={seg.blankId}
                className="mx-1 inline-flex flex-col items-center align-baseline"
              >
                <input
                  type="text"
                  value={value}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setInputsByBlank((prev) => ({
                      ...prev,
                      [seg.blankId]: nextVal,
                    }));
                    // Clear sentence grade on re-edit so user can re-check cleanly
                    if (currentGrades) {
                      setGradesBySentence((prev) => {
                        const copy = { ...prev };
                        delete copy[currentSentence.id];
                        return copy;
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCheckSentence();
                    }
                  }}
                  placeholder={`${seg.answer.length} chữ`}
                  style={{ width: `${widthCh}ch` }}
                  aria-label="Ô điền từ nghe được"
                  className={`rounded-xl border-2 px-2.5 py-0.5 text-center text-base font-extrabold outline-none transition-all ${
                    grade
                      ? grade.isCorrect
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-indigo-300 bg-white text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-400/30 dark:border-indigo-400/50 dark:bg-slate-900/90 dark:text-white'
                  }`}
                />
              </span>
            );
          })}
        </div>

        {showTranslation && currentSentence.translationVi && (
          <p className="mt-4 border-t border-slate-200/80 pt-3 text-xs italic text-slate-600 dark:border-white/10 dark:text-slate-300">
            Nghĩa câu: {currentSentence.translationVi}
          </p>
        )}
      </div>

      {/* Character-Level Green/Red Feedback */}
      {currentGrades && (
        <div
          className={`space-y-2.5 rounded-2xl border p-4 ${
            isAllBlanksCorrectInSentence
              ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-500/40 dark:bg-emerald-950/35'
              : 'border-rose-300 bg-rose-50/75 dark:border-rose-500/40 dark:bg-rose-950/35'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-black">
            {isAllBlanksCorrectInSentence ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-800 dark:text-emerald-200">
                  Xuất sắc! Bạn nghe chuẩn xác từng ký tự.
                </span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                <span className="text-rose-800 dark:text-rose-200">
                  Chi tiết đúng/sai từng ký tự (xanh = đúng, đỏ = lệch/thiếu):
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {currentSentence.blanks.map((b, bIdx) => {
              const g = currentGrades[b.blankId];
              if (!g) return null;
              return (
                <div
                  key={b.blankId}
                  className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-900/80"
                >
                  <span className="mr-2 font-bold text-slate-500 dark:text-slate-400">
                    Ô #{bIdx + 1}:
                  </span>
                  <span className="font-mono text-sm font-black tracking-wider">
                    {g.charDiffs.map((cd, cIdx) => (
                      <span
                        key={cIdx}
                        className={
                          cd.isMatch
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'rounded bg-rose-100 px-0.5 text-rose-600 dark:bg-rose-500/25 dark:text-rose-300'
                        }
                      >
                        {cd.char}
                      </span>
                    ))}
                  </span>
                  {!g.isCorrect && (
                    <span className="ml-2 font-bold text-emerald-700 dark:text-emerald-300">
                      → {g.expected}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sentence Navigator Dots + Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={currentIdx === 0}
            onClick={() => {
              stopSpeech();
              setCurrentIdx((i) => Math.max(0, i - 1));
            }}
            className="rounded-xl"
          >
            <ChevronLeft className="h-4 w-4" />
            Câu trước
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={currentIdx >= sentences.length - 1}
            onClick={() => {
              stopSpeech();
              setCurrentIdx((i) => Math.min(sentences.length - 1, i + 1));
            }}
            className="rounded-xl"
          >
            Câu sau
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={handleCheckSentence}
            className="rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700"
          >
            Kiểm tra câu này
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleFinishAndShowSummary()}
            className="rounded-xl border-indigo-300 bg-indigo-50 font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200"
          >
            Tổng kết &amp; Lưu Streak
          </Button>
        </div>
      </div>
    </div>
  );
}

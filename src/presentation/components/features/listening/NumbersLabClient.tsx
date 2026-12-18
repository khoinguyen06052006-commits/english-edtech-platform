'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Gauge,
  Hash,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  generateNumbersChallenge,
  gradeNumbersAnswer,
  ListeningAccent,
  NUMBERS_CATEGORY_META,
  NumbersCategoryId,
  NumbersChallenge,
  NumbersGradeResult,
  NumbersModeFilter,
} from '@/domain/listening/numbers-generator';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';

const NUMBERS_STATS_KEY = 'linguacore_numbers_lab_stats_v1';
const SPEED_OPTIONS = [0.8, 1.0, 1.15, 1.3] as const;

interface StoredNumbersStats {
  highScore: number;
  bestCombo: number;
  mistakesByCategory: Partial<Record<NumbersCategoryId, number>>;
}

function loadNumbersStats(): StoredNumbersStats {
  if (typeof window === 'undefined') {
    return { highScore: 0, bestCombo: 0, mistakesByCategory: {} };
  }
  try {
    const raw = window.localStorage.getItem(NUMBERS_STATS_KEY);
    if (!raw) return { highScore: 0, bestCombo: 0, mistakesByCategory: {} };
    const parsed = JSON.parse(raw) as Partial<StoredNumbersStats>;
    return {
      highScore: Math.max(0, Number(parsed.highScore) || 0),
      bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
      mistakesByCategory: parsed.mistakesByCategory ?? {},
    };
  } catch {
    return { highScore: 0, bestCombo: 0, mistakesByCategory: {} };
  }
}

function saveNumbersStats(stats: StoredNumbersStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NUMBERS_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

export function NumbersLabClient({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const [mode, setMode] = useState<NumbersModeFilter>('mixed');
  const { accent, setAccent } = useAccentPreference();
  const [speed, setSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1.0);

  const [challenge, setChallenge] = useState<NumbersChallenge>(() =>
    generateNumbersChallenge('teen_ty', 'en-GB')
  );
  const [answerInput, setAnswerInput] = useState('');
  const [grade, setGrade] = useState<NumbersGradeResult | null>(null);

  const [sessionScore, setSessionScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [stats, setStats] = useState<StoredNumbersStats>({
    highScore: 0,
    bestCombo: 0,
    mistakesByCategory: {},
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: speed,
  });

  useEffect(() => {
    setStats(loadNumbersStats());
    setChallenge(generateNumbersChallenge('mixed', 'en-GB'));
    return () => {
      stop();
    };
  }, [stop]);

  const playChallengeAudio = useCallback(
    (
      targetChallenge: NumbersChallenge = challenge,
      accentOverride: ListeningAccent = accent,
      speedOverride: number = speed
    ) => {
      if (!speechSupported) return;
      speak(targetChallenge.spokenText, {
        lang: accentOverride,
        rate: speedOverride,
      });
    },
    [accent, challenge, speak, speechSupported, speed]
  );

  // Hotkey R to replay audio (safely ignores typing inside input; Alt+R works inside input too!)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.documentElement.dataset.commandPaletteOpen === 'true') {
        return;
      }
      const typing = isEditableElement(event.target);
      if (
        (!typing && event.key.toLowerCase() === 'r' && !event.ctrlKey && !event.metaKey) ||
        (typing && event.altKey && event.key.toLowerCase() === 'r')
      ) {
        event.preventDefault();
        playChallengeAudio();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playChallengeAudio]);

  const startNextChallenge = useCallback(
    (nextMode: NumbersModeFilter = mode, nextAccent: ListeningAccent = accent) => {
      const next = generateNumbersChallenge(nextMode, nextAccent);
      setChallenge(next);
      setAnswerInput('');
      setGrade(null);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      playChallengeAudio(next, nextAccent, speed);
    },
    [accent, mode, playChallengeAudio, speed]
  );

  const handleSelectMode = (nextMode: NumbersModeFilter) => {
    setMode(nextMode);
    startNextChallenge(nextMode, accent);
  };

  const handleSwitchAccent = (nextAccent: ListeningAccent) => {
    setAccent(nextAccent);
    if (challenge.category === 'dates_uk_us') {
      // Regenerate date prompt so UK DD/MM/YYYY vs US MM/DD/YYYY stays 100% consistent
      startNextChallenge(mode, nextAccent);
    } else {
      playChallengeAudio(challenge, nextAccent, speed);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (grade !== null) {
      startNextChallenge();
      return;
    }
    if (!answerInput.trim()) return;

    const result = gradeNumbersAnswer(answerInput, challenge);
    setGrade(result);
    setAttempts((n) => n + 1);

    if (result.isCorrect) {
      const nextCombo = combo + 1;
      const pointsEarned = 100 + Math.min(nextCombo - 1, 5) * 20;
      const nextScore = sessionScore + pointsEarned;

      setCorrectCount((c) => c + 1);
      setCombo(nextCombo);
      setSessionScore(nextScore);

      setStats((prev) => {
        const updated: StoredNumbersStats = {
          ...prev,
          highScore: Math.max(prev.highScore, nextScore),
          bestCombo: Math.max(prev.bestCombo, nextCombo),
        };
        saveNumbersStats(updated);
        return updated;
      });
    } else {
      setCombo(0);
      setStats((prev) => {
        const prevCount = prev.mistakesByCategory[challenge.category] ?? 0;
        const updated: StoredNumbersStats = {
          ...prev,
          mistakesByCategory: {
            ...prev.mistakesByCategory,
            [challenge.category]: prevCount + 1,
          },
        };
        saveNumbersStats(updated);
        return updated;
      });
    }
  };

  const weakestCategories = useMemo(() => {
    return (
      Object.entries(stats.mistakesByCategory) as Array<
        [NumbersCategoryId, number]
      >
    )
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [stats.mistakesByCategory]);

  const accuracyPct =
    attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Hero */}
      <section className="rounded-3xl border border-sky-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-extrabold text-sky-800 dark:bg-sky-500/20 dark:text-sky-200">
                <Hash className="h-3.5 w-3.5" />
                Numbers &amp; Dates Lab · 6 Chế Độ Nghe Phản Xạ
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Chấm khớp từng ký tự · Phím R nghe lại
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Trạm Luyện Nghe Con Số, Ngày Tháng &amp; Tốc Độ của {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Trị dứt điểm nỗi sợ nghe số trong IELTS Listening Part 1 &amp; TOEIC: <code className="font-mono">-teen/-ty</code>, số hàng triệu/tiền tệ, phân số, năm, số điện thoại <code className="font-mono">double/oh</code> và ngày tháng UK vs US.
            </p>
          </div>

          {/* Personal High Score + Accent */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
              <Trophy className="h-4 w-4" />
              Kỷ lục: {stats.highScore.toLocaleString('vi-VN')} điểm
            </div>

            <Link
              href="/ipa-lab"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200"
            >
              Phòng IPA
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Mode Selector Bar */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectMode('mixed')}
            className={`rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
              mode === 'mixed'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            🎲 Hỗn hợp (Cả 6 nhóm)
          </button>

          {(Object.keys(NUMBERS_CATEGORY_META) as NumbersCategoryId[]).map(
            (catId) => {
              const meta = NUMBERS_CATEGORY_META[catId];
              const active = mode === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => handleSelectMode(catId)}
                  className={`rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'border-sky-400 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {meta.emoji} {meta.shortLabel}
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Main Split: Listening Drill Stage (8 cols) + Stats & Weaknesses (4 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900/80">
          {/* Controls Strip: Accent UK/US + Speed 0.8x..1.3x */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => handleSwitchAccent('en-GB')}
                className={`rounded-lg px-3 py-1 transition ${
                  accent === 'en-GB'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-500/25 dark:text-indigo-200'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                🇬🇧 UK (DD/MM)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchAccent('en-US')}
                className={`rounded-lg px-3 py-1 transition ${
                  accent === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-500/25 dark:text-indigo-200'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                🇺🇸 US (MM/DD)
              </button>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-1.5">
              <Gauge className="h-4 w-4 text-slate-400" />
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] font-extrabold dark:border-white/10 dark:bg-slate-800/80">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setSpeed(opt);
                      playChallengeAudio(challenge, accent, opt);
                    }}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      speed === opt
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-500/25 dark:text-emerald-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.toFixed(opt % 1 === 0 ? 1 : 2).replace(/0$/, '')}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio Play Box */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50/75 via-white to-indigo-50/60 p-6 text-center dark:border-white/10 dark:from-slate-800/85 dark:via-slate-900/75 dark:to-sky-950/35">
            <span className="rounded-full border border-sky-200 bg-sky-100/80 px-3 py-1 text-[11px] font-extrabold text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200">
              {NUMBERS_CATEGORY_META[challenge.category].emoji}{' '}
              {challenge.categoryLabelVi}
            </span>

            <button
              type="button"
              onClick={() => playChallengeAudio()}
              className="mt-4 inline-flex items-center gap-2.5 rounded-2xl border-b-4 border-sky-700 bg-sky-600 px-7 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-700 active:translate-y-0.5"
            >
              <Volume2 className="h-5 w-5" />
              Phát âm thanh ({accent} · {speed}x)
            </button>

            <p className="mt-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Nhấn phím <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15 dark:bg-slate-800">R</kbd> (hoặc <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15 dark:bg-slate-800">Alt+R</kbd> khi đang gõ) để nghe lại tức thì
            </p>
          </div>

          {/* Expected Format Notice & Typing Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 text-xs font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
              📝 Yêu cầu định dạng: {challenge.formatHintVi}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                ref={inputRef}
                type="text"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                disabled={grade !== null}
                placeholder={challenge.placeholder}
                autoComplete="off"
                className="flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50/80 px-4 py-3 font-mono text-lg font-extrabold text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:text-slate-400 focus:border-sky-400 focus:outline-none disabled:opacity-75 dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
              />

              {grade === null ? (
                <button
                  type="submit"
                  disabled={!answerInput.trim()}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5 disabled:opacity-50"
                >
                  Kiểm tra (Enter)
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-700 active:translate-y-0.5"
                >
                  Câu tiếp theo
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          {/* Character-by-character Result & Transcript */}
          {grade !== null && (
            <div
              className={`space-y-3 rounded-2xl border p-4 ${
                grade.isCorrect
                  ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-400/45 dark:bg-emerald-500/15'
                  : 'border-rose-300 bg-rose-50/80 dark:border-rose-400/45 dark:bg-rose-500/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                    grade.isCorrect
                      ? 'text-emerald-800 dark:text-emerald-200'
                      : 'text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {grade.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Chính xác tuyệt đối! Đáp án: {challenge.expectedAnswer}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      Chưa khớp! Đáp án chuẩn: {challenge.expectedAnswer}
                    </>
                  )}
                </p>

                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
                  Văn bản máy đọc: &ldquo;{challenge.spokenText}&rdquo;
                </span>
              </div>

              {/* Character-by-character diff chips */}
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  So sánh từng ký tự bạn gõ:
                </p>
                <div className="flex flex-wrap gap-1">
                  {grade.charDiff.map((tok, i) => {
                    const chipClass =
                      tok.status === 'match'
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/25 dark:text-emerald-100'
                        : tok.status === 'missing'
                          ? 'border-amber-300 border-dashed bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                          : 'border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/25 dark:text-rose-100';
                    return (
                      <span
                        key={i}
                        className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg border px-1.5 font-mono text-sm font-black ${chipClass}`}
                        title={
                          tok.status === 'match'
                            ? 'Khớp'
                            : tok.status === 'missing'
                              ? 'Thiếu ký tự này'
                              : 'Sai hoặc dư ký tự'
                        }
                      >
                        {tok.char === ' ' ? '␣' : tok.char}
                      </span>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                💡 <strong>Mẹo nghe:</strong> {challenge.tipVi}
              </p>
            </div>
          )}
        </section>

        {/* Right Column: Live Session Score & Weakest Category Tracker */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              ⚡ Phiên luyện hiện tại
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Điểm phiên
                </p>
                <p className="mt-0.5 font-mono text-xl font-black text-indigo-700 dark:text-indigo-300">
                  {sessionScore}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Chuỗi Combo
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xl font-black text-amber-600 dark:text-amber-300">
                  <Flame className="h-4 w-4" />
                  {combo}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Chính xác
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-emerald-700 dark:text-emerald-300">
                  {accuracyPct}% ({correctCount}/{attempts})
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Combo kỷ lục
                </p>
                <p className="mt-0.5 font-mono text-lg font-black text-slate-900 dark:text-white">
                  {stats.bestCombo}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                📊 Nhóm số hay nghe sai nhất
              </h2>
              {weakestCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const reset: StoredNumbersStats = {
                      ...stats,
                      mistakesByCategory: {},
                    };
                    setStats(reset);
                    saveNumbersStats(reset);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-500"
                >
                  <RotateCcw className="h-3 w-3" />
                  Xóa
                </button>
              )}
            </div>

            {weakestCategories.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-400">
                Chưa có lỗi sai nào! Hãy tăng tốc độ lên <code className="font-mono font-bold">1.15x</code> hoặc <code className="font-mono font-bold">1.3x</code> để thử thách phản xạ tai nhé.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {weakestCategories.map(([catId, count]) => {
                  const meta = NUMBERS_CATEGORY_META[catId];
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => handleSelectMode(catId)}
                      className="flex w-full items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-left transition hover:border-amber-400 dark:border-amber-400/35 dark:bg-amber-500/15"
                    >
                      <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                        {meta.emoji} {meta.shortLabel}
                      </span>
                      <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-black text-amber-900 dark:bg-amber-500/30 dark:text-amber-100">
                        Sai {count} · Luyện ngay
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

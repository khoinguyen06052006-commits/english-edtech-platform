'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { IdiomPunArtwork } from '@/components/games/IdiomPunArtwork';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import { IDIOM_PUNS, IdiomPunItem } from '@/shared/constants/idiom-puns';

type IdiomTab = 'play' | 'stickers';

const STICKER_STORAGE_PREFIX = 'linguacore_idiom_stickers_v1_';
const IDIOM_BEST_PREFIX = 'linguacore_idiom_puns_best_v1_';

interface IdiomRound {
  item: IdiomPunItem;
  options: string[];
}

function buildRound(item: IdiomPunItem): IdiomRound {
  const opts = [item.idiom, ...item.distractors];
  for (let i = opts.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = opts[i]!;
    opts[i] = opts[j]!;
    opts[j] = tmp;
  }
  return { item, options: opts };
}

function buildTenIdiomRounds(unlockedIds: string[]): IdiomRound[] {
  // Prioritize locked idioms first so players naturally unlock their Sticker Book!
  const locked = IDIOM_PUNS.filter((p) => !unlockedIds.includes(p.id));
  const unlocked = IDIOM_PUNS.filter((p) => unlockedIds.includes(p.id));
  const shuffle = <T,>(arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = t;
    }
    return copy;
  };
  const prioritized = [...shuffle(locked), ...shuffle(unlocked)].slice(0, 10);
  return prioritized.map(buildRound);
}

function maskIdiomLetters(idiom: string): string {
  return idiom
    .split(' ')
    .map((word) =>
      word.length <= 2 ? word : `${word[0]}${'_'.repeat(word.length - 1)}`
    )
    .join('  ');
}

export function IdiomPunsClient({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.9,
  });

  const [tab, setTab] = useState<IdiomTab>('play');
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [highScore, setHighScore] = useState<number>(0);

  // Game round state
  const [rounds, setRounds] = useState<IdiomRound[]>(() =>
    IDIOM_PUNS.slice(0, 10).map((item) => ({
      item,
      options: [item.idiom, ...item.distractors],
    }))
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [justUnlockedId, setJustUnlockedId] = useState<string | null>(null);
  const [sessionDone, setSessionDone] = useState(false);

  // Sticker inspector modal
  const [inspectedSticker, setInspectedSticker] = useState<IdiomPunItem | null>(
    null
  );

  useEffect(() => {
    let loadedUnlocked: string[] = [];
    try {
      const rawStickers = window.localStorage.getItem(
        `${STICKER_STORAGE_PREFIX}${userId}`
      );
      if (rawStickers) {
        const parsed = JSON.parse(rawStickers) as unknown;
        if (Array.isArray(parsed)) {
          loadedUnlocked = parsed.filter((x): x is string => typeof x === 'string');
          setUnlockedIds(loadedUnlocked);
        }
      }
      const rawBest = window.localStorage.getItem(`${IDIOM_BEST_PREFIX}${userId}`);
      if (rawBest) {
        const val = Number.parseInt(rawBest, 10);
        if (Number.isFinite(val) && val > 0) setHighScore(val);
      }
    } catch {
      // Ignore storage errors
    }

    setRounds(buildTenIdiomRounds(loadedUnlocked));
    return () => {
      stop();
    };
  }, [stop, userId]);

  const unlockSticker = useCallback(
    (id: string) => {
      setUnlockedIds((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        setJustUnlockedId(id);
        try {
          window.localStorage.setItem(
            `${STICKER_STORAGE_PREFIX}${userId}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore
        }
        return next;
      });
    },
    [userId]
  );

  const startNewRoundSet = () => {
    stop();
    setRounds(buildTenIdiomRounds(unlockedIds));
    setRoundIdx(0);
    setPickedOption(null);
    setHintRevealed(false);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setJustUnlockedId(null);
    setSessionDone(false);
    setTab('play');
  };

  const currentRound = rounds[roundIdx] ?? null;

  const handlePickOption = (choice: string) => {
    if (!currentRound || pickedOption !== null) return;
    setPickedOption(choice);
    setJustUnlockedId(null);

    const isCorrect = choice === currentRound.item.idiom;
    let nextScore = score;
    let nextCorrect = correctCount;

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      const basePts = hintRevealed ? 80 : 100;
      nextScore = score + basePts + Math.min(60, (nextCombo - 1) * 15);
      nextCorrect = correctCount + 1;
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      unlockSticker(currentRound.item.id);
    } else {
      setCombo(0);
    }

    if (roundIdx + 1 >= rounds.length) {
      if (nextScore > highScore) {
        setHighScore(nextScore);
        try {
          window.localStorage.setItem(
            `${IDIOM_BEST_PREFIX}${userId}`,
            String(nextScore)
          );
        } catch {
          // Ignore
        }
      }
      const accuracy = Math.round(
        (nextCorrect / Math.max(1, rounds.length)) * 100
      );
      void recordTargetRangeSessionAction({
        correctCount: nextCorrect,
        totalCount: rounds.length,
        accuracyPercent: accuracy,
        totalScore: nextScore,
      });
    }
  };

  const handleNext = () => {
    stop();
    if (roundIdx + 1 >= rounds.length) {
      setSessionDone(true);
    } else {
      setRoundIdx((i) => i + 1);
      setPickedOption(null);
      setHintRevealed(false);
      setJustUnlockedId(null);
    }
  };

  const summaryMeme = useMemo(
    () =>
      getMemeForQuizScore(
        Math.round((correctCount / Math.max(1, rounds.length || 10)) * 100)
      ),
    [correctCount, rounds.length]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                🎨 Idiom Puns &amp; Sticker Book · {IDIOM_PUNS.length} Thành Ngữ Hài Hước
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Award className="h-3 w-3" />
                Sticker: {unlockedIds.length} / {IDIOM_PUNS.length}
              </span>
              {highScore > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  <Trophy className="h-3 w-3" />
                  Kỷ lục: {highScore}đ
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎨 Đuổi Hình Bắt Thành Ngữ cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Nhìn tranh vẽ <strong>nghĩa đen hài hước</strong> đoán thành ngữ tiếng Anh thật — mỗi câu trả lời đúng sẽ mở khóa một <strong>Sticker phát sáng</strong> vào bộ sưu tập 35 thành ngữ kinh điển!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setTab('play')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  tab === 'play'
                    ? 'bg-white text-amber-700 shadow-xs dark:border dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🎯 Chơi đoán tranh
              </button>
              <button
                type="button"
                onClick={() => setTab('stickers')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  tab === 'stickers'
                    ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                📒 Sổ Sticker ({unlockedIds.length}/{IDIOM_PUNS.length})
              </button>
            </div>
            <Link
              href="/games"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
            >
              ← Games
            </Link>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: IDIOM PUN GUESSING GAME                                        */}
      {/* ===================================================================== */}
      {tab === 'play' && !sessionDone && currentRound && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-md backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                Tranh {roundIdx + 1} / {rounds.length} · {currentRound.item.cefrLevel}
              </span>
              {combo >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                  <Flame className="h-3.5 w-3.5" />
                  Combo x{combo}
                </span>
              )}
            </div>
            <span className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-300">
              Điểm: {score}
            </span>
          </div>

          {/* Literal Pun SVG Stage + Hint */}
          <div className="grid gap-5 md:grid-cols-12">
            <div className="md:col-span-6">
              <IdiomPunArtwork sceneKey={currentRound.item.sceneKey} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={hintRevealed || pickedOption !== null}
                  onClick={() => setHintRevealed(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {hintRevealed ? 'Đã mở gợi ý' : 'Gợi ý chữ cái & nghĩa đen'}
                </button>
              </div>
              {hintRevealed && (
                <div className="mt-2 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-3 text-xs dark:border-amber-400/40 dark:bg-amber-500/15">
                  <p className="font-mono font-black tracking-wider text-amber-900 dark:text-amber-200">
                    {maskIdiomLetters(currentRound.item.idiom)}
                  </p>
                  <p className="mt-1 text-amber-800 dark:text-amber-100">
                    💡 {currentRound.item.literalHintVi}
                  </p>
                </div>
              )}
            </div>

            {/* 4 Idiom Choices */}
            <div className="flex flex-col justify-center space-y-2.5 md:col-span-6">
              <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                Tranh này minh họa thành ngữ tiếng Anh nào?
              </p>
              {currentRound.options.map((opt) => {
                const isCorrect = opt === currentRound.item.idiom;
                const isPicked = pickedOption === opt;
                let cls =
                  'border-slate-200 bg-white text-slate-800 hover:border-amber-400 hover:bg-amber-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-amber-400/50';
                if (pickedOption !== null) {
                  if (isCorrect) {
                    cls =
                      'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                  } else if (isPicked) {
                    cls =
                      'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                  } else {
                    cls =
                      'border-slate-200/60 bg-slate-50/50 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={pickedOption !== null}
                    onClick={() => handlePickOption(opt)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-4 text-left text-sm font-extrabold transition ${cls}`}
                  >
                    <span>{opt}</span>
                    {pickedOption !== null && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    )}
                    {pickedOption !== null && isPicked && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Post-Answer Meaning + Origin Fun Fact + Sticker Unlock Banner */}
          {pickedOption !== null && (
            <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 text-xs dark:border-white/10 dark:bg-slate-800/80">
              {justUnlockedId === currentRound.item.id && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-white shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  🎉 Đã mở khóa Sticker mới vào Sổ ({unlockedIds.length}/{IDIOM_PUNS.length})!
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  {currentRound.item.idiom} —{' '}
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {currentRound.item.meaningVi}
                  </span>
                </p>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speak(currentRound.item.exampleEn, { lang: accent, rate: 0.9 })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe ví dụ
                  </button>
                )}
              </div>

              <p className="italic text-slate-700 dark:text-slate-200">
                &ldquo;{currentRound.item.exampleEn}&rdquo; — {currentRound.item.exampleVi}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                📜 <strong>Nguồn gốc thú vị:</strong> {currentRound.item.originFunFactVi}
              </p>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                {roundIdx + 1 >= rounds.length ? 'Xem tổng kết' : 'Tranh tiếp theo'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Session Summary */}
      {tab === 'play' && sessionDone && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Trophy className="h-3.5 w-3.5" />
              Hoàn thành vòng Đuổi Hình Bắt Thành Ngữ!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Đúng {correctCount}/{rounds.length} tranh · {score} điểm
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Combo tối đa: <strong>x{bestCombo}</strong> · Sổ Sticker:{' '}
              <strong>{unlockedIds.length}/{IDIOM_PUNS.length}</strong> · Đã cộng Streak học hôm nay!
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={startNewRoundSet}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi tiếp 10 tranh mới
              </button>
              <button
                type="button"
                onClick={() => setTab('stickers')}
                className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200"
              >
                📒 Mở Sổ Sticker ({unlockedIds.length}/{IDIOM_PUNS.length})
              </button>
            </div>
          </section>
          <div className="lg:col-span-5">
            <MemeCard meme={summaryMeme} heading="Mèo Sưu Tầm Sticker" compact />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: COLLECTIBLE 35-IDIOM STICKER BOOK                              */}
      {/* ===================================================================== */}
      {tab === 'stickers' && (
        <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                📒 Sổ Sticker Thành Ngữ ({unlockedIds.length} / {IDIOM_PUNS.length} đã mở khóa)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đoán đúng thành ngữ ở tab Chơi đoán tranh để thắp sáng Sticker; bấm vào Sticker đã mở để xem tranh lớn &amp; câu chuyện nguồn gốc.
              </p>
            </div>
            <div className="h-2.5 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                style={{
                  width: `${Math.round((unlockedIds.length / IDIOM_PUNS.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {IDIOM_PUNS.map((item) => {
              const unlocked = unlockedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && setInspectedSticker(item)}
                  className={`flex flex-col gap-2 rounded-2xl border p-2.5 text-left transition ${
                    unlocked
                      ? 'border-emerald-300/80 bg-emerald-50/40 shadow-sm hover:-translate-y-0.5 hover:shadow-md dark:border-emerald-400/50 dark:bg-slate-800/80'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-50/60 opacity-70 dark:border-white/10 dark:bg-slate-900/60'
                  }`}
                >
                  <IdiomPunArtwork sceneKey={item.sceneKey} locked={!unlocked} compact />
                  <div>
                    <p className="line-clamp-1 text-xs font-extrabold text-slate-900 dark:text-white">
                      {unlocked ? item.idiom : '??? (Chưa mở khóa)'}
                    </p>
                    <p className="line-clamp-1 text-[10px] text-slate-500 dark:text-slate-400">
                      {unlocked ? item.meaningVi : `Cấp độ ${item.cefrLevel}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Unlocked Sticker Detail Modal */}
      {inspectedSticker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setInspectedSticker(null)}
        >
          <div
            className="w-full max-w-lg space-y-4 rounded-3xl border border-white/15 bg-slate-900/95 p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-200">
                  ✨ Sticker Đã Mở Khóa · {inspectedSticker.cefrLevel}
                </span>
                <h3 className="mt-1 text-xl font-black text-white">
                  {inspectedSticker.idiom}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedSticker(null)}
                aria-label="Đóng sticker"
                className="rounded-xl border border-white/10 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <IdiomPunArtwork sceneKey={inspectedSticker.sceneKey} />

            <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-800/80 p-4 text-xs">
              <p className="text-sm font-extrabold text-emerald-300">
                🇻🇳 {inspectedSticker.meaningVi}
              </p>
              <p className="text-slate-300">
                📜 <strong>Nguồn gốc:</strong> {inspectedSticker.originFunFactVi}
              </p>
              <p className="italic text-sky-200">
                &ldquo;{inspectedSticker.exampleEn}&rdquo; — {inspectedSticker.exampleVi}
              </p>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() =>
                    speak(inspectedSticker.exampleEn, { lang: accent, rate: 0.9 })
                  }
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe câu ví dụ
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

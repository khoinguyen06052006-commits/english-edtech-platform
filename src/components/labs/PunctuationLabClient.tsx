'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PunctuationArtwork } from '@/components/labs/PunctuationArtwork';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  PUNCTUATION_CATEGORY_META,
  PUNCTUATION_TRAPS,
  PunctuationCategory,
  PunctuationTrap,
} from '@/shared/constants/punctuation-traps';

type PunctuationMode = 'lab' | 'challenge';

const PUNCT_BEST_PREFIX = 'linguacore_punctuation_best_v1_';

function shuffleTenTraps(): PunctuationTrap[] {
  const copy = [...PUNCTUATION_TRAPS];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, 10);
}

export function PunctuationLabClient({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.88,
  });

  const [mode, setMode] = useState<PunctuationMode>('lab');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PunctuationCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(PUNCTUATION_TRAPS[0]!.id);
  const [isToggledOn, setIsToggledOn] = useState<boolean>(false);

  // 10-Question Interactive Placement Challenge State
  const [challengeItems, setChallengeItems] = useState<PunctuationTrap[]>([]);
  const [chIdx, setChIdx] = useState(0);
  const [chToggle, setChToggle] = useState(false);
  const [chChecked, setChChecked] = useState(false);
  const [chCorrect, setChCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [chDone, setChDone] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${PUNCT_BEST_PREFIX}${userId}`);
      if (raw) {
        const val = Number.parseInt(raw, 10);
        if (Number.isFinite(val) && val > 0) setHighScore(val);
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      stop();
    };
  }, [stop, userId]);

  const filteredTraps = useMemo(() => {
    if (categoryFilter === 'all') return PUNCTUATION_TRAPS;
    return PUNCTUATION_TRAPS.filter((t) => t.category === categoryFilter);
  }, [categoryFilter]);

  const activeTrap = useMemo(() => {
    return (
      filteredTraps.find((t) => t.id === selectedId) ??
      filteredTraps[0] ??
      PUNCTUATION_TRAPS[0]!
    );
  }, [filteredTraps, selectedId]);

  const activeIndex = useMemo(
    () => filteredTraps.findIndex((t) => t.id === activeTrap.id),
    [filteredTraps, activeTrap.id]
  );

  const activeVersion = isToggledOn ? activeTrap.versionOn : activeTrap.versionOff;

  const speakWithPauseRhythm = useCallback(
    (script: string) => {
      if (!speechSupported) return;
      // Add subtle pause simulation on commas/semicolons/em-dashes
      const rhythmic = script.replace(/;/g, '... ').replace(/—/g, '... ');
      speak(rhythmic, { lang: accent, rate: 0.86 });
    },
    [accent, speak, speechSupported]
  );

  const handleStepTrap = (delta: number) => {
    if (filteredTraps.length === 0) return;
    const next =
      filteredTraps[
        (activeIndex + delta + filteredTraps.length) % filteredTraps.length
      ]!;
    setSelectedId(next.id);
    setIsToggledOn(false);
    stop();
  };

  // Start 10-question punctuation challenge
  const startChallenge = () => {
    stop();
    const list = shuffleTenTraps();
    setChallengeItems(list);
    setChIdx(0);
    // Start in the opposite (wrong) state so the learner actively checks or fixes it!
    setChToggle(list[0]!.correctToggleState === 'off');
    setChChecked(false);
    setChCorrect(false);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setBestCombo(0);
    setChDone(false);
    setMode('challenge');
  };

  const currentChTrap = challengeItems[chIdx] ?? null;

  const handleCheckChallenge = () => {
    if (!currentChTrap || chChecked) return;
    const userState: 'on' | 'off' = chToggle ? 'on' : 'off';
    const isOk = userState === currentChTrap.correctToggleState;
    setChChecked(true);
    setChCorrect(isOk);

    let nextScore = score;
    let nextCorrect = correctCount;

    if (isOk) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      nextScore = score + 100 + Math.min(50, (nextCombo - 1) * 15);
      nextCorrect = correctCount + 1;
      setScore(nextScore);
      setCorrectCount(nextCorrect);
    } else {
      setCombo(0);
    }

    if (chIdx + 1 >= challengeItems.length) {
      if (nextScore > highScore) {
        setHighScore(nextScore);
        try {
          window.localStorage.setItem(
            `${PUNCT_BEST_PREFIX}${userId}`,
            String(nextScore)
          );
        } catch {
          // Ignore
        }
      }
      const accuracy = Math.round(
        (nextCorrect / Math.max(1, challengeItems.length)) * 100
      );
      void recordTargetRangeSessionAction({
        correctCount: nextCorrect,
        totalCount: challengeItems.length,
        accuracyPercent: accuracy,
        totalScore: nextScore,
      });
    }
  };

  const handleNextChallenge = () => {
    stop();
    if (chIdx + 1 >= challengeItems.length) {
      setChDone(true);
      return;
    }
    const nextIdx = chIdx + 1;
    const nextTrap = challengeItems[nextIdx]!;
    setChIdx(nextIdx);
    // Randomize starting state (50% needs toggle, 50% already right -> keeps learner sharp!)
    setChToggle(Math.random() < 0.5 ? nextTrap.correctToggleState === 'off' : nextTrap.correctToggleState === 'on');
    setChChecked(false);
    setChCorrect(false);
  };

  /**
   * Renders interactive clickable words & punctuation toggle slots between words!
   */
  const renderInteractiveSentence = (
    trap: PunctuationTrap,
    toggled: boolean,
    onToggle: () => void,
    disabled = false
  ) => {
    // Special crisp interactive pill for `its` vs `it's` and nested quotes
    if (trap.id === 'pt-its-cat') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-2 text-2xl font-black sm:text-3xl">
          <span>The cat chased</span>
          <button
            type="button"
            disabled={disabled}
            onClick={onToggle}
            className={`rounded-2xl border-2 px-3 py-1 font-mono transition active:scale-95 ${
              toggled
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                : 'border-rose-400 bg-rose-500/20 text-rose-700 dark:text-rose-200'
            }`}
            title="Bấm để đổi giữa it's và its"
          >
            {toggled ? 'its' : "it's"}
          </button>
          <span>own tail.</span>
        </div>
      );
    }

    if (trap.id === 'pt-nested-quotes') {
      return (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={onToggle}
            className="rounded-2xl border-2 border-indigo-400/70 bg-indigo-500/15 px-4 py-2 text-xl font-black text-slate-900 transition hover:scale-[1.01] active:scale-95 sm:text-2xl dark:text-white"
          >
            {toggled ? trap.versionOn.sentence : trap.versionOff.sentence}
          </button>
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
            👆 Bấm trực tiếp vào câu để đổi chuẩn ngoặc Anh–Mỹ (AmE) ⇄ Anh–Anh (BrE)
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
        {trap.slots.map((slot, idx) => {
          const activeWrap = toggled ? slot.wrapOn : slot.wrapOff;
          const activeMark = toggled ? slot.markOn : slot.markOff;

          if (slot.interactive && (slot.wrapOn || slot.wrapOff)) {
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={onToggle}
                title="Bấm để bật/tắt dấu nháy quanh từ này"
                className={`inline-flex items-center rounded-2xl border-2 px-2.5 py-0.5 transition active:scale-95 ${
                  toggled
                    ? 'border-amber-400 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                    : 'border-dashed border-slate-300 bg-slate-100/70 text-slate-900 hover:border-amber-400 dark:border-white/25 dark:bg-slate-800/75 dark:text-white'
                }`}
              >
                {activeWrap ? `${activeWrap[0]}${slot.text}${activeWrap[1]}` : slot.text}
              </button>
            );
          }

          if (slot.interactive) {
            const displaySymbol = activeMark || '+';
            const isSet = Boolean(activeMark);
            return (
              <span key={idx} className="inline-flex items-center">
                <span>{slot.text}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onToggle}
                  title="Bấm trực tiếp để đặt / bỏ dấu câu ở vị trí này"
                  className={`mx-1 inline-flex min-w-[34px] items-center justify-center rounded-xl border-2 px-2 py-0.5 font-mono text-xl font-black transition active:scale-95 ${
                    isSet
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-700 shadow-xs dark:text-emerald-200'
                      : 'border-dashed border-amber-400/70 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-300'
                  }`}
                >
                  {displaySymbol}
                </button>
              </span>
            );
          }

          return (
            <span key={idx}>
              {slot.text}
              {activeMark ?? ''}
            </span>
          );
        })}
      </div>
    );
  };

  const challengeMeme = useMemo(
    () =>
      getMemeForQuizScore(
        Math.round((correctCount / Math.max(1, challengeItems.length || 10)) * 100)
      ),
    [correctCount, challengeItems.length]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-amber-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                ✍️ Punctuation Rescue Lab · {PUNCTUATION_TRAPS.length} Bẫy Dấu Câu Kinh Điển
              </span>
              {highScore > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Trophy className="h-3 w-3" />
                  Kỷ lục: {highScore}đ
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              ✍️ Phòng Thử Nghiệm &ldquo;Dấu Câu Đổi Mạng&rdquo; của {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Bấm trực tiếp vào các vị trí dấu câu (<code className="font-mono font-bold">, ; &apos; &apos; ? ! —</code>) giữa các từ để xem nghĩa câu và <strong>tranh minh họa SVG</strong> biến đổi hài hước tức thì!
            </p>
          </div>

          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setMode('lab')}
              className={`rounded-xl px-3.5 py-1.5 transition ${
                mode === 'lab'
                  ? 'bg-white text-amber-700 shadow-xs dark:border dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🧪 Thử nghiệm tự do
            </button>
            <button
              type="button"
              onClick={startChallenge}
              className={`rounded-xl px-3.5 py-1.5 transition ${
                mode === 'challenge'
                  ? 'bg-white text-emerald-700 shadow-xs dark:border dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🎯 Thử thách 10 câu
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODE 1: INTERACTIVE PUNCTUATION LAB + LIVE SVG ARTWORK                */}
      {/* ===================================================================== */}
      {mode === 'lab' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setIsToggledOn(false);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                categoryFilter === 'all'
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              Tất cả ({PUNCTUATION_TRAPS.length})
            </button>
            {(Object.keys(PUNCTUATION_CATEGORY_META) as PunctuationCategory[]).map((cat) => {
              const meta = PUNCTUATION_CATEGORY_META[cat];
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setIsToggledOn(false);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? meta.badgeClass
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {meta.emoji} {meta.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Interactive Stage */}
            <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 lg:col-span-8 dark:border-white/10 dark:bg-slate-900/55">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${PUNCTUATION_CATEGORY_META[activeTrap.category].badgeClass}`}
                  >
                    {PUNCTUATION_CATEGORY_META[activeTrap.category].emoji}{' '}
                    {PUNCTUATION_CATEGORY_META[activeTrap.category].shortLabel}
                  </span>
                  <span className="font-mono text-xs font-black text-indigo-600 dark:text-indigo-300">
                    Dấu: {activeTrap.markSymbol}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepTrap(-1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Trước
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepTrap(1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                  >
                    Tiếp
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {activeTrap.titleVi}
              </h2>

              {/* Interactive Sentence Canvas */}
              <div className="space-y-3 rounded-3xl border border-indigo-200/80 bg-slate-50/85 p-5 text-center dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  👆 Bấm trực tiếp vào ô dấu câu sáng màu giữa các từ để đổi nghĩa!
                </p>
                {renderInteractiveSentence(activeTrap, isToggledOn, () =>
                  setIsToggledOn((v) => !v)
                )}

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsToggledOn(false)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      !isToggledOn
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/25 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300'
                    }`}
                  >
                    {activeTrap.versionOff.labelVi}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsToggledOn(true)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      isToggledOn
                        ? 'border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/25 dark:text-emerald-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300'
                    }`}
                  >
                    {activeTrap.versionOn.labelVi}
                  </button>
                </div>
              </div>

              {/* Side-by-side Live SVG Illustration + Meaning & Audio */}
              <div className="grid gap-4 sm:grid-cols-2">
                <PunctuationArtwork
                  scene={activeTrap.artScene}
                  isToggledOn={isToggledOn}
                  isSafeOrCorrect={activeVersion.isSafeOrCorrect}
                />

                <div className="flex flex-col justify-between space-y-3 rounded-3xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-800/75">
                  <div className="space-y-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        activeVersion.isSafeOrCorrect
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                      }`}
                    >
                      {activeVersion.moodBadge}
                    </span>
                    <p className="font-mono text-sm font-black text-slate-900 dark:text-white">
                      {activeVersion.sentence}
                    </p>
                    <p className="text-xs font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                      → {activeVersion.meaningVi}
                    </p>
                  </div>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speakWithPauseRhythm(activeVersion.spokenScript)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe thử nhịp nghỉ dấu câu
                    </button>
                  )}
                </div>
              </div>

              {/* Concise Vietnamese Grammar Explanation */}
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/55 p-4 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                <p className="font-extrabold text-indigo-800 dark:text-indigo-200">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                  Quy tắc dấu câu cần nhớ:
                </p>
                <p className="mt-1">{activeTrap.explanationVi}</p>
              </div>
            </section>

            {/* Right Sidebar: 22 Traps List */}
            <aside className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Danh sách bẫy ({filteredTraps.length})
                </h2>
                <span className="text-[10px] font-bold text-slate-400">
                  Chọn để thử
                </span>
              </div>
              <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
                {filteredTraps.map((t) => {
                  const isSel = t.id === activeTrap.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        stop();
                        setSelectedId(t.id);
                        setIsToggledOn(false);
                      }}
                      className={`w-full rounded-2xl border p-3 text-left transition ${
                        isSel
                          ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-white'
                          : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                          {PUNCTUATION_CATEGORY_META[t.category].emoji} {t.markSymbol}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-extrabold">
                        {t.titleVi}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: 10-QUESTION PLACE-THE-PUNCTUATION CHALLENGE                   */}
      {/* ===================================================================== */}
      {mode === 'challenge' && !chDone && currentChTrap && (
        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                Câu {chIdx + 1} / {challengeItems.length}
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

          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 text-sm font-extrabold text-indigo-900 dark:border-white/10 dark:bg-slate-800/80 dark:text-indigo-200">
            🎯 Nhiệm vụ: {currentChTrap.challengeGoalVi}
          </div>

          <div className="rounded-3xl border border-slate-200/90 bg-slate-50/85 p-6 text-center dark:border-white/10 dark:bg-slate-800/75">
            {renderInteractiveSentence(
              currentChTrap,
              chToggle,
              () => setChToggle((v) => !v),
              chChecked
            )}
          </div>

          {!chChecked ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleCheckChallenge}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600"
              >
                <CheckCircle2 className="h-4 w-4" />
                Kiểm tra dấu câu này!
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <PunctuationArtwork
                scene={currentChTrap.artScene}
                isToggledOn={chToggle}
                isSafeOrCorrect={chCorrect}
              />
              <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-xs dark:border-white/10 dark:bg-slate-800/75">
                <div className="space-y-1.5">
                  <p
                    className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                      chCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {chCorrect ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    {chCorrect ? 'Chuẩn không cần chỉnh!' : 'Chưa khớp mục tiêu rồi!'}
                  </p>
                  <p className="font-mono font-bold text-slate-900 dark:text-white">
                    Đáp án chuẩn:{' '}
                    {currentChTrap.correctToggleState === 'on'
                      ? currentChTrap.versionOn.sentence
                      : currentChTrap.versionOff.sentence}
                  </p>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                    {currentChTrap.explanationVi}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextChallenge}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border-b-2 border-indigo-700 bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                >
                  {chIdx + 1 >= challengeItems.length ? 'Xem tổng kết' : 'Câu tiếp theo'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Challenge Summary */}
      {mode === 'challenge' && chDone && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <Trophy className="h-3.5 w-3.5" />
              Hoàn thành Thử thách Dấu Câu 10 câu!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Đúng {correctCount}/{challengeItems.length} câu · {score} điểm
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Combo tối đa: <strong>x{bestCombo}</strong> · Kỷ lục cá nhân:{' '}
              <strong>{highScore}đ</strong> · Đã cộng Streak học hôm nay!
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={startChallenge}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại 10 câu mới
              </button>
              <button
                type="button"
                onClick={() => setMode('lab')}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Quay lại Phòng thử nghiệm
              </button>
              <Link
                href="/register-dj"
                className="inline-flex items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-extrabold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
              >
                Sang Bàn trộn Register DJ →
              </Link>
            </div>
          </section>
          <div className="lg:col-span-5">
            <MemeCard meme={challengeMeme} heading="Mèo Biên Tập Dấu Câu" compact />
          </div>
        </div>
      )}
    </div>
  );
}

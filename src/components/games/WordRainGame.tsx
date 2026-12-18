'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Flame,
  Heart,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { Card as FlashcardEntity } from '@/core/entities/flashcard.entity';
import {
  DEFAULT_AUDIO_PREFERENCES,
  targetRangeAudio,
} from '@/infrastructure/audio/target-range-audio';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import {
  fetchTargetRangeCardsAction,
  recordTargetRangeSessionAction,
} from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { loadSavedMistakeCards } from '@/shared/data/demo-learning-data';

export interface WordRainDeckOption {
  id: string;
  title: string;
  cefrLevel: string;
  cardsCount: number;
}

interface WordRainItem {
  id: string;
  english: string;
  vietnamese: string;
  ipa?: string | null;
}

interface ActiveOrb {
  uid: string;
  item: WordRainItem;
  xPct: number; // 12..88
  yPct: number; // 0..100
  speedPctPerSec: number;
  hue: 'cyan' | 'amber' | 'fuchsia' | 'emerald';
}

interface LaserEffect {
  id: string;
  targetXPct: number;
  targetYPct: number;
  word: string;
}

type RainStage = 'lobby' | 'playing' | 'gameover';
type RainSource = 'level' | 'deck' | 'mistakes';
type RainMode = 'vi_to_en' | 'en_typing';

const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const ORB_HUES: ActiveOrb['hue'][] = ['cyan', 'amber', 'fuchsia', 'emerald'];

function normalizeTyped(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getHighScoreKey(userId: string): string {
  return `linguacore_word_rain_best_${userId}`;
}

export function WordRainGame({
  userId,
  decks,
  initialCards,
}: {
  userId: string;
  decks: WordRainDeckOption[];
  initialCards: FlashcardEntity[];
}) {
  const { accent } = useAccentPreference();
  const { speak, isSupported: ttsSupported } = useSpeech({ rate: 0.94 });

  // Lobby & Source state
  const [stage, setStage] = useState<RainStage>('lobby');
  const [source, setSource] = useState<RainSource>('level');
  const [selectedLevel, setSelectedLevel] = useState<string>('A2');
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ''
  );
  const [mode, setMode] = useState<RainMode>('vi_to_en');
  const [pool, setPool] = useState<WordRainItem[]>(() =>
    initialCards
      .filter((c) => c.frontText.trim().length >= 2 && c.frontText.trim().length <= 18)
      .map((c) => ({
        id: c.id,
        english: c.frontText.trim(),
        vietnamese: c.backText.trim(),
        ipa: c.ipa ?? null,
      }))
  );
  const [loadingPool, setLoadingPool] = useState(false);

  // Audio controls
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [highScore, setHighScore] = useState(0);

  // Live Gameplay state
  const [orbs, setOrbs] = useState<ActiveOrb[]>([]);
  const [lasers, setLasers] = useState<LaserEffect[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [destroyedCount, setDestroyedCount] = useState(0);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [missedItems, setMissedItems] = useState<WordRainItem[]>([]);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Simulation refs (avoid stale closures in rAF loop)
  const stageRef = useRef<RainStage>('lobby');
  const poolRef = useRef<WordRainItem[]>(pool);
  const orbsRef = useRef<ActiveOrb[]>([]);
  const livesRef = useRef(3);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const waveRef = useRef(1);
  const destroyedRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const orbCounterRef = useRef(0);
  const inputElRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    poolRef.current = pool;
  }, [pool]);

  useEffect(() => {
    try {
      const saved = Number.parseInt(
        window.localStorage.getItem(getHighScoreKey(userId)) ?? '0',
        10
      );
      if (Number.isFinite(saved) && saved > 0) setHighScore(saved);
    } catch {
      // Ignore storage errors
    }

    return () => {
      targetRangeAudio.setBgmPlaying(false);
    };
  }, [userId]);

  // Sync BGM toggle cleanly
  useEffect(() => {
    targetRangeAudio.setPreferences({
      ...DEFAULT_AUDIO_PREFERENCES,
      bgmEnabled,
      sfxEnabled: true,
      theme: 'synthwave',
    });
    if (stage === 'playing') {
      targetRangeAudio.setBgmPlaying(bgmEnabled, {
        stage: 'playing',
        timeLeft: lives <= 1 ? 8 : 30,
        streak: combo,
        isFinalQuestion: wave >= 4,
      });
    } else {
      targetRangeAudio.setBgmPlaying(false);
    }
  }, [bgmEnabled, combo, lives, stage, wave]);

  const handleLoadSource = useCallback(
    async (nextSource: RainSource, deckId: string, level: string) => {
      setSource(nextSource);

      if (nextSource === 'mistakes') {
        const mistakes = loadSavedMistakeCards();
        setPool(
          mistakes
            .filter((m) => m.frontText.trim().length >= 2)
            .map((m) => ({
              id: m.id,
              english: m.frontText.trim(),
              vietnamese: m.backText.trim(),
              ipa: m.ipa ?? null,
            }))
        );
        return;
      }

      setLoadingPool(true);
      const res = await fetchTargetRangeCardsAction(
        nextSource === 'deck'
          ? { source: 'deck', deckId }
          : { source: 'level', cefrLevel: level, limit: 80 }
      );
      setLoadingPool(false);

      if (res.ok) {
        setPool(
          res.cards
            .filter(
              (c) =>
                c.frontText.trim().length >= 2 &&
                c.frontText.trim().length <= 18
            )
            .map((c) => ({
              id: c.id,
              english: c.frontText.trim(),
              vietnamese: c.backText.trim(),
              ipa: c.ipa ?? null,
            }))
        );
      }
    },
    []
  );

  const finalizeGameOver = useCallback(
    (finalScore: number, totalHits: number, totalMisses: number) => {
      stageRef.current = 'gameover';
      setStage('gameover');
      targetRangeAudio.setBgmPlaying(false);

      let beatBest = false;
      if (finalScore > highScore) {
        beatBest = true;
        setHighScore(finalScore);
        try {
          window.localStorage.setItem(
            getHighScoreKey(userId),
            String(finalScore)
          );
        } catch {
          // Ignore
        }
      }
      setIsNewRecord(beatBest);

      if (beatBest || totalHits >= 10) {
        targetRangeAudio.playVictoryFanfare(beatBest);
      } else {
        targetRangeAudio.playLowScoreOutro();
      }

      if (totalHits > 0) {
        const total = totalHits + totalMisses;
        const acc = total > 0 ? Math.round((totalHits / total) * 100) : 100;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          void enqueueOfflineStudyLog(3);
        } else {
          void recordTargetRangeSessionAction({
            correctCount: totalHits,
            totalCount: total,
            accuracyPercent: acc,
            totalScore: finalScore,
          }).catch(() => {
            void enqueueOfflineStudyLog(3);
          });
        }
      }
    },
    [highScore, userId]
  );

  const spawnOrb = useCallback((nowMs: number) => {
    const activePool = poolRef.current;
    if (activePool.length === 0) return;

    const currentActiveWords = new Set(
      orbsRef.current.map((o) => normalizeTyped(o.item.english))
    );
    const available = activePool.filter(
      (item) => !currentActiveWords.has(normalizeTyped(item.english))
    );
    const chosenPool = available.length > 0 ? available : activePool;
    const picked = chosenPool[Math.floor(Math.random() * chosenPool.length)]!;

    orbCounterRef.current += 1;
    const currentWave = waveRef.current;
    const baseSpeed = 5.4 + Math.min(currentWave - 1, 8) * 1.15;

    const orb: ActiveOrb = {
      uid: `orb-${orbCounterRef.current}-${nowMs}`,
      item: picked,
      xPct: 14 + Math.random() * 72,
      yPct: -4,
      speedPctPerSec: baseSpeed * (0.88 + Math.random() * 0.28),
      hue: ORB_HUES[orbCounterRef.current % ORB_HUES.length]!,
    };

    orbsRef.current = [...orbsRef.current, orb];
    setOrbs(orbsRef.current);
  }, []);

  const startGame = useCallback(
    (customPool?: WordRainItem[]) => {
      const sourcePool =
        customPool && customPool.length > 0 ? customPool : poolRef.current;
      if (sourcePool.length === 0) return;

      if (customPool && customPool.length > 0) {
        poolRef.current = customPool;
      }

      targetRangeAudio.unlock();

      orbsRef.current = [];
      livesRef.current = 3;
      scoreRef.current = 0;
      comboRef.current = 0;
      waveRef.current = 1;
      destroyedRef.current = 0;
      lastSpawnAtRef.current = 0;

      setOrbs([]);
      setLasers([]);
      setTypedInput('');
      setScore(0);
      setCombo(0);
      setBestCombo(0);
      setDestroyedCount(0);
      setWave(1);
      setLives(3);
      setMissedItems([]);
      setIsNewRecord(false);

      stageRef.current = 'playing';
      setStage('playing');

      window.setTimeout(() => {
        inputElRef.current?.focus();
      }, 60);
    },
    []
  );

  // 60fps requestAnimationFrame Physics & Wave Spawner
  useEffect(() => {
    if (stage !== 'playing') return;

    let rafId = 0;
    let lastFrameMs = performance.now();

    const step = (nowMs: number) => {
      if (stageRef.current !== 'playing') return;

      // Clamp delta time so switching browser tabs never causes sudden ground hits
      const dtSec = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const currentWave = waveRef.current;
      const maxSimultaneous = Math.min(6, 2 + Math.floor(currentWave / 2));
      const spawnIntervalMs = Math.max(1350, 2900 - (currentWave - 1) * 230);

      if (
        orbsRef.current.length === 0 ||
        (orbsRef.current.length < maxSimultaneous &&
          nowMs - lastSpawnAtRef.current >= spawnIntervalMs)
      ) {
        lastSpawnAtRef.current = nowMs;
        spawnOrb(nowMs);
      }

      const surviving: ActiveOrb[] = [];
      const newlyMissed: WordRainItem[] = [];

      for (const orb of orbsRef.current) {
        const nextY = orb.yPct + orb.speedPctPerSec * dtSec;
        if (nextY >= 92) {
          newlyMissed.push(orb.item);
        } else {
          surviving.push({ ...orb, yPct: nextY });
        }
      }

      orbsRef.current = surviving;
      setOrbs(surviving);

      if (newlyMissed.length > 0) {
        targetRangeAudio.playMiss();
        comboRef.current = 0;
        setCombo(0);

        setMissedItems((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const merged = [...prev];
          for (const m of newlyMissed) {
            if (!seen.has(m.id)) {
              seen.add(m.id);
              merged.push(m);
            }
          }
          return merged;
        });

        const nextLives = Math.max(0, livesRef.current - newlyMissed.length);
        livesRef.current = nextLives;
        setLives(nextLives);

        if (nextLives <= 0) {
          finalizeGameOver(
            scoreRef.current,
            destroyedRef.current,
            newlyMissed.length
          );
          return;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [finalizeGameOver, spawnOrb, stage]);

  // Attempt to blast matching falling orb (auto-triggered on exact match OR Enter)
  const tryBlastWord = useCallback((rawValue: string): boolean => {
    const clean = normalizeTyped(rawValue);
    if (!clean) return false;

    // Pick lowest matching orb on screen (most urgent threat!)
    const matches = orbsRef.current
      .filter((o) => normalizeTyped(o.item.english) === clean)
      .sort((a, b) => b.yPct - a.yPct);

    const target = matches[0];
    if (!target) return false;

    orbsRef.current = orbsRef.current.filter((o) => o.uid !== target.uid);
    setOrbs(orbsRef.current);

    const nextCombo = comboRef.current + 1;
    comboRef.current = nextCombo;
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));

    const nextDestroyed = destroyedRef.current + 1;
    destroyedRef.current = nextDestroyed;
    setDestroyedCount(nextDestroyed);

    const nextWave = 1 + Math.floor(nextDestroyed / 6);
    if (nextWave !== waveRef.current) {
      waveRef.current = nextWave;
      setWave(nextWave);
    }

    const bonus = Math.min(150, (nextCombo - 1) * 15);
    const gained = 100 + bonus;
    scoreRef.current += gained;
    setScore(scoreRef.current);

    // Fire synth SFX & glowing SVG laser beam!
    targetRangeAudio.playShot();
    targetRangeAudio.playHit(nextCombo, false);

    const laserId = `laser-${Date.now()}-${Math.random()}`;
    setLasers((prev) => [
      ...prev,
      {
        id: laserId,
        targetXPct: target.xPct,
        targetYPct: target.yPct,
        word: target.item.english,
      },
    ]);
    window.setTimeout(() => {
      setLasers((prev) => prev.filter((l) => l.id !== laserId));
    }, 320);

    setTypedInput('');
    return true;
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTypedInput(val);
    // Instant auto-blast when typed text matches an active orb word exactly!
    tryBlastWord(val);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tryBlastWord(typedInput)) {
      targetRangeAudio.playMiss();
      setTypedInput('');
    }
  };

  const orbColorClasses: Record<ActiveOrb['hue'], string> = {
    cyan: 'border-cyan-400/70 bg-cyan-950/90 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.4)]',
    amber:
      'border-amber-400/70 bg-amber-950/90 text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.4)]',
    fuchsia:
      'border-fuchsia-400/70 bg-fuchsia-950/90 text-fuchsia-100 shadow-[0_0_22px_rgba(232,121,249,0.4)]',
    emerald:
      'border-emerald-400/70 bg-emerald-950/90 text-emerald-100 shadow-[0_0_22px_rgba(52,211,153,0.4)]',
  };

  const sortedMissed = useMemo(() => missedItems, [missedItems]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-200/80 bg-white/90 px-5 py-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex items-center gap-3">
          <Link
            href="/games"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sảnh Game
          </Link>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">
              ☄️ Mưa Từ Vũ Trụ (Word Rain)
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Gõ nhanh từ tiếng Anh để bắn tia laser phá cầu trước khi chạm đáy!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục: {highScore.toLocaleString('vi-VN')}
          </span>
          <button
            type="button"
            onClick={() => setBgmEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              bgmEnabled
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {bgmEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Nhạc nền: Bật
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Nhạc nền: Tắt
              </>
            )}
          </button>
        </div>
      </div>

      {/* LOBBY STAGE */}
      {stage === 'lobby' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          {/* Source Selector */}
          <div className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Chọn nguồn từ vựng ({pool.length} từ sẵn sàng)
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'level', label: 'Theo cấp độ CEFR' },
                  { id: 'deck', label: 'Chọn bộ thẻ' },
                  { id: 'mistakes', label: 'Từ hay làm sai' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    void handleLoadSource(tab.id, selectedDeckId, selectedLevel)
                  }
                  className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                    source === tab.id
                      ? 'border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {loadingPool && (
                <Loader2 className="h-5 w-5 animate-spin self-center text-cyan-500" />
              )}
            </div>

            {source === 'level' && (
              <div className="flex flex-wrap gap-1.5">
                {CEFR_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setSelectedLevel(lvl);
                      void handleLoadSource('level', selectedDeckId, lvl);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                      selectedLevel === lvl
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            )}

            {source === 'deck' && (
              <select
                value={selectedDeckId}
                onChange={(e) => {
                  setSelectedDeckId(e.target.value);
                  void handleLoadSource('deck', e.target.value, selectedLevel);
                }}
                className="w-full max-w-md rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-slate-800 dark:text-slate-100"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.cefrLevel}] {d.title} ({d.cardsCount} từ)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Display Mode */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-white/10">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Chế độ hiển thị quả cầu rơi
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('vi_to_en')}
                className={`rounded-2xl border p-4 text-left transition ${
                  mode === 'vi_to_en'
                    ? 'border-cyan-400 bg-cyan-50/90 dark:border-cyan-400/60 dark:bg-cyan-500/20'
                    : 'border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  🇻🇳 Nghĩa Việt rơi → Gõ từ tiếng Anh
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Luyện nhớ chủ động (Active Recall) cực hiệu quả, có gợi ý chữ cái đầu!
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('en_typing')}
                className={`rounded-2xl border p-4 text-left transition ${
                  mode === 'en_typing'
                    ? 'border-fuchsia-400 bg-fuchsia-50/90 dark:border-fuchsia-400/60 dark:bg-fuchsia-500/20'
                    : 'border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  ⚡ Từ Anh rơi → Gõ chính tả tốc độ
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Rèn phản xạ đánh máy chính tả tiếng Anh kèm nghĩa tiếng Việt bên dưới.
                </p>
              </button>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              disabled={pool.length === 0 || loadingPool}
              onClick={() => startGame()}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-600 px-8 py-3.5 text-sm font-black text-white shadow-xl transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              Bắt đầu bắn mưa từ ({pool.length} từ)!
            </button>
          </div>
        </div>
      )}

      {/* PLAYING STAGE */}
      {stage === 'playing' && (
        <div className="space-y-3">
          {/* HUD Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/90 px-4 py-3 text-white shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1" aria-label="Số mạng">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`h-5 w-5 transition ${
                      i < lives
                        ? 'fill-rose-500 text-rose-500'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <span className="rounded-lg bg-cyan-500/20 px-2.5 py-1 font-mono text-xs font-black text-cyan-300">
                Wave {wave}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-amber-300">
                <Flame className="h-4 w-4" />
                Combo x{combo}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-base font-black text-emerald-300">
                {score.toLocaleString('vi-VN')} đ
              </span>
              <button
                type="button"
                onClick={() =>
                  finalizeGameOver(scoreRef.current, destroyedRef.current, missedItems.length)
                }
                className="rounded-xl border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold text-slate-200 hover:bg-white/20"
              >
                Kết thúc
              </button>
            </div>
          </div>

          {/* Starry Dark Aurora Rain Arena */}
          <div className="relative h-[440px] w-full overflow-hidden rounded-3xl border border-cyan-400/30 bg-gradient-to-b from-slate-950 via-[#09122B] to-indigo-950 shadow-2xl">
            {/* Subtle starfield dots */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'radial-gradient(1.5px 1.5px at 20px 30px, #fff, transparent), radial-gradient(1.5px 1.5px at 140px 80px, #7dd3fc, transparent), radial-gradient(1px 1px at 260px 140px, #e879f9, transparent)',
                backgroundSize: '300px 200px',
              }}
            />

            {/* Laser Beams SVG Layer */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            >
              {lasers.map((laser) => (
                <g key={laser.id}>
                  <line
                    x1="50"
                    y1="96"
                    x2={laser.targetXPct}
                    y2={laser.targetYPct}
                    stroke="#22D3EE"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={laser.targetXPct}
                    cy={laser.targetYPct}
                    r="3.2"
                    fill="#FDE047"
                    fillOpacity="0.85"
                  />
                </g>
              ))}
            </svg>

            {/* Falling Orbs */}
            {orbs.map((orb) => {
              const firstLetter = orb.item.english[0]?.toUpperCase() ?? '';
              return (
                <div
                  key={orb.uid}
                  style={{
                    left: `${orb.xPct}%`,
                    top: `${orb.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`pointer-events-none absolute z-10 max-w-[185px] rounded-2xl border-2 px-3.5 py-2 text-center backdrop-blur-md ${orbColorClasses[orb.hue]}`}
                >
                  {mode === 'vi_to_en' ? (
                    <>
                      <p className="truncate text-xs font-black">
                        {orb.item.vietnamese}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] opacity-80">
                        {firstLetter}
                        {'•'.repeat(Math.max(1, orb.item.english.length - 1))} (
                        {orb.item.english.length})
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-sm font-black tracking-wide">
                        {orb.item.english}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] opacity-80">
                        {orb.item.vietnamese}
                      </p>
                    </>
                  )}
                </div>
              );
            })}

            {/* Danger Ground Line & Laser Turret */}
            <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-8 border-t border-rose-500/40 bg-gradient-to-t from-rose-950/70 to-transparent" />
            <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-cyan-400/70 bg-cyan-500/25 px-3 py-1 text-xs font-black text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.5)]">
              <Zap className="inline h-3.5 w-3.5" /> PHÁO LASER
            </div>
          </div>

          {/* Typing Input Cannon */}
          <form onSubmit={handleSubmitForm} className="flex gap-2">
            <input
              ref={inputElRef}
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={typedInput}
              onChange={handleInputChange}
              placeholder="Gõ từ tiếng Anh khớp cầu đang rơi (tự động bắn ngay khi đúng hoặc nhấn Enter)..."
              className="flex-1 rounded-2xl border-2 border-cyan-400/60 bg-slate-950/90 px-4 py-3 font-mono text-base font-extrabold text-white outline-none focus:border-cyan-300 focus:ring-4 focus:ring-cyan-400/20"
            />
            <button
              type="submit"
              className="rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-cyan-400"
            >
              Bắn!
            </button>
          </form>
        </div>
      )}

      {/* GAME OVER SUMMARY + REVIEW MISSED WORDS */}
      {stage === 'gameover' && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="text-center">
            {isNewRecord && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                <Sparkles className="h-3.5 w-3.5" />
                KỶ LỤC MỚI!
              </span>
            )}
            <h2 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
              Tổng kết trận Mưa Từ Vũ Trụ
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Điểm số
                </p>
                <p className="text-xl font-black text-cyan-600 dark:text-cyan-300">
                  {score.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Cầu đã phá
                </p>
                <p className="text-xl font-black text-emerald-600 dark:text-emerald-300">
                  {destroyedCount}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Đợt sóng đạt
                </p>
                <p className="text-xl font-black text-indigo-600 dark:text-indigo-300">
                  Wave {wave}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Combo tối đa
                </p>
                <p className="text-xl font-black text-amber-600 dark:text-amber-300">
                  x{bestCombo}
                </p>
              </div>
            </div>
          </div>

          {/* Missed Words Review Section */}
          {sortedMissed.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-400/35 dark:bg-rose-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                  📌 Các từ đã rơi trượt ({sortedMissed.length} từ)
                </h3>
                <button
                  type="button"
                  onClick={() => startGame(sortedMissed)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ôn lại các từ đã rơi trượt
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {sortedMissed.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-white/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-800/80"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-white">
                        {item.english}{' '}
                        {item.ipa && (
                          <span className="font-mono text-[11px] font-normal text-indigo-600 dark:text-indigo-300">
                            {item.ipa}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                        {item.vietnamese}
                      </p>
                    </div>
                    {ttsSupported && (
                      <button
                        type="button"
                        onClick={() => speak(item.english, { lang: accent })}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startGame()}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
            >
              <Play className="h-4 w-4" />
              Chơi ván mới
            </button>
            <button
              type="button"
              onClick={() => setStage('lobby')}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
            >
              Đổi bộ từ / Chế độ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

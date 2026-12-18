'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Loader2,
  Music,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Card as FlashcardEntity } from '@/core/entities/flashcard.entity';
import { splitWordIntoStressedSyllables } from '@/domain/speaking/intonation-helper';
import {
  BEAT_BPM_MAX,
  BEAT_BPM_MIN,
  BEAT_BPM_STEP,
  BEAT_STYLES,
  BeatStyleId,
  VocabBeatEngine,
} from '@/infrastructure/audio/beat-engine';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import { fetchTargetRangeCardsAction } from '@/presentation/actions/game.actions';
import { recordPomodoroFocusSessionAction } from '@/presentation/actions/study-room.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { BEAT_LAB_PHRASAL_VERBS } from '@/shared/constants/beat-lab-phrasal-verbs';
import { IRREGULAR_VERBS_BANK } from '@/shared/constants/irregular-verbs';

export interface BeatLabDeckOption {
  id: string;
  title: string;
  cefrLevel: string;
  cardsCount: number;
}

type BeatContentSource = 'flashcards' | 'irregular_verbs' | 'phrasal_verbs';
type FlashcardFilterMode = 'deck' | 'level';

interface KaraokeItem {
  id: string;
  kind: BeatContentSource;
  primaryText: string;
  secondaryText?: string;
  tertiaryText?: string;
  ipa?: string | null;
  meaningVi: string;
  exampleEn?: string | null;
  badge?: string;
  speakText: string;
}

const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export function BeatLabStudio({
  decks,
  initialCards,
}: {
  decks: BeatLabDeckOption[];
  initialCards: FlashcardEntity[];
}) {
  const { accent, toggleAccent } = useAccentPreference();
  const { stop: stopSpeech, isSupported: ttsSupported } = useSpeech();

  // Audio Engine Ref (lazy created inside class on Start; disposed cleanly on unmount)
  const engineRef = useRef<VocabBeatEngine | null>(null);

  // Beat Controls
  const [style, setStyle] = useState<BeatStyleId>('boom-bap');
  const [bpm, setBpm] = useState<number>(90);
  const [volume, setVolume] = useState<number>(0.72);
  const [muted, setMuted] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeBeat, setActiveBeat] = useState<0 | 1 | 2 | 3>(0);
  const [barsPerItem, setBarsPerItem] = useState<1 | 2>(1);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);

  // Content Source Controls
  const [source, setSource] = useState<BeatContentSource>('irregular_verbs');
  const [flashcardFilter, setFlashcardFilter] =
    useState<FlashcardFilterMode>('level');
  const [selectedLevel, setSelectedLevel] = useState<string>('B1');
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ''
  );
  const [loadedCards, setLoadedCards] = useState<FlashcardEntity[]>(initialCards);
  const [loadingCards, setLoadingCards] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  // Active Karaoke item index & Practice Streak Tracker
  const [currentItemIndex, setCurrentItemIndex] = useState<number>(0);
  const [practicedSeconds, setPracticedSeconds] = useState<number>(0);
  const [loggedMinutes, setLoggedMinutes] = useState<number>(0);
  const [streakNotice, setStreakNotice] = useState<string | null>(null);
  const [savingLog, setSavingLog] = useState<boolean>(false);

  // Refs synced for beat callback closure without restarting the beat engine
  const itemsLengthRef = useRef<number>(1);
  const barsPerItemRef = useRef<1 | 2>(1);
  const autoSpeakRef = useRef<boolean>(true);
  const itemsRef = useRef<KaraokeItem[]>([]);
  const accentRef = useRef(accent);
  const bpmRef = useRef(bpm);
  const speechActiveCountRef = useRef(0);

  useEffect(() => {
    barsPerItemRef.current = barsPerItem;
  }, [barsPerItem]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  // Build normalized Karaoke Queue for the active source
  const items = useMemo<KaraokeItem[]>(() => {
    let base: KaraokeItem[] = [];

    if (source === 'irregular_verbs') {
      base = IRREGULAR_VERBS_BANK.map((v, idx) => ({
        id: `iv-${idx}-${v.v1}`,
        kind: 'irregular_verbs',
        primaryText: v.v1,
        secondaryText: v.v2,
        tertiaryText: v.v3,
        meaningVi: v.meaningVi,
        exampleEn: v.trapNoteVi ?? null,
        badge: 'V1 · V2 · V3',
        speakText: `${v.v1}, ${v.v2}, ${v.v3}`,
      }));
    } else if (source === 'phrasal_verbs') {
      base = BEAT_LAB_PHRASAL_VERBS.map((pv) => ({
        id: pv.id,
        kind: 'phrasal_verbs',
        primaryText: pv.verb,
        secondaryText: pv.particle,
        ipa: pv.ipa,
        meaningVi: pv.meaningVi,
        exampleEn: pv.exampleEn,
        badge: `Phrasal · ${pv.level}`,
        speakText: pv.fullPhrase,
      }));
    } else {
      base = loadedCards.map((c) => ({
        id: c.id,
        kind: 'flashcards',
        primaryText: c.frontText,
        ipa: c.ipa ?? null,
        meaningVi: c.backText,
        exampleEn: c.exampleSentence ?? null,
        badge: c.partOfSpeech ?? 'Flashcard',
        speakText: c.frontText,
      }));
    }

    if (shuffleSeed === 0 || base.length <= 1) return base;

    // Deterministic Fisher-Yates shuffle based on shuffleSeed
    const copy = [...base];
    let seed = shuffleSeed * 2654435761;
    for (let i = copy.length - 1; i > 0; i -= 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
  }, [loadedCards, shuffleSeed, source]);

  useEffect(() => {
    itemsRef.current = items;
    itemsLengthRef.current = Math.max(1, items.length);
    setCurrentItemIndex((prev) =>
      items.length > 0 ? prev % items.length : 0
    );
  }, [items]);

  // Fetch cards when user switches deck or CEFR level inside Flashcards source
  const handleLoadFlashcards = useCallback(
    async (mode: FlashcardFilterMode, deckId: string, level: string) => {
      setLoadingCards(true);
      const res = await fetchTargetRangeCardsAction(
        mode === 'deck'
          ? { source: 'deck', deckId }
          : { source: 'level', cefrLevel: level, limit: 60 }
      );
      setLoadingCards(false);
      if (res.ok && res.cards.length > 0) {
        setLoadedCards(res.cards);
        setCurrentItemIndex(0);
      }
    },
    []
  );

  // Helper: speak with smooth Auto-Ducking on the beat engine
  const speakWithAutoDucking = useCallback(
    (text: string) => {
      if (!ttsSupported || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }

      const engine = engineRef.current;
      const rate = Math.max(0.88, Math.min(1.18, bpmRef.current / 92));

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = accentRef.current;
        utter.rate = rate;

        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) =>
            v.lang.toLowerCase().startsWith(accentRef.current.toLowerCase())
          ) ?? voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (preferred) utter.voice = preferred;

        const token = ++speechActiveCountRef.current;
        utter.onstart = () => {
          engine?.setDucking(true);
        };
        utter.onend = () => {
          if (speechActiveCountRef.current === token) {
            engine?.setDucking(false);
          }
        };
        utter.onerror = () => {
          if (speechActiveCountRef.current === token) {
            engine?.setDucking(false);
          }
        };

        engine?.setDucking(true);
        window.speechSynthesis.speak(utter);
      } catch {
        engine?.setDucking(false);
      }
    },
    [ttsSupported]
  );

  // Initialize & dispose beat engine cleanly on unmount
  useEffect(() => {
    const engine = new VocabBeatEngine();
    engine.setStyle(style);
    engine.setBpm(bpm);
    engine.setVolume(volume);
    engine.setMuted(muted);
    engineRef.current = engine;

    engine.setOnBeat(({ beatIndex, barIndex }) => {
      setActiveBeat(beatIndex);

      if (beatIndex === 0) {
        const barsPer = barsPerItemRef.current;
        if (barIndex % barsPer === 0) {
          const itemIdx =
            Math.floor(barIndex / barsPer) % itemsLengthRef.current;
          setCurrentItemIndex(itemIdx);

          const item = itemsRef.current[itemIdx];
          if (item && autoSpeakRef.current) {
            speakWithAutoDucking(item.speakText);
          }
        }
      }
    });

    return () => {
      stopSpeech();
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live control updates to engine
  useEffect(() => {
    engineRef.current?.setStyle(style);
  }, [style]);

  useEffect(() => {
    engineRef.current?.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    engineRef.current?.setMuted(muted);
  }, [muted]);

  // Track active practice seconds while beat is playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPracticedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const recordPracticeMinutes = useCallback(
    async (minutesToLog: number) => {
      if (minutesToLog <= 0 || savingLog) return;
      setSavingLog(true);
      setStreakNotice(null);

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        await enqueueOfflineStudyLog(minutesToLog);
        setLoggedMinutes((prev) => prev + minutesToLog);
        setStreakNotice(
          `✈️ Đang ngoại tuyến: đã lưu ${minutesToLog} phút Beat Lab vào Két sắt đồng bộ.`
        );
        setSavingLog(false);
        return;
      }

      try {
        const res = await recordPomodoroFocusSessionAction({
          focusMinutes: minutesToLog,
        });
        if (res.ok) {
          setLoggedMinutes((prev) => prev + minutesToLog);
          setStreakNotice(
            `🔥 Đã ghi nhận ${res.recordedMinutes} phút Rap từ vựng vào nhật ký Streak${
              res.currentStreak ? ` (${res.currentStreak} ngày liên tiếp)` : ''
            }!`
          );
        } else {
          await enqueueOfflineStudyLog(minutesToLog);
        }
      } catch {
        await enqueueOfflineStudyLog(minutesToLog);
        setLoggedMinutes((prev) => prev + minutesToLog);
        setStreakNotice(
          `✈️ Đã lưu tạm ${minutesToLog} phút luyện nhịp vào Két sắt ngoại tuyến.`
        );
      } finally {
        setSavingLog(false);
      }
    },
    [savingLog]
  );

  const handleTogglePlay = () => {
    const engine = engineRef.current;
    if (!engine) return;

    if (isPlaying) {
      engine.stop();
      engine.setDucking(false);
      stopSpeech();
      setIsPlaying(false);

      // Auto-credit unlogged full minutes to daily_study_logs on stop
      const totalMins = Math.floor(practicedSeconds / 60);
      const unlogged = totalMins - loggedMinutes;
      if (unlogged >= 1) {
        void recordPracticeMinutes(unlogged);
      }
    } else {
      const ok = engine.start();
      if (ok) {
        setIsPlaying(true);
      }
    }
  };

  const handleStyleSelect = (nextStyle: BeatStyleId) => {
    setStyle(nextStyle);
    const meta = BEAT_STYLES.find((s) => s.id === nextStyle);
    if (meta && !isPlaying) {
      setBpm(meta.defaultBpm);
    }
  };

  const currentItem = items[currentItemIndex] ?? null;
  const nextItem =
    items.length > 1 ? items[(currentItemIndex + 1) % items.length] : null;

  const flashcardSyllables = useMemo(() => {
    if (!currentItem || currentItem.kind !== 'flashcards') return [];
    const words = currentItem.primaryText.split(/\s+/).filter(Boolean);
    return words.map((w) => ({
      word: w,
      syllables: splitWordIntoStressedSyllables(w),
    }));
  }, [currentItem]);

  const unloggedMinutes = Math.max(
    0,
    Math.floor(practicedSeconds / 60) - loggedMinutes
  );

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-purple-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-[11px] font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                <Music className="h-3.5 w-3.5" />
                Beat Lab · Web Audio Synthesizer (Zero MP3)
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Scheduler audioContext.currentTime · Auto-Ducking
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎧 Phòng Rap Từ Vựng Theo Nhịp Beat
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Khắc sâu trọng âm từ vựng, 3 cột động từ bất quy tắc `V1–V2–V3` và 32 Phrasal Verbs thông dụng theo nhịp Boom-Bap, Chill Lo-Fi hoặc Upbeat Bounce. Tự hạ nhạc nền khi phát giọng mẫu và cộng thời gian vào Streak!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/85 px-3.5 py-2 text-center dark:border-amber-400/35 dark:bg-amber-500/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Thời gian luyện
              </p>
              <p className="font-mono text-base font-black text-amber-900 dark:text-amber-100">
                {formatTimer(practicedSeconds)}
              </p>
            </div>

            {practicedSeconds >= 30 && (
              <button
                type="button"
                disabled={savingLog}
                onClick={() =>
                  void recordPracticeMinutes(Math.max(1, unloggedMinutes || 1))
                }
                className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
              >
                {savingLog ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Flame className="h-4 w-4 text-amber-500" />
                )}
                Lưu vào Streak
              </button>
            )}
          </div>
        </div>

        {streakNotice && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {streakNotice}
          </p>
        )}
      </section>

      {/* Main Two-Column Studio */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT (7 cols): Karaoke Stress Stage + Beat Pulse Dots */}
        <div className="space-y-4 lg:col-span-7">
          {/* Source Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: 'irregular_verbs',
                    label: `V1–V2–V3 (${IRREGULAR_VERBS_BANK.length})`,
                  },
                  {
                    id: 'phrasal_verbs',
                    label: `Phrasal Verbs (${BEAT_LAB_PHRASAL_VERBS.length})`,
                  },
                  {
                    id: 'flashcards',
                    label: `Bộ Flashcard (${loadedCards.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSource(tab.id);
                    setCurrentItemIndex(0);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    source === tab.id
                      ? 'border-purple-400 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleAccent}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
              </button>
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                title="Trộn ngẫu nhiên thứ tự chạy nhịp"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Trộn
              </button>
            </div>
          </div>

          {/* Flashcard Filter Bar (only when source === 'flashcards') */}
          {source === 'flashcards' && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 text-xs backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardFilter('level');
                    void handleLoadFlashcards('level', selectedDeckId, selectedLevel);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    flashcardFilter === 'level'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Theo CEFR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardFilter('deck');
                    if (selectedDeckId) {
                      void handleLoadFlashcards('deck', selectedDeckId, selectedLevel);
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    flashcardFilter === 'deck'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Theo bộ thẻ
                </button>
              </div>

              {flashcardFilter === 'level' ? (
                <div className="flex flex-wrap gap-1">
                  {CEFR_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setSelectedLevel(lvl);
                        void handleLoadFlashcards('level', selectedDeckId, lvl);
                      }}
                      className={`rounded-lg border px-2.5 py-1 font-extrabold transition ${
                        selectedLevel === lvl
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              ) : (
                <select
                  value={selectedDeckId}
                  onChange={(e) => {
                    setSelectedDeckId(e.target.value);
                    void handleLoadFlashcards('deck', e.target.value, selectedLevel);
                  }}
                  className="max-w-xs flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-slate-800 dark:text-slate-100"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      [{d.cefrLevel}] {d.title} ({d.cardsCount} từ)
                    </option>
                  ))}
                </select>
              )}

              {loadingCards && (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              )}
            </div>
          )}

          {/* Main Karaoke Rhythm Stage */}
          <div className="relative overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-slate-950 via-indigo-950/85 to-slate-950 p-6 text-white shadow-2xl sm:p-8">
            {/* 4 Beat-Pulse Indicator Circles (1 - 2 - 3 - 4) */}
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {[0, 1, 2, 3].map((beat) => {
                  const isCurrentBeat = isPlaying && activeBeat === beat;
                  const isStrong = beat === 0 || beat === 2;
                  return (
                    <div
                      key={beat}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-mono text-sm font-black transition-all duration-100 ${
                        isCurrentBeat
                          ? isStrong
                            ? 'scale-125 border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                            : 'scale-115 border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.75)]'
                          : 'border-white/20 bg-white/5 text-slate-400'
                      }`}
                    >
                      {beat + 1}
                    </div>
                  );
                })}
              </div>

              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs font-bold text-indigo-200">
                {bpm} BPM · {currentItemIndex + 1}/{items.length}
              </span>
            </div>

            {/* Center Karaoke Display */}
            {currentItem ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                {currentItem.badge && (
                  <span className="mb-3 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-0.5 text-[11px] font-extrabold text-indigo-200">
                    {currentItem.badge}
                  </span>
                )}

                {/* MODE A: IRREGULAR VERBS 3-BEAT FLOW (V1 -> V2 -> V3) */}
                {currentItem.kind === 'irregular_verbs' && (
                  <div className="grid w-full max-w-lg grid-cols-3 gap-3">
                    {[
                      {
                        label: 'V1 (Phách 1)',
                        text: currentItem.primaryText,
                        beatTarget: 0,
                        isAccent: false,
                      },
                      {
                        label: 'V2 (Phách 2)',
                        text: currentItem.secondaryText ?? '',
                        beatTarget: 1,
                        isAccent: true,
                      },
                      {
                        label: 'V3 (Phách 3)',
                        text: currentItem.tertiaryText ?? '',
                        beatTarget: 2,
                        isAccent: true,
                      },
                    ].map((col) => {
                      const lit = isPlaying && activeBeat === col.beatTarget;
                      return (
                        <div
                          key={col.label}
                          className={`rounded-2xl border p-4 transition-all duration-100 ${
                            lit
                              ? col.isAccent
                                ? 'scale-108 border-amber-300 bg-amber-400/25 shadow-[0_0_26px_rgba(251,191,36,0.45)]'
                                : 'scale-105 border-emerald-300 bg-emerald-400/20 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                              : 'border-white/15 bg-white/5'
                          }`}
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {col.label}
                          </p>
                          <p
                            className={`mt-1.5 text-xl font-black tracking-tight sm:text-2xl ${
                              lit
                                ? col.isAccent
                                  ? 'text-amber-200'
                                  : 'text-emerald-200'
                                : 'text-white'
                            }`}
                          >
                            {col.text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* MODE B: PHRASAL VERBS (Verb + Glowing Stressed Particle) */}
                {currentItem.kind === 'phrasal_verbs' && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <span
                      className={`rounded-2xl border px-5 py-3 text-3xl font-black transition-all duration-100 sm:text-4xl ${
                        isPlaying && activeBeat === 0
                          ? 'scale-105 border-emerald-300 bg-emerald-500/25 text-emerald-200'
                          : 'border-white/15 bg-white/5 text-white'
                      }`}
                    >
                      {currentItem.primaryText}
                    </span>
                    <span
                      className={`rounded-2xl border px-5 py-3 text-3xl font-black transition-all duration-100 sm:text-4xl ${
                        isPlaying && (activeBeat === 1 || activeBeat === 2)
                          ? 'scale-115 border-amber-300 bg-amber-400/30 text-amber-200 shadow-[0_0_30px_rgba(251,191,36,0.55)]'
                          : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {currentItem.secondaryText}
                    </span>
                  </div>
                )}

                {/* MODE C: FLASHCARDS (Stressed Syllable Karaoke Glow) */}
                {currentItem.kind === 'flashcards' && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {flashcardSyllables.map((wGroup, wIdx) => (
                      <div
                        key={`${wGroup.word}-${wIdx}`}
                        className="inline-flex items-baseline gap-0.5"
                      >
                        {wGroup.syllables.map((syl, sIdx) => {
                          const glowNow =
                            syl.stressed &&
                            (!isPlaying || activeBeat === 0 || activeBeat === 2);
                          return (
                            <React.Fragment key={`${wIdx}-${sIdx}`}>
                              {sIdx > 0 && (
                                <span className="text-xl font-bold text-slate-500">
                                  ·
                                </span>
                              )}
                              <span
                                className={`inline-block rounded-xl px-2 py-1 font-black tracking-tight transition-all duration-100 ${
                                  syl.stressed
                                    ? glowNow
                                      ? 'scale-112 bg-amber-400/25 text-3xl text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.5)] sm:text-5xl'
                                      : 'text-3xl text-amber-300 sm:text-5xl'
                                    : 'text-2xl text-slate-200 sm:text-4xl'
                                }`}
                              >
                                {syl.text}
                              </span>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}

                {/* IPA + Vietnamese Meaning + Example */}
                {currentItem.ipa && (
                  <p className="mt-3 font-mono text-sm text-indigo-300">
                    {currentItem.ipa}
                  </p>
                )}

                <p className="mt-3 max-w-lg text-base font-bold text-emerald-300">
                  {currentItem.meaningVi}
                </p>

                {currentItem.exampleEn && (
                  <p className="mt-2 max-w-lg text-xs italic text-slate-300">
                    “{currentItem.exampleEn}”
                  </p>
                )}

                {/* Next Up Preview */}
                {nextItem && (
                  <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-[11px] font-semibold text-slate-300">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    Sắp tới:{' '}
                    <strong className="text-white">
                      {nextItem.kind === 'irregular_verbs'
                        ? `${nextItem.primaryText} – ${nextItem.secondaryText} – ${nextItem.tertiaryText}`
                        : nextItem.kind === 'phrasal_verbs'
                          ? `${nextItem.primaryText} ${nextItem.secondaryText}`
                          : nextItem.primaryText}
                    </strong>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-400">
                Chọn bộ từ vựng để bắt đầu chạy nhịp.
              </div>
            )}

            {/* Primary Play / Stop + Manual Voice Sample */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={items.length === 0}
                className={`inline-flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-black text-white shadow-xl transition active:scale-95 disabled:opacity-50 ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 hover:brightness-110'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Dừng Beat
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Bắt đầu thả Beat &amp; Rap!
                  </>
                )}
              </button>

              {currentItem && (
                <button
                  type="button"
                  onClick={() => speakWithAutoDucking(currentItem.speakText)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Volume2 className="h-4 w-4" />
                  Đọc mẫu từ này
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT (5 cols): Beat Mixer Deck (3 Styles + BPM 80-110 + Volume + Auto-Ducking) */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              🎛️ Bảng Phối Nhịp Beat (Web Audio)
            </h2>

            {/* 3 Beat Style Cards */}
            <div className="space-y-2">
              {BEAT_STYLES.map((st) => {
                const active = style === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleStyleSelect(st.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? 'border-purple-400 bg-purple-50/90 shadow-xs dark:border-purple-400/60 dark:bg-purple-500/20'
                        : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {st.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {st.tagline}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-200/80 px-2.5 py-0.5 font-mono text-[10px] font-black text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                      ~{st.defaultBpm} BPM
                    </span>
                  </button>
                );
              })}
            </div>

            {/* BPM Slider (80 - 110, step 2) */}
            <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-white/10">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-200">
                  Tốc độ nhịp (BPM)
                </span>
                <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-mono font-black text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                  {bpm} BPM
                </span>
              </div>
              <input
                type="range"
                min={BEAT_BPM_MIN}
                max={BEAT_BPM_MAX}
                step={BEAT_BPM_STEP}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between font-mono text-[10px] text-slate-400">
                <span>80 (Chậm rãi)</span>
                <span>94 (Chuẩn)</span>
                <span>110 (Nhanh)</span>
              </div>
            </div>

            {/* Volume + Mute Toggle */}
            <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Âm lượng Beat ({muted ? 'Đang tắt' : `${Math.round(volume * 100)}%`})
                </span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition ${
                    muted
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {muted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Đã tắt âm
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Bật âm
                    </>
                  )}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  if (muted && Number(e.target.value) > 0) setMuted(false);
                }}
                className="h-2 w-full cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Auto-Read + Auto-Ducking & Cadence Speed */}
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Đọc mẫu + Auto-Ducking
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tự hạ nhạc beat xuống 26% khi giọng đọc vang lên
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoSpeak}
                  onClick={() => setAutoSpeak((v) => !v)}
                  className={`rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                    autoSpeak
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {autoSpeak ? 'Đang bật' : 'Tắt'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Chu kỳ đổi từ
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBarsPerItem(1)}
                    className={`rounded-xl border px-3 py-1 text-xs font-bold ${
                      barsPerItem === 1
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    1 khuông (4 phách)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBarsPerItem(2)}
                    className={`rounded-xl border px-3 py-1 text-xs font-bold ${
                      barsPerItem === 2
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    2 khuông (8 phách)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

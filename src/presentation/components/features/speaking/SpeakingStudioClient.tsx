'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Info,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Radio,
  Shuffle,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  WordDiffEvaluation,
  evaluateSpokenSentence,
} from '@/domain/speaking/word-diff';
import { SpeakingPracticeSentence } from '@/infrastructure/queries/speaking.queries';
import { ChartSkeleton } from '@/presentation/components/shared/StudySkeleton';
import { decodeAndResampleTo16kMono } from '@/lib/local-ai/audio-resampler';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';

const FinalConsonantRadar = dynamic(
  () =>
    import('@/components/speaking/FinalConsonantRadar').then(
      (mod) => mod.FinalConsonantRadar
    ),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="min-h-[200px]" />,
  }
);

const IntonationContourVisualizer = dynamic(
  () =>
    import('@/components/speaking/IntonationContourVisualizer').then(
      (mod) => mod.IntonationContourVisualizer
    ),
  {
    ssr: false,
    loading: () => <ChartSkeleton className="min-h-[220px]" />,
  }
);
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { useSpeechRecognition } from '@/presentation/hooks/useSpeechRecognition';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  TONGUE_TWISTERS,
  TongueTwisterDifficulty,
} from '@/shared/constants/tongue-twisters';

export interface SpeakingStudioClientProps {
  userId: string;
  userDisplayName: string;
  flashcardSentences: SpeakingPracticeSentence[];
  readingSentences: SpeakingPracticeSentence[];
  decks: Array<{ id: string; title: string; cefrLevel: CEFRLevel }>;
}

type SpeakingSourceTab = 'flashcard' | 'reading' | 'tongue_twister';

interface ActivePromptItem {
  id: string;
  text: string;
  translationVi: string;
  badge: string;
  subtitle: string;
  phonemeFocus?: string;
  tipVi?: string;
  highlightWord?: string;
  ipa?: string | null;
}

const CEFR_OPTIONS: Array<CEFRLevel | 'ALL'> = [
  'ALL',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
];

const TWISTER_DIFF_LABELS: Record<TongueTwisterDifficulty | 'all', string> = {
  all: 'Tất cả (20)',
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};

export function SpeakingStudioClient({
  userDisplayName,
  flashcardSentences,
  readingSentences,
  decks,
}: SpeakingStudioClientProps) {
  const [sourceTab, setSourceTab] = useState<SpeakingSourceTab>('tongue_twister');
  const [cefrFilter, setCefrFilter] = useState<CEFRLevel | 'ALL'>('ALL');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('ALL');
  const [twisterDifficulty, setTwisterDifficulty] = useState<
    TongueTwisterDifficulty | 'all'
  >('all');
  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [activeIdx, setActiveIdx] = useState(0);

  // Evaluation & Session progress state
  const [evaluation, setEvaluation] = useState<WordDiffEvaluation | null>(null);
  const [practicedCount, setPracticedCount] = useState(0);
  const [scoresSum, setScoresSum] = useState(0);
  const [isSyncingStreak, setIsSyncingStreak] = useState(false);
  const [streakMsg, setStreakMsg] = useState<string | null>(null);
  const [selfPracticeMarked, setSelfPracticeMarked] = useState(false);
  const [fftRadarOpen, setFftRadarOpen] = useState(false);

  // Local Whisper Offline Speech Recognition Mode (works on Firefox & Offline!)
  const { whisper, loadWhisper, transcribeAudio16k } = useLocalAi();
  const [useLocalWhisperMode, setUseLocalWhisperMode] = useState(false);
  const [isWhisperRecording, setIsWhisperRecording] = useState(false);
  const [isWhisperScoring, setIsWhisperScoring] = useState(false);
  const [whisperRecError, setWhisperRecError] = useState<string | null>(null);
  const whisperRecorderRef = useRef<MediaRecorder | null>(null);
  const whisperStreamRef = useRef<MediaStream | null>(null);
  const whisperChunksRef = useRef<Blob[]>([]);

  const releaseWhisperMic = useCallback(() => {
    if (whisperRecorderRef.current && whisperRecorderRef.current.state !== 'inactive') {
      try {
        whisperRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    whisperRecorderRef.current = null;
    if (whisperStreamRef.current) {
      whisperStreamRef.current.getTracks().forEach((track) => track.stop());
      whisperStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      releaseWhisperMic();
    };
  }, [releaseWhisperMic]);

  const {
    speak,
    stop: stopSpeech,
    isSupported: ttsSupported,
    isSpeaking,
  } = useSpeech({ lang: accent, rate: 0.95 });

  const activeItems = useMemo<ActivePromptItem[]>(() => {
    if (sourceTab === 'tongue_twister') {
      const list =
        twisterDifficulty === 'all'
          ? TONGUE_TWISTERS
          : TONGUE_TWISTERS.filter((t) => t.difficulty === twisterDifficulty);
      return list.map((t) => ({
        id: t.id,
        text: t.text,
        translationVi: t.translationVi,
        badge:
          t.difficulty === 'easy'
            ? 'Líu lưỡi · Dễ'
            : t.difficulty === 'medium'
            ? 'Líu lưỡi · Trung bình'
            : 'Líu lưỡi · Khó',
        subtitle: `Luyện cặp âm: ${t.phonemeFocus}`,
        phonemeFocus: t.phonemeFocus,
        tipVi: t.tipVi,
      }));
    }

    if (sourceTab === 'flashcard') {
      const filtered = flashcardSentences.filter((item) => {
        if (cefrFilter !== 'ALL' && item.cefrLevel !== cefrFilter) return false;
        if (selectedDeckId !== 'ALL' && item.deckId !== selectedDeckId) {
          return false;
        }
        return true;
      });
      const resolved = filtered.length > 0 ? filtered : flashcardSentences;
      return resolved.map((item) => ({
        id: item.id,
        text: item.text,
        translationVi: item.translationVi,
        badge: `Flashcard · ${item.cefrLevel}`,
        subtitle: item.sourceTitle,
        highlightWord: item.highlightWord,
        ipa: item.ipa,
      }));
    }

    const filteredRead = readingSentences.filter((item) =>
      cefrFilter === 'ALL' ? true : item.cefrLevel === cefrFilter
    );
    const resolvedRead =
      filteredRead.length > 0 ? filteredRead : readingSentences;
    return resolvedRead.map((item) => ({
      id: item.id,
      text: item.text,
      translationVi: item.translationVi,
      badge: `Bài Đọc · ${item.cefrLevel}`,
      subtitle: item.sourceTitle,
    }));
  }, [
    sourceTab,
    twisterDifficulty,
    cefrFilter,
    selectedDeckId,
    flashcardSentences,
    readingSentences,
  ]);

  const safeIdx =
    activeItems.length > 0 ? Math.min(activeIdx, activeItems.length - 1) : 0;
  const currentItem = activeItems[safeIdx] ?? null;

  const syncPracticeToStreak = useCallback(
    async (cardsIncrement: number, accuracyScore: number) => {
      setIsSyncingStreak(true);
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, cardsIncrement),
        totalCount: Math.max(1, cardsIncrement),
        accuracyPercent: accuracyScore,
        totalScore: accuracyScore,
      });
      setIsSyncingStreak(false);
      if (res.ok && res.streakStats) {
        setStreakMsg(
          `Đã cộng vào nhật ký luyện nói · Chuỗi học: ${res.streakStats.currentStreak} ngày liên tiếp!`
        );
      }
    },
    []
  );

  const handleFinalSpeechResult = useCallback(
    (transcript: string) => {
      if (!currentItem) return;
      const result = evaluateSpokenSentence(currentItem.text, transcript);
      setEvaluation(result);
      setPracticedCount((prev) => prev + 1);
      setScoresSum((prev) => prev + result.matchPercent);
      void syncPracticeToStreak(1, result.matchPercent);
    },
    [currentItem, syncPracticeToStreak]
  );

  const handleToggleWhisperRecording = useCallback(async () => {
    setWhisperRecError(null);

    if (isWhisperRecording) {
      const rec = whisperRecorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.stop();
      }
      setIsWhisperRecording(false);
      return;
    }

    if (whisper.status !== 'ready') {
      const ok = await loadWhisper();
      if (!ok) return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setWhisperRecError(
        'Trình duyệt không hỗ trợ ghi âm MediaRecorder cho Whisper cục bộ.'
      );
      return;
    }

    try {
      stopSpeech();
      setEvaluation(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      whisperStreamRef.current = stream;
      whisperChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      whisperRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          whisperChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        // Always release mic tracks immediately
        stream.getTracks().forEach((track) => track.stop());
        if (whisperStreamRef.current === stream) {
          whisperStreamRef.current = null;
        }
        whisperRecorderRef.current = null;

        const blob = new Blob(whisperChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        whisperChunksRef.current = [];

        if (blob.size < 200) {
          setWhisperRecError('Bản ghi âm quá ngắn. Hãy nói trọn câu rồi bấm dừng nhé.');
          return;
        }

        setIsWhisperScoring(true);
        try {
          const pcm16k = await decodeAndResampleTo16kMono(blob);
          const out = await transcribeAudio16k(pcm16k, false);
          if (out.text.trim()) {
            handleFinalSpeechResult(out.text.trim());
          } else {
            setWhisperRecError(
              'Whisper chưa nghe rõ tiếng Anh trong bản ghi. Hãy thử nói to và rõ hơn gần micro.'
            );
          }
        } catch (err) {
          setWhisperRecError(
            err instanceof Error
              ? err.message
              : 'Lỗi khi chấm âm bằng Whisper cục bộ.'
          );
        } finally {
          setIsWhisperScoring(false);
        }
      };

      recorder.start();
      setIsWhisperRecording(true);
    } catch {
      releaseWhisperMic();
      setWhisperRecError(
        'Không thể mở micro (vui lòng cấp quyền Micro trên thanh địa chỉ trình duyệt).'
      );
    }
  }, [
    handleFinalSpeechResult,
    isWhisperRecording,
    loadWhisper,
    releaseWhisperMic,
    stopSpeech,
    transcribeAudio16k,
    whisper.status,
  ]);

  const {
    isSupported: recognitionSupported,
    checkedSupport,
    isListening,
    interimTranscript,
    finalTranscript,
    errorMessage: recError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    lang: accent,
    onFinalTranscript: handleFinalSpeechResult,
  });

  useEffect(() => {
    setActiveIdx(0);
    setEvaluation(null);
    setSelfPracticeMarked(false);
    resetTranscript();
  }, [sourceTab, cefrFilter, selectedDeckId, twisterDifficulty, resetTranscript]);

  useEffect(() => {
    return () => {
      stopSpeech();
      stopListening();
    };
  }, [stopSpeech, stopListening]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (activeItems.length === 0) return;
      stopSpeech();
      stopListening();
      resetTranscript();
      setEvaluation(null);
      setSelfPracticeMarked(false);
      setActiveIdx((nextIndex + activeItems.length) % activeItems.length);
    },
    [activeItems.length, stopSpeech, stopListening, resetTranscript]
  );

  const handleRandomSentence = useCallback(() => {
    if (activeItems.length <= 1) return;
    let candidate = Math.floor(Math.random() * activeItems.length);
    if (candidate === safeIdx) {
      candidate = (safeIdx + 1) % activeItems.length;
    }
    goToIndex(candidate);
  }, [activeItems.length, safeIdx, goToIndex]);

  const handleSelfPracticeDone = useCallback(() => {
    if (!currentItem || selfPracticeMarked) return;
    setSelfPracticeMarked(true);
    setPracticedCount((prev) => prev + 1);
    setScoresSum((prev) => prev + 85);
    void syncPracticeToStreak(1, 85);
  }, [currentItem, selfPracticeMarked, syncPracticeToStreak]);

  const averageAccuracy =
    practicedCount > 0 ? Math.round(scoresSum / practicedCount) : 0;
  const encouragementMeme = useMemo(() => {
    const scoreForMeme = evaluation
      ? evaluation.matchPercent
      : practicedCount > 0
      ? averageAccuracy
      : 80;
    return getMemeForQuizScore(scoreForMeme);
  }, [evaluation, practicedCount, averageAccuracy]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Studio Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-600 via-orange-500 to-amber-500 p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Mic className="h-3.5 w-3.5 text-amber-200" />
              PRONUNCIATION &amp; SHADOWING STUDIO · WEB SPEECH API
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              🎙️ Phòng Luyện Phát Âm &amp; Nhại Giọng
            </h1>
            <p className="max-w-2xl text-sm text-rose-50 sm:text-base">
              Chào {userDisplayName} — Nghe giọng chuẩn 0.75x / 1.0x, đọc theo và
              xem chấm khớp từng từ tức thì hoàn toàn miễn phí trên trình duyệt.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 backdrop-blur-sm">
            <div>
              <p className="text-[11px] text-rose-100">Đã luyện phiên này</p>
              <p className="text-xl font-black text-amber-200">
                {practicedCount} câu
                {practicedCount > 0 ? ` · TB ${averageAccuracy}%` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Browser Compatibility Graceful Notice */}
      {checkedSupport && !recognitionSupported && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/90 bg-amber-50/90 p-4 text-sm text-amber-950 shadow-sm dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-extrabold">
              Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói tự động
              (SpeechRecognition)
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              Để chấm điểm khớp từng từ bằng Micro, bạn nên mở trang này trên{' '}
              <strong>Google Chrome</strong> hoặc <strong>Microsoft Edge</strong>.
              Ngay lúc này bạn vẫn có thể sử dụng chế độ{' '}
              <strong>“Nghe &amp; Tự luyện theo mẫu”</strong> bên dưới để luyện
              nhại giọng và vẫn được tính chuỗi Streak!
            </p>
          </div>
        </div>
      )}

      {/* 3 Source Tabs + Filters */}
      <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  id: 'tongue_twister',
                  label: '🌪️ Tongue Twisters (20)',
                  icon: Waves,
                },
                {
                  id: 'flashcard',
                  label: `🃏 Câu từ Flashcard (${flashcardSentences.length})`,
                  icon: Layers,
                },
                {
                  id: 'reading',
                  label: `📖 Câu từ Bài Đọc (${readingSentences.length})`,
                  icon: BookOpen,
                },
              ] as const
            ).map((tab) => {
              const isActive = sourceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all ${
                    isActive
                      ? 'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-500/20 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Accent Toggle + Quick FFT Radar & Connected Speech Morph */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFftRadarOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                fftRadarOpen
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
              }`}
            >
              <Radio className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-300" />
              {fftRadarOpen ? 'Ẩn Radar âm cuối' : 'Radar âm cuối FFT'}
            </button>

            <Link
              href="/connected-speech"
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-extrabold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
            >
              <Waves className="h-3.5 w-3.5" />
              Nối âm Morph
            </Link>

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1 dark:border-white/10 dark:bg-slate-900/80">
              {(['en-US', 'en-GB'] as const).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => setAccent(acc)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    accent === acc
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {acc === 'en-US' ? '🇺🇸 Anh-Mỹ' : '🇬🇧 Anh-Anh'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {fftRadarOpen && (
          <div className="border-t border-slate-200/80 pt-4 dark:border-white/10">
            <FinalConsonantRadar compact />
          </div>
        )}

        {/* Sub-filters */}
        {sourceTab === 'tongue_twister' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Độ khó:
            </span>
            {(['all', 'easy', 'medium', 'hard'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setTwisterDifficulty(diff)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  twisterDifficulty === diff
                    ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {TWISTER_DIFF_LABELS[diff]}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Cấp độ:
              </span>
              {CEFR_OPTIONS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCefrFilter(lvl)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    cefrFilter === lvl
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {lvl === 'ALL' ? 'Tất cả' : lvl}
                </button>
              ))}
            </div>

            {sourceTab === 'flashcard' && decks.length > 0 && (
              <select
                value={selectedDeckId}
                onChange={(e) => setSelectedDeckId(e.target.value)}
                aria-label="Lọc theo bộ thẻ"
                className="max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
              >
                <option value="ALL">Tất cả bộ thẻ ({decks.length})</option>
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.cefrLevel}] {d.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Main Speaking Practice Card */}
      {currentItem && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-xs font-extrabold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200">
                {currentItem.badge}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {currentItem.subtitle}
              </span>
            </div>

            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Câu {safeIdx + 1} / {activeItems.length}
            </span>
          </div>

          {/* Target Sentence Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 text-center dark:border-white/10 dark:bg-slate-800/75 sm:p-6">
            <p className="text-xl font-black leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
              “{currentItem.text}”
            </p>
            {currentItem.translationVi && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {currentItem.translationVi}
              </p>
            )}
            {currentItem.highlightWord && (
              <p className="mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                Từ khóa: <strong>{currentItem.highlightWord}</strong>{' '}
                {currentItem.ipa ? (
                  <span className="font-mono opacity-80">{currentItem.ipa}</span>
                ) : null}
              </p>
            )}
            {currentItem.tipVi && (
              <div className="mt-3 inline-flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2 text-left text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{currentItem.tipVi}</span>
              </div>
            )}
          </div>

          {/* Intonation Contour & Stress Rhythm Visualizer */}
          <IntonationContourVisualizer sentence={currentItem.text} />

          {/* Listen Controls + Mic Recording Action */}
          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={!ttsSupported}
                onClick={() => speak(currentItem.text, { lang: accent, rate: 0.75 })}
                className="rounded-xl border-sky-200 bg-sky-50 font-bold text-sky-800 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
              >
                <Volume2 className="h-4 w-4" />
                Nghe chậm (0.75x)
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={!ttsSupported}
                onClick={() => speak(currentItem.text, { lang: accent, rate: 1.0 })}
                className="rounded-xl border-indigo-200 bg-indigo-50 font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
              >
                <Volume2 className="h-4 w-4" />
                Nghe chuẩn (1.0x)
              </Button>
            </div>

            {/* Recognition Engine Selector: Browser SpeechRecognition vs Local Offline Whisper */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1.5 text-xs dark:border-white/10 dark:bg-slate-800/75">
              <button
                type="button"
                onClick={() => {
                  releaseWhisperMic();
                  setIsWhisperRecording(false);
                  setUseLocalWhisperMode(false);
                }}
                className={`rounded-xl px-3 py-1.5 font-bold transition ${
                  !useLocalWhisperMode
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                Mic Trình duyệt (Mặc định)
              </button>
              <button
                type="button"
                onClick={() => setUseLocalWhisperMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-extrabold transition ${
                  useLocalWhisperMode
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-purple-700 hover:bg-purple-100/70 dark:text-purple-300 dark:hover:bg-purple-500/20'
                }`}
              >
                <Brain className="h-3.5 w-3.5" />
                Chấm chính xác bằng Whisper cục bộ
                {whisper.status === 'ready' && ' ✓'}
              </button>
            </div>

            {useLocalWhisperMode ? (
              <div className="flex flex-col items-center gap-2.5">
                {whisper.status !== 'ready' ? (
                  <button
                    type="button"
                    disabled={whisper.status === 'loading'}
                    onClick={() => void loadWhisper()}
                    className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 px-6 py-3 text-sm font-black text-white shadow-lg transition hover:bg-purple-700 disabled:opacity-50"
                  >
                    {whisper.status === 'loading' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Đang tải Whisper cục bộ ({whisper.progressPercent}%)...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        Tải mô hình Whisper cục bộ (~50 MB · Chạy được Firefox &amp; Offline)
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isWhisperScoring}
                    onClick={() => void handleToggleWhisperRecording()}
                    className={`inline-flex h-16 items-center gap-3 rounded-full px-8 text-base font-black text-white shadow-xl transition-all disabled:opacity-60 ${
                      isWhisperRecording
                        ? 'animate-pulse bg-rose-600 ring-4 ring-rose-400/50 hover:bg-rose-700'
                        : 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:scale-[1.03]'
                    }`}
                  >
                    {isWhisperScoring ? (
                      <>
                        <Loader2 className="h-6 w-6 animate-spin" />
                        Whisper đang giải mã 16kHz &amp; chấm từng từ...
                      </>
                    ) : isWhisperRecording ? (
                      <>
                        <MicOff className="h-6 w-6" />
                        Đang thu âm... Bấm để dừng &amp; chấm bằng Whisper
                      </>
                    ) : (
                      <>
                        <Mic className="h-6 w-6" />
                        Bấm thu âm chấm bằng Whisper cục bộ
                      </>
                    )}
                  </button>
                )}

                {whisperRecError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {whisperRecError}
                  </p>
                )}
              </div>
            ) : recognitionSupported ? (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) {
                      stopListening();
                    } else {
                      stopSpeech();
                      setEvaluation(null);
                      startListening();
                    }
                  }}
                  className={`inline-flex h-16 items-center gap-3 rounded-full px-8 text-base font-black text-white shadow-xl transition-all ${
                    isListening
                      ? 'animate-pulse bg-rose-600 ring-4 ring-rose-400/50 hover:bg-rose-700'
                      : 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 hover:scale-[1.03]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-6 w-6" />
                      Đang nghe... Bấm để dừng &amp; chấm điểm
                    </>
                  ) : (
                    <>
                      <Mic className="h-6 w-6" />
                      Bấm nói &amp; Nhại giọng ngay
                    </>
                  )}
                </button>

                {isListening && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                    {interimTranscript
                      ? `Mic đang nghe: "${interimTranscript}"`
                      : 'Hãy đọc to, rõ ràng câu tiếng Anh phía trên...'}
                  </p>
                )}

                {recError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {recError}
                  </p>
                )}
              </div>
            ) : (
              /* Fallback Self-Practice Shadowing Controls for Firefox / unsupported browsers */
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-5 py-3.5 text-center dark:border-emerald-500/35 dark:bg-emerald-950/30">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  Chế độ Nghe &amp; Tự luyện theo mẫu (Shadowing):
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Nghe mẫu 0.75x rồi đọc nhại 2–3 lần theo đúng ngữ điệu, sau đó
                  bấm hoàn thành câu để cộng vào Streak!
                </p>
                <Button
                  type="button"
                  disabled={selfPracticeMarked || isSpeaking}
                  onClick={handleSelfPracticeDone}
                  className="mt-1 rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {selfPracticeMarked
                    ? 'Đã ghi nhận luyện câu này ✓'
                    : 'Tôi đã đọc nhại chuẩn câu này ✓'}
                </Button>
              </div>
            )}
          </div>

          {/* Word-Level Diff Evaluation Panel */}
          {evaluation && (
            <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-5 dark:border-white/10 dark:bg-slate-800/75">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Kết quả so khớp từng từ
                  </h3>
                </div>
                <span
                  className={`rounded-full px-3.5 py-1 text-sm font-black ${
                    evaluation.matchPercent >= 80
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : evaluation.matchPercent >= 50
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                  }`}
                >
                  Khớp {evaluation.matchPercent}% ({evaluation.matchedCount}/
                  {evaluation.totalCount} từ)
                </span>
              </div>

              {/* Color-coded Word Tokens */}
              <div className="flex flex-wrap gap-2 text-lg font-extrabold leading-relaxed">
                {evaluation.tokens.map((tok, idx) => {
                  if (tok.status === 'correct') {
                    return (
                      <span
                        key={`${tok.targetWord}-${idx}`}
                        className="rounded-lg bg-emerald-100/90 px-2 py-0.5 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200"
                      >
                        {tok.targetWord}
                      </span>
                    );
                  }
                  if (tok.status === 'mismatch') {
                    return (
                      <span
                        key={`${tok.targetWord}-${idx}`}
                        title={
                          tok.spokenWord
                            ? `Mic nghe thành: "${tok.spokenWord}"`
                            : 'Phát âm lệch'
                        }
                        className="rounded-lg bg-rose-100/90 px-2 py-0.5 text-rose-700 underline decoration-rose-500 decoration-wavy underline-offset-4 dark:bg-rose-500/25 dark:text-rose-200"
                      >
                        {tok.targetWord}
                      </span>
                    );
                  }
                  return (
                    <span
                      key={`${tok.targetWord}-${idx}`}
                      title="Từ bị bỏ sót"
                      className="rounded-lg bg-slate-200/80 px-2 py-0.5 text-slate-400 line-through dark:bg-slate-900/70 dark:text-slate-500"
                    >
                      {tok.targetWord}
                    </span>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Đọc đúng
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Đọc lệch (di chuột để xem mic nghe gì)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                  Bỏ sót từ
                </span>
              </div>

              {finalTranscript && (
                <p className="border-t border-slate-200/70 pt-2 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                  Bản ghi mic nhận được: <em>“{finalTranscript}”</em>
                </p>
              )}
            </div>
          )}

          {/* Streak Sync Status */}
          {(isSyncingStreak || streakMsg) && (
            <div className="flex justify-center">
              {isSyncingStreak ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang cộng vào chuỗi Streak...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  {streakMsg}
                </span>
              )}
            </div>
          )}

          {/* Navigation Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => goToIndex(safeIdx - 1)}
              className="rounded-xl"
            >
              <ChevronLeft className="h-4 w-4" />
              Câu trước
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleRandomSentence}
              className="rounded-xl"
            >
              <Shuffle className="h-4 w-4" />
              Câu ngẫu nhiên
            </Button>

            <Button
              type="button"
              onClick={() => goToIndex(safeIdx + 1)}
              className="rounded-xl bg-indigo-600 font-bold text-white hover:bg-indigo-700"
            >
              Câu tiếp theo
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Encouraging Cat Meme */}
      <MemeCard
        meme={encouragementMeme}
        heading={
          evaluation
            ? `Mèo chấm phát âm đạt ${evaluation.matchPercent}%`
            : 'Mèo cổ vũ phòng luyện phát âm của bạn'
        }
        compact
      />

      <div className="flex justify-start">
        <Button variant="outline" asChild className="rounded-xl">
          <Link href="/dashboard">Về Trang Tổng quan</Link>
        </Button>
      </div>
    </div>
  );
}

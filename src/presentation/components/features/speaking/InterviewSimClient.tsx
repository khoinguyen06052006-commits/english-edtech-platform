'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Gauge,
  History,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { analyzeInterviewSpeech } from '@/domain/speaking/interview-speech-metrics';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { decodeAndResampleTo16kMono } from '@/lib/local-ai/audio-resampler';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { useSpeechRecognition } from '@/presentation/hooks/useSpeechRecognition';
import {
  INTERVIEW_CATEGORY_META,
  INTERVIEW_QUESTIONS,
  InterviewCategoryId,
  InterviewQuestionItem,
} from '@/shared/constants/interview-questions';

interface InterviewHistoryRecord {
  id: string;
  questionId: string;
  questionEn: string;
  durationSeconds: number;
  wordCount: number;
  wpm: number;
  totalFillers: number;
  fillerRatioPercent: number;
  savedAtIso: string;
}

const HISTORY_STORAGE_KEY = 'linguacore_interview_sim_history_v1';

const STAR_STEPS = [
  { key: 'situation' as const, code: 'S', label: 'Situation', pctStart: 0, pctEnd: 22 },
  { key: 'task' as const, code: 'T', label: 'Task', pctStart: 22, pctEnd: 42 },
  { key: 'action' as const, code: 'A', label: 'Action', pctStart: 42, pctEnd: 78 },
  { key: 'result' as const, code: 'R', label: 'Result', pctStart: 78, pctEnd: 100 },
];

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function InterviewSimClient() {
  const { speak } = useSpeech();
  const { whisper, transcribeAudio16k } = useLocalAi();

  const [activeCategory, setActiveCategory] =
    useState<InterviewCategoryId>('tech-product');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(
    INTERVIEW_QUESTIONS[0]!.id
  );
  const [targetSeconds, setTargetSeconds] = useState<60 | 90 | 120>(90);
  const [secondsLeft, setSecondsLeft] = useState<number>(90);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [showStarCues, setShowStarCues] = useState<boolean>(true);
  const [showSampleAnswer, setShowSampleAnswer] = useState<boolean>(false);

  // Recording & Transcript state
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isTranscribingWhisper, setIsTranscribingWhisper] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<InterviewHistoryRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // MediaRecorder refs for clean teardown
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string | null>(null);

  const {
    isSupported: speechRecSupported,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    lang: 'en-US',
    onFinalTranscript: (chunk) => {
      const cleaned = chunk.trim();
      if (!cleaned) return;
      setTranscript((prev) => (prev ? `${prev} ${cleaned}` : cleaned));
    },
  });

  const questionsInCategory = useMemo(
    () => INTERVIEW_QUESTIONS.filter((q) => q.category === activeCategory),
    [activeCategory]
  );

  const activeQuestion: InterviewQuestionItem = useMemo(
    () =>
      INTERVIEW_QUESTIONS.find((q) => q.id === selectedQuestionId) ??
      questionsInCategory[0]!,
    [questionsInCategory, selectedQuestionId]
  );

  // Load local history on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InterviewHistoryRecord[];
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const releaseMediaResources = useCallback(() => {
    if (mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore stop errors
      }
      mediaRecorderRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  // Full cleanup on unmount (tracks + Object URL)
  useEffect(() => {
    return () => {
      releaseMediaResources();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, [releaseMediaResources]);

  const stopSession = useCallback(() => {
    setIsRecording(false);
    stopListening();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, [stopListening]);

  // Countdown tick while recording
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          stopSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording, stopSession]);

  const handleSelectCategory = (cat: InterviewCategoryId) => {
    if (isRecording) stopSession();
    setActiveCategory(cat);
    const first = INTERVIEW_QUESTIONS.find((q) => q.category === cat);
    if (first) {
      handleSelectQuestion(first);
    }
  };

  const handleSelectQuestion = (q: InterviewQuestionItem) => {
    if (isRecording) stopSession();
    setSelectedQuestionId(q.id);
    setTargetSeconds(q.targetSeconds);
    setSecondsLeft(q.targetSeconds);
    setElapsedSeconds(0);
    setTranscript('');
    resetTranscript();
    setMicError(null);
    setSaveNotice(null);
    setShowSampleAnswer(false);
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      setAudioUrl(null);
    }
  };

  const handleStartRecording = async () => {
    setMicError(null);
    setSaveNotice(null);
    setTranscript('');
    resetTranscript();
    setSecondsLeft(targetSeconds);
    setElapsedSeconds(0);

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      setAudioUrl(null);
    }

    // Attempt real MediaRecorder microphone capture; fall back gracefully if unavailable
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];

        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
            audioUrlRef.current = url;
            setAudioUrl(url);

            // Optional: if user opted into Local Whisper (Package J) and browser SpeechRecognition is off/empty
            if (whisper.status === 'ready' && !speechRecSupported) {
              setIsTranscribingWhisper(true);
              void decodeAndResampleTo16kMono(blob)
                .then((pcm16k) => transcribeAudio16k(pcm16k, false))
                .then((res) => {
                  if (res.text.trim()) {
                    setTranscript(res.text.trim());
                  }
                })
                .catch(() => {
                  // Safe fallback — audio playback still works
                })
                .finally(() => setIsTranscribingWhisper(false));
            }
          }
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((t) => t.stop());
            mediaStreamRef.current = null;
          }
        };

        recorder.start(250);
      } catch {
        setMicError(
          'Không truy cập được micro trên thiết bị này. Đồng hồ vẫn chạy để bạn luyện nói và dán transcript tự chấm WPM.'
        );
      }
    } else {
      setMicError(
        'Trình duyệt không hỗ trợ ghi âm MediaRecorder — đồng hồ vẫn chạy bình thường và bạn có thể dán transcript để đo WPM.'
      );
    }

    if (speechRecSupported) {
      try {
        startListening();
      } catch {
        // Non-blocking
      }
    }

    setIsRecording(true);
  };

  const combinedTranscript = useMemo(() => {
    if (!interimTranscript.trim()) return transcript;
    return transcript
      ? `${transcript} ${interimTranscript.trim()}`
      : interimTranscript.trim();
  }, [interimTranscript, transcript]);

  const effectiveDuration = Math.max(
    1,
    elapsedSeconds > 0 ? elapsedSeconds : targetSeconds
  );

  const metrics = useMemo(
    () => analyzeInterviewSpeech(combinedTranscript, effectiveDuration),
    [combinedTranscript, effectiveDuration]
  );

  // Highlight filler words inside transcript preview
  const highlightedTranscriptNodes = useMemo(() => {
    if (!combinedTranscript.trim()) return null;
    if (metrics.fillerMatches.length === 0) return [combinedTranscript];

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    metrics.fillerMatches.forEach((m, idx) => {
      if (m.start > cursor) {
        nodes.push(combinedTranscript.slice(cursor, m.start));
      }
      nodes.push(
        <mark
          key={`${m.start}-${idx}`}
          className="rounded bg-amber-100 px-1 py-0.5 font-bold text-amber-900 dark:bg-amber-500/25 dark:text-amber-200"
        >
          {combinedTranscript.slice(m.start, m.end)}
        </mark>
      );
      cursor = m.end;
    });
    if (cursor < combinedTranscript.length) {
      nodes.push(combinedTranscript.slice(cursor));
    }
    return nodes;
  }, [combinedTranscript, metrics.fillerMatches]);

  const progressPct = Math.min(
    100,
    Math.round(((targetSeconds - secondsLeft) / targetSeconds) * 100)
  );

  // WPM gauge marker position (clamped 60..220 WPM -> 0..100%)
  const wpmMarkerPct = Math.max(
    0,
    Math.min(100, Math.round(((metrics.wpm - 60) / (220 - 60)) * 100))
  );

  const handleSaveSession = async () => {
    if (elapsedSeconds < 5 && metrics.wordCount < 10) {
      setSaveNotice(
        'Hãy nói ít nhất vài giây hoặc nhập transcript câu trả lời trước khi lưu buổi tập.'
      );
      return;
    }

    const record: InterviewHistoryRecord = {
      id: `${Date.now()}`,
      questionId: activeQuestion.id,
      questionEn: activeQuestion.questionEn,
      durationSeconds: effectiveDuration,
      wordCount: metrics.wordCount,
      wpm: metrics.wpm,
      totalFillers: metrics.totalFillers,
      fillerRatioPercent: metrics.fillerRatioPercent,
      savedAtIso: new Date().toISOString(),
    };

    const next = [record, ...history].slice(0, 25);
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }

    triggerSkyPulse('emerald');
    const score =
      metrics.paceZone === 'ideal' && metrics.fillerRatioPercent <= 4
        ? 92
        : metrics.wordCount >= 30
          ? 80
          : 72;

    try {
      await recordTargetRangeSessionAction({
        correctCount: 6,
        totalCount: 6,
        accuracyPercent: score,
        totalScore: score * 10,
      });
      setSaveNotice('Đã lưu buổi luyện phỏng vấn và cộng điểm vào nhật ký hôm nay!');
    } catch {
      setSaveNotice('Đã lưu buổi luyện phỏng vấn vào lịch sử cục bộ.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="Luyện Phỏng Vấn & Thuyết Trình · 60–120 Giây"
        badgeIcon={Mic}
        title="Phòng Tập Phỏng Vấn & Thuyết Trình 60s"
        description="Thực chiến 28 câu hỏi Công nghệ, Công sở, Học bổng & Elevator Pitch kèm khung STAR sáng theo thời gian, ghi âm nghe lại và cảm biến WPM + từ đệm (Filler-Word Radar)."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'Phỏng Vấn 60s' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <History className="h-4 w-4" strokeWidth={1.75} />
            <span>Lịch sử tập ({history.length})</span>
          </button>
        }
      />

      {/* Category Tabs + Question Picker */}
      <section className="lc-surface-2 space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(INTERVIEW_CATEGORY_META) as InterviewCategoryId[]).map(
            (catId) => {
              const meta = INTERVIEW_CATEGORY_META[catId];
              const active = activeCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => handleSelectCategory(catId)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                      : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {meta.labelVi}
                </button>
              );
            }
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {questionsInCategory.map((q, idx) => {
            const active = q.id === activeQuestion.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleSelectQuestion(q)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100'
                    : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                <p className="font-mono text-[11px] font-bold">
                  #{idx + 1} · {q.cefrLevel} · {q.targetSeconds}s
                </p>
                <p className="mt-0.5 max-w-[230px] truncate font-semibold">
                  {q.questionEn}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Collapsible Practice History */}
      {showHistory && (
        <section className="lc-surface-2 space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Lịch sử luyện phỏng vấn
            </h2>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400"
            >
              Thu gọn
            </button>
          </div>
          {history.length === 0 ? (
            <StudyEmptyState
              icon={Mic}
              compact
              title="Chưa có lượt tập nào được lưu"
              description="Bấm Bắt đầu trả lời, ghi âm 60–120 giây rồi bấm Lưu lượt tập để theo dõi tiến bộ WPM."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="lc-surface-3 flex items-center justify-between gap-3 p-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                      {item.questionEn}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {item.durationSeconds}s · {item.wpm} WPM ·{' '}
                      {item.totalFillers} từ đệm ({item.fillerRatioPercent}%)
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Xóa lượt tập"
                    onClick={() => {
                      const next = history.filter((h) => h.id !== item.id);
                      setHistory(next);
                      try {
                        window.localStorage.setItem(
                          HISTORY_STORAGE_KEY,
                          JSON.stringify(next)
                        );
                      } catch {
                        // Ignore
                      }
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main 2-Column Studio */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* LEFT (7 cols): Question, Countdown, Recorder, Progressive STAR Cues */}
        <div className="space-y-4 lg:col-span-7">
          {/* Question & Live Timer Card */}
          <article className="lc-surface-3 space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                  CEFR {activeQuestion.cefrLevel}
                </span>
                <button
                  type="button"
                  onClick={() => speak(activeQuestion.questionEn)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Nghe câu hỏi</span>
                </button>
              </div>

              {/* Duration Selector 60 / 90 / 120s */}
              <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/85 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                {([60, 90, 120] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      setTargetSeconds(sec);
                      setSecondsLeft(sec);
                      setElapsedSeconds(0);
                    }}
                    className={`rounded-lg px-2.5 py-1 font-mono tabular-nums transition ${
                      targetSeconds === sec
                        ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-heading text-lg font-extrabold leading-snug text-slate-900 sm:text-xl dark:text-slate-50">
                &ldquo;{activeQuestion.questionEn}&rdquo;
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {activeQuestion.questionVi}
              </p>
            </div>

            {/* Big Countdown + Record Controls */}
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 sm:flex-row dark:border-white/10 dark:bg-slate-900/75">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                    isRecording
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  <Clock className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-mono text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                    {formatTimer(secondsLeft)}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isRecording
                      ? `Đang ghi âm · Đã nói ${elapsedSeconds}s`
                      : `Mục tiêu trả lời ${targetSeconds} giây`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={() => void handleStartRecording()}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                  >
                    <Mic className="h-4 w-4" strokeWidth={1.75} />
                    <span>Bắt đầu trả lời</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSession}
                    className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.98]"
                  >
                    <Square className="h-4 w-4" strokeWidth={1.75} />
                    <span>Dừng &amp; Chấm ngay</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isRecording}
                  onClick={() => handleSelectQuestion(activeQuestion)}
                  aria-label="Làm lại câu này"
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {micError && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{micError}</span>
              </div>
            )}

            {/* Recorded Audio Playback */}
            {audioUrl && (
              <div className="space-y-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-400/30 dark:bg-emerald-500/10">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Nghe lại bản ghi âm của bạn
                  </span>
                  {isTranscribingWhisper && (
                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.75} />
                      Đang chép lời bằng Whisper cục bộ...
                    </span>
                  )}
                </div>
                <audio controls src={audioUrl} className="h-10 w-full" />
              </div>
            )}
          </article>

          {/* Progressive STAR Cue Cards with Toggle */}
          <article className="lc-surface-3 space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
                Khung sườn STAR (sáng dần theo tiến độ trả lời)
              </h3>
              <button
                type="button"
                role="switch"
                aria-checked={showStarCues}
                onClick={() => setShowStarCues((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  showStarCues
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {showStarCues ? (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{showStarCues ? 'Đang hiện gợi ý' : 'Chế độ thi thật (Ẩn)'}</span>
              </button>
            </div>

            {showStarCues ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {STAR_STEPS.map((st) => {
                  const isCurrent =
                    isRecording &&
                    progressPct >= st.pctStart &&
                    progressPct < st.pctEnd + (st.pctEnd === 100 ? 1 : 0);
                  const isPassed =
                    (isRecording || elapsedSeconds > 0) &&
                    progressPct >= st.pctEnd;
                  return (
                    <div
                      key={st.key}
                      className={`rounded-2xl border p-3 transition ${
                        isCurrent
                          ? 'border-emerald-500 bg-emerald-50/85 ring-1 ring-emerald-500/35 dark:border-emerald-400/70 dark:bg-emerald-500/20'
                          : isPassed
                            ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-400/25 dark:bg-emerald-500/10'
                            : 'border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-slate-800/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-700 font-mono text-[11px] text-white dark:bg-emerald-500 dark:text-emerald-950">
                            {st.code}
                          </span>
                          {st.label}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            Đang nói phần này
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {activeQuestion.starPrompts[st.key]}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                Đang ẩn khung nhắc STAR để bạn rèn phản xạ như phòng phỏng vấn thật.
              </p>
            )}

            {/* Power Phrases with Web Speech Playback */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Cụm từ ăn điểm (bấm để nghe phát âm mẫu)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {activeQuestion.powerPhrases.map((phrase) => (
                  <button
                    key={phrase.en}
                    type="button"
                    onClick={() => speak(phrase.en)}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-2.5 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/45"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {phrase.en}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {phrase.vi}
                      </p>
                    </div>
                    <Volume2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                      strokeWidth={1.75}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Sample Answer */}
            <div className="border-t border-slate-100 pt-3 dark:border-white/10">
              <button
                type="button"
                onClick={() => setShowSampleAnswer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {showSampleAnswer
                    ? 'Ẩn câu trả lời tham khảo'
                    : 'Xem & nghe câu trả lời mẫu chuẩn STAR'}
                </span>
              </button>

              {showSampleAnswer && (
                <div className="mt-2.5 space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/75">
                  <p className="text-xs leading-relaxed text-slate-800 sm:text-sm dark:text-slate-200">
                    {activeQuestion.sampleAnswerEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => speak(activeQuestion.sampleAnswerEn)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Nghe đọc câu mẫu</span>
                  </button>
                </div>
              )}
            </div>
          </article>
        </div>

        {/* RIGHT (5 cols): WPM Gauge + Filler-Word Radar + Transcript Box */}
        <div className="space-y-4 lg:col-span-5">
          {/* WPM Pace Gauge Card */}
          <article className="lc-surface-3 space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <Gauge className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cảm biến tốc độ nói (WPM)
                  </p>
                  <p className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {metrics.paceLabelVi}
                  </p>
                </div>
              </div>
              <span className="font-mono text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                {metrics.wpm}{' '}
                <span className="text-xs font-semibold text-slate-500">WPM</span>
              </span>
            </div>

            {/* Visual WPM Sweet-Spot Bar (60..220 WPM, ideal 130..160 highlighted) */}
            <div className="space-y-1.5">
              <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                {/* Ideal 130-160 zone = (130-60)/160=43.75% to (160-60)/160=62.5% */}
                <div
                  className="absolute inset-y-0 bg-emerald-500/80"
                  style={{ left: '43.75%', width: '18.75%' }}
                />
                {metrics.wordCount > 0 && (
                  <div
                    className="absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-slate-900 shadow-sm dark:border-slate-900 dark:bg-white"
                    style={{ left: `${wpmMarkerPct}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between font-mono text-[10px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                <span>&lt;110 Chậm</span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  130–160 Lý tưởng
                </span>
                <span>&gt;175 Nhanh</span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {metrics.paceTipVi}
            </p>

            {/* Filler-Word Radar Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-center dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Tổng từ
                </p>
                <p className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {metrics.wordCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-center dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Từ đệm
                </p>
                <p
                  className={`mt-0.5 font-mono text-base font-extrabold tabular-nums ${
                    metrics.totalFillers > 3
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {metrics.totalFillers}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-center dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Tỷ lệ đệm
                </p>
                <p className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {metrics.fillerRatioPercent}%
                </p>
              </div>
            </div>

            {metrics.fillerCounts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {metrics.fillerCounts.map((f) => (
                  <span
                    key={f.filler}
                    className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                  >
                    &ldquo;{f.filler}&rdquo; × {f.count}
                  </span>
                ))}
              </div>
            )}
          </article>

          {/* Transcript Input + Highlighted Filler-Word Radar */}
          <article className="lc-surface-3 space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Transcript &amp; Soi từ đệm (Filler-Word Radar)
              </h3>
              {!speechRecSupported && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300">
                  <MicOff className="h-3 w-3" strokeWidth={1.75} />
                  Nhập tay / Whisper
                </span>
              )}
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={5}
              placeholder="Lời nói của bạn sẽ tự hiện tại đây khi bật SpeechRecognition — hoặc bạn có thể dán/gõ lại câu trả lời tiếng Anh để đo WPM và tô sáng các từ đệm (um, uh, like, basically, actually, you know...)."
              className="w-full resize-y rounded-2xl border border-slate-200/90 bg-white p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
            />

            {highlightedTranscriptNodes && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-800 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bản soi từ đệm (tô vàng):
                </p>
                <p>{highlightedTranscriptNodes}</p>
              </div>
            )}

            {saveNotice && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{saveNotice}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleSaveSession()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              <span>Lưu lượt tập &amp; Ghi nhận tiến độ</span>
            </button>
          </article>
        </div>
      </div>
    </div>
  );
}

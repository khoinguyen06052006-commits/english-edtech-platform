'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Brain,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  FileText,
  Film,
  Keyboard,
  Loader2,
  Mic,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { AUTO_MY_READER_DECK_VALUE } from '@/domain/reading/custom-text-analyzer';
import {
  buildCueClozeChallenge,
  findActiveCueIndex,
  formatSecondsToClock,
  parseSubtitles,
  SAMPLE_SHADOW_CINEMA_SRT,
  SubtitleCue,
  SubtitleFormat,
} from '@/domain/media/subtitle-parser';
import { saveReaderWordToPersonalDeckAction } from '@/presentation/actions/my-reader.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';
import {
  decodeAndResampleTo16kMono,
  whisperChunksToSrt,
} from '@/lib/local-ai/audio-resampler';
import { useSpeech } from '@/presentation/hooks/useSpeech';

export interface PersonalDeckOption {
  id: string;
  title: string;
  cardsCount: number;
}

type SubtitleDisplayMode = 'full' | 'blur' | 'cloze';
type AutoPauseOption = 'off' | '1' | '2' | '3' | '4' | 'manual';

interface WordLookupState {
  word: string;
  contextSentence: string;
  loading: boolean;
  ipa: string | null;
  partOfSpeech: string | null;
  englishDefinition: string | null;
  synonyms: string[];
  meaningViInput: string;
  offlineFallback: boolean;
  saving: boolean;
  savedMessage: string | null;
  saveError: string | null;
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 0.9, 1.0, 1.25, 1.5] as const;

const AUTO_PAUSE_OPTIONS: Array<{ value: AutoPauseOption; label: string }> = [
  { value: 'off', label: 'Tắt' },
  { value: '1', label: '1s' },
  { value: '2', label: '2s' },
  { value: '3', label: '3s' },
  { value: '4', label: '4s' },
  { value: 'manual', label: 'Chờ Space' },
];

function extractLookupWord(rawToken: string): string {
  return rawToken.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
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

export function ShadowCinemaPlayer({
  personalDecks,
}: {
  personalDecks: PersonalDeckOption[];
}) {
  const { accent, toggleAccent } = useAccentPreference();
  const { whisper, loadWhisper, transcribeAudio16k } = useLocalAi();
  const { speak, stop: stopSpeech } = useSpeech({ rate: 0.95 });

  // Local media file state (STRICTLY client-side Object URL, never uploaded)
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaFileName, setMediaFileName] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<'video' | 'audio'>('video');
  const mediaFileRef = useRef<File | null>(null);
  const mediaObjectUrlRef = useRef<string | null>(null);
  const mediaElRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);

  // Local Whisper Auto-SRT state
  const [isTranscribingWhisper, setIsTranscribingWhisper] = useState(false);
  const [whisperStepLabel, setWhisperStepLabel] = useState<string | null>(null);
  const [generatedSrtContent, setGeneratedSrtContent] = useState<string | null>(
    null
  );

  // Subtitles state
  const [subtitleFileName, setSubtitleFileName] = useState<string | null>(null);
  const [subtitleFormat, setSubtitleFormat] = useState<SubtitleFormat>('unknown');
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);

  // Playback & Shadowing controls
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleDisplayMode>('full');
  const [blurPeeking, setBlurPeeking] = useState(false);

  // Loop & Auto-Pause controls
  const [loopSingleCue, setLoopSingleCue] = useState(false);
  const [loopRangeStartIdx, setLoopRangeStartIdx] = useState<number | null>(null);
  const [loopRangeEndIdx, setLoopRangeEndIdx] = useState<number | null>(null);
  const [autoPause, setAutoPause] = useState<AutoPauseOption>('off');
  const [shadowPauseNotice, setShadowPauseNotice] = useState<string | null>(null);
  const lastAutoPausedCueIdRef = useRef<number | null>(null);
  const autoResumeTimeoutRef = useRef<number | null>(null);
  const lastActiveCueIdxRef = useRef<number>(-1);

  // Active cue index (either live from media or selected preview cue when no media loaded)
  const [manualPreviewCueIdx, setManualPreviewCueIdx] = useState<number>(0);

  // Dictation Cloze state
  const [clozeInputs, setClozeInputs] = useState<Record<number, string>>({});
  const [clozeChecked, setClozeChecked] = useState(false);

  // Word Lookup & Save Popover state
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    AUTO_MY_READER_DECK_VALUE
  );
  const [lookup, setLookup] = useState<WordLookupState | null>(null);

  // Auto-scroll cue list refs
  const cueRowRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // CRITICAL: Revoke Object URL & clear timers on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (mediaObjectUrlRef.current) {
        URL.revokeObjectURL(mediaObjectUrlRef.current);
        mediaObjectUrlRef.current = null;
      }
      if (autoResumeTimeoutRef.current !== null) {
        window.clearTimeout(autoResumeTimeoutRef.current);
      }
      stopSpeech();
    };
  }, [stopSpeech]);

  const clearAutoResumeTimer = useCallback(() => {
    if (autoResumeTimeoutRef.current !== null) {
      window.clearTimeout(autoResumeTimeoutRef.current);
      autoResumeTimeoutRef.current = null;
    }
    setShadowPauseNotice(null);
  }, []);

  const handleLoadMediaFile = useCallback(
    (file: File | null) => {
      if (!file) return;
      clearAutoResumeTimer();
      // Revoke previous Object URL cleanly before creating a new one
      if (mediaObjectUrlRef.current) {
        URL.revokeObjectURL(mediaObjectUrlRef.current);
        mediaObjectUrlRef.current = null;
      }
      const nextUrl = URL.createObjectURL(file);
      mediaObjectUrlRef.current = nextUrl;
      mediaFileRef.current = file;
      setGeneratedSrtContent(null);

      const lower = file.name.toLowerCase();
      const isAudio =
        file.type.startsWith('audio/') ||
        /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(lower);

      setMediaKind(isAudio ? 'audio' : 'video');
      setMediaUrl(nextUrl);
      setMediaFileName(file.name);
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      lastAutoPausedCueIdRef.current = null;
    },
    [clearAutoResumeTimer]
  );

  const handleClearMedia = useCallback(() => {
    clearAutoResumeTimer();
    if (mediaObjectUrlRef.current) {
      URL.revokeObjectURL(mediaObjectUrlRef.current);
      mediaObjectUrlRef.current = null;
    }
    setMediaUrl(null);
    setMediaFileName(null);
    mediaFileRef.current = null;
    setGeneratedSrtContent(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [clearAutoResumeTimer]);

  const handleLoadSubtitleFile = useCallback(async (file: File | null) => {
    if (!file) return;
    setSubtitleError(null);
    try {
      const content = await file.text();
      const parsed = parseSubtitles(content);
      if (parsed.cues.length === 0) {
        setSubtitleError(
          'Không tìm thấy dòng phụ đề hợp lệ. Hãy chọn file .srt hoặc .vtt chuẩn.'
        );
        return;
      }
      setCues(parsed.cues);
      setSubtitleFormat(parsed.format);
      setSubtitleFileName(file.name);
      setLoopRangeStartIdx(null);
      setLoopRangeEndIdx(null);
      setManualPreviewCueIdx(0);
      lastAutoPausedCueIdRef.current = null;
    } catch {
      setSubtitleError('Không thể đọc file phụ đề này.');
    }
  }, []);

  const handleLoadSampleSubtitles = useCallback(() => {
    const parsed = parseSubtitles(SAMPLE_SHADOW_CINEMA_SRT);
    setCues(parsed.cues);
    setSubtitleFormat(parsed.format);
    setSubtitleFileName('sample-shadowing-demo.srt (Mẫu luyện tập)');
    setSubtitleError(null);
    setLoopRangeStartIdx(null);
    setLoopRangeEndIdx(null);
    setManualPreviewCueIdx(0);
  }, []);

  // Local Whisper Automatic SRT Generator (resamples to 16,000 Hz mono in browser!)
  const handleAutoTranscribeWithWhisper = useCallback(async () => {
    const localFile = mediaFileRef.current;
    if (!localFile || isTranscribingWhisper) return;

    setSubtitleError(null);
    setIsTranscribingWhisper(true);

    try {
      if (whisper.status !== 'ready') {
        setWhisperStepLabel('Đang tải mô hình Whisper cục bộ vào trình duyệt...');
        const loaded = await loadWhisper();
        if (!loaded) {
          setSubtitleError(
            'Không thể tải mô hình Whisper lúc này. Bạn vẫn có thể nạp file .srt/.vtt thủ công bình thường.'
          );
          return;
        }
      }

      setWhisperStepLabel('Đang giải mã & resample âm thanh về 16,000 Hz mono...');
      const pcm16k = await decodeAndResampleTo16kMono(localFile);

      setWhisperStepLabel(
        'Whisper cục bộ đang tách lời thoại & mốc thời gian (chạy trên Web Worker)...'
      );
      const result = await transcribeAudio16k(pcm16k, true);

      const fallbackChunks =
        result.chunks.length > 0
          ? result.chunks
          : result.text
            ? [
                {
                  timestamp: [0, duration > 0 ? duration : 10] as [
                    number,
                    number | null,
                  ],
                  text: result.text,
                },
              ]
            : [];

      const converted = whisperChunksToSrt(fallbackChunks, duration || undefined);
      if (converted.cues.length === 0) {
        setSubtitleError(
          'Whisper không nhận diện được lời thoại tiếng Anh rõ ràng từ tệp này.'
        );
        return;
      }

      setCues(converted.cues);
      setSubtitleFormat('srt');
      setSubtitleFileName(
        `${localFile.name.replace(/\.[^.]+$/, '')}.whisper.srt (Tạo cục bộ)`
      );
      setGeneratedSrtContent(converted.srtContent);
      setLoopRangeStartIdx(null);
      setLoopRangeEndIdx(null);
      setManualPreviewCueIdx(0);
      lastAutoPausedCueIdRef.current = null;
    } catch (err) {
      setSubtitleError(
        err instanceof Error
          ? err.message
          : 'Không thể tách phụ đề tự động từ tệp media này.'
      );
    } finally {
      setIsTranscribingWhisper(false);
      setWhisperStepLabel(null);
    }
  }, [duration, isTranscribingWhisper, loadWhisper, transcribeAudio16k, whisper.status]);

  const handleDownloadGeneratedSrt = useCallback(() => {
    if (!generatedSrtContent) return;
    const blob = new Blob([generatedSrtContent], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(mediaFileName ?? 'shadow-cinema').replace(/\.[^.]+$/, '')}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [generatedSrtContent, mediaFileName]);

  // Sync playbackRate onto media element
  useEffect(() => {
    const el = mediaElRef.current;
    if (el) {
      el.playbackRate = playbackRate;
    }
  }, [playbackRate, mediaUrl, mediaKind]);

  const liveCueIdx = useMemo(
    () => (mediaUrl ? findActiveCueIndex(cues, currentTime) : manualPreviewCueIdx),
    [cues, currentTime, manualPreviewCueIdx, mediaUrl]
  );

  const activeCueIdx = useMemo(() => {
    if (cues.length === 0) return -1;
    if (liveCueIdx >= 0) return liveCueIdx;
    // If media is in a tiny silent gap between cues, hold the most recent cue so UI stays usable
    for (let i = cues.length - 1; i >= 0; i -= 1) {
      if (currentTime >= cues[i]!.startTime) return i;
    }
    return 0;
  }, [cues, currentTime, liveCueIdx]);

  const activeCue = activeCueIdx >= 0 ? cues[activeCueIdx] ?? null : null;

  // Reset cloze inputs & blur peek when active cue changes
  useEffect(() => {
    setClozeInputs({});
    setClozeChecked(false);
    setBlurPeeking(false);
    if (activeCueIdx >= 0 && activeCueIdx !== lastActiveCueIdxRef.current) {
      lastActiveCueIdxRef.current = activeCueIdx;
      const rowEl = cueRowRefs.current.get(activeCueIdx);
      rowEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeCueIdx]);

  const activeCloze = useMemo(
    () => (activeCue ? buildCueClozeChallenge(activeCue) : null),
    [activeCue]
  );

  const seekToCue = useCallback(
    (index: number, autoPlay = true) => {
      if (cues.length === 0) return;
      const clamped = Math.max(0, Math.min(cues.length - 1, index));
      const targetCue = cues[clamped];
      if (!targetCue) return;

      clearAutoResumeTimer();
      lastAutoPausedCueIdRef.current = null;
      setManualPreviewCueIdx(clamped);

      const el = mediaElRef.current;
      if (el && mediaUrl) {
        el.currentTime = Math.max(0, targetCue.startTime + 0.01);
        setCurrentTime(targetCue.startTime);
        if (autoPlay) {
          void el.play().catch(() => {});
        }
      } else {
        // Without a local media file loaded, let learners listen via TTS on sample cues
        speak(targetCue.text, { lang: accent, rate: playbackRate });
      }
    },
    [accent, clearAutoResumeTimer, cues, mediaUrl, playbackRate, speak]
  );

  const togglePlayPause = useCallback(() => {
    const el = mediaElRef.current;
    if (!el || !mediaUrl) {
      if (activeCue) {
        speak(activeCue.text, { lang: accent, rate: playbackRate });
      }
      return;
    }

    clearAutoResumeTimer();
    if (el.paused) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [accent, activeCue, clearAutoResumeTimer, mediaUrl, playbackRate, speak]);

  const handleReplayCurrentCue = useCallback(() => {
    if (activeCueIdx >= 0) {
      seekToCue(activeCueIdx, true);
    } else if (mediaElRef.current && mediaUrl) {
      mediaElRef.current.currentTime = Math.max(0, mediaElRef.current.currentTime - 3);
      void mediaElRef.current.play().catch(() => {});
    }
  }, [activeCueIdx, mediaUrl, seekToCue]);

  // Core timeupdate loop for Single-Cue Loop, A-B Range Loop, and Auto-Pause to Shadow
  const handleMediaTimeUpdate = useCallback(() => {
    const el = mediaElRef.current;
    if (!el) return;
    const t = el.currentTime;
    setCurrentTime(t);

    if (cues.length === 0 || el.paused) return;

    // 1. A-B Range Loop takes top priority when both A and B are set
    if (
      loopRangeStartIdx !== null &&
      loopRangeEndIdx !== null &&
      cues[loopRangeStartIdx] &&
      cues[loopRangeEndIdx]
    ) {
      const startIdx = Math.min(loopRangeStartIdx, loopRangeEndIdx);
      const endIdx = Math.max(loopRangeStartIdx, loopRangeEndIdx);
      const startSec = cues[startIdx]!.startTime;
      const endSec = cues[endIdx]!.endTime;

      if (t >= endSec - 0.08) {
        el.currentTime = startSec;
        return;
      }
    }

    // 2. Single-Cue Loop
    if (loopSingleCue && activeCue && t >= activeCue.endTime - 0.08) {
      el.currentTime = activeCue.startTime;
      return;
    }

    // 3. Auto-Pause to Shadow at end of active cue
    if (autoPause !== 'off' && activeCue) {
      if (
        t >= activeCue.endTime - 0.09 &&
        t <= activeCue.endTime + 0.35 &&
        lastAutoPausedCueIdRef.current !== activeCue.id
      ) {
        lastAutoPausedCueIdRef.current = activeCue.id;
        el.pause();

        if (autoPause === 'manual') {
          setShadowPauseNotice(
            'Đã dừng cuối câu để bạn nhại lại — nhấn Space hoặc Phát để tiếp tục.'
          );
        } else {
          const waitSec = Number(autoPause);
          setShadowPauseNotice(
            `Đang dừng ${waitSec}s để bạn nhại theo câu vừa nghe...`
          );
          autoResumeTimeoutRef.current = window.setTimeout(() => {
            autoResumeTimeoutRef.current = null;
            setShadowPauseNotice(null);
            const mediaNode = mediaElRef.current;
            if (mediaNode && mediaNode.paused) {
              void mediaNode.play().catch(() => {});
            }
          }, waitSec * 1000);
        }
      }
    }
  }, [
    activeCue,
    autoPause,
    cues,
    loopRangeEndIdx,
    loopRangeStartIdx,
    loopSingleCue,
  ]);

  // Keyboard shortcuts: Space, ArrowLeft, ArrowRight, R, B
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target)) return;
      // Do not hijack keys while CommandPalette or another dialog is open
      if (document.querySelector('[role="dialog"]')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (cues.length > 0) {
          seekToCue(Math.max(0, activeCueIdx - 1), true);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (cues.length > 0) {
          seekToCue(Math.min(cues.length - 1, activeCueIdx + 1), true);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplayCurrentCue();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        setSubtitleMode((prev) => (prev === 'blur' ? 'full' : 'blur'));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCueIdx, cues.length, handleReplayCurrentCue, seekToCue, togglePlayPause]);

  // Tap any word in subtitle to pronounce + lookup dictionaryapi.dev (offline safe)
  const handleWordLookup = useCallback(
    async (rawToken: string, contextSentence: string) => {
      const cleaned = extractLookupWord(rawToken);
      if (!cleaned || cleaned.length < 2) return;

      // Pause video gently while looking up a word
      if (mediaElRef.current && !mediaElRef.current.paused) {
        mediaElRef.current.pause();
      }

      speak(cleaned, { lang: accent, rate: 0.92 });

      setLookup({
        word: cleaned,
        contextSentence,
        loading: true,
        ipa: null,
        partOfSpeech: null,
        englishDefinition: null,
        synonyms: [],
        meaningViInput: '',
        offlineFallback: false,
        saving: false,
        savedMessage: null,
        saveError: null,
      });

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setLookup((prev) =>
          prev && prev.word === cleaned
            ? {
                ...prev,
                loading: false,
                offlineFallback: true,
                englishDefinition:
                  'Đang ngoại tuyến — bạn vẫn có thể nhập nghĩa tiếng Việt và lưu thẻ khi có mạng.',
              }
            : prev
        );
        return;
      }

      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 5000);
        const res = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleaned.toLowerCase())}`,
          { signal: controller.signal }
        );
        window.clearTimeout(timer);

        if (!res.ok) {
          setLookup((prev) =>
            prev && prev.word === cleaned
              ? {
                  ...prev,
                  loading: false,
                  englishDefinition:
                    'Chưa có mục từ mở cho từ này — hãy nhập nghĩa tiếng Việt theo ngữ cảnh câu phim.',
                }
              : prev
          );
          return;
        }

        const data = (await res.json()) as Array<{
          phonetic?: string;
          phonetics?: Array<{ text?: string }>;
          meanings?: Array<{
            partOfSpeech?: string;
            definitions?: Array<{ definition?: string; synonyms?: string[] }>;
            synonyms?: string[];
          }>;
        }>;

        const first = data[0];
        const ipa =
          first?.phonetic ??
          first?.phonetics?.find((p) => p.text && p.text.trim().length > 0)?.text ??
          null;
        const firstMeaning = first?.meanings?.[0];
        const partOfSpeech = firstMeaning?.partOfSpeech ?? null;
        const englishDefinition =
          firstMeaning?.definitions?.[0]?.definition ?? null;
        const synonyms = Array.from(
          new Set([
            ...(firstMeaning?.synonyms ?? []),
            ...(firstMeaning?.definitions?.[0]?.synonyms ?? []),
          ])
        ).slice(0, 5);

        setLookup((prev) =>
          prev && prev.word === cleaned
            ? {
                ...prev,
                loading: false,
                ipa,
                partOfSpeech,
                englishDefinition,
                synonyms,
              }
            : prev
        );
      } catch {
        setLookup((prev) =>
          prev && prev.word === cleaned
            ? {
                ...prev,
                loading: false,
                offlineFallback: true,
                englishDefinition:
                  'Không kết nối được từ điển mở — bạn vẫn có thể tự ghi nghĩa tiếng Việt và lưu ngay.',
              }
            : prev
        );
      }
    },
    [accent, speak]
  );

  const handleSaveLookupWord = async () => {
    if (!lookup || lookup.saving) return;
    const meaning =
      lookup.meaningViInput.trim() ||
      lookup.englishDefinition?.slice(0, 220) ||
      `Từ vựng học từ Shadow Cinema (${lookup.word})`;

    setLookup((prev) =>
      prev ? { ...prev, saving: true, saveError: null, savedMessage: null } : prev
    );

    const res = await saveReaderWordToPersonalDeckAction({
      word: lookup.word,
      meaningVi: meaning,
      ipa: lookup.ipa,
      partOfSpeech: lookup.partOfSpeech,
      exampleSentence: lookup.contextSentence.slice(0, 480),
      synonyms: lookup.synonyms,
      deckId: selectedDeckId,
    });

    if (!res.ok) {
      setLookup((prev) =>
        prev
          ? {
              ...prev,
              saving: false,
              saveError: res.error ?? 'Không thể lưu thẻ lúc này.',
            }
          : prev
      );
      return;
    }

    setLookup((prev) =>
      prev
        ? {
            ...prev,
            saving: false,
            savedMessage: res.alreadyExists
              ? `Từ "${lookup.word}" đã có trong bộ "${res.deckTitle}".`
              : `Đã lưu "${lookup.word}" vào bộ "${res.deckTitle}"!`,
          }
        : prev
    );
  };

  const renderClickableSubtitleTokens = (text: string, size: 'lg' | 'sm') => {
    const parts = text.split(/(\s+)/);
    return parts.map((token, idx) => {
      if (/^\s+$/.test(token)) {
        return <React.Fragment key={idx}>{token}</React.Fragment>;
      }
      const cleanWord = extractLookupWord(token);
      if (cleanWord.length < 2) {
        return <span key={idx}>{token}</span>;
      }
      return (
        <button
          key={`${idx}-${token}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleWordLookup(token, text);
          }}
          className={`inline rounded-md px-0.5 transition hover:bg-indigo-500/25 hover:text-indigo-200 ${
            size === 'lg'
              ? 'underline decoration-white/20 decoration-dotted underline-offset-4'
              : 'hover:text-indigo-600 dark:hover:text-indigo-300'
          }`}
          title={`Bấm để nghe & tra từ "${cleanWord}"`}
        >
          {token}
        </button>
      );
    });
  };

  const hasAbLoop =
    loopRangeStartIdx !== null &&
    loopRangeEndIdx !== null &&
    cues[loopRangeStartIdx] &&
    cues[loopRangeEndIdx];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Film className="h-3.5 w-3.5" />
                Shadow Cinema · 100% Phát Cục Bộ Trên Trình Duyệt
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Không upload lên server · Zero AI Key
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🎬 Rạp Phim Shadowing Cục Bộ
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Mở video/podcast (`.mp4`, `.webm`, `.mp3`, `.wav`, `.m4a`) cùng phụ đề `.srt` / `.vtt` ngay từ máy tính của bạn. Lặp đoạn A–B, tự dừng sau từng câu để nhại giọng, làm mờ phụ đề, điền từ Cloze và chạm lưu từ vựng vào Flashcard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleAccent}
              className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-extrabold text-slate-700 transition hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
              title="Đổi giọng mẫu khi bấm tra từ"
            >
              Giọng tra từ: {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
            </button>
            {cues.length === 0 && (
              <button
                type="button"
                onClick={handleLoadSampleSubtitles}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Nạp phụ đề mẫu thử ngay
              </button>
            )}
          </div>
        </div>

        {/* File Pickers Strip */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-indigo-300/90 bg-indigo-50/50 px-4 py-3 transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-400/35 dark:bg-slate-800/75 dark:hover:border-indigo-400/60">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                {mediaKind === 'audio' && mediaUrl ? (
                  <FileAudio className="h-5 w-5" />
                ) : (
                  <Upload className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  {mediaFileName
                    ? mediaFileName
                    : '1. Chọn Video hoặc Audio trên máy'}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Hỗ trợ .mp4, .webm, .mp3, .wav, .m4a (URL.createObjectURL)
                </p>
              </div>
            </div>
            <input
              type="file"
              accept="video/mp4,video/webm,video/ogg,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,.mp4,.webm,.mp3,.wav,.m4a"
              className="hidden"
              onChange={(e) => handleLoadMediaFile(e.target.files?.[0] ?? null)}
            />
            {mediaUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleClearMedia();
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                title="Gỡ file & giải phóng bộ nhớ"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <label className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-emerald-300/90 bg-emerald-50/50 px-4 py-3 transition hover:border-emerald-400 hover:bg-emerald-50 dark:border-emerald-400/35 dark:bg-slate-800/75 dark:hover:border-emerald-400/60">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                  {subtitleFileName
                    ? `${subtitleFileName} (${cues.length} câu · ${subtitleFormat.toUpperCase()})`
                    : '2. Chọn file phụ đề (.srt hoặc .vtt)'}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Tự lọc thẻ HTML, chuẩn hóa mốc giờ &amp; đồng bộ dòng câu
                </p>
              </div>
            </div>
            <input
              type="file"
              accept=".srt,.vtt,text/plain"
              className="hidden"
              onChange={(e) =>
                void handleLoadSubtitleFile(e.target.files?.[0] ?? null)
              }
            />
          </label>
        </div>

        {subtitleError && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
            {subtitleError}
          </p>
        )}

        {/* Local Whisper Auto-Subtitle Toolbar when local media is loaded */}
        {mediaUrl && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-purple-200/80 bg-purple-50/60 px-4 py-3 dark:border-purple-400/35 dark:bg-purple-500/10">
            <div className="flex items-center gap-2 text-xs">
              <Brain className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-300" />
              <div>
                <p className="font-extrabold text-slate-900 dark:text-white">
                  Chưa có file .srt? Dùng Whisper cục bộ tự tách phụ đề 16kHz (0 API Key)
                </p>
                {whisperStepLabel && (
                  <p className="mt-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-200">
                    {whisperStepLabel}
                    {whisper.status === 'loading'
                      ? ` (${whisper.progressPercent}%)`
                      : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isTranscribingWhisper}
                onClick={() => void handleAutoTranscribeWithWhisper()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-purple-700 disabled:opacity-50"
              >
                {isTranscribingWhisper ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                {isTranscribingWhisper
                  ? 'Đang tách phụ đề...'
                  : '🎙 Tự tách phụ đề bằng Whisper cục bộ'}
              </button>

              {generatedSrtContent && (
                <button
                  type="button"
                  onClick={handleDownloadGeneratedSrt}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải file .srt về máy
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Main Two-Column Cinema Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (8 cols): Media Stage + Interactive Subtitle Stage + Shadow Controls */}
        <div className="space-y-4 lg:col-span-8">
          {/* Media Stage */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-950 shadow-xl dark:border-white/10">
            <div className="relative flex min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950/60 to-slate-950 sm:min-h-[340px]">
              {mediaUrl ? (
                mediaKind === 'video' ? (
                  <video
                    ref={(node) => {
                      mediaElRef.current = node;
                    }}
                    src={mediaUrl}
                    controls
                    playsInline
                    onTimeUpdate={handleMediaTimeUpdate}
                    onPlay={() => {
                      clearAutoResumeTimer();
                      setIsPlaying(true);
                    }}
                    onPause={() => setIsPlaying(false)}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration || 0);
                      e.currentTarget.playbackRate = playbackRate;
                    }}
                    className="max-h-[420px] w-full bg-black object-contain"
                  />
                ) : (
                  <div className="flex w-full flex-col items-center gap-5 px-6 py-10 text-center">
                    <div
                      className={`flex h-24 w-24 items-center justify-center rounded-full border-2 border-indigo-400/50 bg-indigo-500/20 text-indigo-200 shadow-lg ${
                        isPlaying ? 'animate-pulse' : ''
                      }`}
                    >
                      <FileAudio className="h-11 w-11" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">
                        {mediaFileName}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-400">
                        {formatSecondsToClock(currentTime)} /{' '}
                        {formatSecondsToClock(duration)} · {playbackRate}x
                      </p>
                    </div>
                    <audio
                      ref={(node) => {
                        mediaElRef.current = node;
                      }}
                      src={mediaUrl}
                      controls
                      onTimeUpdate={handleMediaTimeUpdate}
                      onPlay={() => {
                        clearAutoResumeTimer();
                        setIsPlaying(true);
                      }}
                      onPause={() => setIsPlaying(false)}
                      onLoadedMetadata={(e) => {
                        setDuration(e.currentTarget.duration || 0);
                        e.currentTarget.playbackRate = playbackRate;
                      }}
                      className="w-full max-w-lg"
                    />
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-indigo-300">
                    <Film className="h-8 w-8" />
                  </div>
                  <p className="text-sm font-extrabold text-white">
                    Chưa nạp file Video / Audio cục bộ
                  </p>
                  <p className="max-w-md text-xs text-slate-400">
                    Chọn 1 file phim, TED talk hoặc podcast từ máy tính ở ô phía trên — hoặc bấm{' '}
                    <strong>“Nạp phụ đề mẫu thử ngay”</strong> để tập đọc nhại cùng giọng mẫu trình duyệt.
                  </p>
                </div>
              )}

              {/* Shadow Auto-Pause Floating Status Banner */}
              {shadowPauseNotice && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/50 bg-slate-900/90 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg backdrop-blur-md">
                  🎙️ {shadowPauseNotice}
                </div>
              )}
            </div>

            {/* Active Subtitle Interactive Bar (3 Modes: Full / Blur / Dictation Cloze) */}
            <div className="border-t border-white/10 bg-slate-900/95 px-5 py-4 text-center">
              {activeCue ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-slate-400">
                    <span className="font-mono text-indigo-300">
                      #{activeCue.id} · {formatSecondsToClock(activeCue.startTime)} →{' '}
                      {formatSecondsToClock(activeCue.endTime)}
                    </span>
                    <span>·</span>
                    <span>Bấm vào bất kỳ từ nào để nghe &amp; tra nghĩa</span>
                  </div>

                  {subtitleMode === 'full' && (
                    <p className="text-base font-bold leading-relaxed text-white sm:text-lg">
                      {renderClickableSubtitleTokens(activeCue.text, 'lg')}
                    </p>
                  )}

                  {subtitleMode === 'blur' && (
                    <div
                      onClick={() => setBlurPeeking((v) => !v)}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-slate-800/70 px-4 py-3 transition"
                      title="Rê chuột hoặc bấm để hiện phụ đề"
                    >
                      <p
                        className={`text-base font-bold leading-relaxed text-white transition duration-200 sm:text-lg ${
                          blurPeeking
                            ? 'blur-0'
                            : 'blur-[7px] hover:blur-0'
                        }`}
                      >
                        {renderClickableSubtitleTokens(activeCue.text, 'lg')}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-400">
                        {blurPeeking
                          ? 'Đang hiện chữ (bấm lại để làm mờ)'
                          : 'Phụ đề đang làm mờ — rê chuột hoặc bấm vào khung để xem'}
                      </p>
                    </div>
                  )}

                  {subtitleMode === 'cloze' && activeCloze && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setClozeChecked(true);
                      }}
                      className="space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-center gap-y-2 text-base font-bold leading-relaxed text-white sm:text-lg">
                        {activeCloze.segments.map((seg, i) => {
                          if (seg.type === 'text') {
                            return (
                              <span key={i} className="whitespace-pre-wrap">
                                {seg.content}
                              </span>
                            );
                          }
                          const bIdx = seg.blankIndex ?? 0;
                          const val = clozeInputs[bIdx] ?? '';
                          const isCorrect =
                            val.trim().toLowerCase() ===
                            (seg.answer ?? '').trim().toLowerCase();
                          return (
                            <input
                              key={i}
                              type="text"
                              value={val}
                              onChange={(e) => {
                                setClozeChecked(false);
                                setClozeInputs((prev) => ({
                                  ...prev,
                                  [bIdx]: e.target.value,
                                }));
                              }}
                              placeholder={`${seg.answer?.[0] ?? ''}... (${seg.answer?.length ?? 0})`}
                              style={{
                                width: `${Math.max(7, (seg.answer?.length ?? 5) + 3)}ch`,
                              }}
                              className={`mx-1 rounded-lg border px-2 py-0.5 text-center font-mono text-sm font-extrabold outline-none transition ${
                                clozeChecked
                                  ? isCorrect
                                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                                    : 'border-rose-400 bg-rose-500/25 text-rose-200'
                                  : 'border-indigo-400/50 bg-slate-800 text-white focus:border-indigo-300'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="submit"
                          className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-emerald-500"
                        >
                          Kiểm tra điền từ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const filled: Record<number, string> = {};
                            activeCloze.answers.forEach((ans, idx) => {
                              filled[idx] = ans;
                            });
                            setClozeInputs(filled);
                            setClozeChecked(true);
                          }}
                          className="rounded-xl border border-white/15 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                        >
                          Hiện đáp án
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <p className="text-xs font-medium text-slate-400">
                  Nạp file phụ đề `.srt` / `.vtt` để hiện dòng thoại đồng bộ tại đây.
                </p>
              )}
            </div>
          </div>

          {/* Transport, Speed, Loop A-B, Auto-Pause & Subtitle Mode Control Panel */}
          <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            {/* Primary Transport & Loop Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => seekToCue(Math.max(0, activeCueIdx - 1), true)}
                  disabled={cues.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
                  title="Câu trước (←)"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  Trước
                </button>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
                  title="Phát / Tạm dừng (Space)"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Phát
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReplayCurrentCue}
                  disabled={cues.length === 0 && !mediaUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
                  title="Lặp lại câu hiện tại (R)"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Nghe lại (R)
                </button>

                <button
                  type="button"
                  onClick={() =>
                    seekToCue(Math.min(cues.length - 1, activeCueIdx + 1), true)
                  }
                  disabled={cues.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
                  title="Câu tiếp (→)"
                >
                  Sau
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Loop Cue / A-B Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLoopSingleCue((v) => !v)}
                  disabled={cues.length === 0}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                    loopSingleCue
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  Lặp 1 câu
                </button>

                <button
                  type="button"
                  disabled={activeCueIdx < 0}
                  onClick={() => setLoopRangeStartIdx(activeCueIdx)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-extrabold transition disabled:opacity-40 ${
                    loopRangeStartIdx !== null
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  A{loopRangeStartIdx !== null ? `: #${loopRangeStartIdx + 1}` : ''}
                </button>

                <button
                  type="button"
                  disabled={activeCueIdx < 0}
                  onClick={() => setLoopRangeEndIdx(activeCueIdx)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-extrabold transition disabled:opacity-40 ${
                    loopRangeEndIdx !== null
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  B{loopRangeEndIdx !== null ? `: #${loopRangeEndIdx + 1}` : ''}
                </button>

                {(loopRangeStartIdx !== null || loopRangeEndIdx !== null) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoopRangeStartIdx(null);
                      setLoopRangeEndIdx(null);
                    }}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-[11px] font-bold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200"
                    title="Xóa đoạn lặp A–B"
                  >
                    Xóa A–B
                  </button>
                )}
              </div>
            </div>

            {hasAbLoop && (
              <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                🔁 Đang lặp đoạn A–B: từ câu #
                {Math.min(loopRangeStartIdx!, loopRangeEndIdx!) + 1} đến câu #
                {Math.max(loopRangeStartIdx!, loopRangeEndIdx!) + 1}.
              </p>
            )}

            {/* Subtitle Mode, Speed, and Auto-Pause Controls */}
            <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3 dark:border-white/10">
              {/* 3 Subtitle Modes */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Chế độ phụ đề (B)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'full', label: 'Đầy đủ', icon: Eye },
                      { id: 'blur', label: 'Làm mờ', icon: EyeOff },
                      { id: 'cloze', label: 'Điền từ', icon: Keyboard },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSubtitleMode(m.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                          subtitleMode === m.id
                            ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                            : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Playback Speed */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tốc độ phát
                </p>
                <div className="flex flex-wrap gap-1">
                  {PLAYBACK_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackRate(spd)}
                      className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-extrabold transition ${
                        playbackRate === spd
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto-Pause to Shadow */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tự dừng nhại lại
                </p>
                <div className="flex flex-wrap gap-1">
                  {AUTO_PAUSE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        clearAutoResumeTimer();
                        setAutoPause(opt.value);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                        autoPause === opt.value
                          ? 'border-purple-400 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Keyboard Shortcuts Hint Strip */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Phím tắt:
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-white/10 dark:bg-slate-800">
                <kbd className="font-mono font-bold">Space</kbd> Phát/Dừng
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-white/10 dark:bg-slate-800">
                <kbd className="font-mono font-bold">← / →</kbd> Câu trước/sau
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-white/10 dark:bg-slate-800">
                <kbd className="font-mono font-bold">R</kbd> Lặp câu hiện tại
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-white/10 dark:bg-slate-800">
                <kbd className="font-mono font-bold">B</kbd> Ẩn/Hiện phụ đề
              </span>
            </div>
          </div>

          {/* Interactive Word Lookup & Save Card Panel */}
          {lookup && (
            <div className="rounded-3xl border border-indigo-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md dark:border-indigo-400/35 dark:bg-slate-900/85">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {lookup.word}
                    </h3>
                    {lookup.ipa && (
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {lookup.ipa}
                      </span>
                    )}
                    {lookup.partOfSpeech && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {lookup.partOfSpeech}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => speak(lookup.word, { lang: accent, rate: 0.9 })}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe mẫu
                    </button>
                  </div>

                  {lookup.loading ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang tra từ điển mở dictionaryapi.dev...
                    </p>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {lookup.englishDefinition}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                    Ngữ cảnh: “{lookup.contextSentence}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setLookup(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  aria-label="Đóng khung tra từ"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-12">
                <input
                  type="text"
                  value={lookup.meaningViInput}
                  onChange={(e) =>
                    setLookup((prev) =>
                      prev ? { ...prev, meaningViInput: e.target.value } : prev
                    )
                  }
                  placeholder="Nhập nghĩa tiếng Việt ngắn gọn (hoặc để trống dùng định nghĩa Anh)..."
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400 sm:col-span-5 dark:border-white/10 dark:bg-slate-800/80 dark:text-white"
                />

                <select
                  value={selectedDeckId}
                  onChange={(e) => setSelectedDeckId(e.target.value)}
                  aria-label="Chọn bộ Flashcard lưu từ"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 sm:col-span-4 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-100"
                >
                  <option value={AUTO_MY_READER_DECK_VALUE}>
                    My Reader Vocab (Mặc định)
                  </option>
                  {personalDecks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.cardsCount} thẻ)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={lookup.saving}
                  onClick={() => void handleSaveLookupWord()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50 sm:col-span-3"
                >
                  {lookup.saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  )}
                  + Lưu Flashcard
                </button>
              </div>

              {lookup.savedMessage && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {lookup.savedMessage}
                </p>
              )}
              {lookup.saveError && (
                <p className="mt-2.5 text-xs font-bold text-rose-600 dark:text-rose-300">
                  {lookup.saveError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (4 cols): Real-Time Synchronized Subtitle Script */}
        <aside className="flex max-h-[680px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-white/10">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Kịch bản phụ đề đồng bộ
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {cues.length > 0
                  ? `${cues.length} câu · Bấm câu bất kỳ để tua tới đúng giây`
                  : 'Chưa nạp file .srt / .vtt'}
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {cues.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 px-4 text-center dark:border-white/10">
                <FileText className="h-7 w-7 text-slate-400" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Kéo thả hoặc chọn file <strong>.srt</strong> / <strong>.vtt</strong> để hiển thị toàn bộ kịch bản tại đây.
                </p>
              </div>
            ) : (
              cues.map((cue, idx) => {
                const isActive = idx === activeCueIdx;
                const inAbRange =
                  hasAbLoop &&
                  idx >= Math.min(loopRangeStartIdx!, loopRangeEndIdx!) &&
                  idx <= Math.max(loopRangeStartIdx!, loopRangeEndIdx!);

                return (
                  <div
                    key={cue.id}
                    ref={(node) => {
                      if (node) {
                        cueRowRefs.current.set(idx, node);
                      } else {
                        cueRowRefs.current.delete(idx);
                      }
                    }}
                    onClick={() => seekToCue(idx, true)}
                    className={`cursor-pointer rounded-2xl border p-3 transition ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-50/90 shadow-xs dark:border-indigo-400/60 dark:bg-indigo-500/20'
                        : inAbRange
                          ? 'border-amber-300/80 bg-amber-50/60 dark:border-amber-400/35 dark:bg-amber-500/10'
                          : 'border-slate-200/70 bg-slate-50/60 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                        #{cue.id} · {formatSecondsToClock(cue.startTime)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLoopRangeStartIdx(idx);
                          }}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black transition ${
                            loopRangeStartIdx === idx
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-200/80 text-slate-600 hover:bg-amber-200 dark:bg-slate-900/70 dark:text-slate-300'
                          }`}
                          title="Đặt điểm bắt đầu lặp A"
                        >
                          A
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLoopRangeEndIdx(idx);
                          }}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black transition ${
                            loopRangeEndIdx === idx
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-200/80 text-slate-600 hover:bg-amber-200 dark:bg-slate-900/70 dark:text-slate-300'
                          }`}
                          title="Đặt điểm kết thúc lặp B"
                        >
                          B
                        </button>
                      </div>
                    </div>

                    <p
                      className={`text-xs leading-relaxed ${
                        isActive
                          ? 'font-bold text-slate-900 dark:text-white'
                          : 'font-medium text-slate-700 dark:text-slate-300'
                      } ${
                        subtitleMode === 'blur' && !isActive
                          ? 'blur-[4px] hover:blur-0'
                          : ''
                      }`}
                    >
                      {renderClickableSubtitleTokens(cue.text, 'sm')}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

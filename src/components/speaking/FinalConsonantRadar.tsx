'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Info,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  AcousticFrameMetrics,
  analyzeFinalConsonantTrail,
  calibrateNoiseFloorFromFrames,
  computeAcousticFrameMetrics,
  DEFAULT_NOISE_FLOOR,
  FINAL_CONSONANT_WORDS,
  FinalConsonantAnalysisResult,
  FinalConsonantCategory,
  FinalConsonantWord,
  NoiseFloorBaseline,
} from '@/domain/audio/fft-burst-detector';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';

interface FinalConsonantRadarProps {
  /** Optional suggested word strings (e.g. from Connected Speech Morph) to highlight first */
  suggestedWords?: string[];
  /** Compact mode when embedded inside a drawer or side panel */
  compact?: boolean;
}

const FFT_SIZE = 2048;

export function FinalConsonantRadar({
  suggestedWords,
  compact = false,
}: FinalConsonantRadarProps) {
  const { accent, setAccent } = useAccentPreference();
  const { speak, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.84,
  });

  const [categoryFilter, setCategoryFilter] = useState<'all' | FinalConsonantCategory>('all');
  const [selectedWordId, setSelectedWordId] = useState<string>(() => {
    if (suggestedWords && suggestedWords.length > 0) {
      const lower = suggestedWords.map((w) => w.toLowerCase());
      const match = FINAL_CONSONANT_WORDS.find((w) =>
        lower.includes(w.word.toLowerCase())
      );
      if (match) return match.id;
    }
    return FINAL_CONSONANT_WORDS[0]!.id;
  });

  // Update selection when suggestedWords change from parent (e.g. switching lesson)
  useEffect(() => {
    if (!suggestedWords || suggestedWords.length === 0) return;
    const lower = suggestedWords.map((w) => w.toLowerCase());
    const match = FINAL_CONSONANT_WORDS.find((w) =>
      lower.includes(w.word.toLowerCase())
    );
    if (match) {
      setSelectedWordId(match.id);
    }
  }, [suggestedWords]);

  const filteredWords = useMemo(() => {
    if (categoryFilter === 'all') return FINAL_CONSONANT_WORDS;
    return FINAL_CONSONANT_WORDS.filter((w) => w.category === categoryFilter);
  }, [categoryFilter]);

  const selectedWord: FinalConsonantWord = useMemo(() => {
    return (
      FINAL_CONSONANT_WORDS.find((w) => w.id === selectedWordId) ??
      FINAL_CONSONANT_WORDS[0]!
    );
  }, [selectedWordId]);

  const [listening, setListening] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [noiseFloor, setNoiseFloor] = useState<NoiseFloorBaseline>(DEFAULT_NOISE_FLOOR);
  const [analysis, setAnalysis] = useState<FinalConsonantAnalysisResult | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<{
    rmsPct: number;
    sibilantPct: number;
    burstPct: number;
    peakFreqHz: number;
  }>({
    rmsPct: 0,
    sibilantPct: 0,
    burstPct: 0,
    peakFreqHz: 0,
  });
  const [passedIds, setPassedIds] = useState<string[]>([]);

  // Audio & Canvas refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const frameBufferRef = useRef<AcousticFrameMetrics[]>([]);
  const rmsTrailRef = useRef<number[]>([]);
  const calibratingRef = useRef(false);
  const calibFramesRef = useRef<AcousticFrameMetrics[]>([]);
  const calibStartMsRef = useRef(0);
  const noiseFloorRef = useRef(noiseFloor);
  noiseFloorRef.current = noiseFloor;

  const selectedWordRef = useRef(selectedWord);
  selectedWordRef.current = selectedWord;

  const speechActiveRef = useRef(false);
  const speechPeakMsRef = useRef(0);
  const lastUiSyncMsRef = useRef(0);

  // Strict audio & RAF teardown
  const stopAudioEngine = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore close errors
      }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    calibratingRef.current = false;
    speechActiveRef.current = false;
    setCalibrating(false);
    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudioEngine();
    };
  }, [stopAudioEngine]);

  const drawSpectrumCanvas = useCallback(
    (
      freqData: Uint8Array,
      sampleRate: number,
      rmsTrail: number[],
      baseline: NoiseFloorBaseline
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 640;
      const cssH = canvas.clientHeight || 210;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Dark Aurora Canvas background
      const bg = ctx.createLinearGradient(0, 0, 0, cssH);
      bg.addColorStop(0, '#070c18');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      const padLeft = 10;
      const padRight = 10;
      const padBottom = 22;
      const plotW = cssW - padLeft - padRight;
      const plotH = cssH - padBottom - 10;
      const spectrumBottom = cssH - padBottom;

      // Target Band Highlights: 2-5 kHz (Stop Burst) & 4-8 kHz (Sibilant)
      const freqToX = (hz: number) => padLeft + (hz / 10000) * plotW;

      // 2-5 kHz Burst Zone
      const bX1 = freqToX(2000);
      const bX2 = freqToX(5000);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
      ctx.fillRect(bX1, 10, bX2 - bX1, plotH);

      // 4-8 kHz Sibilant Zone
      const sX1 = freqToX(4000);
      const sX2 = freqToX(8000);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.fillRect(sX1, 10, sX2 - sX1, plotH);

      // Band top labels
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(192, 132, 252, 0.9)';
      ctx.fillText('2–5 kHz · Âm bật (/t,d,k,p/)', (bX1 + bX2) / 2, 21);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.95)';
      ctx.fillText('4–8 kHz · Âm xì (/s,z,ʃ/)', (sX1 + sX2) / 2, 34);

      // Frequency Grid Ticks (0 - 10 kHz)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = '600 10px monospace';
      for (let khz = 0; khz <= 10; khz += 2) {
        const gx = freqToX(khz * 1000);
        ctx.beginPath();
        ctx.moveTo(gx, 10);
        ctx.lineTo(gx, spectrumBottom);
        ctx.stroke();
        ctx.fillText(`${khz}k`, gx, cssH - 7);
      }

      // 0-10 kHz Real-Time FFT Spectrum Bars
      const hzPerBin = sampleRate / FFT_SIZE;
      const maxBin = Math.min(freqData.length - 1, Math.floor(10000 / hzPerBin));
      const barCount = 72;
      const barWidth = Math.max(2, plotW / barCount - 1.5);

      for (let i = 0; i < barCount; i += 1) {
        const binStart = Math.max(1, Math.floor((i / barCount) * maxBin));
        const binEnd = Math.max(binStart, Math.floor(((i + 1) / barCount) * maxBin));
        let sum = 0;
        let cnt = 0;
        for (let b = binStart; b <= binEnd; b += 1) {
          sum += freqData[b]! / 255;
          cnt += 1;
        }
        const avg = cnt > 0 ? sum / cnt : 0;
        const barFreq = ((binStart + binEnd) / 2) * hzPerBin;
        const barH = Math.max(2, avg * (plotH - 36));
        const bx = padLeft + (i / barCount) * plotW;

        if (barFreq >= 4000 && barFreq <= 8000) {
          ctx.fillStyle = avg > baseline.sibilantFloor * 1.9 ? '#34d399' : '#0ea5e9';
        } else if (barFreq >= 2000 && barFreq < 4000) {
          ctx.fillStyle = avg > baseline.burstFloor * 1.8 ? '#c084fc' : '#6366f1';
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        }

        ctx.fillRect(bx, spectrumBottom - barH, barWidth, barH);
      }

      // Noise floor indicator horizontal dashed line
      const floorY =
        spectrumBottom - Math.min(0.4, baseline.sibilantFloor * 1.9) * (plotH - 36);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.beginPath();
      ctx.moveTo(padLeft, floorY);
      ctx.lineTo(padLeft + plotW, floorY);
      ctx.stroke();
      ctx.setLineDash([]);

      // RMS Amplitude Envelope Trail overlay (top strip)
      if (rmsTrail.length > 2) {
        ctx.beginPath();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        const trailTop = 44;
        const trailAmp = 34;
        for (let i = 0; i < rmsTrail.length; i += 1) {
          const tx = padLeft + (i / Math.max(1, rmsTrail.length - 1)) * plotW;
          const ty = trailTop + trailAmp - Math.min(1, rmsTrail[i]! * 3.5) * trailAmp;
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.stroke();
      }

      ctx.restore();
    },
    []
  );

  const startAudioEngine = useCallback(
    async (runCalibrationFirst = false) => {
      setMicError(null);
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setMicError(
          'Trình duyệt không hỗ trợ truy cập Micro (getUserMedia). Hãy dùng Chrome hoặc Edge trên HTTPS / localhost.'
        );
        return;
      }

      stopAudioEngine();

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (err) {
          setMicError(
            err instanceof Error
              ? `Không thể mở Micro: ${err.message}. Hãy cấp quyền Micro cho trang web.`
              : 'Không thể mở Micro. Vui lòng kiểm tra quyền truy cập Micro.'
          );
          return;
        }
      }

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;

      if (!AudioCtxCtor) {
        stream.getTracks().forEach((t) => t.stop());
        setMicError('Trình duyệt không hỗ trợ Web Audio API.');
        return;
      }

      const ctx = new AudioCtxCtor();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.6;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      frameBufferRef.current = [];
      rmsTrailRef.current = [];
      speechActiveRef.current = false;
      speechPeakMsRef.current = 0;

      if (runCalibrationFirst) {
        calibratingRef.current = true;
        calibFramesRef.current = [];
        calibStartMsRef.current = performance.now();
        setCalibrating(true);
        setCalibrationProgress(0);
      }

      setListening(true);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);

      const tick = (now: number) => {
        if (!analyserRef.current || !audioCtxRef.current) return;
        rafRef.current = window.requestAnimationFrame(tick);

        analyserRef.current.getByteFrequencyData(freqData);
        analyserRef.current.getByteTimeDomainData(timeData);

        const metrics = computeAcousticFrameMetrics(
          freqData,
          timeData,
          audioCtxRef.current.sampleRate,
          FFT_SIZE,
          now
        );

        rmsTrailRef.current.push(metrics.rms);
        if (rmsTrailRef.current.length > 90) {
          rmsTrailRef.current.shift();
        }

        drawSpectrumCanvas(
          freqData,
          audioCtxRef.current.sampleRate,
          rmsTrailRef.current,
          noiseFloorRef.current
        );

        // Mode A: 1-second Silence Noise Floor Calibration
        if (calibratingRef.current) {
          calibFramesRef.current.push(metrics);
          const elapsed = now - calibStartMsRef.current;
          setCalibrationProgress(Math.min(100, Math.round((elapsed / 1000) * 100)));
          if (elapsed >= 1000) {
            const calibrated = calibrateNoiseFloorFromFrames(calibFramesRef.current);
            noiseFloorRef.current = calibrated;
            setNoiseFloor(calibrated);
            calibratingRef.current = false;
            setCalibrating(false);
            frameBufferRef.current = [];
          }
          return;
        }

        // Mode B: Rolling ~1.4s speech + trailing 420ms final-consonant detector
        const buf = frameBufferRef.current;
        buf.push(metrics);
        const cutoff = now - 1400;
        while (buf.length > 0 && buf[0]!.timestampMs < cutoff) {
          buf.shift();
        }

        const speechStartThresh = Math.max(
          0.045,
          noiseFloorRef.current.rmsFloor * 2.3
        );
        if (metrics.rms >= speechStartThresh) {
          if (!speechActiveRef.current) {
            speechActiveRef.current = true;
            speechPeakMsRef.current = now;
          } else if (metrics.rms >= speechStartThresh * 1.15) {
            speechPeakMsRef.current = now;
          }
        }

        // Trigger evaluation ~430ms after vowel peak settles (or continuously while speaking)
        if (
          speechActiveRef.current &&
          now - speechPeakMsRef.current >= 420
        ) {
          const result = analyzeFinalConsonantTrail(
            buf,
            noiseFloorRef.current,
            selectedWordRef.current.category
          );
          setAnalysis(result);
          if (result.matchedTarget) {
            const wid = selectedWordRef.current.id;
            setPassedIds((prev) => (prev.includes(wid) ? prev : [...prev, wid]));
          }
          speechActiveRef.current = false;
          // Keep tiny tail so next word evaluates cleanly
          frameBufferRef.current = buf.slice(-4);
        }

        // Throttled telemetry meter (~10Hz)
        if (now - lastUiSyncMsRef.current >= 100) {
          lastUiSyncMsRef.current = now;
          setLiveTelemetry({
            rmsPct: Math.min(100, Math.round(metrics.rms * 320)),
            sibilantPct: Math.min(100, Math.round(metrics.sibilantEnergy * 240)),
            burstPct: Math.min(100, Math.round(metrics.burstEnergy * 240)),
            peakFreqHz: metrics.peakFreqHz,
          });
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [drawSpectrumCanvas, stopAudioEngine]
  );

  const handleCalibrateRoom = useCallback(() => {
    if (listening) {
      calibratingRef.current = true;
      calibFramesRef.current = [];
      calibStartMsRef.current = performance.now();
      setCalibrating(true);
      setCalibrationProgress(0);
      setAnalysis(null);
    } else {
      void startAudioEngine(true);
    }
  }, [listening, startAudioEngine]);

  const handleSelectWord = (word: FinalConsonantWord) => {
    setSelectedWordId(word.id);
    setAnalysis(null);
    frameBufferRef.current = [];
    speechActiveRef.current = false;
  };

  // Highlight ending letters of the selected word visually
  const renderHighlightedWord = (item: FinalConsonantWord) => {
    const idx = item.word.toLowerCase().lastIndexOf(item.endingLetters.toLowerCase());
    if (idx < 0) return item.word;
    const head = item.word.slice(0, idx);
    const tail = item.word.slice(idx);
    return (
      <>
        <span>{head}</span>
        <span
          className={
            item.category === 'sibilant'
              ? 'rounded-md bg-emerald-500/20 px-1 text-emerald-600 underline decoration-emerald-400 decoration-2 underline-offset-4 dark:text-emerald-300'
              : 'rounded-md bg-purple-500/20 px-1 text-purple-600 underline decoration-purple-400 decoration-2 underline-offset-4 dark:text-purple-300'
          }
        >
          {tail}
        </span>
      </>
    );
  };

  return (
    <div className="space-y-5">
      {/* Main Radar Panel */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Radio className="h-3.5 w-3.5" />
                FFT Burst Radar · Web Audio DSP (0–10 kHz)
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                Đã bật chuẩn: {passedIds.length}/{FINAL_CONSONANT_WORDS.length} từ
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              📡 Cảm Biến Bật Âm Cuối (Ending Sounds Radar)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Dò năng lượng phổ tần thực tế sau nguyên âm chính: dải <strong>4–8 kHz</strong> cho âm xì (<code className="font-mono">/s, z, ʃ/</code>) và xung tăng đột biến <strong>2–5 kHz</strong> cho âm bật (<code className="font-mono">/t, d, k, p/</code>).
            </p>
          </div>

          {/* Controls: Accent + Calibrate + Start/Stop Mic */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/80 p-0.5 text-[11px] font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAccent('en-US')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  accent === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇺🇸 US
              </button>
              <button
                type="button"
                onClick={() => setAccent('en-GB')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  accent === 'en-GB'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🇬🇧 UK
              </button>
            </div>

            <button
              type="button"
              onClick={handleCalibrateRoom}
              disabled={calibrating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200"
            >
              <Sliders className="h-3.5 w-3.5" />
              {calibrating
                ? `Đang đo phòng (${calibrationProgress}%)...`
                : noiseFloor.calibrated
                  ? 'Hiệu chỉnh lại độ ồn'
                  : 'Hiệu chỉnh độ ồn phòng (1s)'}
            </button>

            {listening ? (
              <button
                type="button"
                onClick={stopAudioEngine}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-rose-700 bg-rose-500 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-rose-600"
              >
                <MicOff className="h-4 w-4" />
                Dừng Radar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startAudioEngine(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600"
              >
                <Mic className="h-4 w-4" />
                Bật Micro Quét FFT
              </button>
            )}
          </div>
        </div>

        {/* Mic Error Alert */}
        {micError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-medium text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{micError}</span>
          </div>
        )}

        {/* Active Target Word Card + Live Spectrum Canvas */}
        <div className={`mt-4 grid gap-4 ${compact ? 'lg:grid-cols-1' : 'lg:grid-cols-12'}`}>
          {/* Target Word Inspector */}
          <div
            className={`flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-800/75 ${
              compact ? '' : 'lg:col-span-5'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                    selectedWord.category === 'sibilant'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200'
                  }`}
                >
                  {selectedWord.category === 'sibilant'
                    ? `Âm xì cuối ${selectedWord.endingPhoneme}`
                    : `Âm bật cuối ${selectedWord.endingPhoneme}`}
                </span>
                {passedIds.includes(selectedWord.id) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                    <CheckCircle2 className="h-3 w-3" />
                    Đã vượt qua
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  {renderHighlightedWord(selectedWord)}
                </p>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speak(selectedWord.word, { lang: accent, rate: 0.8 })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe mẫu
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                  {accent === 'en-GB' ? selectedWord.ipaUk : selectedWord.ipaUs}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {selectedWord.meaningVi}
                </span>
              </div>

              <p className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300">
                <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                {selectedWord.tipVi}
              </p>
            </div>

            {/* Dual Acoustic Detection Lamps */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div
                className={`rounded-xl border p-2.5 text-xs transition ${
                  analysis?.sibilantDetected
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-800 shadow-xs dark:border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-200'
                    : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-400'
                }`}
              >
                <p className="font-extrabold">
                  {analysis?.sibilantDetected ? '✅ Đèn Sibilant: SÁNG' : '⚪ Đèn Sibilant (4–8 kHz)'}
                </p>
                <p className="mt-0.5 text-[10px]">
                  {analysis?.sibilantDetected
                    ? 'Bắt được âm xì cuối (/s, z, ʃ/)'
                    : 'Chờ hơi xì cuối từ'}
                </p>
              </div>

              <div
                className={`rounded-xl border p-2.5 text-xs transition ${
                  analysis?.stopBurstDetected
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-800 shadow-xs dark:border-emerald-400/60 dark:bg-emerald-500/25 dark:text-emerald-200'
                    : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-400'
                }`}
              >
                <p className="font-extrabold">
                  {analysis?.stopBurstDetected ? '✅ Đèn Burst: SÁNG' : '⚪ Đèn Burst (2–5 kHz)'}
                </p>
                <p className="mt-0.5 text-[10px]">
                  {analysis?.stopBurstDetected
                    ? 'Bắt được âm bật cuối (/t, d, k, p/)'
                    : 'Chờ xung bật cuối từ'}
                </p>
              </div>
            </div>
          </div>

          {/* Real-Time FFT Canvas + Analysis Result */}
          <div className={`space-y-3 ${compact ? '' : 'lg:col-span-7'}`}>
            <div className="relative overflow-hidden rounded-2xl border border-slate-700/70 bg-[#070c18]">
              <canvas
                ref={canvasRef}
                className="block h-[205px] w-full"
                aria-label="Phổ tần số FFT 0 đến 10 kHz theo thời gian thực"
              />
              {!listening && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/65 p-4 text-center backdrop-blur-[2px]">
                  <Activity className="h-7 w-7 text-emerald-400" />
                  <p className="text-xs font-bold text-slate-100">
                    Bấm &ldquo;Bật Micro Quét FFT&rdquo; hoặc &ldquo;Hiệu chỉnh độ ồn phòng&rdquo; để bắt đầu
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Đọc 1 từ rõ ràng — cửa sổ 400 ms ngay sau nguyên âm sẽ tự phân tích âm đuôi.
                  </p>
                </div>
              )}
              {calibrating && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/80 p-4 text-center backdrop-blur-xs">
                  <p className="text-sm font-extrabold text-amber-300">
                    🤫 Giữ im lặng 1 giây để đo tiếng ồn nền phòng... ({calibrationProgress}%)
                  </p>
                  <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${calibrationProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Live Energy Bars */}
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300">
                  <span>RMS Âm lượng</span>
                  <span className="font-mono">{liveTelemetry.rmsPct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-amber-400 transition-all duration-75"
                    style={{ width: `${liveTelemetry.rmsPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex justify-between font-bold text-emerald-700 dark:text-emerald-300">
                  <span>Dải xì 4–8 kHz</span>
                  <span className="font-mono">{liveTelemetry.sibilantPct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-75"
                    style={{ width: `${liveTelemetry.sibilantPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex justify-between font-bold text-purple-700 dark:text-purple-300">
                  <span>Dải bật 2–5 kHz</span>
                  <span className="font-mono">{liveTelemetry.burstPct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-purple-400 transition-all duration-75"
                    style={{ width: `${liveTelemetry.burstPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Latest Detection Feedback Banner */}
            {analysis && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-xs ${
                  analysis.matchedTarget
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100'
                    : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-100'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-extrabold">{analysis.headlineVi}</p>
                  <p className="opacity-90">{analysis.detailVi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAnalysis(null);
                    frameBufferRef.current = [];
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-current/25 px-2.5 py-1.5 text-[11px] font-bold hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <RotateCcw className="h-3 w-3" />
                  Đọc lại
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Honest Acoustic Disclaimer */}
        <p className="mt-4 flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 text-[11px] text-slate-500 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-400">
          <Info className="h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-sky-300" />
          <span>
            Cảm biến năng lượng âm học giúp tự kiểm tra bật âm cuối trong phòng yên tĩnh (không thay thế đánh giá ngữ âm chuyên sâu).
          </span>
        </p>
      </section>

      {/* Word Bank Picker (28 words grouped by Sibilant & Stop/-ed) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Kho {FINAL_CONSONANT_WORDS.length} Từ Luyện Âm Đuôi Kinh Điển Cho Người Việt
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Tất cả (${FINAL_CONSONANT_WORDS.length})` },
                { id: 'sibilant', label: 'Âm xì (/s, z, ʃ, tʃ, dʒ/)' },
                { id: 'stop', label: 'Âm tắc & -ed (/t, d, k, p, b, g/)' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  categoryFilter === f.id
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
          {filteredWords.map((item) => {
            const isSelected = item.id === selectedWord.id;
            const isPassed = passedIds.includes(item.id);
            const isSuggested = suggestedWords?.some(
              (s) => s.toLowerCase() === item.word.toLowerCase()
            );
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectWord(item)}
                className={`relative flex flex-col items-start rounded-2xl border p-2.5 text-left transition hover:-translate-y-0.5 ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400/30 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-white'
                    : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-white/25'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{item.word}</span>
                  {isPassed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : isSuggested ? (
                    <span className="h-2 w-2 rounded-full bg-amber-400" title="Từ gợi ý từ câu đang học" />
                  ) : null}
                </div>
                <span className="mt-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-300">
                  {item.endingPhoneme}
                </span>
                <span className="mt-0.5 line-clamp-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {item.meaningVi}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

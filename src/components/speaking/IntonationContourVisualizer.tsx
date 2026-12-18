'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, Info, Mic, MicOff, Trash2 } from 'lucide-react';
import {
  analyzeSentenceStressBubbles,
  classifySentenceIntonation,
  detectPitchAutocorrelation,
} from '@/domain/speaking/intonation-helper';

interface IntonationContourVisualizerProps {
  sentence: string;
}

const MAX_PITCH_HISTORY = 120;

export function IntonationContourVisualizer({
  sentence,
}: IntonationContourVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const pitchHistoryRef = useRef<Array<number | null>>([]);
  const waveformSnapshotRef = useRef<Float32Array>(new Float32Array(256));

  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [latestHz, setLatestHz] = useState<number | null>(null);
  const [hasCapturedTrace, setHasCapturedTrace] = useState(false);

  const intonationGuide = useMemo(
    () => classifySentenceIntonation(sentence),
    [sentence]
  );

  const stressBubbles = useMemo(
    () => analyzeSentenceStressBubbles(sentence),
    [sentence]
  );

  const drawCanvasFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.round(rect.width));
    const height = Math.max(136, Math.round(rect.height));

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background subtle dark grid
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let row = 1; row <= 3; row += 1) {
      const y = (height / 4) * row;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 2. Background Intonation Guide Curve (dashed indigo/emerald curve + arrow)
    const guide = intonationGuide.guidePoints;
    if (guide.length >= 2) {
      const padX = 24;
      const padY = 18;
      const usableW = width - padX * 2;
      const usableH = height - padY * 2;

      ctx.save();
      ctx.strokeStyle =
        intonationGuide.type === 'yes_no_question'
          ? 'rgba(52, 211, 153, 0.55)'
          : 'rgba(129, 140, 248, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();

      const coords = guide.map((val, idx) => ({
        x: padX + (idx / (guide.length - 1)) * usableW,
        y: padY + (1 - val) * usableH,
      }));

      ctx.moveTo(coords[0]!.x, coords[0]!.y);
      for (let i = 1; i < coords.length; i += 1) {
        const prev = coords[i - 1]!;
        const curr = coords[i]!;
        const midX = (prev.x + curr.x) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, midX, (prev.y + curr.y) / 2);
      }
      const last = coords[coords.length - 1]!;
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead badge at the end of guide curve
      ctx.fillStyle =
        intonationGuide.type === 'yes_no_question' ? '#34D399' : '#818CF8';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(
        intonationGuide.arrow,
        Math.min(width - 20, last.x + 4),
        Math.max(16, Math.min(height - 8, last.y + 4))
      );
      ctx.restore();
    }

    // 3. Live Amplitude Waveform (translucent sky/cyan trace across center)
    const wave = waveformSnapshotRef.current;
    if (wave.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const midY = height * 0.54;
      const ampScale = height * 0.36;
      for (let i = 0; i < wave.length; i += 1) {
        const x = (i / (wave.length - 1)) * width;
        const y = midY + wave[i]! * ampScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Relative Pitch Contour (normalized smoothly around speaker's median Hz)
    const history = pitchHistoryRef.current;
    const validHz = history.filter((v): v is number => v !== null);
    if (validHz.length >= 2) {
      const sorted = [...validHz].sort((a, b) => a - b);
      const medianHz = sorted[Math.floor(sorted.length / 2)] ?? 170;
      const minLog = Math.log2(Math.max(70, medianHz * 0.62));
      const maxLog = Math.log2(Math.min(440, medianHz * 1.55));
      const rangeLog = Math.max(0.3, maxLog - minLog);

      const padX = 20;
      const padY = 16;
      const usableW = width - padX * 2;
      const usableH = height - padY * 2;

      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(245, 158, 11, 0.45)';
      ctx.shadowBlur = 8;

      let penDown = false;
      ctx.beginPath();

      for (let i = 0; i < history.length; i += 1) {
        const hz = history[i];
        if (hz === null) {
          penDown = false;
          continue;
        }
        const norm = Math.max(
          0,
          Math.min(1, (Math.log2(hz) - minLog) / rangeLog)
        );
        const x =
          padX +
          (i / Math.max(1, MAX_PITCH_HISTORY - 1)) * usableW;
        const y = padY + (1 - norm) * usableH;

        if (!penDown) {
          ctx.moveTo(x, y);
          penDown = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [intonationGuide]);

  // Strict mic + AudioContext cleanup helper
  const stopMicCapture = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }

    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      void ctx.close().catch(() => {});
    }

    setIsRecording(false);
  }, []);

  // Reset trace & release mic cleanly when sentence changes or component unmounts
  useEffect(() => {
    stopMicCapture();
    pitchHistoryRef.current = [];
    waveformSnapshotRef.current = new Float32Array(256);
    setLatestHz(null);
    setHasCapturedTrace(false);
    drawCanvasFrame();
  }, [sentence, stopMicCapture, drawCanvasFrame]);

  useEffect(() => {
    drawCanvasFrame();
    const onResize = () => drawCanvasFrame();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      stopMicCapture();
    };
  }, [drawCanvasFrame, stopMicCapture]);

  const startMicCapture = async () => {
    setMicError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setMicError(
        'Trình duyệt hiện tại không hỗ trợ thu âm Web Audio API. Bạn vẫn có thể xem đường dẫn hướng ngữ điệu & nghe mẫu bình thường.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtxCtor) {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setMicError('Trình duyệt không hỗ trợ AudioContext.');
        return;
      }

      const audioCtx = new AudioCtxCtor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.25;
      source.connect(analyser);
      analyserRef.current = analyser;

      pitchHistoryRef.current = [];
      setHasCapturedTrace(true);
      setIsRecording(true);

      const timeBuffer = new Float32Array(analyser.fftSize);
      let frameCounter = 0;

      const tick = () => {
        const activeAnalyser = analyserRef.current;
        const activeCtx = audioCtxRef.current;
        if (!activeAnalyser || !activeCtx) return;

        activeAnalyser.getFloatTimeDomainData(timeBuffer);

        // Downsample 256 points for crisp waveform trace
        const snap = waveformSnapshotRef.current;
        const step = Math.floor(timeBuffer.length / snap.length);
        for (let i = 0; i < snap.length; i += 1) {
          snap[i] = timeBuffer[i * step] ?? 0;
        }

        // Sample pitch every 2 animation frames (~30Hz) for smooth readable contour
        frameCounter += 1;
        if (frameCounter % 2 === 0) {
          const pitch = detectPitchAutocorrelation(
            timeBuffer,
            activeCtx.sampleRate
          );
          pitchHistoryRef.current.push(pitch.frequencyHz);
          if (pitchHistoryRef.current.length > MAX_PITCH_HISTORY) {
            pitchHistoryRef.current.shift();
          }
          if (pitch.frequencyHz !== null) {
            setLatestHz(Math.round(pitch.frequencyHz));
          }
        }

        drawCanvasFrame();
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    } catch (err) {
      stopMicCapture();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicError(
          'Bạn đã từ chối quyền Micro — hãy cấp quyền micro trên thanh địa chỉ trình duyệt nếu muốn vẽ ngữ điệu, hoặc tiếp tục dùng chế độ nghe mẫu.'
        );
      } else if (errName === 'NotFoundError') {
        setMicError(
          'Không tìm thấy thiết bị Micro trên máy. Bạn vẫn có thể xem bong bóng trọng âm và nghe mẫu bình thường.'
        );
      } else {
        setMicError(
          'Không thể khởi động Micro lúc này. Bạn vẫn có thể luyện nghe mẫu và so nhịp trọng âm bên dưới.'
        );
      }
    }
  };

  const handleClearTrace = () => {
    pitchHistoryRef.current = [];
    waveformSnapshotRef.current = new Float32Array(256);
    setLatestHz(null);
    setHasCapturedTrace(false);
    drawCanvasFrame();
  };

  return (
    <div className="space-y-3.5 rounded-2xl border border-indigo-200/80 bg-slate-50/85 p-4 dark:border-white/10 dark:bg-slate-900/70">
      {/* Header Row with Honest Labeling */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
            <Activity className="h-3.5 w-3.5" />
            Biểu đồ dẫn hướng nhịp &amp; xu hướng lên/xuống giọng
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              intonationGuide.type === 'yes_no_question'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-200'
            }`}
          >
            {intonationGuide.shortBadge}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasCapturedTrace && !isRecording && (
            <button
              type="button"
              onClick={handleClearTrace}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300"
            >
              <Trash2 className="h-3 w-3" />
              Xóa nét vẽ
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isRecording) {
                stopMicCapture();
              } else {
                void startMicCapture();
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white transition ${
              isRecording
                ? 'animate-pulse bg-rose-600 hover:bg-rose-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isRecording ? (
              <>
                <MicOff className="h-3.5 w-3.5" />
                Dừng vẽ ngữ điệu
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                Bật micro vẽ ngữ điệu
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stress Rhythm Bubbles (pho-TO-gra-phy, de-VE-lop-ment...) */}
      {stressBubbles.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Bong bóng nhịp trọng âm (âm tiết IN HOA &amp; phóng to = nhấn mạnh hơn):
          </p>
          <div className="flex flex-wrap items-end gap-1.5">
            {stressBubbles.map((wordBubble, wIdx) => (
              <div
                key={`${wordBubble.cleanWord}-${wIdx}`}
                className={`inline-flex items-center gap-0.5 rounded-xl border px-2 py-1 ${
                  wordBubble.isFunctionWord
                    ? 'border-slate-200/70 bg-slate-100/70 opacity-75 dark:border-white/5 dark:bg-slate-800/50'
                    : 'border-indigo-200/80 bg-white/90 dark:border-white/10 dark:bg-slate-800/80'
                }`}
              >
                {wordBubble.syllables.map((syl, sIdx) => (
                  <React.Fragment key={`${wIdx}-${sIdx}`}>
                    {sIdx > 0 && (
                      <span className="text-[10px] text-slate-400">·</span>
                    )}
                    <span
                      className={
                        syl.stressed
                          ? 'inline-flex -translate-y-0.5 items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-black text-amber-900 shadow-2xs dark:bg-amber-500/25 dark:text-amber-200'
                          : 'text-[11px] font-medium text-slate-600 dark:text-slate-400'
                      }
                    >
                      {syl.text}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dual-Layer Waveform + Relative Pitch Contour Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-300/60 bg-slate-950 dark:border-white/10">
        <canvas
          ref={canvasRef}
          className="block h-[144px] w-full"
          aria-label="Biểu đồ sóng âm và đường cao độ ngữ điệu tương đối"
        />

        {/* Compact Legend Overlay */}
        <div className="pointer-events-none absolute top-2 left-3 flex flex-wrap items-center gap-3 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-indigo-300">
            <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-indigo-400" />
            Gợi ý ngữ điệu ({intonationGuide.arrow})
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-400" />
            Sóng biên độ
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
            Cao độ tương đối{latestHz ? ` (~${latestHz} Hz)` : ''}
          </span>
        </div>
      </div>

      {micError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{micError}</span>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-300" />
        <span>
          <strong>{intonationGuide.labelVi}.</strong> Biểu đồ dùng để tự so tai–miệng theo xu hướng lên/xuống giọng tương đối (không phải thang chấm ngữ âm lâm sàng vì môi trường ồn có thể làm lệch quãng tám).
        </span>
      </p>
    </div>
  );
}

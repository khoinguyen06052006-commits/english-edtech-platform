import type { SubtitleCue } from '@/domain/media/subtitle-parser';

export const WHISPER_SAMPLE_RATE = 16000;

export interface WhisperTimestampChunk {
  timestamp: [number, number | null];
  text: string;
}

/**
 * Resamples any decoded Web Audio `AudioBuffer` to exact 16,000 Hz mono `Float32Array`
 * required by Whisper ONNX models (prevents pitch/speed distortion or gibberish output).
 */
export async function resampleAudioBufferTo16kMono(
  audioBuffer: AudioBuffer
): Promise<Float32Array> {
  const numChannels = audioBuffer.numberOfChannels;
  const srcRate = audioBuffer.sampleRate;
  const durationSec = audioBuffer.duration;
  const targetLength = Math.max(1, Math.ceil(durationSec * WHISPER_SAMPLE_RATE));

  // Mix down to mono first
  const monoInput = new Float32Array(audioBuffer.length);
  if (numChannels === 1) {
    monoInput.set(audioBuffer.getChannelData(0));
  } else {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const chData = audioBuffer.getChannelData(ch);
      for (let i = 0; i < audioBuffer.length; i += 1) {
        monoInput[i] = (monoInput[i] ?? 0) + (chData[i] ?? 0) / numChannels;
      }
    }
  }

  if (srcRate === WHISPER_SAMPLE_RATE) {
    return monoInput;
  }

  // Use OfflineAudioContext high-quality browser resampler when available
  if (typeof OfflineAudioContext !== 'undefined') {
    const offlineCtx = new OfflineAudioContext(
      1,
      targetLength,
      WHISPER_SAMPLE_RATE
    );
    const monoBuf = offlineCtx.createBuffer(1, monoInput.length, srcRate);
    monoBuf.copyToChannel(monoInput, 0);

    const srcNode = offlineCtx.createBufferSource();
    srcNode.buffer = monoBuf;
    srcNode.connect(offlineCtx.destination);
    srcNode.start(0);

    const rendered = await offlineCtx.startRendering();
    return new Float32Array(rendered.getChannelData(0));
  }

  // Pure linear interpolation fallback (never crashes even in restricted runtimes)
  return linearResampleTo16k(monoInput, srcRate);
}

/**
 * Pure linear interpolation resampler (also unit-testable in Node without DOM AudioContext).
 */
export function linearResampleTo16k(
  monoSamples: Float32Array,
  sourceSampleRate: number
): Float32Array {
  if (sourceSampleRate === WHISPER_SAMPLE_RATE || monoSamples.length === 0) {
    return new Float32Array(monoSamples);
  }
  const ratio = sourceSampleRate / WHISPER_SAMPLE_RATE;
  const outLen = Math.max(1, Math.round(monoSamples.length / ratio));
  const out = new Float32Array(outLen);

  for (let i = 0; i < outLen; i += 1) {
    const srcPos = i * ratio;
    const idx0 = Math.floor(srcPos);
    const idx1 = Math.min(monoSamples.length - 1, idx0 + 1);
    const frac = srcPos - idx0;
    out[i] = (monoSamples[idx0] ?? 0) * (1 - frac) + (monoSamples[idx1] ?? 0) * frac;
  }

  return out;
}

/**
 * Decodes a local File / Blob / ArrayBuffer (MP3, WAV, M4A, MP4, WebM audio track)
 * and resamples it to 16,000 Hz mono Float32Array for Whisper inference.
 */
export async function decodeAndResampleTo16kMono(
  source: Blob | ArrayBuffer
): Promise<Float32Array> {
  if (typeof window === 'undefined') {
    throw new Error('Chỉ hỗ trợ giải mã âm thanh trong trình duyệt.');
  }

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtxCtor) {
    throw new Error('Trình duyệt không hỗ trợ AudioContext để giải mã âm thanh.');
  }

  const arrayBuffer =
    source instanceof ArrayBuffer ? source.slice(0) : await source.arrayBuffer();

  const ctx = new AudioCtxCtor();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    return await resampleAudioBufferTo16kMono(decoded);
  } finally {
    await ctx.close().catch(() => {});
  }
}

function formatSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const millis = Math.round((safe - Math.floor(safe)) * 1000);
  const carrySec = millis >= 1000 ? 1 : 0;
  const finalMs = millis >= 1000 ? 0 : millis;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds + carrySec).padStart(2, '0')},${String(finalMs).padStart(3, '0')}`;
}

/**
 * Converts Whisper timestamp chunks into chronological `SubtitleCue[]` and a valid `.srt` text file.
 */
export function whisperChunksToSrt(
  chunks: readonly WhisperTimestampChunk[],
  fallbackDurationSec?: number
): { cues: SubtitleCue[]; srtContent: string } {
  const cues: SubtitleCue[] = [];

  for (let i = 0; i < chunks.length; i += 1) {
    const ch = chunks[i]!;
    const cleanText = ch.text.replace(/\s+/g, ' ').trim();
    if (!cleanText) continue;

    const startTime = Math.max(0, Number(ch.timestamp[0] ?? 0));
    const nextStart = chunks[i + 1]?.timestamp[0];
    let endTime =
      typeof ch.timestamp[1] === 'number' && ch.timestamp[1] > startTime
        ? ch.timestamp[1]
        : typeof nextStart === 'number' && nextStart > startTime
          ? nextStart
          : fallbackDurationSec && fallbackDurationSec > startTime
            ? fallbackDurationSec
            : startTime + 3.0;

    if (endTime <= startTime + 0.1) {
      endTime = startTime + 1.5;
    }

    cues.push({
      id: cues.length + 1,
      startTime: Number(startTime.toFixed(3)),
      endTime: Number(endTime.toFixed(3)),
      text: cleanText,
    });
  }

  const srtContent = cues
    .map(
      (cue) =>
        `${cue.id}\n${formatSrtTimestamp(cue.startTime)} --> ${formatSrtTimestamp(cue.endTime)}\n${cue.text}`
    )
    .join('\n\n');

  return { cues, srtContent };
}

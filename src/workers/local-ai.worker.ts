/// <reference lib="webworker" />

import { env, pipeline } from '@huggingface/transformers';

export type LocalAiModuleId = 'minilm' | 'whisper';
export type LocalAiDevice = 'webgpu' | 'wasm';

export const MINILM_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const WHISPER_MODEL_ID = 'onnx-community/whisper-tiny.en';

// Always fetch quantized ONNX weights from Hugging Face Hub and cache locally in Browser Cache Storage
env.allowLocalModels = false;
env.useBrowserCache = true;

type WorkerRequest =
  | { id: string; type: 'detect_device' }
  | { id: string; type: 'load'; module: LocalAiModuleId }
  | { id: string; type: 'unload'; module: LocalAiModuleId }
  | { id: string; type: 'embed'; texts: string[] }
  | {
      id: string;
      type: 'transcribe';
      audio16k: Float32Array;
      returnTimestamps?: boolean;
    };

interface ProgressPayload {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let minilmPipe: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let whisperPipe: any = null;
let cachedDevice: LocalAiDevice | null = null;

async function detectDevice(): Promise<LocalAiDevice> {
  if (cachedDevice) return cachedDevice;
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (nav?.gpu && typeof nav.gpu.requestAdapter === 'function') {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        cachedDevice = 'webgpu';
        return 'webgpu';
      }
    }
  } catch {
    // WebGPU unavailable or blocked -> safely fallback to WASM
  }
  cachedDevice = 'wasm';
  return 'wasm';
}

function formatFriendlyWorkerError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Lỗi không xác định');
  const lower = raw.toLowerCase();
  if (lower.includes('quota') || lower.includes('storage')) {
    return 'Trình duyệt đã hết dung lượng bộ nhớ cache. Hãy bấm "Xóa bộ nhớ model" hoặc giải phóng dung lượng trình duyệt.';
  }
  if (lower.includes('fetch') || lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Không thể tải tệp model từ mạng (kiểm tra kết nối Internet hoặc tường lửa).';
  }
  if (lower.includes('wasm') || lower.includes('webassembly')) {
    return 'Trình duyệt đang chặn hoặc không hỗ trợ WebAssembly. Bạn vẫn có thể dùng toàn bộ tính năng truyền thống của LinguaCore bình thường.';
  }
  return raw;
}

function postProgress(
  requestId: string,
  module: LocalAiModuleId,
  payload: ProgressPayload
) {
  let pct = 0;
  if (typeof payload.progress === 'number' && Number.isFinite(payload.progress)) {
    pct = Math.max(0, Math.min(100, Math.round(payload.progress)));
  } else if (
    typeof payload.loaded === 'number' &&
    typeof payload.total === 'number' &&
    payload.total > 0
  ) {
    pct = Math.max(0, Math.min(100, Math.round((payload.loaded / payload.total) * 100)));
  } else if (payload.status === 'ready' || payload.status === 'done') {
    pct = 100;
  }

  self.postMessage({
    id: requestId,
    type: 'progress',
    module,
    status: payload.status ?? 'progress',
    file: payload.file ?? '',
    percent: pct,
  });
}

async function loadMiniLm(requestId: string): Promise<LocalAiDevice> {
  const device = await detectDevice();
  if (minilmPipe) return device;

  try {
    minilmPipe = await pipeline('feature-extraction', MINILM_MODEL_ID, {
      device,
      dtype: 'q8',
      progress_callback: (p: ProgressPayload) =>
        postProgress(requestId, 'minilm', p),
    });
    return device;
  } catch (err) {
    // If WebGPU failed on a quirky GPU driver, retry smoothly on WASM!
    if (device === 'webgpu') {
      cachedDevice = 'wasm';
      minilmPipe = await pipeline('feature-extraction', MINILM_MODEL_ID, {
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (p: ProgressPayload) =>
          postProgress(requestId, 'minilm', p),
      });
      return 'wasm';
    }
    throw err;
  }
}

async function loadWhisper(requestId: string): Promise<LocalAiDevice> {
  const device = await detectDevice();
  if (whisperPipe) return device;

  try {
    whisperPipe = await pipeline(
      'automatic-speech-recognition',
      WHISPER_MODEL_ID,
      {
        device,
        dtype: 'q8',
        progress_callback: (p: ProgressPayload) =>
          postProgress(requestId, 'whisper', p),
      }
    );
    return device;
  } catch (err) {
    if (device === 'webgpu') {
      cachedDevice = 'wasm';
      whisperPipe = await pipeline(
        'automatic-speech-recognition',
        WHISPER_MODEL_ID,
        {
          device: 'wasm',
          dtype: 'q8',
          progress_callback: (p: ProgressPayload) =>
            postProgress(requestId, 'whisper', p),
        }
      );
      return 'wasm';
    }
    throw err;
  }
}

async function handleEmbed(texts: string[]): Promise<number[][]> {
  if (!minilmPipe) {
    throw new Error('Mô-đun MiniLM chưa được tải. Hãy bật Turbo Offline Brain trước.');
  }

  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += 1) {
    const output = await minilmPipe(texts[i], {
      pooling: 'mean',
      normalize: true,
    });
    const rawData = output?.data as Float32Array | number[] | undefined;
    if (!rawData) {
      vectors.push([]);
    } else {
      vectors.push(Array.from(rawData));
    }
  }
  return vectors;
}

async function handleTranscribe(
  audio16k: Float32Array,
  returnTimestamps: boolean
): Promise<{
  text: string;
  chunks: Array<{ timestamp: [number, number | null]; text: string }>;
}> {
  if (!whisperPipe) {
    throw new Error('Mô-đun Whisper chưa được tải. Hãy tải Whisper trong Turbo Offline Brain trước.');
  }

  const result = await whisperPipe(audio16k, {
    return_timestamps: returnTimestamps,
    chunk_length_s: 30,
    stride_length_s: 5,
  });

  const text = typeof result?.text === 'string' ? result.text.trim() : '';
  const rawChunks = Array.isArray(result?.chunks) ? result.chunks : [];
  const chunks = rawChunks.map(
    (c: { timestamp?: [number, number | null]; text?: string }) => ({
      timestamp: [
        typeof c.timestamp?.[0] === 'number' ? c.timestamp[0] : 0,
        typeof c.timestamp?.[1] === 'number' ? c.timestamp[1] : null,
      ] as [number, number | null],
      text: typeof c.text === 'string' ? c.text.trim() : '',
    })
  );

  return { text, chunks };
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg || !msg.id) return;

  try {
    if (msg.type === 'detect_device') {
      const device = await detectDevice();
      self.postMessage({ id: msg.id, type: 'result', ok: true, data: { device } });
      return;
    }

    if (msg.type === 'load') {
      const usedDevice =
        msg.module === 'minilm'
          ? await loadMiniLm(msg.id)
          : await loadWhisper(msg.id);
      self.postMessage({
        id: msg.id,
        type: 'result',
        ok: true,
        data: { module: msg.module, device: usedDevice },
      });
      return;
    }

    if (msg.type === 'unload') {
      if (msg.module === 'minilm' && minilmPipe) {
        if (typeof minilmPipe.dispose === 'function') {
          await minilmPipe.dispose().catch(() => {});
        }
        minilmPipe = null;
      }
      if (msg.module === 'whisper' && whisperPipe) {
        if (typeof whisperPipe.dispose === 'function') {
          await whisperPipe.dispose().catch(() => {});
        }
        whisperPipe = null;
      }
      self.postMessage({ id: msg.id, type: 'result', ok: true, data: { unloaded: msg.module } });
      return;
    }

    if (msg.type === 'embed') {
      const vectors = await handleEmbed(msg.texts);
      self.postMessage({ id: msg.id, type: 'result', ok: true, data: { vectors } });
      return;
    }

    if (msg.type === 'transcribe') {
      const out = await handleTranscribe(
        msg.audio16k,
        msg.returnTimestamps !== false
      );
      self.postMessage({ id: msg.id, type: 'result', ok: true, data: out });
    }
  } catch (err) {
    self.postMessage({
      id: msg.id,
      type: 'result',
      ok: false,
      error: formatFriendlyWorkerError(err),
    });
  }
});

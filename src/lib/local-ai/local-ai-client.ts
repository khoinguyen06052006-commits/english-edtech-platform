'use client';

import type { WhisperTimestampChunk } from '@/lib/local-ai/audio-resampler';
import {
  getAllCachedCardVectors,
  HydratedCardVector,
  purgeLocalAiModelCaches,
  putCardVectorsBatch,
} from '@/lib/local-ai/vector-cache';

export type LocalAiModuleId = 'minilm' | 'whisper';
export type LocalAiDevice = 'webgpu' | 'wasm';
export type LocalAiModuleStatus = 'idle' | 'loading' | 'ready' | 'error';

export const LOCAL_AI_MINILM_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const LOCAL_AI_WHISPER_MODEL_ID = 'onnx-community/whisper-tiny.en';

export interface LocalAiProgressUpdate {
  module: LocalAiModuleId;
  status: string;
  file: string;
  percent: number;
}

export interface WhisperTranscriptionOutput {
  text: string;
  chunks: WhisperTimestampChunk[];
}

export interface IndexableCardItem {
  id: string;
  frontText: string;
  backText: string;
  exampleSentence?: string | null;
  partOfSpeech?: string | null;
  deckId?: string | null;
}

interface PendingRequest {
  resolve: (data: unknown) => void;
  reject: (err: Error) => void;
  onProgress?: (update: LocalAiProgressUpdate) => void;
}

/**
 * Lazy singleton controller for the dedicated Local AI Web Worker.
 * Guarantees ZERO background model downloads or Worker creation until the user opts in.
 */
class LocalAiClientManager {
  private worker: Worker | null = null;
  private reqCounter = 0;
  private pending = new Map<string, PendingRequest>();

  private ensureWorker(): Worker {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      throw new Error('Trình duyệt không hỗ trợ Web Worker.');
    }

    if (!this.worker) {
      const worker = new Worker(
        new URL('../../workers/local-ai.worker.ts', import.meta.url),
        { type: 'module' }
      );

      worker.onmessage = (
        event: MessageEvent<{
          id: string;
          type: 'progress' | 'result';
          module?: LocalAiModuleId;
          status?: string;
          file?: string;
          percent?: number;
          ok?: boolean;
          data?: unknown;
          error?: string;
        }>
      ) => {
        const msg = event.data;
        if (!msg || !msg.id) return;
        const entry = this.pending.get(msg.id);
        if (!entry) return;

        if (msg.type === 'progress' && msg.module) {
          entry.onProgress?.({
            module: msg.module,
            status: msg.status ?? 'progress',
            file: msg.file ?? '',
            percent: msg.percent ?? 0,
          });
          return;
        }

        if (msg.type === 'result') {
          this.pending.delete(msg.id);
          if (msg.ok) {
            entry.resolve(msg.data);
          } else {
            entry.reject(new Error(msg.error ?? 'Lỗi xử lý mô hình AI cục bộ.'));
          }
        }
      };

      worker.onerror = (ev) => {
        const err = new Error(
          ev.message || 'Web Worker gặp lỗi không mong muốn (có thể trình duyệt chặn WASM).'
        );
        this.pending.forEach((p) => p.reject(err));
        this.pending.clear();
        this.worker?.terminate();
        this.worker = null;
      };

      this.worker = worker;
    }

    return this.worker;
  }

  private send<T>(
    payload: Record<string, unknown>,
    transferables: Transferable[] = [],
    onProgress?: (update: LocalAiProgressUpdate) => void
  ): Promise<T> {
    const worker = this.ensureWorker();
    const id = `lai-${++this.reqCounter}-${Date.now()}`;

    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (data: unknown) => void,
        reject,
        onProgress,
      });
      worker.postMessage({ ...payload, id }, transferables);
    });
  }

  public async detectDevice(): Promise<LocalAiDevice> {
    if (typeof navigator !== 'undefined') {
      const nav = navigator as Navigator & {
        gpu?: { requestAdapter?: () => Promise<unknown | null> };
      };
      if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
        try {
          const adapter = await nav.gpu.requestAdapter();
          if (adapter) return 'webgpu';
        } catch {
          // Fallback to wasm
        }
      }
    }
    return 'wasm';
  }

  public async loadModule(
    module: LocalAiModuleId,
    onProgress?: (update: LocalAiProgressUpdate) => void
  ): Promise<{ module: LocalAiModuleId; device: LocalAiDevice }> {
    return this.send<{ module: LocalAiModuleId; device: LocalAiDevice }>(
      { type: 'load', module },
      [],
      onProgress
    );
  }

  public async unloadModule(module: LocalAiModuleId): Promise<void> {
    if (!this.worker) return;
    await this.send({ type: 'unload', module }).catch(() => {});
  }

  public async embedTexts(texts: string[]): Promise<Float32Array[]> {
    if (texts.length === 0) return [];
    const res = await this.send<{ vectors: number[][] }>({
      type: 'embed',
      texts,
    });
    return res.vectors.map((v) => new Float32Array(v));
  }

  public async transcribe16kAudio(
    audio16k: Float32Array,
    returnTimestamps = true
  ): Promise<WhisperTranscriptionOutput> {
    // Copy into standalone buffer so caller buffer stays safe if transferred
    const copy = new Float32Array(audio16k);
    return this.send<WhisperTranscriptionOutput>(
      {
        type: 'transcribe',
        audio16k: copy,
        returnTimestamps,
      },
      [copy.buffer]
    );
  }

  /**
   * Incrementally computes MiniLM embeddings for cards not yet present in IndexedDB,
   * in small UI-friendly batches of 16, and returns all hydrated vectors.
   */
  public async ensureCardsIndexed(
    cards: readonly IndexableCardItem[],
    onBatchProgress?: (done: number, total: number) => void
  ): Promise<HydratedCardVector[]> {
    const cached = await getAllCachedCardVectors(LOCAL_AI_MINILM_MODEL_ID);
    const cachedMap = new Map(cached.map((c) => [c.cardId, c]));

    const missing = cards.filter((c) => !cachedMap.has(c.id));
    if (missing.length === 0) {
      onBatchProgress?.(cards.length, cards.length);
      return cached;
    }

    const BATCH_SIZE = 16;
    let processed = cards.length - missing.length;
    onBatchProgress?.(processed, cards.length);

    for (let i = 0; i < missing.length; i += BATCH_SIZE) {
      const slice = missing.slice(i, i + BATCH_SIZE);
      const texts = slice.map((c) =>
        [
          c.frontText,
          c.backText,
          c.exampleSentence ? `Example: ${c.exampleSentence}` : '',
        ]
          .filter(Boolean)
          .join(' — ')
      );

      const vectors = await this.embedTexts(texts);
      const batchHydrated: HydratedCardVector[] = slice.map((card, idx) => ({
        cardId: card.id,
        frontText: card.frontText,
        backText: card.backText,
        exampleSentence: card.exampleSentence ?? null,
        partOfSpeech: card.partOfSpeech ?? null,
        deckId: card.deckId ?? null,
        modelId: LOCAL_AI_MINILM_MODEL_ID,
        vector: vectors[idx] ?? new Float32Array(0),
      }));

      await putCardVectorsBatch(batchHydrated);
      for (const item of batchHydrated) {
        cachedMap.set(item.cardId, item);
      }

      processed += slice.length;
      onBatchProgress?.(processed, cards.length);
    }

    return Array.from(cachedMap.values());
  }

  public async purgeAllAndTerminate(): Promise<void> {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.forEach((p) =>
      p.reject(new Error('Đã hủy tác vụ do xóa bộ nhớ model.'))
    );
    this.pending.clear();
    await purgeLocalAiModelCaches();
  }
}

export const localAiClient = new LocalAiClientManager();

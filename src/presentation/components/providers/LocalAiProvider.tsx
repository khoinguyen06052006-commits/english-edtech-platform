'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  IndexableCardItem,
  localAiClient,
  LocalAiDevice,
  LocalAiModuleId,
  LocalAiModuleStatus,
  WhisperTranscriptionOutput,
} from '@/lib/local-ai/local-ai-client';
import {
  getVectorCacheCount,
  HydratedCardVector,
} from '@/lib/local-ai/vector-cache';

export interface ModuleRuntimeState {
  status: LocalAiModuleStatus;
  progressPercent: number;
  progressFile: string;
  deviceUsed: LocalAiDevice | null;
  error: string | null;
}

const INITIAL_MODULE_STATE: ModuleRuntimeState = {
  status: 'idle',
  progressPercent: 0,
  progressFile: '',
  deviceUsed: null,
  error: null,
};

interface LocalAiContextValue {
  detectedDevice: LocalAiDevice | null;
  minilm: ModuleRuntimeState;
  whisper: ModuleRuntimeState;
  cachedVectorCount: number;
  refreshVectorCount: () => Promise<void>;
  loadMiniLm: () => Promise<boolean>;
  loadWhisper: () => Promise<boolean>;
  unloadModule: (module: LocalAiModuleId) => Promise<void>;
  purgeAllModels: () => Promise<void>;
  embedTexts: (texts: string[]) => Promise<Float32Array[]>;
  transcribeAudio16k: (
    audio16k: Float32Array,
    returnTimestamps?: boolean
  ) => Promise<WhisperTranscriptionOutput>;
  ensureCardsIndexed: (
    cards: readonly IndexableCardItem[],
    onProgress?: (done: number, total: number) => void
  ) => Promise<HydratedCardVector[]>;
}

const LocalAiContext = createContext<LocalAiContextValue | null>(null);

/**
 * Global Opt-In Context for Turbo Offline Brain.
 * Strictly stays OFF (`idle`) by default until the learner clicks to download a module.
 */
export function LocalAiProvider({ children }: { children: React.ReactNode }) {
  const [detectedDevice, setDetectedDevice] = useState<LocalAiDevice | null>(
    null
  );
  const [minilm, setMinilm] =
    useState<ModuleRuntimeState>(INITIAL_MODULE_STATE);
  const [whisper, setWhisper] =
    useState<ModuleRuntimeState>(INITIAL_MODULE_STATE);
  const [cachedVectorCount, setCachedVectorCount] = useState<number>(0);

  const refreshVectorCount = useCallback(async () => {
    const count = await getVectorCacheCount();
    setCachedVectorCount(count);
  }, []);

  useEffect(() => {
    void localAiClient.detectDevice().then(setDetectedDevice);
    void refreshVectorCount();
  }, [refreshVectorCount]);

  const loadModuleInternal = useCallback(
    async (
      module: LocalAiModuleId,
      setter: React.Dispatch<React.SetStateAction<ModuleRuntimeState>>
    ): Promise<boolean> => {
      setter({
        status: 'loading',
        progressPercent: 2,
        progressFile: 'Đang khởi tạo Web Worker...',
        deviceUsed: null,
        error: null,
      });

      try {
        const res = await localAiClient.loadModule(module, (update) => {
          setter((prev) => ({
            ...prev,
            status: 'loading',
            progressPercent: Math.max(prev.progressPercent, update.percent),
            progressFile: update.file || prev.progressFile,
          }));
        });

        setter({
          status: 'ready',
          progressPercent: 100,
          progressFile: '',
          deviceUsed: res.device,
          error: null,
        });
        setDetectedDevice(res.device);
        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Không thể tải mô hình AI cục bộ lúc này.';
        setter({
          status: 'error',
          progressPercent: 0,
          progressFile: '',
          deviceUsed: null,
          error: message,
        });
        return false;
      }
    },
    []
  );

  const loadMiniLm = useCallback(
    () => loadModuleInternal('minilm', setMinilm),
    [loadModuleInternal]
  );

  const loadWhisper = useCallback(
    () => loadModuleInternal('whisper', setWhisper),
    [loadModuleInternal]
  );

  const unloadModule = useCallback(async (module: LocalAiModuleId) => {
    await localAiClient.unloadModule(module);
    if (module === 'minilm') setMinilm(INITIAL_MODULE_STATE);
    else setWhisper(INITIAL_MODULE_STATE);
  }, []);

  const purgeAllModels = useCallback(async () => {
    await localAiClient.purgeAllAndTerminate();
    setMinilm(INITIAL_MODULE_STATE);
    setWhisper(INITIAL_MODULE_STATE);
    setCachedVectorCount(0);
  }, []);

  const embedTexts = useCallback(
    (texts: string[]) => localAiClient.embedTexts(texts),
    []
  );

  const transcribeAudio16k = useCallback(
    (audio16k: Float32Array, returnTimestamps = true) =>
      localAiClient.transcribe16kAudio(audio16k, returnTimestamps),
    []
  );

  const ensureCardsIndexed = useCallback(
    async (
      cards: readonly IndexableCardItem[],
      onProgress?: (done: number, total: number) => void
    ) => {
      const result = await localAiClient.ensureCardsIndexed(cards, onProgress);
      await refreshVectorCount();
      return result;
    },
    [refreshVectorCount]
  );

  return (
    <LocalAiContext.Provider
      value={{
        detectedDevice,
        minilm,
        whisper,
        cachedVectorCount,
        refreshVectorCount,
        loadMiniLm,
        loadWhisper,
        unloadModule,
        purgeAllModels,
        embedTexts,
        transcribeAudio16k,
        ensureCardsIndexed,
      }}
    >
      {children}
    </LocalAiContext.Provider>
  );
}

export function useLocalAi(): LocalAiContextValue {
  const ctx = useContext(LocalAiContext);
  if (!ctx) {
    throw new Error('useLocalAi must be used inside LocalAiProvider');
  }
  return ctx;
}

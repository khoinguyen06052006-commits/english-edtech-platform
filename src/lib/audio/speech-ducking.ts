'use client';

export const SPEECH_DUCK_EVENT = 'linguacore:speech-duck';

export interface SpeechDuckDetail {
  ducked: boolean;
}

let activeSpeechCount = 0;
let safetyReleaseTimer: ReturnType<typeof setTimeout> | null = null;

function emitDuckState(ducked: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SpeechDuckDetail>(SPEECH_DUCK_EVENT, {
      detail: { ducked },
    })
  );
}

/**
 * Signals that Web Speech API pronunciation has started so ambient study audio
 * can smoothly duck underneath the voice without interrupting playback.
 */
export function notifySpeechStart(): void {
  if (typeof window === 'undefined') return;
  activeSpeechCount = Math.min(8, activeSpeechCount + 1);
  if (activeSpeechCount === 1) {
    emitDuckState(true);
  }
  // Safety auto-release in case the browser drops an utterance's onend/onerror event
  if (safetyReleaseTimer) {
    clearTimeout(safetyReleaseTimer);
  }
  safetyReleaseTimer = setTimeout(() => {
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      !window.speechSynthesis.speaking
    ) {
      activeSpeechCount = 0;
      emitDuckState(false);
    }
  }, 18000);
}

/**
 * Signals that Web Speech API pronunciation has finished or was cancelled.
 */
export function notifySpeechEnd(forceRelease = false): void {
  if (typeof window === 'undefined') return;
  activeSpeechCount = forceRelease ? 0 : Math.max(0, activeSpeechCount - 1);
  if (activeSpeechCount === 0) {
    if (safetyReleaseTimer) {
      clearTimeout(safetyReleaseTimer);
      safetyReleaseTimer = null;
    }
    emitDuckState(false);
  }
}

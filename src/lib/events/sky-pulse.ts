export type SkyPulseTone = 'emerald' | 'gold' | 'violet';

export const SKY_PULSE_EVENT = 'linguacore:sky-pulse';

export interface SkyPulseEventDetail {
  tone: SkyPulseTone;
}

const COOLDOWN_MS = 800;
let lastPulseTimestamp = 0;

/**
 * Emits a subtle, non-intrusive Reactive Sky Pulse along the horizon silhouette.
 * Built-in 800ms cooldown prevents spamming during rapid combos.
 */
export function triggerSkyPulse(tone: SkyPulseTone = 'emerald'): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastPulseTimestamp < COOLDOWN_MS) return;
  lastPulseTimestamp = now;

  window.dispatchEvent(
    new CustomEvent<SkyPulseEventDetail>(SKY_PULSE_EVENT, {
      detail: { tone },
    })
  );
}

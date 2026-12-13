let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  options: {
    startFreq: number;
    endFreq?: number;
    durationSec: number;
    delaySec?: number;
    type?: OscillatorType;
    peakGain?: number;
  }
) {
  const now = ctx.currentTime + (options.delaySec ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = options.type ?? 'sine';
  osc.frequency.setValueAtTime(options.startFreq, now);
  if (options.endFreq && options.endFreq !== options.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      now + options.durationSec
    );
  }

  const peak = options.peakGain ?? 0.14;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + options.durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + options.durationSec + 0.02);
}

export function playShotSfx(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    playTone(ctx, {
      startFreq: 720,
      endFreq: 210,
      durationSec: 0.085,
      type: 'triangle',
      peakGain: 0.11,
    });
  } catch {
    // Ignore audio device errors gracefully
  }
}

export function playHitChimeSfx(
  streakAfterHit: number,
  isFinalQuestion: boolean,
  muted: boolean
) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Ascending pentatonic scale pitches with combo progression
  const comboSemitoneIndex = Math.min(streakAfterHit - 1, 7);
  const scaleFreqs = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
  const rootFreq = scaleFreqs[Math.max(0, comboSemitoneIndex)] ?? 523.25;

  try {
    playTone(ctx, {
      startFreq: rootFreq,
      endFreq: rootFreq * 1.02,
      durationSec: 0.16,
      delaySec: 0.03,
      type: 'sine',
      peakGain: 0.15,
    });

    if (streakAfterHit >= 3 || isFinalQuestion) {
      playTone(ctx, {
        startFreq: rootFreq * 1.25,
        durationSec: 0.18,
        delaySec: 0.09,
        type: 'triangle',
        peakGain: 0.13,
      });
    }

    if (streakAfterHit >= 5 || isFinalQuestion) {
      playTone(ctx, {
        startFreq: rootFreq * 1.5,
        durationSec: 0.24,
        delaySec: 0.16,
        type: 'sine',
        peakGain: 0.14,
      });
    }
  } catch {
    // Ignore audio errors
  }
}

export function playMissThudSfx(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    playTone(ctx, {
      startFreq: 195,
      endFreq: 95,
      durationSec: 0.2,
      delaySec: 0.02,
      type: 'sawtooth',
      peakGain: 0.09,
    });
  } catch {
    // Ignore audio errors
  }
}

export function playFanfareSfx(highScoreAchieved: boolean, muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = highScoreAchieved
    ? [523.25, 659.25, 783.99, 1046.5]
    : [440, 523.25, 659.25];

  try {
    notes.forEach((freq, idx) => {
      playTone(ctx, {
        startFreq: freq,
        durationSec: idx === notes.length - 1 ? 0.36 : 0.14,
        delaySec: idx * 0.11,
        type: 'triangle',
        peakGain: 0.13,
      });
    });
  } catch {
    // Ignore audio errors
  }
}

export type BeatStyleId = 'boom-bap' | 'chill-lofi' | 'upbeat-bounce';

export interface BeatStyleMeta {
  id: BeatStyleId;
  label: string;
  tagline: string;
  defaultBpm: number;
  accentClass: string;
}

export interface BeatTickEvent {
  /** 0, 1, 2, 3 corresponding to quarter-note beats 1-2-3-4 */
  beatIndex: 0 | 1 | 2 | 3;
  barIndex: number;
  stepIndex: number;
}

export const BEAT_STYLES: BeatStyleMeta[] = [
  {
    id: 'boom-bap',
    label: 'Boom-Bap',
    tagline: 'Trống kick/snare dày chất Hip-Hop 90s · Cực dễ nhấn trọng âm',
    defaultBpm: 90,
    accentClass: 'from-amber-500 to-orange-600',
  },
  {
    id: 'chill-lofi',
    label: 'Chill Lo-Fi',
    tagline: 'Nhịp trầm ấm kết hợp hợp âm Rhodes êm tai · Đọc lâu không mệt',
    defaultBpm: 84,
    accentClass: 'from-indigo-500 to-purple-600',
  },
  {
    id: 'upbeat-bounce',
    label: 'Upbeat Bounce',
    tagline: 'Nhịp tươi sáng năng động · Kích hoạt phản xạ V1–V2–V3 siêu nhanh',
    defaultBpm: 102,
    accentClass: 'from-emerald-500 to-teal-600',
  },
];

export const BEAT_BPM_MIN = 80;
export const BEAT_BPM_MAX = 110;
export const BEAT_BPM_STEP = 2;

export function clampBeatBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 92;
  const clamped = Math.max(BEAT_BPM_MIN, Math.min(BEAT_BPM_MAX, bpm));
  return Math.round(clamped / BEAT_BPM_STEP) * BEAT_BPM_STEP;
}

const LOFI_CHORD_PROGRESSION_HZ = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
];

/**
 * Pure Web Audio API rhythm synthesizer with `audioContext.currentTime` lookahead scheduling.
 * Supports 3 beat styles, live BPM (80–110), volume/mute, and smooth Auto-Ducking during TTS.
 */
export class VocabBeatEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private style: BeatStyleId = 'boom-bap';
  private bpm = 92;
  private volume = 0.7;
  private muted = false;
  private ducked = false;

  private currentStep = 0; // 0..15 (16th notes per 4/4 bar)
  private currentBar = 0;
  private nextStepTime = 0;

  private schedulerTimer: number | null = null;
  private pendingUiTimers = new Set<number>();
  private onBeatCallback: ((event: BeatTickEvent) => void) | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.11;

  public setOnBeat(callback: ((event: BeatTickEvent) => void) | null): void {
    this.onBeatCallback = callback;
  }

  public setStyle(style: BeatStyleId): void {
    this.style = style;
  }

  public setBpm(bpm: number): void {
    this.bpm = clampBeatBpm(bpm);
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMasterGain();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  /**
   * Smoothly lowers beat loudness while speechSynthesis reads a word so voice stays crisp.
   */
  public setDucking(active: boolean): void {
    this.ducked = active;
    if (!this.ctx || !this.duckGain) return;
    const target = active ? 0.26 : 1.0;
    this.duckGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume * 0.65;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.025);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtxCtor) return null;

      const ctx = new AudioCtxCtor();
      const master = ctx.createGain();
      const duck = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume * 0.65;
      duck.gain.value = this.ducked ? 0.26 : 1.0;

      duck.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.duckGain = duck;
      this.noiseBuffer = this.createWhiteNoiseBuffer(ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public start(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this.currentStep = 0;
    this.currentBar = 0;
    this.nextStepTime = ctx.currentTime + 0.05;

    this.schedulerTimer = window.setInterval(() => {
      this.runLookaheadScheduler();
    }, this.lookaheadMs);

    return true;
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.pendingUiTimers.forEach((id) => window.clearTimeout(id));
    this.pendingUiTimers.clear();
  }

  public dispose(): void {
    this.stop();
    this.onBeatCallback = null;
    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      this.duckGain = null;
      this.noiseBuffer = null;
      void ctxToClose.close().catch(() => {});
    }
  }

  private runLookaheadScheduler(): void {
    if (!this.isPlaying || !this.ctx) return;

    while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
      const step = this.currentStep;
      const bar = this.currentBar;
      const scheduledTime = this.nextStepTime;

      this.scheduleStepInstruments(step, bar, scheduledTime);

      // Fire visual beat event on exact quarter notes (steps 0, 4, 8, 12)
      if (step % 4 === 0 && this.onBeatCallback) {
        const beatIndex = (step / 4) as 0 | 1 | 2 | 3;
        const delayMs = Math.max(0, (scheduledTime - this.ctx.currentTime) * 1000);
        const timerId = window.setTimeout(() => {
          this.pendingUiTimers.delete(timerId);
          if (this.isPlaying && this.onBeatCallback) {
            this.onBeatCallback({ beatIndex, barIndex: bar, stepIndex: step });
          }
        }, delayMs);
        this.pendingUiTimers.add(timerId);
      }

      const secondsPer16th = 60 / this.bpm / 4;
      // Add subtle hip-hop swing on odd 16th steps for Boom-Bap & Chill Lo-Fi
      const swingOffset =
        this.style === 'upbeat-bounce'
          ? 0
          : step % 2 === 0
            ? secondsPer16th * 0.08
            : -secondsPer16th * 0.08;

      this.nextStepTime += secondsPer16th + swingOffset;
      this.currentStep = (this.currentStep + 1) % 16;
      if (this.currentStep === 0) {
        this.currentBar += 1;
      }
    }
  }

  private scheduleStepInstruments(
    step: number,
    bar: number,
    time: number
  ): void {
    if (!this.ctx || !this.duckGain) return;

    if (this.style === 'boom-bap') {
      // Heavy 90s Boom-Bap pattern
      if (step === 0 || step === 7 || step === 10) {
        this.playKick(time, 148, 42, 0.24, 0.95);
      }
      if (step === 4 || step === 12) {
        this.playSnare(time, 195, 0.16, 0.72, false);
      }
      if (step % 2 === 0) {
        this.playHiHat(time, step % 4 === 0 ? 0.18 : 0.1, 0.045, 7500);
      }
      if (step === 0 || step === 10) {
        const bassHz = bar % 2 === 0 ? 55.0 : 49.0; // A1 -> G1
        this.playBassNote(time, bassHz, 0.34, 0.28, 'triangle');
      }
      return;
    }

    if (this.style === 'chill-lofi') {
      // Mellow dusty Lo-Fi pattern
      if (step === 0 || step === 9) {
        this.playKick(time, 108, 46, 0.22, 0.72);
      }
      if (step === 4 || step === 12) {
        this.playSnare(time, 165, 0.13, 0.44, true);
      }
      if (step % 2 === 0) {
        this.playHiHat(time, 0.08, 0.035, 5200);
      }
      if (step === 0) {
        const chord =
          LOFI_CHORD_PROGRESSION_HZ[bar % LOFI_CHORD_PROGRESSION_HZ.length]!;
        this.playLofiChord(time, chord, (60 / this.bpm) * 3.6);
      }
      return;
    }

    // Upbeat Bounce pattern
    if (step === 0 || step === 6 || step === 8 || step === 14) {
      this.playKick(time, 165, 48, 0.18, 0.85);
    }
    if (step === 4 || step === 12) {
      this.playSnare(time, 230, 0.14, 0.65, false);
    }
    this.playHiHat(
      time,
      step % 4 === 2 ? 0.2 : step % 2 === 0 ? 0.12 : 0.055,
      step % 4 === 2 ? 0.07 : 0.03,
      9000
    );
    if (step === 0 || step === 6 || step === 8 || step === 12) {
      const notes = [65.41, 73.42, 82.41, 98.0]; // C2 D2 E2 G2
      const hz = notes[(bar + Math.floor(step / 4)) % notes.length]!;
      this.playBassNote(time, hz, 0.18, 0.24, 'sawtooth');
    }
  }

  private playKick(
    time: number,
    startHz: number,
    endHz: number,
    durationSec: number,
    gainPeak: number
  ): void {
    if (!this.ctx || !this.duckGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + durationSec * 0.65);

    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

    osc.connect(gain);
    gain.connect(this.duckGain);
    osc.start(time);
    osc.stop(time + durationSec + 0.02);
  }

  private playSnare(
    time: number,
    bodyHz: number,
    durationSec: number,
    gainPeak: number,
    softLofi: boolean
  ): void {
    if (!this.ctx || !this.duckGain || !this.noiseBuffer) return;

    // Noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = softLofi ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(softLofi ? 1500 : 1200, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(gainPeak, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.duckGain);
    noise.start(time);
    noise.stop(time + durationSec + 0.02);

    // Tonal body
    const bodyOsc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(bodyHz, time);
    bodyOsc.frequency.exponentialRampToValueAtTime(bodyHz * 0.55, time + 0.08);
    bodyGain.gain.setValueAtTime(gainPeak * 0.45, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.duckGain);
    bodyOsc.start(time);
    bodyOsc.stop(time + 0.1);
  }

  private playHiHat(
    time: number,
    gainPeak: number,
    durationSec: number,
    cutoffHz: number
  ): void {
    if (!this.ctx || !this.duckGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(cutoffHz, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.duckGain);
    noise.start(time);
    noise.stop(time + durationSec + 0.01);
  }

  private playBassNote(
    time: number,
    freqHz: number,
    durationSec: number,
    gainPeak: number,
    waveform: OscillatorType
  ): void {
    if (!this.ctx || !this.duckGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = waveform;
    osc.frequency.setValueAtTime(freqHz, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.duckGain);
    osc.start(time);
    osc.stop(time + durationSec + 0.02);
  }

  private playLofiChord(
    time: number,
    frequencies: number[],
    durationSec: number
  ): void {
    if (!this.ctx || !this.duckGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, time);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.001, time);
    chordGain.gain.linearRampToValueAtTime(0.11, time + 0.06);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + durationSec);

    filter.connect(chordGain);
    chordGain.connect(this.duckGain);

    for (const hz of frequencies) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + durationSec + 0.04);
    }
  }
}

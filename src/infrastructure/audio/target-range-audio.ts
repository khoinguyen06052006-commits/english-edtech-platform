'use client';

export type BgmLevel = 1 | 2 | 3 | 4;

export type MusicThemeId = 'arcade' | 'synthwave' | 'lofi';

export interface MusicThemeOption {
  id: MusicThemeId;
  label: string;
  description: string;
}

export const MUSIC_THEME_OPTIONS: ReadonlyArray<MusicThemeOption> = [
  {
    id: 'arcade',
    label: 'Arcade Kịch Tính',
    description: 'Năng lượng game hành động cổ điển hiện đại',
  },
  {
    id: 'synthwave',
    label: 'Cyber Synthwave',
    description: 'Âm bass điện tử tương lai lôi cuốn',
  },
  {
    id: 'lofi',
    label: 'Chill Lo-Fi',
    description: 'Nhịp êm dịu tập trung ôn từ vựng',
  },
];

export const BGM_LEVEL_CONFIG: Record<
  BgmLevel,
  { bpm: number; label: string; shortLabel: string }
> = {
  1: { bpm: 100, label: 'Sảnh chờ', shortLabel: 'Sảnh chờ' },
  2: { bpm: 118, label: 'Nhịp bắn tiêu chuẩn', shortLabel: 'Tiêu chuẩn' },
  3: { bpm: 134, label: 'Cao trào Combo', shortLabel: 'Cao trào Combo' },
  4: { bpm: 152, label: 'Nước rút 10s cuối', shortLabel: 'Nước rút 10s' },
};

export interface AdaptiveBgmStateInput {
  stage: 'lobby' | 'playing' | 'summary';
  timeLeft: number;
  streak: number;
  isFinalQuestion: boolean;
  isSuddenDeath?: boolean;
}

export interface AdaptiveBgmResolution {
  shouldPlay: boolean;
  level: BgmLevel;
  bpm: number;
  label: string;
  statusText: string;
}

export function resolveAdaptiveBgmLevel(
  input: AdaptiveBgmStateInput
): AdaptiveBgmResolution {
  if (input.stage === 'summary') {
    return {
      shouldPlay: false,
      level: 1,
      bpm: BGM_LEVEL_CONFIG[1].bpm,
      label: 'Tổng kết',
      statusText: 'Hoàn thành ván',
    };
  }

  if (input.stage === 'lobby') {
    return {
      shouldPlay: true,
      level: 1,
      bpm: BGM_LEVEL_CONFIG[1].bpm,
      label: BGM_LEVEL_CONFIG[1].label,
      statusText: `🎵 ${BGM_LEVEL_CONFIG[1].bpm} BPM · ${BGM_LEVEL_CONFIG[1].shortLabel}`,
    };
  }

  const criticalSeconds = input.isSuddenDeath ? 5 : 10;
  if (input.timeLeft <= criticalSeconds && input.timeLeft >= 0) {
    return {
      shouldPlay: true,
      level: 4,
      bpm: BGM_LEVEL_CONFIG[4].bpm,
      label: BGM_LEVEL_CONFIG[4].label,
      statusText: `🔥 ${BGM_LEVEL_CONFIG[4].bpm} BPM · ${
        input.isSuddenDeath ? 'Nước rút 5s' : BGM_LEVEL_CONFIG[4].shortLabel
      }`,
    };
  }

  if (input.streak >= 3 || input.isFinalQuestion) {
    const tag = input.isFinalQuestion
      ? 'Kho báu 2X'
      : BGM_LEVEL_CONFIG[3].shortLabel;
    return {
      shouldPlay: true,
      level: 3,
      bpm: BGM_LEVEL_CONFIG[3].bpm,
      label: BGM_LEVEL_CONFIG[3].label,
      statusText: `⚡ ${BGM_LEVEL_CONFIG[3].bpm} BPM · ${tag}`,
    };
  }

  return {
    shouldPlay: true,
    level: 2,
    bpm: BGM_LEVEL_CONFIG[2].bpm,
    label: BGM_LEVEL_CONFIG[2].label,
    statusText: `🎵 ${BGM_LEVEL_CONFIG[2].bpm} BPM · ${BGM_LEVEL_CONFIG[2].shortLabel}`,
  };
}

export interface TargetRangeAudioPreferences {
  bgmEnabled: boolean;
  bgmVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  theme: MusicThemeId;
}

export const DEFAULT_AUDIO_PREFERENCES: TargetRangeAudioPreferences = {
  bgmEnabled: true,
  bgmVolume: 0.65,
  sfxEnabled: true,
  sfxVolume: 0.85,
  theme: 'arcade',
};

export const AUDIO_PREFS_STORAGE_KEY = 'linguacore_target_range_audio_prefs';

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function loadAudioPreferences(): TargetRangeAudioPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_AUDIO_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<TargetRangeAudioPreferences>;
    const validTheme: MusicThemeId =
      parsed.theme === 'arcade' ||
      parsed.theme === 'synthwave' ||
      parsed.theme === 'lofi'
        ? parsed.theme
        : DEFAULT_AUDIO_PREFERENCES.theme;

    return {
      bgmEnabled:
        typeof parsed.bgmEnabled === 'boolean'
          ? parsed.bgmEnabled
          : DEFAULT_AUDIO_PREFERENCES.bgmEnabled,
      bgmVolume: clampUnit(
        parsed.bgmVolume,
        DEFAULT_AUDIO_PREFERENCES.bgmVolume
      ),
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_AUDIO_PREFERENCES.sfxEnabled,
      sfxVolume: clampUnit(
        parsed.sfxVolume,
        DEFAULT_AUDIO_PREFERENCES.sfxVolume
      ),
      theme: validTheme,
    };
  } catch {
    return DEFAULT_AUDIO_PREFERENCES;
  }
}

export function saveAudioPreferences(prefs: TargetRangeAudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Musical Tables (Hz frequencies for 16-step adaptive synth loops)
// ─────────────────────────────────────────────────────────────────────────────

const ARCADE_BASS_HZ = [
  65.41, 0, 65.41, 0, 77.78, 0, 98.0, 0,
  116.54, 0, 98.0, 0, 87.31, 0, 98.0, 77.78,
];
const ARCADE_LEAD_HZ = [
  523.25, 0, 622.25, 0, 783.99, 0, 622.25, 0,
  698.46, 0, 783.99, 932.33, 783.99, 0, 622.25, 587.33,
];
const ARCADE_ARP_HZ = [
  1046.5, 1244.51, 1567.98, 1244.51, 1046.5, 1244.51, 1567.98, 1244.51,
  932.33, 1174.66, 1396.91, 1174.66, 932.33, 1174.66, 1567.98, 1396.91,
];

const SYNTHWAVE_BASS_HZ = [
  55.0, 55.0, 110.0, 55.0, 55.0, 110.0, 55.0, 110.0,
  43.65, 43.65, 87.31, 43.65, 49.0, 49.0, 98.0, 65.41,
];
const SYNTHWAVE_LEAD_HZ = [
  440.0, 0, 0, 523.25, 659.25, 0, 587.33, 0,
  440.0, 0, 659.25, 0, 783.99, 0, 659.25, 523.25,
];
const SYNTHWAVE_ARP_HZ = [
  880.0, 1046.5, 1318.51, 1046.5, 880.0, 1046.5, 1318.51, 1567.98,
  698.46, 880.0, 1046.5, 880.0, 783.99, 987.77, 1174.66, 1318.51,
];

// Chill Lo-Fi Fmaj7 -> Dm7 -> Bbmaj7 -> C6 palette
const LOFI_BASS_HZ = [
  87.31, 0, 0, 0, 73.42, 0, 0, 87.31,
  58.27, 0, 0, 0, 65.41, 0, 0, 73.42,
];
const LOFI_CHORD_NOTES: Record<number, number[]> = {
  0: [349.23, 440.0, 523.25, 659.25], // Fmaj7
  4: [293.66, 349.23, 440.0, 523.25], // Dm7
  8: [233.08, 293.66, 349.23, 440.0], // Bbmaj7
  12: [261.63, 329.63, 392.0, 440.0], // C6
};
const LOFI_PLUCK_HZ = [
  0, 0, 659.25, 0, 0, 587.33, 523.25, 0,
  0, 0, 440.0, 0, 523.25, 0, 392.0, 0,
];

class AdaptiveTargetRangeAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmMasterGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private prefs: TargetRangeAudioPreferences = { ...DEFAULT_AUDIO_PREFERENCES };
  private isPlaying = false;
  private currentLevel: BgmLevel = 1;
  private currentBpm = BGM_LEVEL_CONFIG[1].bpm;
  private currentTimeLeft = 45;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;

  private speechActive = false;
  private timedDuckActive = false;
  private timedDuckTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.bgmDuckGain = this.ctx.createGain();
        this.bgmMasterGain = this.ctx.createGain();
        this.sfxMasterGain = this.ctx.createGain();

        this.bgmDuckGain.gain.value = 1.0;
        this.bgmMasterGain.gain.value = this.computeTargetBgmGain();
        this.sfxMasterGain.gain.value = this.computeTargetSfxGain();

        this.bgmDuckGain.connect(this.bgmMasterGain);
        this.bgmMasterGain.connect(this.ctx.destination);
        this.sfxMasterGain.connect(this.ctx.destination);

        // Pre-build 0.25s white noise buffer for drums/cymbals
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private computeTargetBgmGain(): number {
    if (!this.prefs.bgmEnabled) return 0;
    // Scale BGM comfortably underneath voice & SFX
    return this.prefs.bgmVolume * 0.28;
  }

  private computeTargetSfxGain(): number {
    if (!this.prefs.sfxEnabled) return 0;
    return this.prefs.sfxVolume * 0.85;
  }

  private syncMasterGains(immediate = false): void {
    if (!this.ctx || !this.bgmMasterGain || !this.sfxMasterGain || !this.bgmDuckGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const bgmTarget = this.computeTargetBgmGain();
    const sfxTarget = this.computeTargetSfxGain();
    const duckTarget = this.speechActive || this.timedDuckActive ? 0.15 : 1.0;

    if (immediate) {
      this.bgmMasterGain.gain.setValueAtTime(bgmTarget, now);
      this.sfxMasterGain.gain.setValueAtTime(sfxTarget, now);
      this.bgmDuckGain.gain.setValueAtTime(duckTarget, now);
      return;
    }

    this.bgmMasterGain.gain.setTargetAtTime(bgmTarget, now, 0.04);
    this.sfxMasterGain.gain.setTargetAtTime(sfxTarget, now, 0.02);
    this.bgmDuckGain.gain.setTargetAtTime(
      duckTarget,
      now,
      duckTarget < 1 ? 0.035 : 0.14
    );
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx) {
      this.syncMasterGains(true);
    }
  }

  public setPreferences(nextPrefs: TargetRangeAudioPreferences): void {
    this.prefs = { ...nextPrefs };
    this.syncMasterGains();

    if (!this.prefs.bgmEnabled) {
      this.stopSchedulerOnly();
    } else if (this.isPlaying && !this.schedulerTimer) {
      this.startSchedulerLoop();
    }
  }

  public setBgmPlaying(shouldPlay: boolean, state?: AdaptiveBgmStateInput): void {
    if (state) {
      const resolved = resolveAdaptiveBgmLevel(state);
      this.currentLevel = resolved.level;
      this.currentBpm = resolved.bpm;
      this.currentTimeLeft = state.timeLeft;
    }

    this.isPlaying = shouldPlay;

    if (!shouldPlay || !this.prefs.bgmEnabled) {
      this.stopSchedulerOnly();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.schedulerTimer) {
      this.startSchedulerLoop();
    }
  }

  public updateAdaptiveState(input: AdaptiveBgmStateInput): AdaptiveBgmResolution {
    const resolved = resolveAdaptiveBgmLevel(input);
    this.currentLevel = resolved.level;
    this.currentBpm = resolved.bpm;
    this.currentTimeLeft = input.timeLeft;
    this.isPlaying = resolved.shouldPlay;

    if (!resolved.shouldPlay || !this.prefs.bgmEnabled) {
      this.stopSchedulerOnly();
    } else if (this.ctx && !this.schedulerTimer) {
      this.startSchedulerLoop();
    }

    return resolved;
  }

  /**
   * Auto-ducks BGM down to 15% cleanly during pronunciation playback.
   */
  public duckForSpeech(durationMs = 1550): void {
    this.timedDuckActive = true;
    this.syncMasterGains();

    if (this.timedDuckTimer) {
      clearTimeout(this.timedDuckTimer);
    }
    this.timedDuckTimer = setTimeout(() => {
      this.timedDuckActive = false;
      this.timedDuckTimer = null;
      this.syncMasterGains();
    }, Math.max(400, durationMs));
  }

  public setSpeechActive(active: boolean): void {
    this.speechActive = active;
    if (!active && !this.timedDuckActive) {
      this.syncMasterGains();
    } else if (active) {
      this.syncMasterGains();
    }
  }

  public stopAll(): void {
    this.isPlaying = false;
    this.stopSchedulerOnly();
    if (this.timedDuckTimer) {
      clearTimeout(this.timedDuckTimer);
      this.timedDuckTimer = null;
    }
    this.timedDuckActive = false;
    this.speechActive = false;
  }

  private stopSchedulerOnly(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private startSchedulerLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.schedulerTimer) return;

    this.nextNoteTime = ctx.currentTime + 0.05;

    this.schedulerTimer = setInterval(() => {
      if (!this.ctx || !this.isPlaying || !this.prefs.bgmEnabled) {
        return;
      }
      if (this.ctx.state !== 'running') {
        return;
      }

      const scheduleAheadSec = 0.12;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleStep(this.currentStep, this.nextNoteTime);
        const secondsPer16th = 60 / this.currentBpm / 4;
        this.nextNoteTime += secondsPer16th;
        this.currentStep = (this.currentStep + 1) % 16;
      }
    }, 25);
  }

  private triggerBgmTone(
    freq: number,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    gainLevel: number,
    filterHz?: number
  ): void {
    if (!this.ctx || !this.bgmDuckGain || freq <= 0) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainLevel, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    if (filterHz) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.bgmDuckGain);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  private triggerBgmDrumKick(startTime: number, level: BgmLevel): void {
    if (!this.ctx || !this.bgmDuckGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(level >= 4 ? 150 : 125, startTime);
    osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.11);

    gain.gain.setValueAtTime(0.42, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);

    osc.connect(gain);
    gain.connect(this.bgmDuckGain);
    osc.start(startTime);
    osc.stop(startTime + 0.13);
  }

  private triggerBgmHiHat(startTime: number, peak = 0.09, filterFreq = 6500): void {
    if (!this.ctx || !this.bgmDuckGain || !this.noiseBuffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmDuckGain);

    source.start(startTime);
    source.stop(startTime + 0.055);
  }

  private triggerCountdownTick(startTime: number, step: number): void {
    if (!this.ctx || !this.bgmDuckGain) return;
    // Escalate pitch every remaining second during final 10s
    const secondsElapsedInRush = Math.max(0, 10 - this.currentTimeLeft);
    const baseTickHz = 980 + secondsElapsedInRush * 58;
    const freq = step % 8 === 0 ? baseTickHz * 1.15 : baseTickHz;
    this.triggerBgmTone(freq, startTime, 0.045, 'sine', 0.16);
  }

  private scheduleStep(step: number, time: number): void {
    const level = this.currentLevel;
    const theme = this.prefs.theme;
    const stepLen = 60 / this.currentBpm / 4;

    if (theme === 'arcade') {
      const bass = ARCADE_BASS_HZ[step];
      if (bass > 0 && (level >= 2 || step % 4 === 0)) {
        this.triggerBgmTone(
          bass,
          time,
          stepLen * (level === 1 ? 1.5 : 0.9),
          level === 1 ? 'triangle' : 'sawtooth',
          level === 1 ? 0.2 : 0.24,
          level === 1 ? 700 : 1200
        );
      }

      const lead = ARCADE_LEAD_HZ[step];
      if (lead > 0 && (level >= 2 || step % 4 === 0)) {
        this.triggerBgmTone(
          lead,
          time,
          stepLen * 1.1,
          level === 1 ? 'sine' : 'triangle',
          level === 1 ? 0.14 : 0.18
        );
      }

      if (level >= 3) {
        const arp = ARCADE_ARP_HZ[step];
        if (arp > 0) {
          this.triggerBgmTone(arp, time, stepLen * 0.65, 'square', 0.075, 2200);
        }
        if (step % 4 === 0) this.triggerBgmDrumKick(time, level);
        if (step % 2 === 1) this.triggerBgmHiHat(time, 0.08, 6500);
      } else if (level === 2 && step % 4 === 0) {
        this.triggerBgmDrumKick(time, level);
      }
    } else if (theme === 'synthwave') {
      const bass = SYNTHWAVE_BASS_HZ[step];
      if (bass > 0 && (level >= 2 || step % 4 === 0)) {
        this.triggerBgmTone(
          bass,
          time,
          stepLen * 0.85,
          'sawtooth',
          level === 1 ? 0.18 : 0.26,
          level === 1 ? 520 : 950
        );
      }

      const lead = SYNTHWAVE_LEAD_HZ[step];
      if (lead > 0) {
        this.triggerBgmTone(
          lead,
          time,
          stepLen * 1.7,
          'triangle',
          level === 1 ? 0.14 : 0.19
        );
      }

      if (level >= 3) {
        const arp = SYNTHWAVE_ARP_HZ[step];
        if (arp > 0) {
          this.triggerBgmTone(arp, time, stepLen * 0.75, 'sine', 0.1);
        }
        if (step === 0 || step === 8) this.triggerBgmDrumKick(time, level);
        if (step === 4 || step === 12) this.triggerBgmHiHat(time, 0.14, 2400);
        if (step % 2 === 1) this.triggerBgmHiHat(time, 0.06, 7500);
      } else if (level === 2 && (step === 0 || step === 8)) {
        this.triggerBgmDrumKick(time, level);
      }
    } else {
      // Chill Lo-Fi
      const bass = LOFI_BASS_HZ[step];
      if (bass > 0) {
        this.triggerBgmTone(bass, time, stepLen * 2.2, 'sine', 0.24);
      }

      const chord = LOFI_CHORD_NOTES[step];
      if (chord) {
        chord.forEach((hz) => {
          this.triggerBgmTone(hz, time, stepLen * 3.4, 'sine', 0.065, 1400);
        });
      }

      const pluck = LOFI_PLUCK_HZ[step];
      if (pluck > 0 && (level >= 2 || step === 2 || step === 10)) {
        this.triggerBgmTone(pluck, time, stepLen * 1.3, 'triangle', 0.08, 1800);
      }

      if (step === 0 || (level >= 3 && step === 10)) {
        this.triggerBgmDrumKick(time, level);
      }
      if (step % 2 === 1) {
        this.triggerBgmHiHat(time, level >= 3 ? 0.05 : 0.03, 4500);
      }
    }

    // Level 4 urgent pitch-rising tick-tock every quarter beat
    if (level === 4 && step % 4 === 0) {
      this.triggerCountdownTick(time, step);
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Sound Effects (SFX) — Independent channel
  // ───────────────────────────────────────────────────────────────────────────

  private triggerSfxTone(
    startFreq: number,
    endFreq: number | undefined,
    durationSec: number,
    delaySec = 0,
    type: OscillatorType = 'sine',
    peakGain = 0.2
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMasterGain || !this.prefs.sfxEnabled) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(25, endFreq),
        now + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.sfxMasterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  public playShot(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(760, 185, 0.085, 0, 'triangle', 0.16);
  }

  public playHit(streakAfterHit: number, isFinalQuestion: boolean): void {
    if (!this.prefs.sfxEnabled) return;

    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
    const idx = Math.min(Math.max(0, streakAfterHit - 1), scale.length - 1);
    const root = scale[idx] ?? 523.25;

    this.triggerSfxTone(root, root * 1.03, 0.17, 0.03, 'sine', 0.22);

    if (streakAfterHit >= 3 || isFinalQuestion) {
      this.triggerSfxTone(root * 1.25, undefined, 0.2, 0.09, 'triangle', 0.18);
    }
    if (streakAfterHit >= 5 || isFinalQuestion) {
      this.triggerSfxTone(root * 1.5, undefined, 0.24, 0.15, 'sine', 0.19);
    }
    if (streakAfterHit >= 7 || isFinalQuestion) {
      this.triggerSfxTone(root * 2.0, undefined, 0.28, 0.21, 'triangle', 0.16);
    }
  }

  public playMiss(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(210, 82, 0.22, 0.02, 'sawtooth', 0.14);
    this.triggerSfxTone(145, 72, 0.18, 0.08, 'triangle', 0.12);
  }

  public playFreeze(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(1046.5, 1567.98, 0.16, 0, 'sine', 0.18);
    this.triggerSfxTone(1318.51, 2093.0, 0.22, 0.07, 'triangle', 0.14);
  }

  public playFiftyFifty(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(440, 220, 0.1, 0, 'triangle', 0.15);
    this.triggerSfxTone(587.33, 880, 0.15, 0.06, 'sine', 0.17);
  }

  public playDoubleCharge(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(523.25, undefined, 0.1, 0, 'triangle', 0.16);
    this.triggerSfxTone(783.99, undefined, 0.12, 0.06, 'triangle', 0.18);
    this.triggerSfxTone(1046.5, undefined, 0.2, 0.12, 'sine', 0.2);
  }

  public playBossBanner(): void {
    if (!this.prefs.sfxEnabled) return;
    this.triggerSfxTone(261.63, undefined, 0.14, 0, 'sawtooth', 0.12);
    this.triggerSfxTone(329.63, undefined, 0.14, 0.09, 'triangle', 0.15);
    this.triggerSfxTone(523.25, undefined, 0.28, 0.18, 'sine', 0.2);
  }

  public playVictoryFanfare(isNewBest: boolean): void {
    if (!this.prefs.sfxEnabled) return;

    const notes = isNewBest
      ? [523.25, 659.25, 783.99, 1046.5, 987.77, 1318.51]
      : [440, 554.37, 659.25, 880];

    notes.forEach((hz, idx) => {
      const isLast = idx === notes.length - 1;
      this.triggerSfxTone(
        hz,
        undefined,
        isLast ? 0.42 : 0.14,
        idx * 0.11,
        'triangle',
        isLast ? 0.24 : 0.18
      );
    });
  }

  public playLowScoreOutro(): void {
    if (!this.prefs.sfxEnabled) return;

    // Playful cartoon descending "wah-wah-waaah" outro
    const notes: Array<[number, number, number]> = [
      [349.23, 330.0, 0.22],
      [329.63, 311.13, 0.22],
      [311.13, 293.66, 0.22],
      [293.66, 220.0, 0.52],
    ];
    notes.forEach(([startHz, endHz, dur], idx) => {
      this.triggerSfxTone(
        startHz,
        endHz,
        dur,
        idx * 0.23,
        'sawtooth',
        0.13
      );
    });
  }
}

export const targetRangeAudio = new AdaptiveTargetRangeAudioEngine();

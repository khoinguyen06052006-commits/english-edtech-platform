'use client';

import {
  loadAudioPreferences,
  targetRangeAudio,
} from '@/infrastructure/audio/target-range-audio';

export type AmbientChannelId =
  | 'rain'
  | 'campfire'
  | 'ocean'
  | 'wind'
  | 'cafe'
  | 'lofi';

export type AmbientVolumes = Record<AmbientChannelId, number>; // 0..100

export interface AmbientChannelMeta {
  id: AmbientChannelId;
  label: string;
  subtitle: string;
  emoji: string;
}

export interface AmbientPreset {
  id: string;
  label: string;
  emoji: string;
  description: string;
  volumes: AmbientVolumes;
}

export const AMBIENT_CHANNELS: ReadonlyArray<AmbientChannelMeta> = [
  {
    id: 'rain',
    label: 'Mưa rơi',
    subtitle: 'Tiếng mưa dịu & giọt rơi nhẹ',
    emoji: '🌧️',
  },
  {
    id: 'campfire',
    label: 'Lửa trại',
    subtitle: 'Âm trầm ấm & tiếng tí tách',
    emoji: '🔥',
  },
  {
    id: 'ocean',
    label: 'Sóng biển',
    subtitle: 'Nhịp sóng vỗ bờ lên xuống chậm',
    emoji: '🌊',
  },
  {
    id: 'wind',
    label: 'Gió đêm',
    subtitle: 'Luồng gió nhẹ qua khung cửa',
    emoji: '🍃',
  },
  {
    id: 'cafe',
    label: 'Quán cà phê / Brown Noise',
    subtitle: 'Nhiễu nâu trầm đều giúp tĩnh tâm',
    emoji: '☕',
  },
  {
    id: 'lofi',
    label: 'Nhạc nền Lo-Fi',
    subtitle: 'Hòa âm Fmaj7 – Dm7 êm dịu',
    emoji: '🎵',
  },
];

export const ZERO_AMBIENT_VOLUMES: AmbientVolumes = {
  rain: 0,
  campfire: 0,
  ocean: 0,
  wind: 0,
  cafe: 0,
  lofi: 0,
};

export const AMBIENT_PRESETS: ReadonlyArray<AmbientPreset> = [
  {
    id: 'rainy-night',
    label: 'Đêm Mưa Tập Trung',
    emoji: '🌧️',
    description: 'Mưa rơi + chút lửa ấm + gió nhẹ & Lo-Fi êm ái',
    volumes: {
      rain: 70,
      campfire: 18,
      ocean: 0,
      wind: 22,
      cafe: 15,
      lofi: 45,
    },
  },
  {
    id: 'warm-camp',
    label: 'Trại Hè Ấm Áp',
    emoji: '🔥',
    description: 'Lửa trại tí tách + gió đêm & tiếng sóng xa',
    volumes: {
      rain: 0,
      campfire: 72,
      ocean: 16,
      wind: 32,
      cafe: 0,
      lofi: 28,
    },
  },
  {
    id: 'morning-cafe',
    label: 'Quán Cà Phê Sáng',
    emoji: '☕',
    description: 'Brown noise trầm dịu + mưa nhẹ ngoài kính + Lo-Fi',
    volumes: {
      rain: 20,
      campfire: 0,
      ocean: 0,
      wind: 0,
      cafe: 68,
      lofi: 55,
    },
  },
];

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function createNoiseBuffer(
  ctx: AudioContext,
  type: 'white' | 'pink' | 'brown',
  durationSec = 4
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const output = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < length; i += 1) {
      output[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  if (type === 'pink') {
    // Paul Kellet's refined pink-noise filter
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // Smooth warm Brown noise (integrated white noise)
  let lastOut = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    output[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
  }
  return buffer;
}

/**
 * Pure Web Audio API 6-channel procedural ambient mixer.
 * - Zero external audio files / zero network egress.
 * - Strictly initializes AudioContext ONLY on user interaction.
 * - Cleanly stops, disconnects & closes all audio nodes on dispose().
 */
export class StudyRoomAmbientMixer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channelGains: Partial<Record<Exclude<AmbientChannelId, 'lofi'>, GainNode>> =
    {};

  private activeSources: AudioScheduledSourceNode[] = [];
  private activeNodes: AudioNode[] = [];
  private dropletTimer: ReturnType<typeof setInterval> | null = null;
  private crackleTimer: ReturnType<typeof setInterval> | null = null;
  private shortNoiseBuffer: AudioBuffer | null = null;

  private volumes: AmbientVolumes = { ...ZERO_AMBIENT_VOLUMES };
  private masterVolume = 85; // 0..100
  private muted = false;
  private ducked = false;
  private lofiActivated = false;
  private disposed = false;

  private ensureAudioGraph(): AudioContext | null {
    if (this.disposed || typeof window === 'undefined') return null;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        const master = ctx.createGain();
        master.gain.value = this.muted ? 0 : 0.85;
        master.connect(ctx.destination);
        this.masterGain = master;
        this.activeNodes.push(master);

        const whiteBuf = createNoiseBuffer(ctx, 'white', 3);
        const pinkBuf = createNoiseBuffer(ctx, 'pink', 5);
        const brownBuf = createNoiseBuffer(ctx, 'brown', 5);
        this.shortNoiseBuffer = createNoiseBuffer(ctx, 'white', 0.15);

        // 1. RAIN: Filtered pink/white noise bed + subtle droplet ticks
        const rainGain = ctx.createGain();
        rainGain.gain.value = 0;
        const rainBand = ctx.createBiquadFilter();
        rainBand.type = 'bandpass';
        rainBand.frequency.value = 1250;
        rainBand.Q.value = 0.7;
        const rainHigh = ctx.createBiquadFilter();
        rainHigh.type = 'highpass';
        rainHigh.frequency.value = 320;
        const rainSrc = ctx.createBufferSource();
        rainSrc.buffer = pinkBuf;
        rainSrc.loop = true;
        rainSrc.connect(rainHigh);
        rainHigh.connect(rainBand);
        rainBand.connect(rainGain);
        rainGain.connect(master);
        rainSrc.start();
        this.channelGains.rain = rainGain;
        this.activeSources.push(rainSrc);
        this.activeNodes.push(rainHigh, rainBand, rainGain);

        // 2. CAMPFIRE: Warm low rumble bed + subtle random crackles
        const fireGain = ctx.createGain();
        fireGain.gain.value = 0;
        const fireLow = ctx.createBiquadFilter();
        fireLow.type = 'lowpass';
        fireLow.frequency.value = 175;
        const fireSrc = ctx.createBufferSource();
        fireSrc.buffer = brownBuf;
        fireSrc.loop = true;
        fireSrc.connect(fireLow);
        fireLow.connect(fireGain);
        fireGain.connect(master);
        fireSrc.start();
        this.channelGains.campfire = fireGain;
        this.activeSources.push(fireSrc);
        this.activeNodes.push(fireLow, fireGain);

        // 3. OCEAN WAVES: Pink noise with slow 0.11 Hz LFO amplitude + lowpass swell
        const oceanGain = ctx.createGain();
        oceanGain.gain.value = 0;
        const oceanWaveAmp = ctx.createGain();
        oceanWaveAmp.gain.value = 0.55;
        const oceanFilter = ctx.createBiquadFilter();
        oceanFilter.type = 'lowpass';
        oceanFilter.frequency.value = 460;
        oceanFilter.Q.value = 0.9;

        const oceanSrc = ctx.createBufferSource();
        oceanSrc.buffer = pinkBuf;
        oceanSrc.loop = true;

        const oceanLfo = ctx.createOscillator();
        oceanLfo.type = 'sine';
        oceanLfo.frequency.value = 0.11; // ~9s wave swell
        const oceanAmpDepth = ctx.createGain();
        oceanAmpDepth.gain.value = 0.35;
        const oceanFreqDepth = ctx.createGain();
        oceanFreqDepth.gain.value = 260;

        oceanLfo.connect(oceanAmpDepth);
        oceanAmpDepth.connect(oceanWaveAmp.gain);
        oceanLfo.connect(oceanFreqDepth);
        oceanFreqDepth.connect(oceanFilter.frequency);

        oceanSrc.connect(oceanFilter);
        oceanFilter.connect(oceanWaveAmp);
        oceanWaveAmp.connect(oceanGain);
        oceanGain.connect(master);

        oceanSrc.start();
        oceanLfo.start();
        this.channelGains.ocean = oceanGain;
        this.activeSources.push(oceanSrc, oceanLfo);
        this.activeNodes.push(
          oceanFilter,
          oceanWaveAmp,
          oceanAmpDepth,
          oceanFreqDepth,
          oceanGain
        );

        // 4. NIGHT WIND: Resonant bandpass slowly sweeping across 240–660 Hz
        const windGain = ctx.createGain();
        windGain.gain.value = 0;
        const windFilter = ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.value = 420;
        windFilter.Q.value = 3.2;

        const windSrc = ctx.createBufferSource();
        windSrc.buffer = whiteBuf;
        windSrc.loop = true;

        const windLfo = ctx.createOscillator();
        windLfo.type = 'sine';
        windLfo.frequency.value = 0.075;
        const windDepth = ctx.createGain();
        windDepth.gain.value = 200;

        windLfo.connect(windDepth);
        windDepth.connect(windFilter.frequency);

        windSrc.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(master);

        windSrc.start();
        windLfo.start();
        this.channelGains.wind = windGain;
        this.activeSources.push(windSrc, windLfo);
        this.activeNodes.push(windFilter, windDepth, windGain);

        // 5. CAFE / BROWN NOISE: Smooth low-passed warm brown noise bed
        const cafeGain = ctx.createGain();
        cafeGain.gain.value = 0;
        const cafeLow = ctx.createBiquadFilter();
        cafeLow.type = 'lowpass';
        cafeLow.frequency.value = 480;
        const cafeMid = ctx.createBiquadFilter();
        cafeMid.type = 'peaking';
        cafeMid.frequency.value = 280;
        cafeMid.gain.value = 2.5;

        const cafeSrc = ctx.createBufferSource();
        cafeSrc.buffer = brownBuf;
        cafeSrc.loop = true;
        cafeSrc.connect(cafeLow);
        cafeLow.connect(cafeMid);
        cafeMid.connect(cafeGain);
        cafeGain.connect(master);
        cafeSrc.start();
        this.channelGains.cafe = cafeGain;
        this.activeSources.push(cafeSrc);
        this.activeNodes.push(cafeLow, cafeMid, cafeGain);

        // Procedural droplet & campfire crackle micro-impulses
        this.startMicroImpulses();
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private startMicroImpulses(): void {
    if (!this.dropletTimer) {
      this.dropletTimer = setInterval(() => {
        if (
          this.disposed ||
          this.muted ||
          !this.ctx ||
          this.ctx.state !== 'running' ||
          !this.channelGains.rain ||
          this.volumes.rain <= 5
        ) {
          return;
        }
        // Probabilistic soft raindrop ping
        if (Math.random() > 0.45) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const baseFreq = 1100 + Math.random() * 1400;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.032);

        const peak = 0.045 * (this.volumes.rain / 100);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

        osc.connect(gain);
        gain.connect(this.channelGains.rain);
        osc.start(now);
        osc.stop(now + 0.05);
      }, 240);
    }

    if (!this.crackleTimer) {
      this.crackleTimer = setInterval(() => {
        if (
          this.disposed ||
          this.muted ||
          !this.ctx ||
          this.ctx.state !== 'running' ||
          !this.shortNoiseBuffer ||
          !this.channelGains.campfire ||
          this.volumes.campfire <= 5
        ) {
          return;
        }
        if (Math.random() > 0.55) return;

        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.shortNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1700 + Math.random() * 2400, now);
        bp.Q.value = 2.8;

        const gain = this.ctx.createGain();
        const peak = 0.24 * (this.volumes.campfire / 100);
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.02);

        src.connect(bp);
        bp.connect(gain);
        gain.connect(this.channelGains.campfire);
        src.start(now);
        src.stop(now + 0.06);
      }, 190);
    }
  }

  private syncAllGains(): void {
    const now = this.ctx?.currentTime ?? 0;

    if (this.ctx && this.masterGain) {
      const duckFactor = this.ducked ? 0.25 : 1;
      const targetMaster = this.muted
        ? 0
        : (this.masterVolume / 100) * duckFactor;
      this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.06);

      const scaling: Record<Exclude<AmbientChannelId, 'lofi'>, number> = {
        rain: 0.48,
        campfire: 0.52,
        ocean: 0.42,
        wind: 0.22,
        cafe: 0.42,
      };

      (Object.keys(scaling) as Array<Exclude<AmbientChannelId, 'lofi'>>).forEach(
        (key) => {
          const node = this.channelGains[key];
          if (node) {
            const target = (this.volumes[key] / 100) * scaling[key];
            node.gain.setTargetAtTime(target, now, 0.05);
          }
        }
      );
    }

    // Channel 6: Reuse Lo-Fi synth from targetRangeAudio without overwriting saved user prefs
    const duckFactor = this.ducked ? 0.25 : 1;
    const effectiveLofi = this.muted
      ? 0
      : (this.volumes.lofi / 100) * (this.masterVolume / 100) * duckFactor;
    if (effectiveLofi > 0.01) {
      this.lofiActivated = true;
      targetRangeAudio.unlock();
      targetRangeAudio.setPreferences({
        bgmEnabled: true,
        bgmVolume: effectiveLofi,
        sfxEnabled: false,
        sfxVolume: 0,
        theme: 'lofi',
      });
      targetRangeAudio.setBgmPlaying(true, {
        stage: 'lobby',
        timeLeft: 45,
        streak: 0,
        isFinalQuestion: false,
      });
    } else if (this.lofiActivated) {
      targetRangeAudio.setBgmPlaying(false);
    }
  }

  public setChannelVolume(id: AmbientChannelId, percent: number): void {
    const nextVal = clampPercent(percent);
    this.volumes = { ...this.volumes, [id]: nextVal };

    if (id !== 'lofi' && nextVal > 0) {
      this.ensureAudioGraph();
    }
    this.syncAllGains();
  }

  public applyVolumes(next: AmbientVolumes): void {
    this.volumes = {
      rain: clampPercent(next.rain),
      campfire: clampPercent(next.campfire),
      ocean: clampPercent(next.ocean),
      wind: clampPercent(next.wind),
      cafe: clampPercent(next.cafe),
      lofi: clampPercent(next.lofi),
    };

    const anyProceduralActive =
      this.volumes.rain > 0 ||
      this.volumes.campfire > 0 ||
      this.volumes.ocean > 0 ||
      this.volumes.wind > 0 ||
      this.volumes.cafe > 0;

    if (anyProceduralActive) {
      this.ensureAudioGraph();
    }

    this.syncAllGains();
  }

  public setMasterVolume(percent: number): void {
    this.masterVolume = clampPercent(percent);
    this.syncAllGains();
  }

  public setDucking(nextDucked: boolean): void {
    if (this.ducked === nextDucked) return;
    this.ducked = nextDucked;
    this.syncAllGains();
  }

  public stopAndRelease(): void {
    this.volumes = { ...ZERO_AMBIENT_VOLUMES };
    this.ducked = false;
    this.dispose();
    // Allow re-initialization cleanly on future user interaction
    this.disposed = false;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (!nextMuted) {
      const anyProceduralActive =
        this.volumes.rain > 0 ||
        this.volumes.campfire > 0 ||
        this.volumes.ocean > 0 ||
        this.volumes.wind > 0 ||
        this.volumes.cafe > 0;
      if (anyProceduralActive) {
        this.ensureAudioGraph();
      }
    }
    this.syncAllGains();
  }

  public playPomodoroChime(phase: 'focus_done' | 'break_done'): void {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    const notes =
      phase === 'focus_done'
        ? [523.25, 659.25, 783.99, 1046.5] // Warm C-major ascending chime
        : [659.25, 783.99, 987.77]; // Gentle E-minor wake chime

    const baseTime = ctx.currentTime + 0.03;
    notes.forEach((freq, idx) => {
      const start = baseTime + idx * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }

  public dispose(): void {
    this.disposed = true;

    if (this.dropletTimer) {
      clearInterval(this.dropletTimer);
      this.dropletTimer = null;
    }
    if (this.crackleTimer) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }

    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeSources = [];

    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeNodes = [];
    this.channelGains = {};

    if (this.ctx) {
      const closing = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      void closing.close().catch(() => {});
    }

    if (this.lofiActivated) {
      targetRangeAudio.stopAll();
      targetRangeAudio.setPreferences(loadAudioPreferences());
      this.lofiActivated = false;
    }
  }
}

'use client';

/**
 * Pure Web Audio API Airport / Train Station PA Acoustic Simulator
 * - Synthesizes 3-note terminal chimes routed through a procedural high-ceiling ConvolverNode IR
 * - Synthesizes subtle concourse/crowd pink-noise ambience with bandpass LFO movement
 * - Supports live noise-level control (0..100%) and smooth Auto-Ducking during speechSynthesis playback
 * - Zero external MP3/WAV files; cleans up every node & timer on stop/dispose
 */
export class PaAnnouncementAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceLfo: OscillatorNode | null = null;
  private convolver: ConvolverNode | null = null;
  private activeOscillators = new Set<OscillatorNode>();
  private noisePercent = 35;
  private isDucked = false;
  private ambienceRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);
      this.convolver = this.createHallReverb(this.ctx, 1.55, 2.4);
      this.convolver.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }

    return this.ctx;
  }

  /** Procedural impulse response simulating a cavernous airport/rail terminal ceiling */
  private createHallReverb(
    ctx: AudioContext,
    durationSec: number,
    decay: number
  ): ConvolverNode {
    const convolver = ctx.createConvolver();
    const rate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * durationSec));
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch += 1) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        channelData[i] = (Math.random() * 2 - 1) * env * 0.42;
      }
    }
    convolver.buffer = impulse;
    return convolver;
  }

  /** Creates loopable pink-noise buffer (Paul Kellet approximation) for soft concourse crowd */
  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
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
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.032;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private computeAmbienceGain(): number {
    const normalized = Math.max(0, Math.min(100, this.noisePercent)) / 100;
    const base = normalized * 0.42;
    // Gentle auto-ducking while voice speaks so the announcement stays intelligible
    return this.isDucked ? base * 0.58 : base;
  }

  public setNoiseLevel(percent: number): void {
    this.noisePercent = Math.max(0, Math.min(100, percent));
    if (this.ctx && this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(
        this.computeAmbienceGain(),
        this.ctx.currentTime,
        0.12
      );
    }
  }

  public setDucking(ducked: boolean): void {
    this.isDucked = ducked;
    if (this.ctx && this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(
        this.computeAmbienceGain(),
        this.ctx.currentTime,
        0.14
      );
    }
  }

  public startAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.ambienceRunning) return;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 4);
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 680;
    bandpass.Q.value = 0.75;

    // Subtle slow LFO modulating concourse murmur resonance
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.19;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.frequency);

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    ambGain.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.computeAmbienceGain()),
      ctx.currentTime + 0.35
    );

    src.connect(bandpass);
    bandpass.connect(ambGain);
    ambGain.connect(this.masterGain);

    src.start();
    lfo.start();

    this.ambienceSource = src;
    this.ambienceLfo = lfo;
    this.ambienceGain = ambGain;
    this.ambienceRunning = true;
  }

  public stopAmbience(): void {
    if (!this.ambienceRunning) return;
    try {
      if (this.ctx && this.ambienceGain) {
        this.ambienceGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      this.ambienceSource?.stop();
      this.ambienceSource?.disconnect();
    } catch {
      // Ignore already stopped sources
    }
    try {
      this.ambienceLfo?.stop();
      this.ambienceLfo?.disconnect();
    } catch {
      // Ignore already stopped oscillators
    }
    this.ambienceSource = null;
    this.ambienceLfo = null;
    this.ambienceGain = null;
    this.ambienceRunning = false;
  }

  /**
   * Plays iconic airport / train terminal chime through procedural ConvolverNode reverb.
   * Returns duration in ms so caller can trigger speechSynthesis smoothly right after the chime.
   */
  public playChime(variant: 'airport' | 'train' | 'closing'): number {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.convolver) return 0;

    const now = ctx.currentTime;
    const notes =
      variant === 'airport'
        ? [
            { freq: 523.25, t: 0, dur: 0.42 }, // C5
            { freq: 659.25, t: 0.24, dur: 0.46 }, // E5
            { freq: 783.99, t: 0.48, dur: 0.72 }, // G5
          ]
        : variant === 'train'
          ? [
              { freq: 587.33, t: 0, dur: 0.44 }, // D5
              { freq: 440.0, t: 0.28, dur: 0.68 }, // A4
            ]
          : [
              { freq: 659.25, t: 0, dur: 0.3 },
              { freq: 523.25, t: 0.2, dur: 0.45 },
            ];

    notes.forEach((n) => {
      const oscSine = ctx.createOscillator();
      const oscTri = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const wetGain = ctx.createGain();

      oscSine.type = 'sine';
      oscTri.type = 'triangle';
      oscSine.frequency.setValueAtTime(n.freq, now + n.t);
      oscTri.frequency.setValueAtTime(n.freq * 2, now + n.t);

      const triTrim = ctx.createGain();
      triTrim.gain.value = 0.14;

      noteGain.gain.setValueAtTime(0.0001, now + n.t);
      noteGain.gain.linearRampToValueAtTime(0.22, now + n.t + 0.02);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.dur);

      wetGain.gain.value = 0.62;

      oscSine.connect(noteGain);
      oscTri.connect(triTrim);
      triTrim.connect(noteGain);

      // Dry + ConvolverNode reverb hall tail
      noteGain.connect(this.masterGain!);
      noteGain.connect(wetGain);
      wetGain.connect(this.convolver!);

      oscSine.start(now + n.t);
      oscTri.start(now + n.t);
      oscSine.stop(now + n.t + n.dur + 0.04);
      oscTri.stop(now + n.t + n.dur + 0.04);

      this.activeOscillators.add(oscSine);
      this.activeOscillators.add(oscTri);
      oscSine.onended = () => this.activeOscillators.delete(oscSine);
      oscTri.onended = () => this.activeOscillators.delete(oscTri);
    });

    return variant === 'airport' ? 920 : variant === 'train' ? 760 : 520;
  }

  public stopAll(): void {
    this.stopAmbience();
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already ended oscillators
      }
    });
    this.activeOscillators.clear();
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.masterGain = null;
    this.convolver = null;
  }
}

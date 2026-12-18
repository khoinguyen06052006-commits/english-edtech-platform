import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export type DuelMode = 'word_bomb' | 'target_range';

export type DuelReactionEmoji = '🔥' | '🎯' | '👏' | 'GG!';

export const ALLOWED_DUEL_REACTIONS: ReadonlyArray<DuelReactionEmoji> = [
  '🔥',
  '🎯',
  '👏',
  'GG!',
];

export type DuelPacket =
  | {
      type: 'HELLO';
      timestamp: number;
      name: string;
    }
  | {
      type: 'START_MATCH';
      timestamp: number;
      mode: DuelMode;
      seed: number;
      sourceKind: 'deck' | 'level';
      sourceKey: string;
      deckTitle: string;
    }
  | {
      type: 'SCORE_UPDATE';
      timestamp: number;
      score: number;
      combo: number;
      lives: number;
      tugDelta: number;
      questionIndex?: number;
      results?: Array<'correct' | 'wrong'>;
    }
  | {
      type: 'ATTACK_BOMB';
      timestamp: number;
      intensity: number;
      senderCombo: number;
      label?: string;
    }
  | {
      type: 'REACTION';
      timestamp: number;
      emoji: DuelReactionEmoji;
    }
  | {
      type: 'MATCH_OVER';
      timestamp: number;
      finalScore: number;
      livesLeft: number;
      survivedSec: number;
      reason: 'ko' | 'tug_win' | 'finished' | 'forfeit';
    }
  | {
      type: 'REMATCH_REQUEST';
      timestamp: number;
    }
  | {
      type: 'PING';
      timestamp: number;
      seq: number;
    }
  | {
      type: 'PONG';
      timestamp: number;
      seq: number;
    };

export type DuelConnectionStatus =
  | 'idle'
  | 'signaling'
  | 'connecting'
  | 'connected'
  | 'timeout'
  | 'disconnected'
  | 'error';

export const DUEL_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export const DUEL_HANDSHAKE_TIMEOUT_MS = 12_000;
const MAX_PACKET_BYTES = 2048;

// Excludes visually ambiguous 0, O, 1, I
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 4): string {
  let out = '';
  const useCrypto =
    typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function';
  if (useCrypto) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      out += ROOM_CODE_ALPHABET[bytes[i]! % ROOM_CODE_ALPHABET.length];
    }
    return out;
  }
  for (let i = 0; i < length; i += 1) {
    out +=
      ROOM_CODE_ALPHABET[
        Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
      ];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/[0O]/g, '')
    .replace(/[1I]/g, '')
    .slice(0, 4);
}

function sanitizePlainText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[<>]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

function finiteNumberInRange(
  value: unknown,
  min: number,
  max: number
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

/**
 * Strictly validates and sanitizes every incoming RTCDataChannel JSON payload.
 * Rejects malformed JSON, non-finite numbers, oversized payloads, unknown packet types, and HTML injection.
 */
export function parseAndValidateDuelPacket(raw: unknown): DuelPacket | null {
  if (typeof raw !== 'string') return null;
  if (raw.length === 0 || raw.length > MAX_PACKET_BYTES) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  const type = obj.type;
  const timestamp = finiteNumberInRange(obj.timestamp, 0, 9e15);
  if (typeof type !== 'string' || timestamp === null) return null;

  switch (type) {
    case 'HELLO': {
      const name = sanitizePlainText(obj.name, 32);
      if (!name) return null;
      return { type: 'HELLO', timestamp, name };
    }

    case 'START_MATCH': {
      const mode = obj.mode;
      if (mode !== 'word_bomb' && mode !== 'target_range') return null;
      const seed = finiteNumberInRange(obj.seed, 1, 2_147_483_647);
      if (seed === null) return null;
      const sourceKind = obj.sourceKind;
      if (sourceKind !== 'deck' && sourceKind !== 'level') return null;
      const sourceKey = sanitizePlainText(obj.sourceKey, 64);
      const deckTitle = sanitizePlainText(obj.deckTitle, 80);
      if (!sourceKey || !deckTitle) return null;
      return {
        type: 'START_MATCH',
        timestamp,
        mode,
        seed: Math.floor(seed),
        sourceKind,
        sourceKey,
        deckTitle,
      };
    }

    case 'SCORE_UPDATE': {
      const score = finiteNumberInRange(obj.score, 0, 999_999);
      const combo = finiteNumberInRange(obj.combo, 0, 999);
      const lives = finiteNumberInRange(obj.lives, 0, 10);
      const tugDelta = finiteNumberInRange(obj.tugDelta, -150, 150);
      if (
        score === null ||
        combo === null ||
        lives === null ||
        tugDelta === null
      ) {
        return null;
      }

      let questionIndex: number | undefined;
      if (obj.questionIndex !== undefined) {
        const qi = finiteNumberInRange(obj.questionIndex, 0, 20);
        if (qi === null) return null;
        questionIndex = Math.floor(qi);
      }

      let results: Array<'correct' | 'wrong'> | undefined;
      if (obj.results !== undefined) {
        if (!Array.isArray(obj.results) || obj.results.length > 15) return null;
        const cleanResults: Array<'correct' | 'wrong'> = [];
        for (const r of obj.results) {
          if (r !== 'correct' && r !== 'wrong') return null;
          cleanResults.push(r);
        }
        results = cleanResults;
      }

      return {
        type: 'SCORE_UPDATE',
        timestamp,
        score: Math.floor(score),
        combo: Math.floor(combo),
        lives: Math.floor(lives),
        tugDelta,
        questionIndex,
        results,
      };
    }

    case 'ATTACK_BOMB': {
      const intensity = finiteNumberInRange(obj.intensity, 1, 3);
      const senderCombo = finiteNumberInRange(obj.senderCombo, 1, 999);
      if (intensity === null || senderCombo === null) return null;
      const label =
        obj.label !== undefined
          ? (sanitizePlainText(obj.label, 24) ?? undefined)
          : undefined;
      return {
        type: 'ATTACK_BOMB',
        timestamp,
        intensity: Math.round(intensity),
        senderCombo: Math.floor(senderCombo),
        label,
      };
    }

    case 'REACTION': {
      const emoji = obj.emoji;
      if (
        typeof emoji !== 'string' ||
        !(ALLOWED_DUEL_REACTIONS as ReadonlyArray<string>).includes(emoji)
      ) {
        return null;
      }
      return {
        type: 'REACTION',
        timestamp,
        emoji: emoji as DuelReactionEmoji,
      };
    }

    case 'MATCH_OVER': {
      const finalScore = finiteNumberInRange(obj.finalScore, 0, 999_999);
      const livesLeft = finiteNumberInRange(obj.livesLeft, 0, 10);
      const survivedSec = finiteNumberInRange(obj.survivedSec, 0, 3600);
      const reason = obj.reason;
      if (
        finalScore === null ||
        livesLeft === null ||
        survivedSec === null ||
        (reason !== 'ko' &&
          reason !== 'tug_win' &&
          reason !== 'finished' &&
          reason !== 'forfeit')
      ) {
        return null;
      }
      return {
        type: 'MATCH_OVER',
        timestamp,
        finalScore: Math.floor(finalScore),
        livesLeft: Math.floor(livesLeft),
        survivedSec: Math.round(survivedSec),
        reason,
      };
    }

    case 'REMATCH_REQUEST':
      return { type: 'REMATCH_REQUEST', timestamp };

    case 'PING': {
      const seq = finiteNumberInRange(obj.seq, 0, 999_999);
      if (seq === null) return null;
      return { type: 'PING', timestamp, seq: Math.floor(seq) };
    }

    case 'PONG': {
      const seq = finiteNumberInRange(obj.seq, 0, 999_999);
      if (seq === null) return null;
      return { type: 'PONG', timestamp, seq: Math.floor(seq) };
    }

    default:
      return null;
  }
}

interface ManualSdpBundle {
  v: 1;
  sdp: RTCSessionDescriptionInit;
  ice: RTCIceCandidateInit[];
}

export function encodeManualSdpBundle(bundle: ManualSdpBundle): string {
  const json = JSON.stringify(bundle);
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]!);
    }
    return window.btoa(binary);
  }
  return Buffer.from(json, 'utf8').toString('base64');
}

export function decodeManualSdpBundle(encoded: string): ManualSdpBundle | null {
  try {
    const trimmed = encoded.trim();
    if (!trimmed || trimmed.length > 32_768) return null;
    let json = '';
    if (typeof window !== 'undefined' && typeof window.atob === 'function') {
      const binary = window.atob(trimmed);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(trimmed, 'base64').toString('utf8');
    }
    const parsed = JSON.parse(json) as Partial<ManualSdpBundle>;
    if (
      parsed.v !== 1 ||
      !parsed.sdp ||
      typeof parsed.sdp.sdp !== 'string' ||
      (parsed.sdp.type !== 'offer' && parsed.sdp.type !== 'answer') ||
      !Array.isArray(parsed.ice)
    ) {
      return null;
    }
    return {
      v: 1,
      sdp: { type: parsed.sdp.type, sdp: parsed.sdp.sdp },
      ice: parsed.ice.slice(0, 40),
    };
  } catch {
    return null;
  }
}

export interface WebRtcDuelCallbacks {
  onStatusChange: (status: DuelConnectionStatus, message?: string) => void;
  onPacket: (packet: DuelPacket) => void;
  onRttMs?: (rttMs: number) => void;
  onBroadcastUnsubscribed?: () => void;
}

/**
 * Pure P2P WebRTC DataChannel transport manager.
 * - Uses temporary Supabase Realtime Broadcast channel `duel:{CODE}` for 4-char room handshake (ZERO DB writes).
 * - Immediately unsubscribes from Supabase Realtime Broadcast once DataChannel opens.
 * - Supports Manual Base64 SDP Copy/Paste fallback and 12-second NAT timeout guard.
 */
export class WebRtcDuelTransport {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private supabase: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private callbacks: WebRtcDuelCallbacks;
  private peerId: string;
  private handshakeTimer: ReturnType<typeof setTimeout> | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private pingSeq = 0;
  private pendingPings = new Map<number, number>();
  private pendingRemoteIce: RTCIceCandidateInit[] = [];
  private remoteDescriptionReady = false;
  private destroyed = false;

  constructor(callbacks: WebRtcDuelCallbacks) {
    this.callbacks = callbacks;
    this.peerId = `p_${Math.random().toString(36).slice(2, 10)}`;
  }

  private clearHandshakeTimer(): void {
    if (this.handshakeTimer !== null) {
      clearTimeout(this.handshakeTimer);
      this.handshakeTimer = null;
    }
  }

  private clearPingLoop(): void {
    if (this.pingInterval !== null) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    this.pendingPings.clear();
  }

  private startHandshakeWatchdog(): void {
    this.clearHandshakeTimer();
    this.handshakeTimer = setTimeout(() => {
      if (this.destroyed) return;
      if (!this.dc || this.dc.readyState !== 'open') {
        this.teardownChannelOnly();
        this.callbacks.onStatusChange(
          'timeout',
          'Kết nối P2P quá 12 giây (có thể do tường lửa hoặc Symmetric NAT của Wi-Fi công ty/trường học). Bạn có thể thử lại, dùng mã thủ công hoặc đấu ngay với Bot cục bộ!'
        );
      }
    }, DUEL_HANDSHAKE_TIMEOUT_MS);
  }

  private teardownChannelOnly(): void {
    if (this.channel && this.supabase) {
      try {
        void this.supabase.removeChannel(this.channel);
      } catch {
        // Ignore cleanup errors
      }
      this.channel = null;
      this.callbacks.onBroadcastUnsubscribed?.();
    }
  }

  private createPeerConnection(): RTCPeerConnection {
    if (this.pc) {
      try {
        this.pc.close();
      } catch {
        // Ignore
      }
    }
    this.pendingRemoteIce = [];
    this.remoteDescriptionReady = false;

    const pc = new RTCPeerConnection({ iceServers: DUEL_STUN_SERVERS });
    this.pc = pc;

    pc.onconnectionstatechange = () => {
      if (this.destroyed) return;
      if (pc.connectionState === 'failed') {
        this.clearHandshakeTimer();
        this.callbacks.onStatusChange(
          'timeout',
          'Không thể thiết lập đường truyền P2P trực tiếp (NAT/Tường lửa chặn kết nối).'
        );
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed') {
        if (this.dc?.readyState !== 'open') {
          this.callbacks.onStatusChange('disconnected', 'Đối thủ đã ngắt kết nối.');
        }
      }
    };

    return pc;
  }

  private attachDataChannel(dc: RTCDataChannel): void {
    this.dc = dc;
    dc.onopen = () => {
      if (this.destroyed) return;
      this.clearHandshakeTimer();
      // Immediately tear down Supabase Broadcast signaling once P2P DataChannel opens!
      this.teardownChannelOnly();
      this.callbacks.onStatusChange('connected', 'Đã kết nối P2P trực tiếp!');
      this.startPingLoop();
    };

    dc.onclose = () => {
      if (this.destroyed) return;
      this.clearPingLoop();
      this.callbacks.onStatusChange('disconnected', 'Kết nối P2P đã đóng.');
    };

    dc.onerror = () => {
      if (this.destroyed) return;
      this.callbacks.onStatusChange('error', 'Kênh truyền dữ liệu P2P gặp sự cố.');
    };

    dc.onmessage = (event: MessageEvent) => {
      if (this.destroyed) return;
      const packet = parseAndValidateDuelPacket(event.data);
      if (!packet) return;

      if (packet.type === 'PING') {
        this.send({ type: 'PONG', timestamp: Date.now(), seq: packet.seq });
        return;
      }
      if (packet.type === 'PONG') {
        const sentAt = this.pendingPings.get(packet.seq);
        if (typeof sentAt === 'number') {
          this.pendingPings.delete(packet.seq);
          const rtt = Math.max(1, Math.round(performance.now() - sentAt));
          this.callbacks.onRttMs?.(rtt);
        }
        return;
      }

      this.callbacks.onPacket(packet);
    };
  }

  private startPingLoop(): void {
    this.clearPingLoop();
    const firePing = () => {
      if (this.destroyed || !this.dc || this.dc.readyState !== 'open') return;
      this.pingSeq += 1;
      const seq = this.pingSeq;
      this.pendingPings.set(seq, performance.now());
      if (this.pendingPings.size > 12) {
        const oldest = this.pendingPings.keys().next().value;
        if (typeof oldest === 'number') this.pendingPings.delete(oldest);
      }
      this.send({ type: 'PING', timestamp: Date.now(), seq });
    };
    firePing();
    this.pingInterval = setInterval(firePing, 2500);
  }

  private async flushPendingRemoteIce(): Promise<void> {
    if (!this.pc || !this.remoteDescriptionReady) return;
    while (this.pendingRemoteIce.length > 0) {
      const candidate = this.pendingRemoteIce.shift();
      if (candidate) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale ICE candidates
        }
      }
    }
  }

  /**
   * Mechanism 1A (Host): Open temporary Supabase Realtime Broadcast channel `duel:{code}`
   * and wait for Guest to join, then complete WebRTC SDP/ICE handshake.
   */
  public async hostWithRoomCode(
    supabase: SupabaseClient,
    rawCode: string
  ): Promise<void> {
    this.resetConnection();
    this.supabase = supabase;
    const code = normalizeRoomCode(rawCode);
    this.callbacks.onStatusChange(
      'signaling',
      `Đang mở phòng ${code} · Chờ đối thủ nhập mã...`
    );

    const pc = this.createPeerConnection();
    const dc = pc.createDataChannel('linguacore-duel', { ordered: true });
    this.attachDataChannel(dc);

    const channel = supabase.channel(`duel:${code}`, {
      config: { broadcast: { self: false } },
    });
    this.channel = channel;

    let offerSent = false;

    pc.onicecandidate = (ev) => {
      if (ev.candidate && this.channel) {
        void this.channel.send({
          type: 'broadcast',
          event: 'signal',
          payload: {
            from: this.peerId,
            kind: 'ice',
            candidate: ev.candidate.toJSON(),
          },
        });
      }
    };

    channel.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (this.destroyed || !payload || payload.from === this.peerId) return;

      if (payload.kind === 'guest_ready' && !offerSent) {
        offerSent = true;
        this.callbacks.onStatusChange(
          'connecting',
          'Đối thủ đã vào phòng — đang bắt tay WebRTC P2P...'
        );
        this.startHandshakeWatchdog();
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await channel.send({
            type: 'broadcast',
            event: 'signal',
            payload: {
              from: this.peerId,
              kind: 'offer',
              sdp: offer,
            },
          });
        } catch {
          this.callbacks.onStatusChange('error', 'Không thể tạo gói Offer WebRTC.');
        }
        return;
      }

      if (payload.kind === 'answer' && payload.sdp && !this.remoteDescriptionReady) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          this.remoteDescriptionReady = true;
          await this.flushPendingRemoteIce();
        } catch {
          this.callbacks.onStatusChange('error', 'Lỗi xử lý gói Answer từ đối thủ.');
        }
        return;
      }

      if (payload.kind === 'ice' && payload.candidate) {
        if (this.remoteDescriptionReady) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {
            // Ignore candidate mismatch
          }
        } else {
          this.pendingRemoteIce.push(payload.candidate);
        }
      }
    });

    channel.subscribe((status) => {
      if (this.destroyed) return;
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        this.callbacks.onStatusChange(
          'error',
          'Không kết nối được kênh Broadcast — hãy thử Mã thủ công (Base64) hoặc đấu với Bot!'
        );
      }
    });
  }

  /**
   * Mechanism 1B (Guest): Join temporary Broadcast channel `duel:{code}`, announce readiness,
   * receive Host Offer, reply with Answer + ICE, and transition straight to P2P DataChannel.
   */
  public async joinWithRoomCode(
    supabase: SupabaseClient,
    rawCode: string
  ): Promise<void> {
    this.resetConnection();
    this.supabase = supabase;
    const code = normalizeRoomCode(rawCode);
    if (code.length !== 4) {
      this.callbacks.onStatusChange('error', 'Mã phòng cần đủ 4 ký tự hợp lệ.');
      return;
    }

    this.callbacks.onStatusChange(
      'connecting',
      `Đang tìm phòng ${code} và bắt tay P2P...`
    );
    this.startHandshakeWatchdog();

    const pc = this.createPeerConnection();
    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    const channel = supabase.channel(`duel:${code}`, {
      config: { broadcast: { self: false } },
    });
    this.channel = channel;

    pc.onicecandidate = (ev) => {
      if (ev.candidate && this.channel) {
        void this.channel.send({
          type: 'broadcast',
          event: 'signal',
          payload: {
            from: this.peerId,
            kind: 'ice',
            candidate: ev.candidate.toJSON(),
          },
        });
      }
    };

    let readyRetry: ReturnType<typeof setInterval> | null = null;
    const clearReadyRetry = () => {
      if (readyRetry !== null) {
        clearInterval(readyRetry);
        readyRetry = null;
      }
    };

    channel.on('broadcast', { event: 'signal' }, async ({ payload }) => {
      if (this.destroyed || !payload || payload.from === this.peerId) return;

      if (payload.kind === 'offer' && payload.sdp && !this.remoteDescriptionReady) {
        clearReadyRetry();
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          this.remoteDescriptionReady = true;
          await this.flushPendingRemoteIce();

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await channel.send({
            type: 'broadcast',
            event: 'signal',
            payload: {
              from: this.peerId,
              kind: 'answer',
              sdp: answer,
            },
          });
        } catch {
          this.callbacks.onStatusChange('error', 'Lỗi xử lý gói Offer từ chủ phòng.');
        }
        return;
      }

      if (payload.kind === 'ice' && payload.candidate) {
        if (this.remoteDescriptionReady) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {
            // Ignore
          }
        } else {
          this.pendingRemoteIce.push(payload.candidate);
        }
      }
    });

    channel.subscribe((status) => {
      if (this.destroyed) return;
      if (status === 'SUBSCRIBED') {
        const announce = () => {
          if (this.destroyed || this.remoteDescriptionReady || !this.channel) {
            clearReadyRetry();
            return;
          }
          void this.channel.send({
            type: 'broadcast',
            event: 'signal',
            payload: { from: this.peerId, kind: 'guest_ready' },
          });
        };
        announce();
        readyRetry = setInterval(announce, 1800);
        setTimeout(clearReadyRetry, DUEL_HANDSHAKE_TIMEOUT_MS);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearReadyRetry();
        this.callbacks.onStatusChange(
          'error',
          'Không thể tham gia kênh Broadcast — thử Mã thủ công hoặc đấu Bot cục bộ.'
        );
      }
    });
  }

  /**
   * Mechanism 2A (Manual Fallback Host): Gather SDP Offer + ICE candidates into copyable Base64 string.
   */
  public async createManualOfferCode(): Promise<string> {
    this.resetConnection();
    this.callbacks.onStatusChange('signaling', 'Đang đóng gói mã Offer P2P...');
    const pc = this.createPeerConnection();
    const dc = pc.createDataChannel('linguacore-duel', { ordered: true });
    this.attachDataChannel(dc);

    const collectedIce: RTCIceCandidateInit[] = [];
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await new Promise<void>((resolve) => {
      const done = () => resolve();
      const timer = setTimeout(done, 3200);
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          collectedIce.push(ev.candidate.toJSON());
        } else {
          clearTimeout(timer);
          done();
        }
      };
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer);
        done();
      }
    });

    this.callbacks.onStatusChange(
      'signaling',
      'Đã tạo mã Offer! Gửi cho đối thủ rồi dán mã Answer vào ô bên dưới.'
    );
    return encodeManualSdpBundle({
      v: 1,
      sdp: pc.localDescription?.toJSON() ?? offer,
      ice: collectedIce,
    });
  }

  /**
   * Mechanism 2B (Manual Fallback Guest): Accept Host Base64 Offer, return Guest Base64 Answer.
   */
  public async acceptManualOfferCode(offerCode: string): Promise<string | null> {
    const bundle = decodeManualSdpBundle(offerCode);
    if (!bundle || bundle.sdp.type !== 'offer') {
      this.callbacks.onStatusChange('error', 'Mã Offer Base64 không hợp lệ.');
      return null;
    }

    this.resetConnection();
    this.callbacks.onStatusChange('connecting', 'Đang tạo mã Answer phản hồi...');
    const pc = this.createPeerConnection();
    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    await pc.setRemoteDescription(new RTCSessionDescription(bundle.sdp));
    this.remoteDescriptionReady = true;
    for (const c of bundle.ice) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // Ignore invalid ICE
      }
    }

    const collectedIce: RTCIceCandidateInit[] = [];
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    await new Promise<void>((resolve) => {
      const done = () => resolve();
      const timer = setTimeout(done, 3200);
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          collectedIce.push(ev.candidate.toJSON());
        } else {
          clearTimeout(timer);
          done();
        }
      };
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer);
        done();
      }
    });

    this.startHandshakeWatchdog();
    return encodeManualSdpBundle({
      v: 1,
      sdp: pc.localDescription?.toJSON() ?? answer,
      ice: collectedIce,
    });
  }

  /**
   * Mechanism 2C (Manual Fallback Host): Apply Guest Base64 Answer to finish handshake.
   */
  public async applyManualAnswerCode(answerCode: string): Promise<boolean> {
    const bundle = decodeManualSdpBundle(answerCode);
    if (!bundle || bundle.sdp.type !== 'answer' || !this.pc) {
      this.callbacks.onStatusChange('error', 'Mã Answer Base64 không hợp lệ.');
      return false;
    }

    this.callbacks.onStatusChange('connecting', 'Đang hoàn tất bắt tay P2P...');
    this.startHandshakeWatchdog();
    await this.pc.setRemoteDescription(new RTCSessionDescription(bundle.sdp));
    this.remoteDescriptionReady = true;
    for (const c of bundle.ice) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // Ignore invalid ICE
      }
    }
    return true;
  }

  public send(packet: DuelPacket): boolean {
    if (!this.dc || this.dc.readyState !== 'open') return false;
    try {
      const encoded = JSON.stringify(packet);
      if (encoded.length > MAX_PACKET_BYTES) return false;
      this.dc.send(encoded);
      return true;
    } catch {
      return false;
    }
  }

  public isOpen(): boolean {
    return this.dc?.readyState === 'open';
  }

  public resetConnection(): void {
    this.clearHandshakeTimer();
    this.clearPingLoop();
    this.teardownChannelOnly();
    if (this.dc) {
      try {
        this.dc.onopen = null;
        this.dc.onclose = null;
        this.dc.onmessage = null;
        this.dc.onerror = null;
        this.dc.close();
      } catch {
        // Ignore
      }
      this.dc = null;
    }
    if (this.pc) {
      try {
        this.pc.onicecandidate = null;
        this.pc.ondatachannel = null;
        this.pc.onconnectionstatechange = null;
        this.pc.close();
      } catch {
        // Ignore
      }
      this.pc = null;
    }
    this.pendingRemoteIce = [];
    this.remoteDescriptionReady = false;
  }

  public destroy(): void {
    this.destroyed = true;
    this.resetConnection();
    this.supabase = null;
  }
}

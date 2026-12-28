import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export const PARTY_MAX_PLAYERS = 12;
export const PARTY_MAX_NAME_LENGTH = 24;

// Excludes visually ambiguous characters 0, O, 1, I
const PARTY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const PARTY_AVATAR_COLORS = [
  '#10b981',
  '#6366f1',
  '#f59e0b',
  '#0ea5e9',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6',
  '#ec4899',
  '#ea580c',
  '#22c55e',
  '#3b82f6',
  '#eab308',
] as const;

export interface PartyPlayer {
  id: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isBot?: boolean;
  joinedAt: number;
}

export interface PartyStanding {
  playerId: string;
  name: string;
  avatarColor: string;
  isBot?: boolean;
  score: number;
  lastDelta: number;
  streak: number;
  correctCount: number;
}

export type PartyBroadcastPayload =
  | {
      type: 'ROOM_CONFIG';
      sourceLabel: string;
      questionCount: number;
      secondsPerQuestion: number;
    }
  | {
      type: 'START_GAME';
      totalRounds: number;
      secondsPerQuestion: number;
      sourceLabel: string;
      startedAt: number;
    }
  | {
      type: 'QUESTION';
      roundIndex: number;
      totalRounds: number;
      prompt: string;
      subPrompt?: string;
      options: [string, string, string, string];
      secondsPerQuestion: number;
      startedAt: number;
    }
  | {
      type: 'ANSWER';
      playerId: string;
      playerName: string;
      roundIndex: number;
      optionIndex: number;
      elapsedMs: number;
    }
  | {
      type: 'REVEAL';
      roundIndex: number;
      correctIndex: number;
      explanation: string;
      leaderboard: PartyStanding[];
    }
  | {
      type: 'GAME_OVER';
      totalRounds: number;
      leaderboard: PartyStanding[];
    }
  | {
      type: 'RESET_LOBBY';
      resetAt: number;
    };

export function generatePartyRoomCode(length = 4): string {
  let out = '';
  const useCrypto =
    typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function';
  if (useCrypto) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      out += PARTY_CODE_ALPHABET[bytes[i]! % PARTY_CODE_ALPHABET.length];
    }
    return out;
  }
  for (let i = 0; i < length; i += 1) {
    out +=
      PARTY_CODE_ALPHABET[
        Math.floor(Math.random() * PARTY_CODE_ALPHABET.length)
      ];
  }
  return out;
}

export function normalizePartyRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/[0O]/g, '')
    .replace(/[1I]/g, '')
    .slice(0, 4);
}

export function isValidPartyRoomCode(code: string): boolean {
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(code);
}

export function sanitizePartyPlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Người chơi';
  const cleaned = raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PARTY_MAX_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'Người chơi';
}

function sanitizeShortText(raw: unknown, maxLen: number): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

function isFiniteIntInRange(
  val: unknown,
  min: number,
  max: number
): val is number {
  return (
    typeof val === 'number' &&
    Number.isFinite(val) &&
    Number.isInteger(val) &&
    val >= min &&
    val <= max
  );
}

function sanitizeStanding(raw: unknown): PartyStanding | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const playerId = sanitizeShortText(o.playerId, 64);
  const name = sanitizePartyPlayerName(o.name);
  const avatarColor =
    typeof o.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.avatarColor)
      ? o.avatarColor
      : PARTY_AVATAR_COLORS[0];
  if (!playerId) return null;
  if (!isFiniteIntInRange(o.score, 0, 1_000_000)) return null;
  if (!isFiniteIntInRange(o.lastDelta, 0, 50_000)) return null;
  if (!isFiniteIntInRange(o.streak, 0, 100)) return null;
  if (!isFiniteIntInRange(o.correctCount, 0, 100)) return null;

  return {
    playerId,
    name,
    avatarColor,
    isBot: Boolean(o.isBot),
    score: o.score,
    lastDelta: o.lastDelta,
    streak: o.streak,
    correctCount: o.correctCount,
  };
}

/**
 * Strictly validates incoming Supabase Realtime Broadcast JSON payloads.
 * Rejects malformed types, out-of-range indices, non-finite numbers, and strips HTML angle brackets.
 */
export function validatePartyBroadcastPayload(
  raw: unknown
): PartyBroadcastPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;

  if (type === 'ROOM_CONFIG') {
    const sourceLabel = sanitizeShortText(obj.sourceLabel, 80);
    if (
      !sourceLabel ||
      !isFiniteIntInRange(obj.questionCount, 1, 30) ||
      !isFiniteIntInRange(obj.secondsPerQuestion, 5, 60)
    ) {
      return null;
    }
    return {
      type: 'ROOM_CONFIG',
      sourceLabel,
      questionCount: obj.questionCount,
      secondsPerQuestion: obj.secondsPerQuestion,
    };
  }

  if (type === 'START_GAME') {
    const sourceLabel = sanitizeShortText(obj.sourceLabel, 80);
    if (
      !sourceLabel ||
      !isFiniteIntInRange(obj.totalRounds, 1, 30) ||
      !isFiniteIntInRange(obj.secondsPerQuestion, 5, 60) ||
      typeof obj.startedAt !== 'number' ||
      !Number.isFinite(obj.startedAt)
    ) {
      return null;
    }
    return {
      type: 'START_GAME',
      totalRounds: obj.totalRounds,
      secondsPerQuestion: obj.secondsPerQuestion,
      sourceLabel,
      startedAt: obj.startedAt,
    };
  }

  if (type === 'QUESTION') {
    const prompt = sanitizeShortText(obj.prompt, 240);
    const subPrompt =
      obj.subPrompt !== undefined
        ? sanitizeShortText(obj.subPrompt, 160) ?? undefined
        : undefined;
    if (
      !prompt ||
      !isFiniteIntInRange(obj.roundIndex, 0, 49) ||
      !isFiniteIntInRange(obj.totalRounds, 1, 50) ||
      !isFiniteIntInRange(obj.secondsPerQuestion, 5, 60) ||
      typeof obj.startedAt !== 'number' ||
      !Number.isFinite(obj.startedAt) ||
      !Array.isArray(obj.options) ||
      obj.options.length !== 4
    ) {
      return null;
    }

    const cleanedOptions: string[] = [];
    for (const opt of obj.options) {
      const c = sanitizeShortText(opt, 140);
      if (!c) return null;
      cleanedOptions.push(c);
    }

    return {
      type: 'QUESTION',
      roundIndex: obj.roundIndex,
      totalRounds: obj.totalRounds,
      prompt,
      subPrompt,
      options: cleanedOptions as [string, string, string, string],
      secondsPerQuestion: obj.secondsPerQuestion,
      startedAt: obj.startedAt,
    };
  }

  if (type === 'ANSWER') {
    const playerId = sanitizeShortText(obj.playerId, 64);
    const playerName = sanitizePartyPlayerName(obj.playerName);
    if (
      !playerId ||
      !isFiniteIntInRange(obj.roundIndex, 0, 49) ||
      !isFiniteIntInRange(obj.optionIndex, 0, 3) ||
      typeof obj.elapsedMs !== 'number' ||
      !Number.isFinite(obj.elapsedMs) ||
      obj.elapsedMs < 0 ||
      obj.elapsedMs > 120_000
    ) {
      return null;
    }
    return {
      type: 'ANSWER',
      playerId,
      playerName,
      roundIndex: obj.roundIndex,
      optionIndex: obj.optionIndex,
      elapsedMs: Math.round(obj.elapsedMs),
    };
  }

  if (type === 'REVEAL') {
    if (
      !isFiniteIntInRange(obj.roundIndex, 0, 49) ||
      !isFiniteIntInRange(obj.correctIndex, 0, 3) ||
      !Array.isArray(obj.leaderboard)
    ) {
      return null;
    }
    const explanation = sanitizeShortText(obj.explanation, 280) ?? '';
    const leaderboard: PartyStanding[] = [];
    for (const row of obj.leaderboard.slice(0, PARTY_MAX_PLAYERS + 4)) {
      const s = sanitizeStanding(row);
      if (s) leaderboard.push(s);
    }
    return {
      type: 'REVEAL',
      roundIndex: obj.roundIndex,
      correctIndex: obj.correctIndex,
      explanation,
      leaderboard,
    };
  }

  if (type === 'GAME_OVER') {
    if (
      !isFiniteIntInRange(obj.totalRounds, 1, 50) ||
      !Array.isArray(obj.leaderboard)
    ) {
      return null;
    }
    const leaderboard: PartyStanding[] = [];
    for (const row of obj.leaderboard.slice(0, PARTY_MAX_PLAYERS + 4)) {
      const s = sanitizeStanding(row);
      if (s) leaderboard.push(s);
    }
    return {
      type: 'GAME_OVER',
      totalRounds: obj.totalRounds,
      leaderboard,
    };
  }

  if (type === 'RESET_LOBBY') {
    if (typeof obj.resetAt !== 'number' || !Number.isFinite(obj.resetAt)) {
      return null;
    }
    return {
      type: 'RESET_LOBBY',
      resetAt: obj.resetAt,
    };
  }

  return null;
}

export function computePartyRoundScore(input: {
  isCorrect: boolean;
  elapsedMs: number;
  timeLimitMs: number;
  previousStreak: number;
}): { points: number; nextStreak: number } {
  if (!input.isCorrect) {
    return { points: 0, nextStreak: 0 };
  }
  const safeLimit = Math.max(1000, input.timeLimitMs);
  const clampedElapsed = Math.max(0, Math.min(safeLimit, input.elapsedMs));
  const speedRatio = 1 - clampedElapsed / safeLimit;
  const basePoints = 500;
  const speedBonus = Math.round(500 * speedRatio);
  const nextStreak = Math.max(0, input.previousStreak) + 1;
  const comboBonus = Math.min(3, Math.max(0, nextStreak - 1)) * 100;
  return {
    points: basePoints + speedBonus + comboBonus,
    nextStreak,
  };
}

export interface PartyChannelCallbacks {
  onPresenceSync: (players: PartyPlayer[]) => void;
  onBroadcast: (payload: PartyBroadcastPayload) => void;
  onStatusChange?: (status: 'connecting' | 'connected' | 'error' | 'closed') => void;
}

/**
 * Ephemeral Supabase Realtime Broadcast + Presence channel (`party:{CODE}`).
 * Writes ZERO rows to PostgreSQL.
 */
export class PartyQuizChannelClient {
  private readonly supabase: SupabaseClient;
  private channel: RealtimeChannel | null = null;
  private disconnected = false;

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
  }

  async connect(
    roomCode: string,
    selfPlayer: PartyPlayer,
    callbacks: PartyChannelCallbacks
  ): Promise<boolean> {
    const cleanCode = normalizePartyRoomCode(roomCode);
    if (!isValidPartyRoomCode(cleanCode)) return false;

    this.disconnect();
    this.disconnected = false;
    callbacks.onStatusChange?.('connecting');

    const channel = this.supabase.channel(`party:${cleanCode}`, {
      config: {
        broadcast: { self: true },
        presence: { key: selfPlayer.id },
      },
    });
    this.channel = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        if (this.disconnected) return;
        const state = channel.presenceState<Record<string, unknown>>();
        const list: PartyPlayer[] = [];
        for (const key of Object.keys(state)) {
          const entries = state[key];
          const first = Array.isArray(entries) ? entries[0] : null;
          if (!first || typeof first !== 'object') continue;
          const id = sanitizeShortText(first.id ?? key, 64) ?? key;
          const name = sanitizePartyPlayerName(first.name);
          const avatarColor =
            typeof first.avatarColor === 'string' &&
            /^#[0-9a-fA-F]{6}$/.test(first.avatarColor)
              ? first.avatarColor
              : PARTY_AVATAR_COLORS[list.length % PARTY_AVATAR_COLORS.length]!;
          list.push({
            id,
            name,
            avatarColor,
            isHost: Boolean(first.isHost),
            joinedAt:
              typeof first.joinedAt === 'number' && Number.isFinite(first.joinedAt)
                ? first.joinedAt
                : Date.now(),
          });
        }
        list.sort((a, b) => a.joinedAt - b.joinedAt);
        callbacks.onPresenceSync(list.slice(0, PARTY_MAX_PLAYERS));
      })
      .on('broadcast', { event: 'party_event' }, ({ payload }) => {
        if (this.disconnected) return;
        const validated = validatePartyBroadcastPayload(payload);
        if (validated) {
          callbacks.onBroadcast(validated);
        }
      });

    return new Promise<boolean>((resolve) => {
      channel.subscribe(async (status) => {
        if (this.disconnected) {
          resolve(false);
          return;
        }
        if (status === 'SUBSCRIBED') {
          await channel.track({
            id: selfPlayer.id,
            name: sanitizePartyPlayerName(selfPlayer.name),
            avatarColor: selfPlayer.avatarColor,
            isHost: selfPlayer.isHost,
            joinedAt: selfPlayer.joinedAt,
          });
          callbacks.onStatusChange?.('connected');
          resolve(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          callbacks.onStatusChange?.('error');
          resolve(false);
        } else if (status === 'CLOSED') {
          callbacks.onStatusChange?.('closed');
        }
      });
    });
  }

  async send(payload: PartyBroadcastPayload): Promise<void> {
    if (!this.channel || this.disconnected) return;
    await this.channel.send({
      type: 'broadcast',
      event: 'party_event',
      payload,
    });
  }

  disconnect(): void {
    this.disconnected = true;
    if (this.channel) {
      const ch = this.channel;
      this.channel = null;
      void this.supabase.removeChannel(ch);
    }
  }
}

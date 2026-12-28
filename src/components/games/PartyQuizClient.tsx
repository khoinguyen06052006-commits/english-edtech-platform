'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Flame,
  LogOut,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Card } from '@/core/entities/flashcard.entity';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import {
  computePartyRoundScore,
  generatePartyRoomCode,
  isValidPartyRoomCode,
  normalizePartyRoomCode,
  PARTY_AVATAR_COLORS,
  PARTY_MAX_NAME_LENGTH,
  PARTY_MAX_PLAYERS,
  PartyBroadcastPayload,
  PartyPlayer,
  PartyQuizChannelClient,
  PartyStanding,
  sanitizePartyPlayerName,
} from '@/lib/realtime/party-quiz-channel';
import {
  fetchTargetRangeCardsAction,
  recordTargetRangeSessionAction,
} from '@/presentation/actions/game.actions';
import { useFocusMode } from '@/presentation/components/providers/FocusModeProvider';
import { PageHeader } from '@/presentation/components/shared/PageHeader';

export interface PartyDeckOption {
  id: string;
  title: string;
  cefrLevel: string;
  cardsCount: number;
}

interface PartyQuizClientProps {
  userId: string;
  userDisplayName: string;
  decks: PartyDeckOption[];
  initialJoinCode?: string;
}

interface FullPartyQuestion {
  prompt: string;
  subPrompt?: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

type PartyPhase = 'entry' | 'lobby' | 'question' | 'reveal' | 'podium';

const QUICK_GRAMMAR_PACK: readonly FullPartyQuestion[] = [
  {
    prompt: 'I really look forward to ___ from your team next week.',
    subPrompt: 'Chọn dạng động từ đúng sau "look forward to"',
    options: ['hear', 'hearing', 'heard', 'be heard'],
    correctIndex: 1,
    explanation: '"to" trong "look forward to" là giới từ nên đi với V-ing ("hearing").',
  },
  {
    prompt: 'If I ___ about the meeting time change, I would have arrived earlier.',
    subPrompt: 'Điều kiện Loại 3 (trái quá khứ)',
    options: ['would know', 'knew', 'had known', 'would have known'],
    correctIndex: 2,
    explanation: 'Mệnh đề If Loại 3 dùng "If + had + V3" — không dùng "would" trong mệnh đề If.',
  },
  {
    prompt: 'She asked me where ___.',
    subPrompt: 'Trật tự câu hỏi gián tiếp (Reported Question)',
    options: ['did I live', 'I lived', 'do I live', 'was I living?'],
    correctIndex: 1,
    explanation: 'Câu hỏi gián tiếp giữ trật tự trần thuật S + V và lùi thì: "where I lived".',
  },
  {
    prompt: 'Our team lead suggested ___ the presentation to ten slides.',
    subPrompt: 'Tránh bẫy Vietlish với "suggest"',
    options: ['us to shorten', 'to shorten', 'shortening', 'us shorten'],
    correctIndex: 2,
    explanation: '"suggest + V-ing" (hoặc "suggest that S + V0"), KHÔNG dùng "suggest + O + to-V".',
  },
  {
    prompt: 'You ___ so many snacks — we already have plenty in the kitchen!',
    subPrompt: 'Đã lỡ mua rồi nhưng hóa ra không cần',
    options: ["didn't need to buy", "needn't have bought", "needn't buy", "mustn't buy"],
    correctIndex: 1,
    explanation: '"needn’t have + V3" diễn tả việc ĐÃ LÀM nhưng hóa ra không cần thiết.',
  },
  {
    prompt: '___ any issues arise during checkout, please contact our support desk.',
    subPrompt: 'Đảo ngữ Điều kiện Loại 1 (C1)',
    options: ['Should', 'Were', 'Had', 'Would'],
    correctIndex: 0,
    explanation: 'Đảo ngữ Điều kiện Loại 1 bỏ "If" và đưa "Should" lên đầu: "Should + S + V0".',
  },
  {
    prompt: 'On our way to Da Lat, we stopped ___ a warm cup of coffee.',
    subPrompt: 'Tạm dừng lái xe ĐỂ mua cà phê',
    options: ['buying', 'to buy', 'buy', 'bought'],
    correctIndex: 1,
    explanation: 'Dừng việc đang làm ĐỂ làm việc khác → dùng "stop + to-V".',
  },
  {
    prompt: 'I didn’t fix my laptop myself — I ___ at a local repair shop.',
    subPrompt: 'Thể truyền khiến (Nhờ/thuê thợ sửa)',
    options: ['repaired it', 'had repaired it', 'had it repaired', 'made it repair'],
    correctIndex: 2,
    explanation: 'Nhờ/thuê người khác làm → "have/get + Object + V3" ("had it repaired").',
  },
  {
    prompt: 'She apologized ___ ten minutes late to the briefing.',
    subPrompt: 'Động từ tường thuật + giới từ',
    options: ['to arrive', 'for arriving', 'me for arriving', 'arriving'],
    correctIndex: 1,
    explanation: 'Cấu trúc chuẩn: "apologize (to someone) for + V-ing".',
  },
  {
    prompt: 'Our website is outdated — it’s high time we ___ the interface.',
    subPrompt: 'Cấu trúc giả định "It’s high time..."',
    options: ['refresh', 'refreshed', 'will refresh', 'are refreshing'],
    correctIndex: 1,
    explanation: '"It’s (high) time + S + Past Simple" để nhắc việc đáng lẽ nên làm từ lâu.',
  },
  {
    prompt: 'The security guard made every visitor ___ in at the lobby.',
    subPrompt: 'Bare Infinitive sau "make"',
    options: ['to sign', 'signing', 'sign', 'signed'],
    correctIndex: 2,
    explanation: '"make + O + V0" ở câu chủ động KHÔNG dùng "to".',
  },
  {
    prompt: '___ she was exhausted after the flight, she still joined dinner.',
    subPrompt: 'Sự thật ĐÃ XẢY RA (Even if vs Even though)',
    options: ['Even if', 'Even though', 'Unless', 'Provided that'],
    correctIndex: 1,
    explanation: '"Even though" dùng cho sự thật có thật; "Even if" dùng cho giả định.',
  },
  {
    prompt: 'The editor accused the writer ___ copying two paragraphs.',
    subPrompt: 'Động từ tường thuật + O + giới từ',
    options: ['for', 'of', 'about', 'with'],
    correctIndex: 1,
    explanation: 'Cấu trúc cố định: "accuse someone OF + V-ing".',
  },
  {
    prompt: 'I love Spain — I wish I ___ speak Spanish fluently.',
    subPrompt: 'Ước năng lực của chính bản thân mình',
    options: ['would', 'could', 'can', 'will'],
    correctIndex: 1,
    explanation: 'Không dùng "I wish I would" cho chính mình → dùng "I wish I could".',
  },
  {
    prompt: 'That indie documentary is definitely worth ___.',
    subPrompt: 'Cấu trúc với tính từ "worth"',
    options: ['to watch', 'watch', 'watching', 'watched'],
    correctIndex: 2,
    explanation: '"be worth + V-ing" ("worth watching").',
  },
];

const PRACTICE_BOTS: readonly PartyPlayer[] = [
  {
    id: 'bot-cat-speed',
    name: 'Mèo Nhanh Nhẹn (Bot)',
    avatarColor: '#f59e0b',
    isHost: false,
    isBot: true,
    joinedAt: 1,
  },
  {
    id: 'bot-fox-grammar',
    name: 'Cáo Ngữ Pháp (Bot)',
    avatarColor: '#6366f1',
    isHost: false,
    isBot: true,
    joinedAt: 2,
  },
  {
    id: 'bot-owl-ielts',
    name: 'Cú Đêm IELTS (Bot)',
    avatarColor: '#0ea5e9',
    isHost: false,
    isBot: true,
    joinedAt: 3,
  },
];

const OPTION_STYLES = [
  {
    keyLabel: '1',
    idle: 'border-rose-300/90 bg-rose-50/90 text-rose-950 hover:bg-rose-100 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-100 dark:hover:bg-rose-500/25',
    badge: 'bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950',
  },
  {
    keyLabel: '2',
    idle: 'border-sky-300/90 bg-sky-50/90 text-sky-950 hover:bg-sky-100 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-100 dark:hover:bg-sky-500/25',
    badge: 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950',
  },
  {
    keyLabel: '3',
    idle: 'border-amber-300/90 bg-amber-50/90 text-amber-950 hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-100 dark:hover:bg-amber-500/25',
    badge: 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950',
  },
  {
    keyLabel: '4',
    idle: 'border-emerald-300/90 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-100 dark:hover:bg-emerald-500/25',
    badge: 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950',
  },
] as const;

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function buildQuestionsFromDeckCards(
  cards: Card[],
  count: number
): FullPartyQuestion[] {
  const usable = cards.filter(
    (c) => c.frontText.trim().length > 0 && c.backText.trim().length > 0
  );
  if (usable.length < 4) return [];

  const picked = shuffleArray(usable).slice(0, Math.min(count, usable.length));
  return picked.map((card, idx) => {
    const askEnToVi = idx % 2 === 0;
    const distractors = shuffleArray(
      usable.filter((other) => other.id !== card.id)
    ).slice(0, 3);

    const rawOptions = shuffleArray([
      { text: askEnToVi ? card.backText : card.frontText, isCorrect: true },
      ...distractors.map((d) => ({
        text: askEnToVi ? d.backText : d.frontText,
        isCorrect: false,
      })),
    ]);

    const correctIndex = rawOptions.findIndex((o) => o.isCorrect);
    return {
      prompt: askEnToVi
        ? `Nghĩa tiếng Việt của "${card.frontText}" là gì?`
        : `Từ tiếng Anh nào có nghĩa là "${card.backText}"?`,
      subPrompt: askEnToVi
        ? [card.ipa, card.partOfSpeech].filter(Boolean).join(' · ') || undefined
        : card.partOfSpeech || undefined,
      options: rawOptions.map((o) => o.text) as [string, string, string, string],
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation: `${card.frontText} ${card.ipa ? `(${card.ipa})` : ''} = ${card.backText}`,
    };
  });
}

function playPartyTone(kind: 'select' | 'correct' | 'wrong' | 'podium'): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playNote = (freq: number, start: number, dur: number, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'wrong' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.linearRampToValueAtTime(vol, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (kind === 'select') playNote(520, 0, 0.08, 0.06);
    if (kind === 'correct') {
      playNote(523.25, 0, 0.12);
      playNote(659.25, 0.09, 0.14);
      playNote(783.99, 0.18, 0.22);
    }
    if (kind === 'wrong') {
      playNote(260, 0, 0.14, 0.06);
      playNote(200, 0.12, 0.2, 0.06);
    }
    if (kind === 'podium') {
      playNote(523.25, 0, 0.14);
      playNote(659.25, 0.11, 0.14);
      playNote(783.99, 0.22, 0.14);
      playNote(1046.5, 0.34, 0.32);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore blocked audio
  }
}

export function PartyQuizClient({
  userId,
  userDisplayName,
  decks,
  initialJoinCode = '',
}: PartyQuizClientProps) {
  const { setFocusActive } = useFocusMode();

  const [phase, setPhase] = useState<PartyPhase>('entry');
  const [role, setRole] = useState<'host' | 'guest'>('host');
  const [playerName, setPlayerName] = useState<string>(() =>
    sanitizePartyPlayerName(userDisplayName)
  );
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() =>
    normalizePartyRoomCode(initialJoinCode)
  );
  const [roomCode, setRoomCode] = useState<string>('');
  const [connectionStatus, setConnectionStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'error'
  >('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [muted, setMuted] = useState(false);

  // Lobby config (Host controls)
  const [selectedSource, setSelectedSource] = useState<string>('grammar-traps');
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(15);
  const [enableBots, setEnableBots] = useState<boolean>(false);
  const [remoteConfig, setRemoteConfig] = useState<{
    sourceLabel: string;
    questionCount: number;
    secondsPerQuestion: number;
  } | null>(null);
  const [startingGame, setStartingGame] = useState(false);

  // Presence & Live Match State
  const [presencePlayers, setPresencePlayers] = useState<PartyPlayer[]>([]);
  const [activeQuestion, setActiveQuestion] = useState<{
    roundIndex: number;
    totalRounds: number;
    prompt: string;
    subPrompt?: string;
    options: [string, string, string, string];
    secondsPerQuestion: number;
    startedAt: number;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(15);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [revealData, setRevealData] = useState<{
    roundIndex: number;
    correctIndex: number;
    explanation: string;
  } | null>(null);
  const [leaderboard, setLeaderboard] = useState<PartyStanding[]>([]);
  const [answeredCount, setAnsweredCount] = useState<number>(0);

  // Refs for Host orchestration & cleanup
  const channelClientRef = useRef<PartyQuizChannelClient | null>(null);
  const selfPlayerIdRef = useRef<string>(
    `${userId.slice(0, 8)}-${Math.random().toString(36).slice(2, 6)}`
  );
  const selfColorRef = useRef<string>(
    PARTY_AVATAR_COLORS[Math.floor(Math.random() * PARTY_AVATAR_COLORS.length)]!
  );
  const hostQuestionsRef = useRef<FullPartyQuestion[]>([]);
  const hostStandingsRef = useRef<Map<string, PartyStanding>>(new Map());
  const hostRoundAnswersRef = useRef<
    Map<string, { optionIndex: number; elapsedMs: number; name: string }>
  >(new Map());
  const hostRoundIndexRef = useRef<number>(0);
  const hostRevealLockRef = useRef<boolean>(false);
  const hostTimerRef = useRef<number | null>(null);
  const botTimeoutsRef = useRef<number[]>([]);
  const recordedMatchRef = useRef<boolean>(false);

  const allPlayers = useMemo(() => {
    if (!enableBots) return presencePlayers;
    const ids = new Set(presencePlayers.map((p) => p.id));
    const merged = [
      ...presencePlayers,
      ...PRACTICE_BOTS.filter((b) => !ids.has(b.id)),
    ];
    return merged.slice(0, PARTY_MAX_PLAYERS);
  }, [enableBots, presencePlayers]);

  const allPlayersRef = useRef<PartyPlayer[]>(allPlayers);
  allPlayersRef.current = allPlayers;

  // Toggle Focus Mode strictly while match is active (keep Sidebar visible in entry & lobby)
  useEffect(() => {
    const active = phase === 'question' || phase === 'reveal' || phase === 'podium';
    setFocusActive(active);
    return () => setFocusActive(false);
  }, [phase, setFocusActive]);

  const clearHostTimers = useCallback(() => {
    if (hostTimerRef.current !== null) {
      window.clearTimeout(hostTimerRef.current);
      hostTimerRef.current = null;
    }
    for (const tid of botTimeoutsRef.current) {
      window.clearTimeout(tid);
    }
    botTimeoutsRef.current = [];
  }, []);

  const disconnectRoom = useCallback(() => {
    clearHostTimers();
    channelClientRef.current?.disconnect();
    channelClientRef.current = null;
    setPresencePlayers([]);
    setRoomCode('');
    setConnectionStatus('idle');
    setPhase('entry');
    setActiveQuestion(null);
    setRevealData(null);
    setLeaderboard([]);
    setPickedOption(null);
  }, [clearHostTimers]);

  useEffect(() => {
    return () => {
      clearHostTimers();
      channelClientRef.current?.disconnect();
    };
  }, [clearHostTimers]);

  // Countdown tick during Question phase
  useEffect(() => {
    if (phase !== 'question' || !activeQuestion) return;
    const endAt = activeQuestion.startedAt + activeQuestion.secondsPerQuestion * 1000;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const iv = window.setInterval(tick, 200);
    return () => window.clearInterval(iv);
  }, [activeQuestion, phase]);

  // Host: finalize current round & broadcast REVEAL
  const hostRevealRound = useCallback(
    async (roundIdx: number) => {
      if (hostRevealLockRef.current) return;
      hostRevealLockRef.current = true;
      clearHostTimers();

      const q = hostQuestionsRef.current[roundIdx];
      if (!q) return;

      const timeLimitMs = secondsPerQuestion * 1000;
      const standingsMap = hostStandingsRef.current;

      // Ensure every active player has a standing entry
      for (const p of allPlayersRef.current) {
        if (!standingsMap.has(p.id)) {
          standingsMap.set(p.id, {
            playerId: p.id,
            name: p.name,
            avatarColor: p.avatarColor,
            isBot: p.isBot,
            score: 0,
            lastDelta: 0,
            streak: 0,
            correctCount: 0,
          });
        }
      }

      // Compute score delta for each player
      for (const [pid, standing] of Array.from(standingsMap.entries())) {
        const ans = hostRoundAnswersRef.current.get(pid);
        const isCorrect = ans ? ans.optionIndex === q.correctIndex : false;
        const { points, nextStreak } = computePartyRoundScore({
          isCorrect,
          elapsedMs: ans?.elapsedMs ?? timeLimitMs,
          timeLimitMs,
          previousStreak: standing.streak,
        });
        standingsMap.set(pid, {
          ...standing,
          score: standing.score + points,
          lastDelta: points,
          streak: nextStreak,
          correctCount: standing.correctCount + (isCorrect ? 1 : 0),
        });
      }

      const sorted = Array.from(standingsMap.values()).sort(
        (a, b) => b.score - a.score || b.correctCount - a.correctCount
      );

      await channelClientRef.current?.send({
        type: 'REVEAL',
        roundIndex: roundIdx,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        leaderboard: sorted,
      });
    },
    [clearHostTimers, secondsPerQuestion]
  );

  // Host: broadcast question `roundIdx` (STRICTLY omitting `correctIndex`)
  const hostPushQuestion = useCallback(
    async (roundIdx: number) => {
      const q = hostQuestionsRef.current[roundIdx];
      if (!q) {
        const finalBoard = Array.from(hostStandingsRef.current.values()).sort(
          (a, b) => b.score - a.score || b.correctCount - a.correctCount
        );
        await channelClientRef.current?.send({
          type: 'GAME_OVER',
          totalRounds: hostQuestionsRef.current.length,
          leaderboard: finalBoard,
        });
        return;
      }

      hostRoundIndexRef.current = roundIdx;
      hostRevealLockRef.current = false;
      hostRoundAnswersRef.current.clear();
      setAnsweredCount(0);

      const startedAt = Date.now();
      await channelClientRef.current?.send({
        type: 'QUESTION',
        roundIndex: roundIdx,
        totalRounds: hostQuestionsRef.current.length,
        prompt: q.prompt,
        subPrompt: q.subPrompt,
        options: q.options,
        secondsPerQuestion,
        startedAt,
      });

      // Schedule optional practice bots
      if (enableBots) {
        for (const bot of PRACTICE_BOTS) {
          const delayMs = Math.min(
            secondsPerQuestion * 1000 - 1200,
            1800 + Math.floor(Math.random() * 4800)
          );
          const accuracy =
            bot.id === 'bot-owl-ielts'
              ? 0.82
              : bot.id === 'bot-fox-grammar'
                ? 0.72
                : 0.62;
          const tid = window.setTimeout(() => {
            if (hostRevealLockRef.current || hostRoundIndexRef.current !== roundIdx) {
              return;
            }
            const willBeCorrect = Math.random() < accuracy;
            const wrongChoices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
            const optionIndex = willBeCorrect
              ? q.correctIndex
              : wrongChoices[Math.floor(Math.random() * wrongChoices.length)]!;
            hostRoundAnswersRef.current.set(bot.id, {
              optionIndex,
              elapsedMs: delayMs,
              name: bot.name,
            });
            setAnsweredCount(hostRoundAnswersRef.current.size);
            if (
              hostRoundAnswersRef.current.size >=
              Math.max(1, allPlayersRef.current.length)
            ) {
              void hostRevealRound(roundIdx);
            }
          }, Math.max(900, delayMs));
          botTimeoutsRef.current.push(tid);
        }
      }

      // Hard round timeout
      hostTimerRef.current = window.setTimeout(() => {
        void hostRevealRound(roundIdx);
      }, secondsPerQuestion * 1000 + 350);
    },
    [enableBots, hostRevealRound, secondsPerQuestion]
  );

  // Incoming broadcast handler for both Host & Guest
  const handleBroadcast = useCallback(
    (payload: PartyBroadcastPayload) => {
      if (payload.type === 'ROOM_CONFIG') {
        setRemoteConfig({
          sourceLabel: payload.sourceLabel,
          questionCount: payload.questionCount,
          secondsPerQuestion: payload.secondsPerQuestion,
        });
        return;
      }

      if (payload.type === 'START_GAME') {
        recordedMatchRef.current = false;
        setLeaderboard([]);
        setRevealData(null);
        setPickedOption(null);
        return;
      }

      if (payload.type === 'QUESTION') {
        setActiveQuestion({
          roundIndex: payload.roundIndex,
          totalRounds: payload.totalRounds,
          prompt: payload.prompt,
          subPrompt: payload.subPrompt,
          options: payload.options,
          secondsPerQuestion: payload.secondsPerQuestion,
          startedAt: payload.startedAt,
        });
        setPickedOption(null);
        setRevealData(null);
        setAnsweredCount(0);
        setPhase('question');
        return;
      }

      if (payload.type === 'ANSWER') {
        if (role === 'host' && payload.roundIndex === hostRoundIndexRef.current) {
          if (!hostRoundAnswersRef.current.has(payload.playerId)) {
            hostRoundAnswersRef.current.set(payload.playerId, {
              optionIndex: payload.optionIndex,
              elapsedMs: payload.elapsedMs,
              name: payload.playerName,
            });
            setAnsweredCount(hostRoundAnswersRef.current.size);
            if (
              hostRoundAnswersRef.current.size >=
              Math.max(1, allPlayersRef.current.length)
            ) {
              void hostRevealRound(payload.roundIndex);
            }
          }
        }
        return;
      }

      if (payload.type === 'REVEAL') {
        setRevealData({
          roundIndex: payload.roundIndex,
          correctIndex: payload.correctIndex,
          explanation: payload.explanation,
        });
        setLeaderboard(payload.leaderboard);
        setPhase('reveal');
        if (!muted) {
          const selfRow = payload.leaderboard.find(
            (r) => r.playerId === selfPlayerIdRef.current
          );
          playPartyTone(selfRow && selfRow.lastDelta > 0 ? 'correct' : 'wrong');
        }
        return;
      }

      if (payload.type === 'GAME_OVER') {
        setLeaderboard(payload.leaderboard);
        setPhase('podium');
        triggerSkyPulse('gold');
        if (!muted) playPartyTone('podium');

        if (!recordedMatchRef.current) {
          recordedMatchRef.current = true;
          const selfRow = payload.leaderboard.find(
            (r) => r.playerId === selfPlayerIdRef.current
          );
          if (selfRow) {
            const acc = Math.round(
              (selfRow.correctCount / Math.max(1, payload.totalRounds)) * 100
            );
            void recordTargetRangeSessionAction({
              correctCount: selfRow.correctCount,
              totalCount: payload.totalRounds,
              accuracyPercent: acc,
              totalScore: selfRow.score,
            });
          }
        }
        return;
      }

      if (payload.type === 'RESET_LOBBY') {
        setActiveQuestion(null);
        setRevealData(null);
        setPickedOption(null);
        setLeaderboard([]);
        setPhase('lobby');
      }
    },
    [hostRevealRound, muted, role]
  );

  const handleBroadcastRef = useRef(handleBroadcast);
  handleBroadcastRef.current = handleBroadcast;

  const connectToParty = async (targetRole: 'host' | 'guest', rawCode: string) => {
    setErrorMsg(null);
    const code = normalizePartyRoomCode(rawCode);
    if (!isValidPartyRoomCode(code)) {
      setErrorMsg('Mã phòng phải gồm 4 ký tự hợp lệ (chữ cái và số, bỏ 0/O/1/I).');
      return;
    }

    const cleanName = sanitizePartyPlayerName(playerName);
    setPlayerName(cleanName);
    setRole(targetRole);
    setRoomCode(code);
    setConnectionStatus('connecting');

    const supabase = createSupabaseBrowserClient();
    const client = new PartyQuizChannelClient(supabase);
    channelClientRef.current = client;

    const ok = await client.connect(
      code,
      {
        id: selfPlayerIdRef.current,
        name: cleanName,
        avatarColor: selfColorRef.current,
        isHost: targetRole === 'host',
        joinedAt: Date.now(),
      },
      {
        onPresenceSync: (players) => setPresencePlayers(players),
        onBroadcast: (payload) => handleBroadcastRef.current(payload),
        onStatusChange: (status) => {
          if (status === 'connected') setConnectionStatus('connected');
          else if (status === 'error') {
            setConnectionStatus('error');
            setErrorMsg('Không thể kết nối kênh Realtime lúc này. Thử lại sau vài giây.');
          }
        },
      }
    );

    if (ok) {
      setPhase('lobby');
    }
  };

  // Host broadcasts lobby config updates so guests see chosen settings live
  useEffect(() => {
    if (phase !== 'lobby' || role !== 'host' || connectionStatus !== 'connected') {
      return;
    }
    const deck = decks.find((d) => d.id === selectedSource);
    const sourceLabel =
      selectedSource === 'grammar-traps'
        ? 'Ngữ pháp Bẫy nhanh (15 câu)'
        : deck?.title ?? 'Bộ thẻ từ vựng';
    void channelClientRef.current?.send({
      type: 'ROOM_CONFIG',
      sourceLabel,
      questionCount,
      secondsPerQuestion,
    });
  }, [
    connectionStatus,
    decks,
    phase,
    questionCount,
    role,
    secondsPerQuestion,
    selectedSource,
    presencePlayers.length,
  ]);

  const handleHostStartGame = async () => {
    if (startingGame || role !== 'host') return;
    setStartingGame(true);
    setErrorMsg(null);
    try {
      let questions: FullPartyQuestion[] = [];
      let sourceLabel = 'Ngữ pháp Bẫy nhanh';

      if (selectedSource === 'grammar-traps') {
        questions = shuffleArray(QUICK_GRAMMAR_PACK).slice(
          0,
          Math.min(questionCount, QUICK_GRAMMAR_PACK.length)
        );
      } else {
        const deck = decks.find((d) => d.id === selectedSource);
        sourceLabel = deck?.title ?? 'Bộ từ vựng';
        const res = await fetchTargetRangeCardsAction({
          source: 'deck',
          deckId: selectedSource,
        });
        if (!res.ok || res.cards.length < 4) {
          setErrorMsg(
            res.error ??
              'Bộ thẻ này có ít hơn 4 từ — hãy chọn bộ thẻ khác hoặc chọn "Ngữ pháp Bẫy nhanh".'
          );
          return;
        }
        questions = buildQuestionsFromDeckCards(res.cards, questionCount);
      }

      if (questions.length === 0) {
        setErrorMsg('Không đủ câu hỏi để bắt đầu trận đấu.');
        return;
      }

      hostQuestionsRef.current = questions;
      hostStandingsRef.current = new Map();
      for (const p of allPlayersRef.current) {
        hostStandingsRef.current.set(p.id, {
          playerId: p.id,
          name: p.name,
          avatarColor: p.avatarColor,
          isBot: p.isBot,
          score: 0,
          lastDelta: 0,
          streak: 0,
          correctCount: 0,
        });
      }

      await channelClientRef.current?.send({
        type: 'START_GAME',
        totalRounds: questions.length,
        secondsPerQuestion,
        sourceLabel,
        startedAt: Date.now(),
      });

      await hostPushQuestion(0);
    } finally {
      setStartingGame(false);
    }
  };

  const handleSelectOption = useCallback(
    async (optionIndex: number) => {
      if (phase !== 'question' || !activeQuestion || pickedOption !== null) return;
      setPickedOption(optionIndex);
      if (!muted) playPartyTone('select');

      const elapsedMs = Math.max(0, Date.now() - activeQuestion.startedAt);
      await channelClientRef.current?.send({
        type: 'ANSWER',
        playerId: selfPlayerIdRef.current,
        playerName: sanitizePartyPlayerName(playerName),
        roundIndex: activeQuestion.roundIndex,
        optionIndex,
        elapsedMs,
      });
    },
    [activeQuestion, muted, phase, pickedOption, playerName]
  );

  // Desktop 1-4 keyboard shortcuts during question phase
  useEffect(() => {
    if (phase !== 'question' || pickedOption !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number.parseInt(e.key, 10) - 1;
        void handleSelectOption(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectOption, phase, pickedOption]);

  const handleCopyInviteLink = () => {
    if (typeof window === 'undefined' || !roomCode) return;
    const url = `${window.location.origin}/party-quiz?code=${roomCode}`;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {(phase === 'entry' || phase === 'lobby') && (
        <PageHeader
          badge="Chơi Nhóm Trực Tiếp · 3–12 Người"
          badgeIcon={Users}
          title="Phòng Chơi Nhóm Party Quiz"
          description="Tạo mã phòng 4 ký tự mời bạn bè hoặc lớp học thi trắc nghiệm tốc độ kiểu Kahoot — đồng bộ tức thì qua Supabase Realtime Broadcast (0 dòng rác DB)."
          breadcrumbs={[
            { label: 'Game', href: '/games' },
            { label: 'Party Quiz' },
          ]}
          actions={
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.75} />
              )}
              {muted ? 'Đang tắt âm' : 'Âm thanh bật'}
            </button>
          }
        />
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {/* PHASE 1: ENTRY (Create or Join) */}
      {phase === 'entry' && (
        <div className="space-y-5">
          <section className="lc-surface-2 p-5">
            <label
              htmlFor="party-player-name"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              Tên hiển thị trên bảng xếp hạng (tối đa {PARTY_MAX_NAME_LENGTH} ký tự)
            </label>
            <input
              id="party-player-name"
              type="text"
              maxLength={PARTY_MAX_NAME_LENGTH}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ví dụ: Minh Anh"
              className="mt-2 h-11 w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-50"
            />
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            {/* Create Room Card */}
            <section className="lc-surface-1 flex flex-col justify-between gap-4 p-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Làm Chủ Phòng (Host)
                </span>
                <h2 className="font-heading text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  Tạo phòng chơi mới
                </h2>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Chọn bộ từ vựng bất kỳ hoặc gói Ngữ pháp Bẫy nhanh, mời 3–12 bạn qua mã 4 ký tự, hoặc bật thêm 3 Bot luyện tập để thử sức ngay một mình.
                </p>
              </div>
              <button
                type="button"
                disabled={connectionStatus === 'connecting'}
                onClick={() => void connectToParty('host', generatePartyRoomCode(4))}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                {connectionStatus === 'connecting' && role === 'host'
                  ? 'Đang mở phòng...'
                  : 'Tạo mã phòng 4 ký tự'}
              </button>
            </section>

            {/* Join Room Card */}
            <section className="lc-surface-1 flex flex-col justify-between gap-4 p-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Tham Gia Phòng (Guest)
                </span>
                <h2 className="font-heading text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  Nhập mã phòng từ bạn bè
                </h2>
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(normalizePartyRoomCode(e.target.value))
                  }
                  placeholder="VD: K7M4"
                  aria-label="Mã phòng 4 ký tự"
                  className="mt-1 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-center font-mono text-xl font-black uppercase tracking-[0.35em] text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <button
                type="button"
                disabled={
                  !isValidPartyRoomCode(joinCodeInput) ||
                  connectionStatus === 'connecting'
                }
                onClick={() => void connectToParty('guest', joinCodeInput)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-300 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-indigo-400/40 dark:bg-indigo-500 dark:text-slate-950"
              >
                <Zap className="h-4 w-4" strokeWidth={1.75} />
                {connectionStatus === 'connecting' && role === 'guest'
                  ? 'Đang vào phòng...'
                  : 'Vào phòng ngay'}
              </button>
            </section>
          </div>
        </div>
      )}

      {/* PHASE 2: LOBBY (Sidebar remains visible) */}
      {phase === 'lobby' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Room Code & Roster */}
          <section className="lc-surface-1 space-y-5 p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/80 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
                  Mã phòng trực tiếp
                </span>
                <span className="font-mono text-3xl font-black tracking-[0.25em] text-emerald-950 dark:text-emerald-100">
                  {roomCode}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Đã chép link mời
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Sao chép link mời
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={disconnectRoom}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Rời phòng
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Người chơi trong phòng ({allPlayers.length}/{PARTY_MAX_PLAYERS})
                </h2>
                {role === 'host' && (
                  <button
                    type="button"
                    onClick={() => setEnableBots((b) => !b)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      enableBots
                        ? 'border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Bot className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {enableBots ? 'Đang bật 3 Bot luyện tập' : '+ Thêm 3 Bot luyện tập'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {allPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="lc-surface-3 flex items-center gap-2.5 p-3"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.isBot ? 'B' : p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-50">
                        {p.name}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {p.isHost ? 'Chủ phòng' : p.isBot ? 'Bot luyện tập' : 'Người chơi'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Config Panel */}
          <section className="lc-surface-2 flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-5">
            {role === 'host' ? (
              <div className="space-y-4">
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Cấu hình ván đấu
                </h2>

                <div className="space-y-1.5">
                  <label
                    htmlFor="party-deck-source"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    Nguồn câu hỏi
                  </label>
                  <select
                    id="party-deck-source"
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="grammar-traps">
                      Ngữ pháp Bẫy nhanh (15 câu B1–C1)
                    </option>
                    {decks.map((d) => (
                      <option key={d.id} value={d.id}>
                        [{d.cefrLevel}] {d.title} ({d.cardsCount} thẻ)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Số câu hỏi
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[8, 12, 15].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`rounded-xl py-2 font-mono text-xs font-bold tabular-nums transition ${
                          questionCount === cnt
                            ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                            : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {cnt} câu
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Thời gian mỗi câu
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[10, 15, 20].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSecondsPerQuestion(sec)}
                        className={`rounded-xl py-2 font-mono text-xs font-bold tabular-nums transition ${
                          secondsPerQuestion === sec
                            ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950'
                            : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {sec} giây
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Đang chờ Chủ phòng bắt đầu...
                </h2>
                {remoteConfig ? (
                  <div className="lc-surface-3 space-y-1.5 p-4 text-xs text-slate-700 dark:text-slate-200">
                    <p>
                      <strong>Bộ câu hỏi:</strong> {remoteConfig.sourceLabel}
                    </p>
                    <p className="font-mono tabular-nums">
                      <strong>Quy mô:</strong> {remoteConfig.questionCount} câu ·{' '}
                      {remoteConfig.secondsPerQuestion}s/câu
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Khi chủ phòng bấm Bắt đầu, câu hỏi sẽ đồng bộ tức thì lên màn hình của bạn.
                  </p>
                )}
              </div>
            )}

            {role === 'host' && (
              <button
                type="button"
                disabled={startingGame || allPlayers.length < 1}
                onClick={() => void handleHostStartGame()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
              >
                <Play className="h-4 w-4" strokeWidth={1.75} />
                {startingGame ? 'Đang tạo bộ câu hỏi...' : 'Bắt đầu trận đấu'}
              </button>
            )}
          </section>
        </div>
      )}

      {/* PHASE 3: ACTIVE QUESTION (Focus Mode ON) */}
      {phase === 'question' && activeQuestion && (
        <section className="lc-surface-1 space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-indigo-100 px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              Câu {activeQuestion.roundIndex + 1} / {activeQuestion.totalRounds} · Phòng {roomCode}
            </span>

            <div className="flex items-center gap-3">
              {role === 'host' && (
                <span className="font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                  Đã trả lời: {answeredCount}/{allPlayers.length}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-black tabular-nums ${
                  secondsLeft <= 5
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                }`}
              >
                <Clock className="h-4 w-4" strokeWidth={1.75} />
                {secondsLeft}s
              </span>
            </div>
          </div>

          {/* Smooth Countdown Bar */}
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                secondsLeft <= 5 ? 'bg-rose-500' : 'bg-emerald-600 dark:bg-emerald-400'
              }`}
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (secondsLeft / activeQuestion.secondsPerQuestion) * 100)
                )}%`,
              }}
            />
          </div>

          <div className="lc-surface-3 space-y-2 p-5 text-center sm:p-6">
            {activeQuestion.subPrompt && (
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {activeQuestion.subPrompt}
              </p>
            )}
            <h2 className="font-heading text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl dark:text-slate-50">
              {activeQuestion.prompt}
            </h2>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {activeQuestion.options.map((opt, idx) => {
              const style = OPTION_STYLES[idx]!;
              const isChosen = pickedOption === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => void handleSelectOption(idx)}
                  className={`flex min-h-[68px] items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition active:scale-[0.98] ${
                    isChosen
                      ? 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/40 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-50'
                      : pickedOption !== null
                        ? 'border-slate-200/70 bg-white/50 text-slate-400 opacity-65 dark:border-white/5 dark:bg-slate-900/40 dark:text-slate-500'
                        : style.idle
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-black ${style.badge}`}
                  >
                    {style.keyLabel}
                  </span>
                  <span className="flex-1 leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {pickedOption !== null
                ? 'Đã khóa đáp án! Đang chờ hết giờ hoặc mọi người trả lời xong...'
                : 'Mẹo Desktop: Bấm nhanh phím 1, 2, 3, 4 để chọn đáp án.'}
            </span>
            {role === 'host' && (
              <button
                type="button"
                onClick={() => void hostRevealRound(activeQuestion.roundIndex)}
                className="font-bold text-indigo-700 underline dark:text-indigo-300"
              >
                Mở đáp án ngay
              </button>
            )}
          </div>
        </section>
      )}

      {/* PHASE 4: ROUND REVEAL + LIVE LEADERBOARD */}
      {phase === 'reveal' && activeQuestion && revealData && (
        <section className="lc-surface-1 space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {pickedOption === revealData.correctIndex ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
              ) : (
                <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" strokeWidth={1.75} />
              )}
              <h2 className="font-heading text-lg font-extrabold text-slate-900 dark:text-slate-50">
                {pickedOption === revealData.correctIndex
                  ? 'Chính xác! Ghi điểm tốc độ!'
                  : 'Tiếc quá — xem đáp án chuẩn nhé!'}
              </h2>
            </div>

            {role === 'host' && (
              <button
                type="button"
                onClick={() => void hostPushQuestion(revealData.roundIndex + 1)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
              >
                {revealData.roundIndex + 1 < activeQuestion.totalRounds
                  ? 'Câu tiếp theo →'
                  : 'Xem Bục Vinh Danh →'}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-300/90 bg-emerald-50/90 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
            <p className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
              Đáp án đúng: {activeQuestion.options[revealData.correctIndex]}
            </p>
            {revealData.explanation && (
              <p className="mt-1 text-xs text-emerald-900/90 dark:text-emerald-200">
                {revealData.explanation}
              </p>
            )}
          </div>

          {/* Live Leaderboard */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Bảng xếp hạng trực tiếp
            </h3>
            <div className="space-y-2">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.playerId}
                  className={`lc-surface-3 flex items-center justify-between gap-3 px-4 py-2.5 ${
                    row.playerId === selfPlayerIdRef.current
                      ? 'border-emerald-500/80 dark:border-emerald-400/60'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-mono text-sm font-black tabular-nums text-slate-700 dark:text-slate-200">
                      #{idx + 1}
                    </span>
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white"
                      style={{ backgroundColor: row.avatarColor }}
                    >
                      {row.isBot ? 'B' : row.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      {row.name}
                    </span>
                    {row.streak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                        <Flame className="h-3 w-3" strokeWidth={1.75} />
                        {row.streak}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    {row.lastDelta > 0 && (
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        +{row.lastDelta}
                      </span>
                    )}
                    <span className="text-sm font-black text-slate-900 dark:text-slate-50">
                      {row.score.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PHASE 5: TOP 3 PODIUM */}
      {phase === 'podium' && (
        <section className="lc-surface-1 space-y-6 p-6 text-center">
          <div className="space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
              <Trophy className="h-7 w-7" strokeWidth={1.75} />
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              Bục Vinh Danh Party Quiz
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Trận đấu hoàn tất · Điểm luyện tập cá nhân đã được ghi nhận vào tiến độ hôm nay!
            </p>
          </div>

          {/* Top 3 Podium Cards */}
          <div className="mx-auto grid max-w-2xl gap-3 sm:grid-cols-3">
            {leaderboard.slice(0, 3).map((row, idx) => (
              <div
                key={row.playerId}
                className={`lc-surface-3 flex flex-col items-center gap-2 p-4 ${
                  idx === 0
                    ? 'border-amber-400 bg-amber-50/70 dark:border-amber-400/60 dark:bg-amber-500/15'
                    : ''
                }`}
              >
                <span className="font-mono text-xs font-black uppercase text-amber-700 dark:text-amber-300">
                  Hạng #{idx + 1}
                </span>
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full text-base font-black text-white shadow-sm"
                  style={{ backgroundColor: row.avatarColor }}
                >
                  {row.isBot ? 'B' : row.name.slice(0, 1).toUpperCase()}
                </span>
                <p className="max-w-full truncate text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  {row.name}
                </p>
                <p className="font-mono text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                  {row.score.toLocaleString('vi-VN')} đ
                </p>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Đúng {row.correctCount} câu
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {role === 'host' && (
              <button
                type="button"
                onClick={() =>
                  void channelClientRef.current?.send({
                    type: 'RESET_LOBBY',
                    resetAt: Date.now(),
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                Chơi ván mới
              </button>
            )}
            <button
              type="button"
              onClick={disconnectRoom}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              Rời phòng
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

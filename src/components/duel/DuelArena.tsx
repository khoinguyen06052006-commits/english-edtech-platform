'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Flame,
  Heart,
  Link2,
  Loader2,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  buildSeededTargetRangeQuestions,
  buildSeededWordBombQueue,
  clampTugPosition,
  computeSafeWordBombSpeed,
  DUEL_BOT_PROFILES,
  DuelBotDifficulty,
  DuelTargetQuestion,
  DuelWordCard,
  FALLBACK_DUEL_WORDS,
  FallingBombWord,
  normalizeDuelCards,
  TUG_OF_WAR_WIN_THRESHOLD,
} from '@/domain/games/duel-engine';
import { targetRangeAudio } from '@/infrastructure/audio/target-range-audio';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  ALLOWED_DUEL_REACTIONS,
  DuelConnectionStatus,
  DuelMode,
  DuelPacket,
  DuelReactionEmoji,
  generateRoomCode,
  normalizeRoomCode,
  WebRtcDuelTransport,
} from '@/lib/realtime/webrtc-duel';
import {
  fetchTargetRangeCardsAction,
  recordTargetRangeSessionAction,
} from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

export interface DuelDeckOption {
  id: string;
  slug: string;
  title: string;
  cefrLevel: string;
  cardsCount: number;
}

interface DuelArenaProps {
  userId: string;
  userDisplayName: string;
  decks: DuelDeckOption[];
  initialCards: DuelWordCard[];
}

type ConnectionTab = 'room' | 'manual' | 'bot';
type DuelStage = 'lobby' | 'playing' | 'summary';
type PeerRole = 'host' | 'guest' | 'bot';

interface FloatingReaction {
  id: string;
  from: 'me' | 'opponent';
  emoji: DuelReactionEmoji;
}

const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const WORD_BOMB_MATCH_SECONDS = 75;
const DUEL_WINS_KEY_PREFIX = 'linguacore_duel_wins_v1_';

export function DuelArena({
  userId,
  userDisplayName,
  decks,
  initialCards,
}: DuelArenaProps) {
  // Lobby & Connection State
  const [stage, setStage] = useState<DuelStage>('lobby');
  const [connectionTab, setConnectionTab] = useState<ConnectionTab>('room');
  const [mode, setMode] = useState<DuelMode>('word_bomb');
  const [role, setRole] = useState<PeerRole>('host');
  const [botDifficulty, setBotDifficulty] = useState<DuelBotDifficulty>('medium');

  const [sourceKind, setSourceKind] = useState<'level' | 'deck'>('level');
  const [selectedLevel, setSelectedLevel] = useState<string>('B1');
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ''
  );

  // Room Code & Manual SDP states
  const [roomCode, setRoomCode] = useState<string>('');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [manualOfferOut, setManualOfferOut] = useState('');
  const [manualOfferIn, setManualOfferIn] = useState('');
  const [manualAnswerOut, setManualAnswerOut] = useState('');
  const [manualAnswerIn, setManualAnswerIn] = useState('');

  // Transport telemetry
  const [connStatus, setConnStatus] = useState<DuelConnectionStatus>('idle');
  const [connMessage, setConnMessage] = useState<string>(
    'Chọn tạo phòng 4 ký tự, dán mã thủ công hoặc đấu ngay với Bot cục bộ.'
  );
  const [broadcastClosed, setBroadcastClosed] = useState(false);
  const [rttMs, setRttMs] = useState<number | null>(null);
  const [opponentName, setOpponentName] = useState<string>('Đối thủ');
  const [sfxMuted, setSfxMuted] = useState(false);
  const [loadingMatchCards, setLoadingMatchCards] = useState(false);
  const [localWins, setLocalWins] = useState(0);

  // Active Match Shared State
  const [matchDeckTitle, setMatchDeckTitle] = useState('Từ vựng B1');
  const [myScore, setMyScore] = useState(0);
  const [myCombo, setMyCombo] = useState(0);
  const [myMaxCombo, setMyMaxCombo] = useState(0);
  const [myLives, setMyLives] = useState(3);
  const [oppScore, setOppScore] = useState(0);
  const [oppCombo, setOppCombo] = useState(0);
  const [oppLives, setOppLives] = useState(3);
  const [tugPos, setTugPos] = useState(0); // -100 (opp) .. +100 (me)
  const [timeLeftSec, setTimeLeftSec] = useState(WORD_BOMB_MATCH_SECONDS);

  // Screen shake + bomb alert + reactions
  const [shaking, setShaking] = useState(false);
  const [bombAlert, setBombAlert] = useState<string | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  // Word Bomb Mode State
  const [fallingWords, setFallingWords] = useState<FallingBombWord[]>([]);
  const [typedWord, setTypedWord] = useState('');
  const [destroyedCount, setDestroyedCount] = useState(0);

  // Target Range Duel (10-question race) State
  const [questions, setQuestions] = useState<DuelTargetQuestion[]>([]);
  const [myQIdx, setMyQIdx] = useState(0);
  const [myResults, setMyResults] = useState<Array<'correct' | 'wrong'>>([]);
  const [oppResults, setOppResults] = useState<Array<'correct' | 'wrong'>>([]);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [myFinishedRace, setMyFinishedRace] = useState(false);
  const [oppFinishedRace, setOppFinishedRace] = useState(false);

  // Summary state
  const [matchOutcome, setMatchOutcome] = useState<'win' | 'loss' | 'draw'>('win');
  const [outcomeReasonVi, setOutcomeReasonVi] = useState('');
  const [rematchRequestedByOpp, setRematchRequestedByOpp] = useState(false);

  // Refs for RAF loop, bot simulation, and transport
  const transportRef = useRef<WebRtcDuelTransport | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wordQueueRef = useRef<DuelWordCard[]>([]);
  const wordCursorRef = useRef(0);
  const fallingRef = useRef<FallingBombWord[]>([]);
  const matchStartMsRef = useRef(0);
  const stageRef = useRef<DuelStage>('lobby');
  stageRef.current = stage;
  const modeRef = useRef<DuelMode>('word_bomb');
  modeRef.current = mode;
  const roleRef = useRef<PeerRole>('host');
  roleRef.current = role;
  const sfxMutedRef = useRef(sfxMuted);
  sfxMutedRef.current = sfxMuted;
  const myScoreRef = useRef(0);
  myScoreRef.current = myScore;
  const myComboRef = useRef(0);
  myComboRef.current = myCombo;
  const myLivesRef = useRef(3);
  myLivesRef.current = myLives;
  const oppScoreRef = useRef(0);
  oppScoreRef.current = oppScore;
  const oppLivesRef = useRef(3);
  oppLivesRef.current = oppLives;
  const tugPosRef = useRef(0);
  tugPosRef.current = tugPos;
  const myFinishedRef = useRef(false);
  myFinishedRef.current = myFinishedRace;
  const oppFinishedRef = useRef(false);
  oppFinishedRef.current = oppFinishedRace;
  const activeSeedRef = useRef<number>(12345);
  const activeDeckTitleRef = useRef<string>('Từ vựng B1');
  const activeCardsRef = useRef<DuelWordCard[]>(
    initialCards.length > 0 ? initialCards : FALLBACK_DUEL_WORDS
  );
  const sessionSyncedRef = useRef(false);

  // Read optional ?room=XXXX invite param & local win count
  useEffect(() => {
    try {
      const rawWins = window.localStorage.getItem(`${DUEL_WINS_KEY_PREFIX}${userId}`);
      if (rawWins) {
        const n = Number.parseInt(rawWins, 10);
        if (Number.isFinite(n) && n > 0) setLocalWins(n);
      }
      const invite = new URLSearchParams(window.location.search).get('room');
      if (invite) {
        const clean = normalizeRoomCode(invite);
        if (clean.length === 4) {
          setJoinCodeInput(clean);
          setConnectionTab('room');
        }
      }
    } catch {
      // Ignore storage/URL read issues
    }
  }, [userId]);

  const pushFloatingReaction = useCallback(
    (from: 'me' | 'opponent', emoji: DuelReactionEmoji) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setReactions((prev) => [...prev.slice(-5), { id, from, emoji }]);
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== id));
      }, 2400);
    },
    []
  );

  const triggerShakeAndBombAlert = useCallback((text: string) => {
    setShaking(true);
    setBombAlert(text);
    if (!sfxMutedRef.current) {
      targetRangeAudio.playBossBanner();
    }
    window.setTimeout(() => setShaking(false), 480);
    window.setTimeout(() => setBombAlert(null), 2200);
  }, []);

  const spawnFallingWord = useCallback(
    (isAttackBomb: boolean, intensity = 1) => {
      const queue = wordQueueRef.current;
      if (queue.length === 0) return;
      const card = queue[wordCursorRef.current % queue.length]!;
      wordCursorRef.current += 1;
      const elapsedSec = Math.max(0, (performance.now() - matchStartMsRef.current) / 1000);
      const isGolden = !isAttackBomb && wordCursorRef.current % 5 === 0;
      const laneX = 14 + ((wordCursorRef.current * 29 + (isAttackBomb ? 17 : 0)) % 72);
      const speed = computeSafeWordBombSpeed(elapsedSec, isAttackBomb, intensity);

      const nextWord: FallingBombWord = {
        uid: `w_${Date.now()}_${wordCursorRef.current}`,
        word: card.frontText,
        meaningVi: card.backText,
        ipa: card.ipa,
        laneX,
        y: isAttackBomb ? 4 : 0,
        speed,
        isGolden,
        isAttackBomb,
      };

      fallingRef.current = [...fallingRef.current.slice(-7), nextWord];
      setFallingWords(fallingRef.current);
    },
    []
  );

  // Conclude match & sync ONLY personal study activity into daily_study_logs (0 match-history DB writes)
  const finalizeMatch = useCallback(
    (
      outcome: 'win' | 'loss' | 'draw',
      reasonVi: string,
      notifyPeerReason?: 'ko' | 'tug_win' | 'finished' | 'forfeit'
    ) => {
      if (stageRef.current === 'summary') return;
      stageRef.current = 'summary';
      setStage('summary');
      setMatchOutcome(outcome);
      setOutcomeReasonVi(reasonVi);
      setRematchRequestedByOpp(false);

      if (!sfxMutedRef.current) {
        if (outcome === 'win') {
          targetRangeAudio.playVictoryFanfare(true);
        } else if (outcome === 'loss') {
          targetRangeAudio.playLowScoreOutro();
        } else {
          targetRangeAudio.playVictoryFanfare(false);
        }
      }

      if (notifyPeerReason && roleRef.current !== 'bot') {
        const survivedSec = Math.round(
          Math.max(0, (performance.now() - matchStartMsRef.current) / 1000)
        );
        transportRef.current?.send({
          type: 'MATCH_OVER',
          timestamp: Date.now(),
          finalScore: myScoreRef.current,
          livesLeft: myLivesRef.current,
          survivedSec,
          reason: notifyPeerReason,
        });
      }

      if (outcome === 'win') {
        setLocalWins((prev) => {
          const next = prev + 1;
          try {
            window.localStorage.setItem(
              `${DUEL_WINS_KEY_PREFIX}${userId}`,
              String(next)
            );
          } catch {
            // Ignore
          }
          return next;
        });
      }

      if (!sessionSyncedRef.current) {
        sessionSyncedRef.current = true;
        const correctCards =
          modeRef.current === 'word_bomb'
            ? Math.max(1, Math.round(myScoreRef.current / 25))
            : Math.max(1, myResults.filter((r) => r === 'correct').length);
        const totalItems =
          modeRef.current === 'word_bomb' ? Math.max(correctCards, 8) : 10;
        const accuracy = Math.min(
          100,
          Math.round((correctCards / Math.max(1, totalItems)) * 100)
        );
        void recordTargetRangeSessionAction({
          correctCount: correctCards,
          totalCount: totalItems,
          accuracyPercent: accuracy,
          totalScore: myScoreRef.current,
        });
      }
    },
    [myResults, userId]
  );

  // Start match with deterministic seed & cards on either Host, Guest, or Bot mode
  const launchMatchWithCards = useCallback(
    (
      nextMode: DuelMode,
      seed: number,
      cards: DuelWordCard[],
      deckTitle: string
    ) => {
      const pool = cards.length >= 4 ? cards : FALLBACK_DUEL_WORDS;
      activeCardsRef.current = pool;
      activeSeedRef.current = seed;
      activeDeckTitleRef.current = deckTitle;
      sessionSyncedRef.current = false;

      setMode(nextMode);
      modeRef.current = nextMode;
      setMatchDeckTitle(deckTitle);
      setMyScore(0);
      myScoreRef.current = 0;
      setMyCombo(0);
      myComboRef.current = 0;
      setMyMaxCombo(0);
      setMyLives(3);
      myLivesRef.current = 3;
      setOppScore(0);
      oppScoreRef.current = 0;
      setOppCombo(0);
      setOppLives(3);
      oppLivesRef.current = 3;
      setTugPos(0);
      tugPosRef.current = 0;
      setTimeLeftSec(WORD_BOMB_MATCH_SECONDS);
      setTypedWord('');
      setDestroyedCount(0);
      setRematchRequestedByOpp(false);
      setBombAlert(null);
      setSelectedChoice(null);
      setMyQIdx(0);
      setMyResults([]);
      setOppResults([]);
      setMyFinishedRace(false);
      myFinishedRef.current = false;
      setOppFinishedRace(false);
      oppFinishedRef.current = false;

      matchStartMsRef.current = performance.now();

      if (nextMode === 'word_bomb') {
        wordQueueRef.current = buildSeededWordBombQueue(pool, seed);
        wordCursorRef.current = 0;
        fallingRef.current = [];
        setFallingWords([]);
        // Spawn 2 initial words right away
        spawnFallingWord(false);
        spawnFallingWord(false);
      } else {
        const qs = buildSeededTargetRangeQuestions(pool, seed, 10);
        setQuestions(qs);
      }

      stageRef.current = 'playing';
      setStage('playing');
      window.setTimeout(() => inputRef.current?.focus(), 80);
    },
    [spawnFallingWord]
  );

  // Resolve cards from Supabase via existing action (or fallback)
  const resolveCardsForConfig = useCallback(
    async (
      kind: 'deck' | 'level',
      key: string
    ): Promise<{ cards: DuelWordCard[]; title: string }> => {
      try {
        const res = await fetchTargetRangeCardsAction({
          source: kind,
          deckId: kind === 'deck' ? key : undefined,
          cefrLevel: kind === 'level' ? key : undefined,
          limit: 80,
        });
        if (res.ok && res.cards.length >= 4) {
          const normalized = normalizeDuelCards(res.cards);
          const title =
            kind === 'deck'
              ? decks.find((d) => d.id === key)?.title ?? 'Bộ thẻ đã chọn'
              : `Từ vựng chuẩn ${key}`;
          return { cards: normalized, title };
        }
      } catch {
        // Fallback below
      }
      return {
        cards: initialCards.length >= 8 ? initialCards : FALLBACK_DUEL_WORDS,
        title: kind === 'level' ? `Từ vựng ${key}` : 'Bộ từ vựng cốt lõi',
      };
    },
    [decks, initialCards]
  );

  // Incoming P2P packet handler
  const handleIncomingPacket = useCallback(
    (packet: DuelPacket) => {
      switch (packet.type) {
        case 'HELLO': {
          setOpponentName(packet.name);
          break;
        }
        case 'START_MATCH': {
          setLoadingMatchCards(true);
          void resolveCardsForConfig(packet.sourceKind, packet.sourceKey).then(
            ({ cards }) => {
              setLoadingMatchCards(false);
              launchMatchWithCards(
                packet.mode,
                packet.seed,
                cards,
                packet.deckTitle
              );
            }
          );
          break;
        }
        case 'SCORE_UPDATE': {
          setOppScore(packet.score);
          oppScoreRef.current = packet.score;
          setOppCombo(packet.combo);
          setOppLives(packet.lives);
          oppLivesRef.current = packet.lives;

          if (packet.tugDelta !== 0) {
            // Opponent's positive tugDelta pulls tugPos negatively (toward opponent side)
            setTugPos((prev) => {
              const next = clampTugPosition(prev - packet.tugDelta);
              tugPosRef.current = next;
              if (next <= -TUG_OF_WAR_WIN_THRESHOLD && stageRef.current === 'playing') {
                finalizeMatch(
                  'loss',
                  `${opponentName} đã kéo thanh Tug-of-War chạm mốc chiến thắng!`
                );
              }
              return next;
            });
          }

          if (packet.results) {
            setOppResults(packet.results);
            if (packet.results.length >= 10) {
              setOppFinishedRace(true);
              oppFinishedRef.current = true;
            }
          }
          break;
        }
        case 'ATTACK_BOMB': {
          if (stageRef.current === 'playing' && modeRef.current === 'word_bomb') {
            triggerShakeAndBombAlert(
              `💣 ${opponentName} tung Combo x${packet.senderCombo} — Bom tốc độ đang rơi!`
            );
            spawnFallingWord(true, packet.intensity);
          }
          break;
        }
        case 'REACTION': {
          pushFloatingReaction('opponent', packet.emoji);
          break;
        }
        case 'MATCH_OVER': {
          setOppScore(packet.finalScore);
          oppScoreRef.current = packet.finalScore;
          setOppLives(packet.livesLeft);
          oppLivesRef.current = packet.livesLeft;

          if (stageRef.current === 'playing') {
            if (packet.reason === 'ko' || packet.reason === 'forfeit') {
              finalizeMatch(
                'win',
                'Đối thủ đã hết mạng — Bạn trụ vững và giành chiến thắng!'
              );
            } else if (packet.reason === 'tug_win') {
              finalizeMatch('loss', 'Đối thủ đã kéo thắng thanh Tug-of-War!');
            } else if (packet.reason === 'finished') {
              setOppFinishedRace(true);
              oppFinishedRef.current = true;
              if (myFinishedRef.current) {
                const outcome =
                  myScoreRef.current > packet.finalScore
                    ? 'win'
                    : myScoreRef.current < packet.finalScore
                      ? 'loss'
                      : 'draw';
                finalizeMatch(
                  outcome,
                  outcome === 'win'
                    ? 'Bạn ghi điểm cao hơn trong cuộc đua 10 câu!'
                    : outcome === 'loss'
                      ? 'Đối thủ bứt tốc ghi điểm cao hơn!'
                      : 'Hai bên hòa điểm nhau kịch tính!'
                );
              }
            }
          }
          break;
        }
        case 'REMATCH_REQUEST': {
          setRematchRequestedByOpp(true);
          pushFloatingReaction('opponent', '🔥');
          break;
        }
        default:
          break;
      }
    },
    [
      finalizeMatch,
      launchMatchWithCards,
      opponentName,
      pushFloatingReaction,
      resolveCardsForConfig,
      spawnFallingWord,
      triggerShakeAndBombAlert,
    ]
  );

  const handleIncomingPacketRef = useRef(handleIncomingPacket);
  handleIncomingPacketRef.current = handleIncomingPacket;

  // Instantiate WebRTC Transport once & ensure clean destruction on unmount
  useEffect(() => {
    const transport = new WebRtcDuelTransport({
      onStatusChange: (status, message) => {
        setConnStatus(status);
        if (message) setConnMessage(message);
        if (status === 'connected') {
          transport.send({
            type: 'HELLO',
            timestamp: Date.now(),
            name: userDisplayName,
          });
        }
      },
      onPacket: (packet) => handleIncomingPacketRef.current(packet),
      onRttMs: (ms) => setRttMs(ms),
      onBroadcastUnsubscribed: () => setBroadcastClosed(true),
    });
    transportRef.current = transport;

    return () => {
      transport.destroy();
      transportRef.current = null;
    };
  }, [userDisplayName]);

  // =========================================================================
  // SIGNALING ACTIONS (Room Code, Manual SDP, Local Bot)
  // =========================================================================
  const handleHostRoom = async () => {
    if (!isSupabaseConfigured()) {
      setConnStatus('error');
      setConnMessage(
        'Chưa cấu hình Supabase Realtime — hãy dùng tab Mã thủ công (Base64) hoặc Đấu với Bot!'
      );
      return;
    }
    const code = generateRoomCode(4);
    setRoomCode(code);
    setRole('host');
    roleRef.current = 'host';
    setBroadcastClosed(false);
    setRttMs(null);
    const supabase = createSupabaseBrowserClient();
    await transportRef.current?.hostWithRoomCode(supabase, code);
  };

  const handleJoinRoom = async () => {
    if (!isSupabaseConfigured()) {
      setConnStatus('error');
      setConnMessage(
        'Chưa cấu hình Supabase Realtime — hãy dùng tab Mã thủ công (Base64) hoặc Đấu với Bot!'
      );
      return;
    }
    const clean = normalizeRoomCode(joinCodeInput);
    setJoinCodeInput(clean);
    if (clean.length !== 4) {
      setConnStatus('error');
      setConnMessage('Vui lòng nhập đủ 4 ký tự mã phòng (không dùng 0/O/1/I).');
      return;
    }
    setRoomCode(clean);
    setRole('guest');
    roleRef.current = 'guest';
    setBroadcastClosed(false);
    setRttMs(null);
    const supabase = createSupabaseBrowserClient();
    await transportRef.current?.joinWithRoomCode(supabase, clean);
  };

  const handleCreateManualOffer = async () => {
    setRole('host');
    roleRef.current = 'host';
    const offer = await transportRef.current?.createManualOfferCode();
    if (offer) setManualOfferOut(offer);
  };

  const handleAcceptManualOffer = async () => {
    setRole('guest');
    roleRef.current = 'guest';
    const answer = await transportRef.current?.acceptManualOfferCode(manualOfferIn);
    if (answer) setManualAnswerOut(answer);
  };

  const handleApplyManualAnswer = async () => {
    await transportRef.current?.applyManualAnswerCode(manualAnswerIn);
  };

  const handleStartMatchAsHostOrBot = async (forceBot = false) => {
    setLoadingMatchCards(true);
    const isBot = forceBot || connectionTab === 'bot' || roleRef.current === 'bot';
    if (isBot) {
      transportRef.current?.resetConnection();
      setRole('bot');
      roleRef.current = 'bot';
      setOpponentName(DUEL_BOT_PROFILES[botDifficulty].botName);
      setRttMs(1);
    }

    const activeKey =
      sourceKind === 'deck' && selectedDeckId ? selectedDeckId : selectedLevel;
    const effectiveKind =
      sourceKind === 'deck' && selectedDeckId ? 'deck' : 'level';
    const { cards, title } = await resolveCardsForConfig(effectiveKind, activeKey);
    const seed = Math.floor(100_000 + Math.random() * 900_000_000);

    setLoadingMatchCards(false);

    if (!isBot) {
      transportRef.current?.send({
        type: 'START_MATCH',
        timestamp: Date.now(),
        mode,
        seed,
        sourceKind: effectiveKind,
        sourceKey: activeKey,
        deckTitle: title,
      });
    }

    launchMatchWithCards(mode, seed, cards, title);
  };

  const handleRematch = () => {
    if (role === 'bot' || role === 'host') {
      void handleStartMatchAsHostOrBot(role === 'bot');
    } else {
      transportRef.current?.send({
        type: 'REMATCH_REQUEST',
        timestamp: Date.now(),
      });
      pushFloatingReaction('me', '🔥');
    }
  };

  const handleSendReaction = (emoji: DuelReactionEmoji) => {
    pushFloatingReaction('me', emoji);
    if (roleRef.current !== 'bot') {
      transportRef.current?.send({
        type: 'REACTION',
        timestamp: Date.now(),
        emoji,
      });
    }
  };

  // =========================================================================
  // MODE 1: WORD BOMB TUG-OF-WAR ANIMATION LOOP & TIMER
  // =========================================================================
  useEffect(() => {
    if (stage !== 'playing' || mode !== 'word_bomb') return;

    let rafId = 0;
    let prevTime = performance.now();
    let spawnAccumulator = 0;
    let lastClockSec = WORD_BOMB_MATCH_SECONDS;

    const loop = (now: number) => {
      if (stageRef.current !== 'playing' || modeRef.current !== 'word_bomb') return;
      rafId = window.requestAnimationFrame(loop);

      const dt = Math.min(0.08, (now - prevTime) / 1000);
      prevTime = now;

      // Update countdown clock
      const elapsedSec = (now - matchStartMsRef.current) / 1000;
      const remaining = Math.max(0, Math.ceil(WORD_BOMB_MATCH_SECONDS - elapsedSec));
      if (remaining !== lastClockSec) {
        lastClockSec = remaining;
        setTimeLeftSec(remaining);
        if (remaining <= 0) {
          const outcome =
            tugPosRef.current > 0
              ? 'win'
              : tugPosRef.current < 0
                ? 'loss'
                : myScoreRef.current >= oppScoreRef.current
                  ? 'win'
                  : 'loss';
          finalizeMatch(
            outcome,
            outcome === 'win'
              ? 'Hết giờ! Bạn chiếm ưu thế trên thanh kéo co Tug-of-War!'
              : 'Hết giờ! Đối thủ nhỉnh hơn trên thanh kéo co.',
            'finished'
          );
          return;
        }
      }

      // Spawn next regular word periodically (2.7s -> 1.8s ramp)
      const spawnCadence = Math.max(1.85, 2.75 - elapsedSec * 0.012);
      spawnAccumulator += dt;
      if (spawnAccumulator >= spawnCadence && fallingRef.current.length < 6) {
        spawnAccumulator = 0;
        spawnFallingWord(false);
      }

      // Advance falling orbs
      let missedThisFrame = 0;
      const survived: FallingBombWord[] = [];
      for (const orb of fallingRef.current) {
        const nextY = orb.y + orb.speed * dt;
        if (nextY >= 96) {
          missedThisFrame += 1;
        } else {
          survived.push({ ...orb, y: nextY });
        }
      }

      fallingRef.current = survived;
      setFallingWords(survived);

      if (missedThisFrame > 0) {
        if (!sfxMutedRef.current) {
          targetRangeAudio.playMiss();
        }
        const nextLives = Math.max(0, myLivesRef.current - missedThisFrame);
        myLivesRef.current = nextLives;
        setMyLives(nextLives);
        myComboRef.current = 0;
        setMyCombo(0);

        const penaltyDelta = -12 * missedThisFrame;
        const nextTug = clampTugPosition(tugPosRef.current + penaltyDelta);
        tugPosRef.current = nextTug;
        setTugPos(nextTug);

        if (roleRef.current !== 'bot') {
          transportRef.current?.send({
            type: 'SCORE_UPDATE',
            timestamp: Date.now(),
            score: myScoreRef.current,
            combo: 0,
            lives: nextLives,
            tugDelta: penaltyDelta,
          });
        }

        if (nextLives <= 0) {
          finalizeMatch(
            'loss',
            'Bạn đã hết 3 mạng bảo vệ làn từ — Đối thủ giành phần thắng!',
            'ko'
          );
          return;
        }
        if (nextTug <= -TUG_OF_WAR_WIN_THRESHOLD) {
          finalizeMatch(
            'loss',
            'Thanh kéo co Tug-of-War đã nghiêng hoàn toàn về đối thủ!',
            'ko'
          );
          return;
        }
      }
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [finalizeMatch, mode, spawnFallingWord, stage]);

  // Handle typing input in Word Bomb mode
  const handleTypedWordChange = (rawValue: string) => {
    setTypedWord(rawValue);
    const cleaned = rawValue.trim().toLowerCase();
    if (!cleaned) return;

    // Match the lowest (most urgent) falling word with exact text
    const candidates = fallingRef.current
      .filter((w) => w.word.toLowerCase() === cleaned)
      .sort((a, b) => b.y - a.y);

    if (candidates.length === 0) return;
    const hit = candidates[0]!;

    // Remove hit word
    fallingRef.current = fallingRef.current.filter((w) => w.uid !== hit.uid);
    setFallingWords(fallingRef.current);
    setTypedWord('');
    setDestroyedCount((n) => n + 1);

    const nextCombo = myComboRef.current + 1;
    myComboRef.current = nextCombo;
    setMyCombo(nextCombo);
    setMyMaxCombo((best) => Math.max(best, nextCombo));

    const pointsGain = (hit.isGolden ? 45 : hit.isAttackBomb ? 35 : 25) + Math.min(25, nextCombo * 3);
    const nextScore = myScoreRef.current + pointsGain;
    myScoreRef.current = nextScore;
    setMyScore(nextScore);

    const tugGain = hit.isGolden ? 16 : hit.isAttackBomb ? 13 : 10;
    const nextTug = clampTugPosition(tugPosRef.current + tugGain);
    tugPosRef.current = nextTug;
    setTugPos(nextTug);

    if (!sfxMutedRef.current) {
      targetRangeAudio.playHit(nextCombo, hit.isGolden);
    }

    if (roleRef.current !== 'bot') {
      transportRef.current?.send({
        type: 'SCORE_UPDATE',
        timestamp: Date.now(),
        score: nextScore,
        combo: nextCombo,
        lives: myLivesRef.current,
        tugDelta: tugGain,
      });
    }

    // Trigger ATTACK_BOMB on every Combo x3 or Golden word!
    if (nextCombo % 3 === 0 || hit.isGolden) {
      if (!sfxMutedRef.current) {
        targetRangeAudio.playDoubleCharge();
      }
      if (roleRef.current !== 'bot') {
        transportRef.current?.send({
          type: 'ATTACK_BOMB',
          timestamp: Date.now(),
          intensity: hit.isGolden ? 3 : nextCombo >= 6 ? 2 : 1,
          senderCombo: nextCombo,
          label: hit.isGolden ? 'GOLDEN' : `COMBO_X${nextCombo}`,
        });
      }
      pushFloatingReaction('me', '🔥');
    }

    if (nextTug >= TUG_OF_WAR_WIN_THRESHOLD) {
      finalizeMatch(
        'win',
        '🎉 Tuyệt đỉnh! Bạn đã kéo thanh Tug-of-War chạm mốc +100 chiến thắng!',
        'tug_win'
      );
    }
  };

  // =========================================================================
  // MODE 2: TARGET RANGE DUEL (10-QUESTION SPEED RACE)
  // =========================================================================
  const handleSelectTargetOption = useCallback(
    (optionIdx: number) => {
      if (
        stageRef.current !== 'playing' ||
        modeRef.current !== 'target_range' ||
        selectedChoice !== null ||
        myFinishedRef.current
      ) {
        return;
      }
      const q = questions[myQIdx];
      if (!q) return;

      setSelectedChoice(optionIdx);
      const isCorrect = optionIdx === q.correctIndex;
      if (!sfxMutedRef.current) {
        targetRangeAudio.playShot();
        if (isCorrect) targetRangeAudio.playHit(myComboRef.current + 1, myQIdx === 9);
        else targetRangeAudio.playMiss();
      }

      const nextCombo = isCorrect ? myComboRef.current + 1 : 0;
      myComboRef.current = nextCombo;
      setMyCombo(nextCombo);
      setMyMaxCombo((best) => Math.max(best, nextCombo));

      const pts = isCorrect ? 100 + Math.min(75, Math.floor(nextCombo / 2) * 25) : 0;
      const nextScore = myScoreRef.current + pts;
      myScoreRef.current = nextScore;
      setMyScore(nextScore);

      const tugDelta = isCorrect ? 12 : -8;
      const nextTug = clampTugPosition(tugPosRef.current + tugDelta);
      tugPosRef.current = nextTug;
      setTugPos(nextTug);

      const nextResults: Array<'correct' | 'wrong'> = [
        ...myResults,
        isCorrect ? 'correct' : 'wrong',
      ];
      setMyResults(nextResults);

      // Sync progress to opponent WITHOUT exposing correctIndex!
      if (roleRef.current !== 'bot') {
        transportRef.current?.send({
          type: 'SCORE_UPDATE',
          timestamp: Date.now(),
          score: nextScore,
          combo: nextCombo,
          lives: 3,
          tugDelta,
          questionIndex: myQIdx + 1,
          results: nextResults,
        });
      }

      window.setTimeout(() => {
        if (stageRef.current !== 'playing') return;
        setSelectedChoice(null);
        if (myQIdx + 1 >= questions.length) {
          setMyFinishedRace(true);
          myFinishedRef.current = true;
          if (roleRef.current !== 'bot') {
            transportRef.current?.send({
              type: 'MATCH_OVER',
              timestamp: Date.now(),
              finalScore: nextScore,
              livesLeft: 3,
              survivedSec: Math.round(
                (performance.now() - matchStartMsRef.current) / 1000
              ),
              reason: 'finished',
            });
          }
          if (oppFinishedRef.current) {
            const outcome =
              nextScore > oppScoreRef.current
                ? 'win'
                : nextScore < oppScoreRef.current
                  ? 'loss'
                  : 'draw';
            finalizeMatch(
              outcome,
              outcome === 'win'
                ? 'Bạn dẫn điểm xuất sắc trong chặng đua 10 câu!'
                : outcome === 'loss'
                  ? 'Đối thủ ghi nhiều điểm hơn ở chặng đua 10 câu!'
                  : 'Cả hai bằng điểm nhau kịch tính!'
            );
          }
        } else {
          setMyQIdx((i) => i + 1);
        }
      }, 620);
    },
    [finalizeMatch, myQIdx, myResults, questions, selectedChoice]
  );

  // Keyboard shortcuts A/B/C/D for Target Range Duel
  useEffect(() => {
    if (stage !== 'playing' || mode !== 'target_range') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toUpperCase();
      if (k === 'A' || k === '1') handleSelectTargetOption(0);
      else if (k === 'B' || k === '2') handleSelectTargetOption(1);
      else if (k === 'C' || k === '3') handleSelectTargetOption(2);
      else if (k === 'D' || k === '4') handleSelectTargetOption(3);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSelectTargetOption, mode, stage]);

  // =========================================================================
  // LOCAL BOT OPPONENT SIMULATOR (Fallback & Solo Practice Mode)
  // =========================================================================
  useEffect(() => {
    if (stage !== 'playing' || role !== 'bot') return;
    const profile = DUEL_BOT_PROFILES[botDifficulty];
    let botComboLocal = 0;
    let botQIdxLocal = 0;
    let botResultsLocal: Array<'correct' | 'wrong'> = [];
    let botTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleNextBotMove = () => {
      if (cancelled || stageRef.current !== 'playing') return;
      const jitter = 0.72 + Math.random() * 0.56;
      const delayMs = Math.max(1200, Math.round(profile.avgActionSec * 1000 * jitter));

      botTimer = setTimeout(() => {
        if (cancelled || stageRef.current !== 'playing') return;
        const success = Math.random() < profile.accuracy;

        if (modeRef.current === 'word_bomb') {
          if (success) {
            botComboLocal += 1;
            const gain = 25 + Math.min(20, botComboLocal * 3);
            const nextOpp = oppScoreRef.current + gain;
            oppScoreRef.current = nextOpp;
            setOppScore(nextOpp);
            setOppCombo(botComboLocal);

            const nextTug = clampTugPosition(tugPosRef.current - 9);
            tugPosRef.current = nextTug;
            setTugPos(nextTug);

            // Bot attacks every combo x3!
            if (botComboLocal % 3 === 0) {
              triggerShakeAndBombAlert(
                `💣 ${profile.botName} tung Combo x${botComboLocal} — Bom tốc độ!`
              );
              spawnFallingWord(true, botDifficulty === 'hard' ? 2 : 1);
            }
            if (nextTug <= -TUG_OF_WAR_WIN_THRESHOLD) {
              finalizeMatch(
                'loss',
                `${profile.botName} đã kéo thanh Tug-of-War về phía đối thủ!`
              );
              return;
            }
          } else {
            botComboLocal = 0;
            setOppCombo(0);
            const nextLives = Math.max(0, oppLivesRef.current - 1);
            oppLivesRef.current = nextLives;
            setOppLives(nextLives);
            if (nextLives <= 0) {
              finalizeMatch(
                'win',
                `🎉 ${profile.botName} đã hết mạng — Bạn chiến thắng thuyết phục!`
              );
              return;
            }
          }
          scheduleNextBotMove();
        } else {
          // Target Range 10-question race bot
          if (botQIdxLocal >= 10) return;
          botQIdxLocal += 1;
          botResultsLocal = [...botResultsLocal, success ? 'correct' : 'wrong'];
          setOppResults(botResultsLocal);

          if (success) {
            botComboLocal += 1;
            const pts = 100 + Math.min(75, Math.floor(botComboLocal / 2) * 25);
            oppScoreRef.current += pts;
            setOppScore(oppScoreRef.current);
            setOppCombo(botComboLocal);
            const nextTug = clampTugPosition(tugPosRef.current - 10);
            tugPosRef.current = nextTug;
            setTugPos(nextTug);
          } else {
            botComboLocal = 0;
            setOppCombo(0);
          }

          if (botQIdxLocal >= 10) {
            setOppFinishedRace(true);
            oppFinishedRef.current = true;
            if (myFinishedRef.current) {
              const outcome =
                myScoreRef.current > oppScoreRef.current
                  ? 'win'
                  : myScoreRef.current < oppScoreRef.current
                    ? 'loss'
                    : 'draw';
              finalizeMatch(
                outcome,
                outcome === 'win'
                  ? `🎉 Bạn vượt mặt ${profile.botName} ở chặng đua 10 câu!`
                  : outcome === 'loss'
                    ? `${profile.botName} nhỉnh điểm hơn — thử tái đấu ngay!`
                    : 'Hòa điểm ngang tài ngang sức!'
              );
            }
            return;
          }
          scheduleNextBotMove();
        }
      }, delayMs);
    };

    scheduleNextBotMove();
    return () => {
      cancelled = true;
      if (botTimer !== null) clearTimeout(botTimer);
    };
  }, [botDifficulty, finalizeMatch, role, spawnFallingWord, stage, triggerShakeAndBombAlert]);

  const handleCopyInvite = async () => {
    if (!roomCode) return;
    try {
      const shareUrl = `${window.location.origin}/duel?room=${roomCode}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const summaryMeme = useMemo(() => {
    const scoreHint = matchOutcome === 'win' ? 95 : matchOutcome === 'draw' ? 75 : 40;
    return getMemeForQuizScore(scoreHint);
  }, [matchOutcome]);

  const tugPercentRight = Math.round(((tugPos + TUG_OF_WAR_WIN_THRESHOLD) / 200) * 100);
  const currentTargetQ = questions[myQIdx] ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Arena Hero Header */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-extrabold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                <Swords className="h-3.5 w-3.5" />
                WebRTC 1v1 P2P Duel · 0 Dòng Rác Database
              </span>
              {connStatus === 'connected' && role !== 'bot' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Wifi className="h-3 w-3" />
                  P2P Trực tiếp {rttMs !== null ? `· ${rttMs} ms` : ''}
                  {broadcastClosed ? ' · Broadcast đã ngắt' : ''}
                </span>
              )}
              {localWins > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <Trophy className="h-3 w-3" />
                  {localWins} trận thắng
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              ⚔️ Đấu Trường Đối Kháng 1v1 Ngang Hàng
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              Ghép phòng 4 ký tự truyền dữ liệu trực tiếp trình duyệt–trình duyệt qua <strong>WebRTC DataChannel</strong> — chiến đấu <em>Word Bomb Tug-of-War</em> hoặc đua tốc độ <em>Target Range 10 câu</em>!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSfxMuted((m) => !m)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
            >
              {sfxMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
              )}
              {sfxMuted ? 'Đã tắt SFX' : 'Âm thanh SFX'}
            </button>

            <Link
              href="/games"
              className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
            >
              ← Sảnh Games
            </Link>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* STAGE 1: LOBBY (MODE + DECK + WEBRTC 4-CHAR / MANUAL / LOCAL BOT)     */}
      {/* ===================================================================== */}
      {stage === 'lobby' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Mode & Vocabulary Source Setup */}
          <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-5 dark:border-white/10 dark:bg-slate-900/55">
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                1. Chọn chế độ đối kháng
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('word_bomb')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    mode === 'word_bomb'
                      ? 'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-white'
                      : 'border-slate-200/80 bg-slate-50/75 text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-lg text-white">
                    💣
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">Word Bomb Tug-of-War</p>
                    <p className="mt-0.5 text-xs opacity-85">
                      Gõ phá từ rơi bảo vệ 3 mạng · Combo x3 / Từ vàng gửi Bom tốc độ sang màn hình đối thủ!
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('target_range')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    mode === 'target_range'
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-950 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-white'
                      : 'border-slate-200/80 bg-slate-50/75 text-slate-700 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white">
                    <Crosshair className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">Target Range Duel (10 câu)</p>
                    <p className="mt-0.5 text-xs opacity-85">
                      Đua tốc độ 10 câu trắc nghiệm đồng bộ Seed · Thấy tiến độ chấm màu trực tiếp (không lộ đáp án)!
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Vocabulary Deck / CEFR Picker */}
            <div className="space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                2. Nguồn từ vựng (đồng bộ cho cả 2 máy)
              </p>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-bold dark:border-white/10 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setSourceKind('level')}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    sourceKind === 'level'
                      ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Theo cấp CEFR
                </button>
                <button
                  type="button"
                  onClick={() => setSourceKind('deck')}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    sourceKind === 'deck'
                      ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Theo bộ thẻ ({decks.length})
                </button>
              </div>

              {sourceKind === 'level' ? (
                <div className="grid grid-cols-6 gap-1.5">
                  {CEFR_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                        selectedLevel === lvl
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              ) : (
                <select
                  value={selectedDeckId}
                  onChange={(e) => setSelectedDeckId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-100"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      [{d.cefrLevel}] {d.title} ({d.cardsCount} thẻ)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </section>

          {/* Right: 3 Connection Modes (4-Char Room / Manual Base64 / Bot) */}
          <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/55">
            {/* Signaling Mode Switcher */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'room', label: '⚡ Mã phòng 4 ký tự', icon: Users },
                  { id: 'manual', label: '📋 Mã Base64 thủ công', icon: Link2 },
                  { id: 'bot', label: '🤖 Đấu Bot cục bộ', icon: Bot },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = connectionTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setConnectionTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Live Connection Status Banner */}
            <div
              className={`rounded-2xl border p-3.5 text-xs ${
                connStatus === 'connected'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100'
                  : connStatus === 'timeout' || connStatus === 'error'
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-100'
                    : 'border-slate-200/80 bg-slate-50/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  {connStatus === 'connecting' || connStatus === 'signaling' ? (
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-indigo-500" />
                  ) : connStatus === 'connected' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : connStatus === 'timeout' ? (
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <Radio className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                  )}
                  <p className="font-semibold leading-relaxed">{connMessage}</p>
                </div>
              </div>

              {/* NAT 12s Timeout Instant Recovery Actions */}
              {connStatus === 'timeout' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      role === 'guest' ? void handleJoinRoom() : void handleHostRoom()
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white/80 px-3 py-1.5 text-xs font-extrabold text-amber-900 dark:border-amber-400/50 dark:bg-slate-900/80 dark:text-amber-200"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Thử lại
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStartMatchAsHostOrBot(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    🤖 Đấu ngay với Bot cục bộ
                  </button>
                </div>
              )}
            </div>

            {/* TAB A: 4-Char Room Code via Supabase Realtime Broadcast */}
            {connectionTab === 'room' && (
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Host Panel */}
                <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-white/10 dark:bg-slate-800/75">
                  <p className="text-xs font-extrabold text-indigo-800 dark:text-indigo-200">
                    🏠 Chủ phòng (Host)
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleHostRoom()}
                    className="w-full rounded-xl border-b-2 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
                  >
                    Tạo mã phòng 4 ký tự
                  </button>

                  {roomCode && role === 'host' && (
                    <div className="space-y-2 rounded-xl border border-indigo-300/80 bg-white/90 p-3 text-center dark:border-indigo-400/40 dark:bg-slate-900/85">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Mã phòng P2P của bạn
                      </p>
                      <p className="font-mono text-3xl font-black tracking-[0.3em] text-indigo-700 dark:text-emerald-300">
                        {roomCode}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite()}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {copiedCode ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedCode ? 'Đã sao chép link mời!' : 'Sao chép link mời'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Guest Panel */}
                <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-white/10 dark:bg-slate-800/75">
                  <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                    🚀 Người tham gia (Guest)
                  </p>
                  <input
                    type="text"
                    maxLength={4}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                    placeholder="VD: K7M4"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-xl font-black uppercase tracking-[0.3em] text-slate-900 dark:border-white/15 dark:bg-slate-900/85 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={joinCodeInput.length !== 4}
                    onClick={() => void handleJoinRoom()}
                    className="w-full rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                  >
                    Vào phòng P2P
                  </button>
                </div>
              </div>
            )}

            {/* TAB B: Manual Base64 SDP Copy/Paste Fallback */}
            {connectionTab === 'manual' && (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-xs dark:border-white/10 dark:bg-slate-800/75">
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  Dự phòng không cần server Signaling: Sao chép mã Offer/Answer gửi qua Zalo/Messenger.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void handleCreateManualOffer()}
                      className="w-full rounded-xl bg-indigo-600 px-3 py-2 font-extrabold text-white hover:bg-indigo-700"
                    >
                      1. Host: Tạo mã Offer
                    </button>
                    {manualOfferOut && (
                      <textarea
                        readOnly
                        rows={2}
                        value={manualOfferOut}
                        onFocus={(e) => e.currentTarget.select()}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-[10px] dark:border-white/10 dark:bg-slate-900/85 dark:text-emerald-200"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={manualAnswerIn}
                      onChange={(e) => setManualAnswerIn(e.target.value)}
                      placeholder="3. Host dán mã Answer của Guest vào đây..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-[10px] dark:border-white/10 dark:bg-slate-900/85 dark:text-slate-200"
                    />
                    <button
                      type="button"
                      disabled={!manualAnswerIn.trim()}
                      onClick={() => void handleApplyManualAnswer()}
                      className="w-full rounded-xl bg-emerald-600 px-3 py-1.5 font-extrabold text-white disabled:opacity-40"
                    >
                      Hoàn tất kết nối Host
                    </button>
                  </div>

                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={manualOfferIn}
                      onChange={(e) => setManualOfferIn(e.target.value)}
                      placeholder="2. Guest dán mã Offer của Host vào đây..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-[10px] dark:border-white/10 dark:bg-slate-900/85 dark:text-slate-200"
                    />
                    <button
                      type="button"
                      disabled={!manualOfferIn.trim()}
                      onClick={() => void handleAcceptManualOffer()}
                      className="w-full rounded-xl bg-purple-600 px-3 py-2 font-extrabold text-white disabled:opacity-40"
                    >
                      Tạo mã Answer phản hồi
                    </button>
                    {manualAnswerOut && (
                      <textarea
                        readOnly
                        rows={2}
                        value={manualAnswerOut}
                        onFocus={(e) => e.currentTarget.select()}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 font-mono text-[10px] dark:border-white/10 dark:bg-slate-900/85 dark:text-sky-200"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB C: Local Bot Practice Mode */}
            {connectionTab === 'bot' && (
              <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Chọn trình độ Bot mô phỏng nhịp gõ &amp; thả bom cục bộ:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'medium', 'hard'] as DuelBotDifficulty[]).map((diff) => {
                    const prof = DUEL_BOT_PROFILES[diff];
                    const active = botDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setBotDifficulty(diff)}
                        className={`rounded-xl border p-2.5 text-center text-xs font-extrabold transition ${
                          active
                            ? prof.badgeClass
                            : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300'
                        }`}
                      >
                        <span className="block">{prof.labelVi}</span>
                        <span className="mt-0.5 block text-[10px] opacity-75">
                          ~{prof.avgActionSec}s · {Math.round(prof.accuracy * 100)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={loadingMatchCards}
                  onClick={() => void handleStartMatchAsHostOrBot(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                >
                  {loadingMatchCards ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Swords className="h-4 w-4" />
                  )}
                  Bắt đầu đấu với {DUEL_BOT_PROFILES[botDifficulty].botName}
                </button>
              </div>
            )}

            {/* Ready to Launch P2P Match Button (when connected!) */}
            {connStatus === 'connected' && role !== 'bot' && (
              <div className="rounded-2xl border border-emerald-400/60 bg-emerald-500/15 p-4 text-center">
                <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                  🎉 Đã kết nối P2P với <strong>{opponentName}</strong>!
                </p>
                {role === 'host' ? (
                  <button
                    type="button"
                    disabled={loadingMatchCards}
                    onClick={() => void handleStartMatchAsHostOrBot(false)}
                    className="mt-3 inline-flex items-center gap-2 rounded-2xl border-b-4 border-rose-700 bg-gradient-to-r from-rose-500 to-orange-500 px-6 py-2.5 text-sm font-extrabold text-white shadow-md hover:brightness-105"
                  >
                    {loadingMatchCards ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Swords className="h-4 w-4" />
                    )}
                    ⚔️ Bắt đầu trận đấu 1v1!
                  </button>
                ) : (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                    Đang chờ chủ phòng bấm Bắt đầu trận đấu...
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 2: PLAYING (SHARED TUG-OF-WAR BAR + MODE 1 OR MODE 2 ARENA)     */}
      {/* ===================================================================== */}
      {stage === 'playing' && (
        <div
          className={`space-y-4 transition-transform duration-100 ${
            shaking ? 'translate-x-1.5 -translate-y-1 ring-4 ring-rose-500/50 rounded-3xl' : ''
          }`}
        >
          {/* Tug-of-War & Scoreboard HUD */}
          <section className="relative overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900/90 p-4 text-slate-100 shadow-xl backdrop-blur-md">
            {/* Floating Quick Emoji Reactions */}
            {reactions.length > 0 && (
              <div className="pointer-events-none absolute right-4 top-2 z-20 flex gap-1.5">
                {reactions.map((r) => (
                  <span
                    key={r.id}
                    className={`animate-bounce rounded-full border px-2.5 py-0.5 text-xs font-extrabold shadow-lg ${
                      r.from === 'me'
                        ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                        : 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                    }`}
                  >
                    {r.from === 'me' ? 'Bạn' : opponentName}: {r.emoji}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Player Stats */}
              <div className="flex items-center gap-3">
                <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2">
                  <p className="text-[10px] font-bold uppercase text-emerald-300">
                    Bạn ({userDisplayName})
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-black text-white">{myScore}</span>
                    {myCombo >= 2 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                        <Flame className="h-3 w-3" />x{myCombo}
                      </span>
                    )}
                    {mode === 'word_bomb' && (
                      <span className="flex items-center gap-0.5">
                        {[0, 1, 2].map((h) => (
                          <Heart
                            key={h}
                            className={`h-3.5 w-3.5 ${
                              h < myLives
                                ? 'fill-rose-500 text-rose-500'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Center Clock / Mode Info / Ping */}
              <div className="text-center">
                <p className="text-[11px] font-bold text-slate-400">
                  {matchDeckTitle} ·{' '}
                  {role === 'bot' ? '🤖 Bot cục bộ' : `Ping ${rttMs ?? '--'} ms`}
                </p>
                <p className="font-mono text-2xl font-black text-amber-300">
                  {mode === 'word_bomb'
                    ? `${timeLeftSec}s`
                    : `Câu ${Math.min(10, myQIdx + 1)}/10`}
                </p>
              </div>

              {/* Opponent Stats */}
              <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-right">
                <p className="text-[10px] font-bold uppercase text-rose-300">
                  {opponentName}
                </p>
                <div className="flex items-center justify-end gap-2">
                  {mode === 'word_bomb' && (
                    <span className="flex items-center gap-0.5">
                      {[0, 1, 2].map((h) => (
                        <Heart
                          key={h}
                          className={`h-3.5 w-3.5 ${
                            h < oppLives
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </span>
                  )}
                  {oppCombo >= 2 && (
                    <span className="rounded-full bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-200">
                      x{oppCombo}
                    </span>
                  )}
                  <span className="text-xl font-black text-white">{oppScore}</span>
                </div>
              </div>
            </div>

            {/* Live Tug-of-War Rope Meter */}
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-[10px] font-extrabold">
                <span className="text-rose-300">← {opponentName} (-100)</span>
                <span className="font-mono text-amber-200">
                  KÉO CO: {tugPos >= 0 ? `+${tugPos}` : tugPos}
                </span>
                <span className="text-emerald-300">Bạn (+100) →</span>
              </div>
              <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-rose-500/35">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-300 transition-all duration-300"
                  style={{ width: `${tugPercentRight}%` }}
                />
                <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/60" />
              </div>
            </div>

            {/* Quick Reaction Buttons (Strictly 4 whitelisted emojis, zero free-text chat) */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400">Phản ứng nhanh:</span>
                {ALLOWED_DUEL_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleSendReaction(emoji)}
                    className="rounded-lg border border-white/15 bg-slate-800/80 px-2.5 py-1 text-xs font-extrabold text-white transition hover:scale-105 hover:bg-slate-700"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  finalizeMatch('loss', 'Bạn đã dừng trận đấu sớm.', 'forfeit')
                }
                className="rounded-lg border border-white/15 bg-slate-800/80 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
              >
                Rời trận
              </button>
            </div>
          </section>

          {/* Incoming Attack Bomb Alert Banner */}
          {bombAlert && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-rose-400/70 bg-rose-500/20 px-4 py-2 text-xs font-extrabold text-rose-200 shadow-lg">
              <ShieldAlert className="h-4 w-4 shrink-0 animate-pulse text-amber-300" />
              <span>{bombAlert}</span>
            </div>
          )}

          {/* MODE 1 ARENA: WORD BOMB TUG-OF-WAR */}
          {mode === 'word_bomb' && (
            <section className="space-y-3 rounded-3xl border border-slate-700/70 bg-[#070c18] p-4 shadow-2xl">
              {/* Falling Words Lane */}
              <div className="relative h-[370px] w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-slate-950 via-[#0d1629] to-rose-950/35">
                {/* Danger Line */}
                <div className="pointer-events-none absolute inset-x-0 bottom-2 border-t-2 border-dashed border-rose-500/55" />

                {fallingWords.map((orb) => {
                  const isPrefixMatch =
                    typedWord.trim().length > 0 &&
                    orb.word.toLowerCase().startsWith(typedWord.trim().toLowerCase());
                  return (
                    <div
                      key={orb.uid}
                      style={{
                        left: `${orb.laneX}%`,
                        top: `${orb.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute min-w-[116px] rounded-2xl border px-3 py-1.5 text-center shadow-lg transition-shadow ${
                        orb.isAttackBomb
                          ? 'border-rose-400 bg-rose-600/35 text-rose-50 shadow-rose-500/30'
                          : orb.isGolden
                            ? 'border-amber-300 bg-amber-500/30 text-amber-50 shadow-amber-400/30'
                            : isPrefixMatch
                              ? 'border-emerald-400 bg-emerald-500/30 text-white ring-2 ring-emerald-400/50'
                              : 'border-sky-400/45 bg-slate-900/85 text-slate-100'
                      }`}
                    >
                      {orb.isAttackBomb && (
                        <span className="block text-[9px] font-black uppercase text-amber-300">
                          💣 BOM TỐC ĐỘ
                        </span>
                      )}
                      {orb.isGolden && (
                        <span className="block text-[9px] font-black uppercase text-amber-200">
                          ✨ TỪ VÀNG · TẤN CÔNG
                        </span>
                      )}
                      <p className="font-mono text-sm font-black tracking-wide">
                        {orb.word}
                      </p>
                      <p className="max-w-[155px] truncate text-[10px] text-slate-300">
                        {orb.meaningVi}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Typing Cannon Input */}
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={typedWord}
                  onChange={(e) => handleTypedWordChange(e.target.value)}
                  placeholder="Gõ chính xác từ tiếng Anh đang rơi để bắn phá & kéo co..."
                  className="flex-1 rounded-2xl border border-emerald-400/45 bg-slate-900/90 px-4 py-3 font-mono text-base font-bold text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <div className="rounded-2xl border border-white/10 bg-slate-900/85 px-4 py-3 text-xs font-bold text-slate-300">
                  Đã phá: <span className="font-black text-emerald-300">{destroyedCount}</span> · Combo x3 = 💣
                </div>
              </div>
            </section>
          )}

          {/* MODE 2 ARENA: TARGET RANGE DUEL (10-QUESTION SPEED RACE) */}
          {mode === 'target_range' && (
            <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              {/* Parallel 10-Dot Race Track (No Answer Leakage!) */}
              <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-3.5 sm:grid-cols-2 dark:border-white/10 dark:bg-slate-800/75">
                <div>
                  <p className="mb-1.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    Tiến độ của bạn ({myResults.length}/10)
                  </p>
                  <div className="flex gap-1.5">
                    {Array.from({ length: 10 }, (_, idx) => {
                      const r = myResults[idx];
                      return (
                        <span
                          key={idx}
                          className={`h-3 flex-1 rounded-full ${
                            r === 'correct'
                              ? 'bg-emerald-500'
                              : r === 'wrong'
                                ? 'bg-rose-500'
                                : idx === myQIdx && !myFinishedRace
                                  ? 'animate-pulse bg-indigo-500'
                                  : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] font-extrabold text-rose-700 dark:text-rose-300">
                    Tiến độ {opponentName} ({oppResults.length}/10)
                  </p>
                  <div className="flex gap-1.5">
                    {Array.from({ length: 10 }, (_, idx) => {
                      const r = oppResults[idx];
                      return (
                        <span
                          key={idx}
                          className={`h-3 flex-1 rounded-full ${
                            r === 'correct'
                              ? 'bg-emerald-500'
                              : r === 'wrong'
                                ? 'bg-rose-500'
                                : idx === oppResults.length && !oppFinishedRace
                                  ? 'animate-pulse bg-amber-400'
                                  : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {myFinishedRace ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-emerald-500" />
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">
                    Bạn đã về đích với {myScore} điểm!
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Đang chờ {opponentName} hoàn thành các câu còn lại ({oppResults.length}/10)...
                  </p>
                </div>
              ) : (
                currentTargetQ && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/55 p-6 text-center dark:border-white/10 dark:bg-slate-800/80">
                      <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                        Câu {myQIdx + 1} / 10 · Phím tắt A B C D
                      </span>
                      <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                        {currentTargetQ.promptWord}
                      </h2>
                      <div className="mt-1 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                        {currentTargetQ.ipa && (
                          <span className="font-mono text-emerald-600 dark:text-emerald-300">
                            {currentTargetQ.ipa}
                          </span>
                        )}
                        {currentTargetQ.partOfSpeech && (
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] uppercase dark:bg-slate-900/70">
                            {currentTargetQ.partOfSpeech}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {currentTargetQ.options.map((opt, idx) => {
                        const letter = ['A', 'B', 'C', 'D'][idx]!;
                        const picked = selectedChoice === idx;
                        const isCorrect = idx === currentTargetQ.correctIndex;
                        let style =
                          'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-indigo-400/50';
                        if (selectedChoice !== null) {
                          if (isCorrect) {
                            style =
                              'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                          } else if (picked) {
                            style =
                              'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                          } else {
                            style =
                              'border-slate-200/60 bg-slate-50/60 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={selectedChoice !== null}
                            onClick={() => handleSelectTargetOption(idx)}
                            className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-bold transition ${style}`}
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 font-mono text-xs font-black text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                              {letter}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {selectedChoice !== null && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                            )}
                            {selectedChoice !== null && picked && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </section>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 3: SUMMARY (TROPHY + CAT MEME + 1-TAP REMATCH)                  */}
      {/* ===================================================================== */}
      {stage === 'summary' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-3xl border border-indigo-200/80 bg-white/95 p-6 shadow-md backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/60">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl shadow-md ${
                  matchOutcome === 'win'
                    ? 'bg-gradient-to-br from-amber-400 to-emerald-500 text-white'
                    : matchOutcome === 'draw'
                      ? 'bg-gradient-to-br from-sky-400 to-indigo-500 text-white'
                      : 'bg-gradient-to-br from-rose-500 to-purple-600 text-white'
                }`}
              >
                {matchOutcome === 'win' ? '🏆' : matchOutcome === 'draw' ? '🤝' : '🔥'}
              </span>
              <div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  {matchOutcome === 'win'
                    ? 'Chiến Thắng Rực Rỡ!'
                    : matchOutcome === 'draw'
                      ? 'Hòa Kịch Tính!'
                      : 'Trận Đấu Đầy Cố Gắng!'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {outcomeReasonVi}
                </p>
              </div>
            </div>

            {/* Score Comparison Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center dark:border-emerald-400/40 dark:bg-emerald-500/15">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Bạn ({userDisplayName})
                </p>
                <p className="mt-1 text-3xl font-black text-slate-900 dark:text-white">
                  {myScore}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                  Combo tối đa: x{myMaxCombo}
                </p>
              </div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-center dark:border-rose-400/40 dark:bg-rose-500/15">
                <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  {opponentName}
                </p>
                <p className="mt-1 text-3xl font-black text-slate-900 dark:text-white">
                  {oppScore}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                  {role === 'bot' ? 'Bot cục bộ' : `Ping ${rttMs ?? '--'} ms`}
                </p>
              </div>
            </div>

            {rematchRequestedByOpp && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
                <Sparkles className="h-4 w-4 shrink-0" />
                {opponentName} đang muốn tái đấu ngay!
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRematch}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600"
              >
                <Zap className="h-4 w-4" />
                {role === 'guest' ? 'Gửi lời mời tái đấu' : 'Tái đấu 1 chạm'}
              </button>

              <button
                type="button"
                onClick={() => {
                  stageRef.current = 'lobby';
                  setStage('lobby');
                }}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-extrabold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
              >
                Đổi chế độ / Phòng
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              Đã cộng hoạt động học hôm nay vào chuỗi Streak cá nhân (không lưu rác lịch sử trận đấu lên DB).
            </p>
          </section>

          <div className="lg:col-span-5">
            <MemeCard
              meme={summaryMeme}
              heading={
                matchOutcome === 'win'
                  ? 'Meme Mèo Ăn Mừng Chiến Thắng'
                  : 'Meme Mèo Cổ Vũ Tái Đấu'
              }
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}

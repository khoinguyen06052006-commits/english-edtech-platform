'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Flame,
  Gavel,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  GRAMMAR_AUCTION_ITEMS,
  GrammarAuctionItem,
} from '@/shared/constants/grammar-auction-items';

type AuctionSessionMode = '10' | '15' | 'endless';

interface GrammarAuctionClientProps {
  userId: string;
  userDisplayName: string;
}

const STARTING_BANKROLL = 10000;
const BET_PRESETS = [500, 1000, 2000, 3000] as const;

function shuffleLots<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/** Synthesizes crisp wooden auction gavel double-knock + win/lose cue via Web Audio API */
function playGavelSound(ctx: AudioContext, won: boolean) {
  const now = ctx.currentTime;
  const sampleRate = ctx.sampleRate;

  // Two crisp wooden knocks ("Bang! Bang! Sold!")
  [0, 0.14].forEach((offset) => {
    // Low-mid wooden resonance thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now + offset);
    osc.frequency.exponentialRampToValueAtTime(68, now + offset + 0.07);
    og.gain.setValueAtTime(0.32, now + offset);
    og.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.1);

    // Woody slap transient noise burst
    const len = Math.floor(sampleRate * 0.035);
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 2.4;
    const ng = ctx.createGain();
    ng.gain.value = 0.28;
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now + offset);
  });

  // Result feedback chime after gavel lands
  if (won) {
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const t = now + 0.26 + idx * 0.055;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.28);
    });
  } else {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    const t = now + 0.26;
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(115, t + 0.28);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.32);
  }
}

function NpcAvatarSvg({ variant }: { variant: 'skeptic' | 'bold' }) {
  return variant === 'skeptic' ? (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
      <circle cx="32" cy="34" r="16" fill="#fde68a" />
      {/* Raised suspicious eyebrow + Monocle */}
      <path d="M22 27 Q25 23 28 27" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="25" cy="33" r="2.2" fill="#0f172a" />
      <circle cx="39" cy="33" r="6" fill="#bae6fd" fillOpacity="0.35" stroke="#f59e0b" strokeWidth="2" />
      <circle cx="39" cy="33" r="2" fill="#0f172a" />
      <line x1="45" y1="36" x2="48" y2="47" stroke="#f59e0b" strokeWidth="1.4" />
      <path d="M27 42 Q32 40 37 42" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
      {/* Bowler Hat */}
      <path d="M16 22 Q32 8 48 22 Z" fill="#0f172a" />
      <rect x="13" y="20" width="38" height="4" rx="2" fill="#334155" />
    </svg>
  ) : (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#3b0764" stroke="#f472b6" strokeWidth="2" />
      <circle cx="32" cy="35" r="16" fill="#fed7aa" />
      {/* Sparkly Crown / Tiara */}
      <polygon points="20,21 24,11 32,17 40,11 44,21" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.2" />
      <circle cx="26" cy="33" r="2.4" fill="#0f172a" />
      <circle cx="38" cy="33" r="2.4" fill="#0f172a" />
      <path d="M26 41 Q32 46 38 41" fill="none" stroke="#be123c" strokeWidth="2.4" strokeLinecap="round" />
      {/* Golden Bid Paddle */}
      <rect x="46" y="34" width="12" height="14" rx="4" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.2" />
      <text x="52" y="44" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="900">
        $
      </text>
    </svg>
  );
}

export function GrammarAuctionClient({
  userId,
  userDisplayName,
}: GrammarAuctionClientProps) {
  const bestWealthKey = `linguacore_grammar_auction_best_${userId}`;
  const trapsKey = `linguacore_grammar_auction_traps_${userId}`;

  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [sessionMode, setSessionMode] = useState<AuctionSessionMode>('10');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(false);

  const [lots, setLots] = useState<GrammarAuctionItem[]>([]);
  const [lotIdx, setLotIdx] = useState(0);
  const [bankroll, setBankroll] = useState(STARTING_BANKROLL);
  const [highScore, setHighScore] = useState(STARTING_BANKROLL);
  const [verdict, setVerdict] = useState<'real' | 'fake' | null>(null);
  const [betAmount, setBetAmount] = useState<number>(1000);
  const [gavelStruck, setGavelStruck] = useState(false);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [gavelAnim, setGavelAnim] = useState(false);

  const [winsCount, setWinsCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [caughtTraps, setCaughtTraps] = useState<GrammarAuctionItem[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const rawBest = window.localStorage.getItem(bestWealthKey);
      if (rawBest) {
        const parsed = Number.parseInt(rawBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
      const rawTraps = window.localStorage.getItem(trapsKey);
      if (rawTraps) {
        const ids = JSON.parse(rawTraps) as unknown;
        if (Array.isArray(ids)) {
          const found = GRAMMAR_AUCTION_ITEMS.filter((item) =>
            ids.includes(item.id)
          );
          setCaughtTraps(found);
        }
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [bestWealthKey, trapsKey, stop]);

  const getAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => undefined);
    }
    return audioCtxRef.current;
  }, []);

  const startSession = (mode: AuctionSessionMode) => {
    const shuffled = shuffleLots(GRAMMAR_AUCTION_ITEMS);
    const chosen =
      mode === '10'
        ? shuffled.slice(0, 10)
        : mode === '15'
          ? shuffled.slice(0, 15)
          : shuffled;

    setSessionMode(mode);
    setLots(chosen);
    setLotIdx(0);
    setBankroll(STARTING_BANKROLL);
    setVerdict(null);
    setBetAmount(1000);
    setGavelStruck(false);
    setLastWon(null);
    setWinsCount(0);
    setAnsweredCount(0);
    setStreak(0);
    setStarted(true);
    setFinished(false);
    setSyncMessage(null);
  };

  const currentLot = lots[lotIdx] ?? GRAMMAR_AUCTION_ITEMS[0]!;
  const effectiveBet = Math.min(bankroll, Math.max(500, betAmount));

  const finishAndSync = async (
    finalBankroll: number,
    finalWins: number,
    finalAnswered: number
  ) => {
    setFinished(true);
    setHighScore((prev) => {
      const best = Math.max(prev, finalBankroll);
      try {
        window.localStorage.setItem(bestWealthKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });

    const acc =
      finalAnswered > 0 ? Math.round((finalWins / finalAnswered) * 100) : 0;
    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, finalWins),
        totalCount: Math.max(1, finalAnswered),
        accuracyPercent: acc,
        totalScore: finalBankroll,
      });
      if (res.ok) {
        setSyncMessage(
          `Đã lưu phiên Sàn Đấu Giá ($${finalBankroll.toLocaleString('en-US')}) vào nhật ký học!`
        );
      }
    } catch {
      // Non-blocking sync
    }
  };

  const handleStrikeGavel = () => {
    if (gavelStruck || verdict === null || bankroll <= 0) return;

    const userSaysCorrect = verdict === 'real';
    const won = userSaysCorrect === currentLot.isCorrect;
    const wager = Math.min(bankroll, effectiveBet);
    const nextBankroll = won ? bankroll + wager : Math.max(0, bankroll - wager);

    setGavelStruck(true);
    setLastWon(won);
    setGavelAnim(true);
    window.setTimeout(() => setGavelAnim(false), 450);

    setBankroll(nextBankroll);
    setAnsweredCount((c) => c + 1);
    if (won) {
      setWinsCount((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      setCaughtTraps((prev) => {
        if (prev.some((x) => x.id === currentLot.id)) return prev;
        const next = [currentLot, ...prev].slice(0, 25);
        try {
          window.localStorage.setItem(
            trapsKey,
            JSON.stringify(next.map((x) => x.id))
          );
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    }

    if (!muted) {
      const ctx = getAudioCtx();
      if (ctx) playGavelSound(ctx, won);
    }

    setHighScore((prev) => {
      const best = Math.max(prev, nextBankroll);
      try {
        window.localStorage.setItem(bestWealthKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });
  };

  const handleNextLot = () => {
    if (bankroll <= 0 || lotIdx + 1 >= lots.length) {
      void finishAndSync(bankroll, winsCount, answeredCount);
      return;
    }
    setLotIdx((i) => i + 1);
    setVerdict(null);
    setGavelStruck(false);
    setLastWon(null);
    setBetAmount((prev) => Math.min(bankroll, Math.max(500, prev)));
  };

  const accuracyPct =
    answeredCount > 0 ? Math.round((winsCount / answeredCount) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Sảnh Mini-Game
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white/85 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
            title={muted ? 'Bật tiếng búa gỗ' : 'Tắt tiếng búa gỗ'}
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-rose-500" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-500" />
            )}
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Tài sản kỷ lục: ${highScore.toLocaleString('en-US')}
          </span>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-slate-950 via-amber-950/75 to-indigo-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-200 uppercase">
              <Gavel className="h-3.5 w-3.5" />
              GRAMMAR AUCTION HOUSE · {GRAMMAR_AUCTION_ITEMS.length} CÂU LÊN SÀN
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              🔨 Sàn Đấu Giá Ngữ Pháp
            </h1>
            <p className="max-w-2xl text-sm text-amber-100/90">
              Chào {userDisplayName} — Cầm vốn khởi điểm <strong>$10,000</strong> phân biệt <strong>Hàng Thật</strong> (câu nhìn tưởng sai nhưng chuẩn C1/C2!) và <strong>Hàng Giả</strong> (33 bẫy kinh điển), đừng để Mr. Skeptic hay Lady Bold đánh lừa!
            </p>
          </div>

          {started && (
            <div className="flex shrink-0 flex-col items-start rounded-2xl border border-amber-400/40 bg-slate-950/65 px-5 py-3 sm:items-end">
              <span className="text-[11px] font-bold text-amber-200">
                Vốn hiện có
              </span>
              <span className="inline-flex items-center gap-1.5 text-2xl font-black text-emerald-300">
                <Coins className="h-6 w-6 text-amber-300" />$
                {bankroll.toLocaleString('en-US')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* LOBBY */}
      {!started && (
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Chọn Phiên Đấu Giá Bắt Đầu Với $10,000
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Đoán đúng bạn ăn gấp đôi số tiền cược; đoán sai mất trắng tiền đặt cọc và hiện ngay màn hình “bóc phốt” quy tắc ngữ pháp!
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {(
              [
                {
                  mode: '10' as const,
                  title: 'Phiên Nhanh (10 câu)',
                  desc: 'Khởi động gọn trong 3 phút',
                  badge: 'Phổ biến',
                },
                {
                  mode: '15' as const,
                  title: 'Phiên Tiêu Chuẩn (15 câu)',
                  desc: 'Đủ sâu để săn tài sản kỷ lục',
                  badge: 'Khuyên chơi',
                },
                {
                  mode: 'endless' as const,
                  title: 'Endless (Vô tận)',
                  desc: 'Chơi tới khi chốt lời hoặc phá sản!',
                  badge: 'Thử thách',
                },
              ]
            ).map((opt) => (
              <button
                key={opt.mode}
                type="button"
                onClick={() => startSession(opt.mode)}
                className="group flex flex-col justify-between rounded-3xl border-2 border-amber-200/80 bg-white/85 p-5 text-left transition hover:-translate-y-1 hover:border-amber-500 hover:shadow-xl dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/60"
              >
                <div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                    {opt.badge}
                  </span>
                  <h3 className="mt-2.5 text-base font-black text-slate-900 dark:text-white">
                    {opt.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {opt.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-300">
                  <Play className="h-3.5 w-3.5" />
                  Vào sàn ngay
                </span>
              </button>
            ))}
          </div>

          {/* Previously Caught Traps Quick Review */}
          {caughtTraps.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-rose-200/80 bg-rose-50/55 p-4 dark:border-rose-400/35 dark:bg-slate-900/80">
              <p className="flex items-center gap-1.5 text-xs font-black text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4" />
                Sổ Bẫy Đã Từng Mất Tiền ({caughtTraps.length} câu — ôn lại kẻo sập bẫy lần 2!):
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {caughtTraps.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200/80 bg-white/85 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">
                      {t.isCorrect ? '✅' : '🚫'} “{t.sentence}”
                    </p>
                    {t.fixedSentence && (
                      <p className="mt-0.5 font-extrabold text-emerald-700 dark:text-emerald-300">
                        → Sửa: {t.fixedSentence}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t.ruleTitleVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ACTIVE AUCTION FLOOR */}
      {started && !finished && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {/* Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-amber-300">
                Lô hàng #{lotIdx + 1} {sessionMode !== 'endless' ? `/ ${lots.length}` : '· Endless'}
              </span>
              <span className="rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-black text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                {currentLot.cefrLevel}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                <Flame className="h-4 w-4" />
                Chuỗi thắng {streak}
              </span>
              {sessionMode === 'endless' && answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => void finishAndSync(bankroll, winsCount, answeredCount)}
                  className="rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                >
                  💰 Chốt lời rời sàn
                </button>
              )}
            </div>
          </div>

          {/* Center Podium Card */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/60 p-6 text-center text-white shadow-2xl">
            <span className="font-mono text-[11px] font-black tracking-[0.22em] text-amber-300 uppercase">
              ✦ LOT ON THE AUCTION BLOCK ✦
            </span>
            <h2 className="mt-4 font-serif text-xl font-black leading-snug text-white sm:text-3xl">
              “{currentLot.sentence}”
            </h2>
            {speechSupported && (
              <button
                type="button"
                onClick={() => speak(currentLot.sentence)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-white/20"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Nghe đọc câu lên sàn
              </button>
            )}
          </div>

          {/* 2 Humorous SVG NPC Commentators */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/55 p-3.5 dark:border-sky-400/30 dark:bg-slate-900/80">
              <NpcAvatarSvg variant="skeptic" />
              <div className="min-w-0">
                <p className="text-xs font-black text-sky-800 dark:text-sky-300">
                  🧐 Mr. Skeptic (Chuyên gia soi lỗi)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  “{currentLot.npcSkepticLine}”
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-fuchsia-200/80 bg-fuchsia-50/55 p-3.5 dark:border-fuchsia-400/30 dark:bg-slate-900/80">
              <NpcAvatarSvg variant="bold" />
              <div className="min-w-0">
                <p className="text-xs font-black text-fuchsia-800 dark:text-fuchsia-300">
                  👑 Lady Bold (Nữ hoàng tất tay)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  “{currentLot.npcBoldLine}”
                </p>
              </div>
            </div>
          </div>

          {/* Bidding & Gavel Controls */}
          {!gavelStruck ? (
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVerdict('real')}
                  className={`rounded-2xl border-2 p-4 text-center text-sm font-black transition ${
                    verdict === 'real'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-md dark:border-emerald-400/80 dark:bg-emerald-500/25 dark:text-emerald-100'
                      : 'border-slate-200 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  ✅ Hàng Thật (Chuẩn 100%)
                </button>
                <button
                  type="button"
                  onClick={() => setVerdict('fake')}
                  className={`rounded-2xl border-2 p-4 text-center text-sm font-black transition ${
                    verdict === 'fake'
                      ? 'border-rose-500 bg-rose-50 text-rose-900 shadow-md dark:border-rose-400/80 dark:bg-rose-500/25 dark:text-rose-100'
                      : 'border-slate-200 bg-white/85 text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  🚫 Hàng Giả (Có bẫy sai!)
                </button>
              </div>

              {/* Bet Chips */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                    Đặt cược:
                  </span>
                  {BET_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={bankroll < amt}
                      onClick={() => setBetAmount(amt)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-black transition disabled:opacity-40 ${
                        effectiveBet === amt
                          ? 'border-amber-500 bg-amber-100 text-amber-950 dark:border-amber-400/70 dark:bg-amber-500/25 dark:text-amber-100'
                          : 'border-slate-200 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                      }`}
                    >
                      ${amt.toLocaleString('en-US')}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBetAmount(bankroll)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                      effectiveBet === bankroll
                        ? 'border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400/70 dark:bg-rose-500/25 dark:text-rose-100'
                        : 'border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
                    }`}
                  >
                    🔥 All-in! (${bankroll.toLocaleString('en-US')})
                  </button>
                </div>

                <button
                  type="button"
                  disabled={verdict === null}
                  onClick={handleStrikeGavel}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-45"
                >
                  <Gavel
                    className={`h-4 w-4 transition-transform ${
                      gavelAnim ? '-rotate-45 scale-125' : ''
                    }`}
                  />
                  Đập Búa Chốt Giá (${effectiveBet.toLocaleString('en-US')})
                </button>
              </div>
            </div>
          ) : (
            /* Post-Gavel Verdict & Grammar Reveal */
            <div
              className={`space-y-4 rounded-3xl border-2 p-5 ${
                lastWon
                  ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-400/60 dark:bg-emerald-500/15'
                  : 'border-rose-400 bg-rose-50/80 dark:border-rose-400/60 dark:bg-rose-500/15'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-2 text-base font-black ${
                    lastWon
                      ? 'text-emerald-800 dark:text-emerald-200'
                      : 'text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {lastWon ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      CHỐT LỜI +${effectiveBet.toLocaleString('en-US')}! (
                      {currentLot.isCorrect ? 'Hàng Thật chuẩn xịn' : 'Bắt gọn Hàng Giả'})
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5" />
                      BÓC PHỐT! Mất -${effectiveBet.toLocaleString('en-US')} — Thực tế là{' '}
                      {currentLot.isCorrect ? 'HÀNG THẬT!' : 'HÀNG GIẢ!'}
                    </>
                  )}
                </span>
                <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-black text-amber-300">
                  Số dư: ${bankroll.toLocaleString('en-US')}
                </span>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/10 dark:bg-slate-900/80">
                <p className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  ⚖️ Quy tắc: {currentLot.ruleTitleVi}
                </p>
                {currentLot.fixedSentence && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                      ✅ Câu sửa chuẩn: “{currentLot.fixedSentence}”
                    </p>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(currentLot.fixedSentence!)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe câu chuẩn
                      </button>
                    )}
                  </div>
                )}
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {currentLot.explanationVi}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextLot}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-indigo-700"
                >
                  {bankroll <= 0
                    ? 'Hết vốn! Xem tổng kết'
                    : lotIdx + 1 >= lots.length
                      ? 'Xem tổng kết tài sản'
                      : 'Lô hàng tiếp theo'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SESSION SUMMARY */}
      {finished && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-8">
          <div className="space-y-2 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              Đóng Cửa Phiên Đấu Giá!
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              Tài sản cuối phiên: ${bankroll.toLocaleString('en-US')} · Thắng {winsCount}/{answeredCount} ({accuracyPct}%)
            </h2>
            {syncMessage && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                ✓ {syncMessage}
              </p>
            )}
          </div>

          <div className="mx-auto max-w-xl">
            <MemeCard
              meme={getMemeForQuizScore(accuracyPct)}
              heading="Phản ứng của Nhà Đấu Giá Mèo"
              compact
            />
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startSession(sessionMode)}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-amber-600"
            >
              <RotateCcw className="h-4 w-4" />
              Đấu giá phiên mới ($10,000)
            </button>
            <button
              type="button"
              onClick={() => {
                setStarted(false);
                setFinished(false);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white/85 px-5 py-3 text-sm font-extrabold text-slate-800 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-100"
            >
              Về Sảnh &amp; Xem Sổ Bẫy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

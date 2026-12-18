'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookmarkPlus,
  Check,
  Copy,
  Dices,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { saveRoleplayPhraseToFlashcardAction } from '@/presentation/actions/roleplay.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CatFortuneMood,
  FORTUNE_PROVERBS,
  FortuneAccentColor,
  FortuneProverbItem,
  getDailyFortuneByDate,
} from '@/shared/constants/fortune-proverbs';

type FortuneRevealStyle = 'cookie' | 'tarot';

interface DailyFortuneWidgetProps {
  userId?: string | null;
  isAuthenticated?: boolean;
}

const ACCENT_STYLE_MAP: Record<
  FortuneAccentColor,
  { badge: string; border: string; glow: string }
> = {
  emerald: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    border: 'border-emerald-300/80 dark:border-emerald-400/40',
    glow: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
  amber: {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    border: 'border-amber-300/80 dark:border-amber-400/40',
    glow: 'from-amber-500/20 via-orange-500/10 to-transparent',
  },
  violet: {
    badge:
      'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
    border: 'border-violet-300/80 dark:border-violet-400/40',
    glow: 'from-violet-500/20 via-fuchsia-500/10 to-transparent',
  },
  sky: {
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
    border: 'border-sky-300/80 dark:border-sky-400/40',
    glow: 'from-sky-500/20 via-indigo-500/10 to-transparent',
  },
  rose: {
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    border: 'border-rose-300/80 dark:border-rose-400/40',
    glow: 'from-rose-500/20 via-pink-500/10 to-transparent',
  },
  teal: {
    badge: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
    border: 'border-teal-300/80 dark:border-teal-400/40',
    glow: 'from-teal-500/20 via-cyan-500/10 to-transparent',
  },
};

const MOOD_LABEL_MAP: Record<CatFortuneMood, string> = {
  lucky: '🍀 Mèo Thần Tài',
  sleepy: '🌙 Mèo Ngủ Ngon',
  scholar: '🎓 Mèo Học Giả',
  chaotic: '⚡ Mèo Tinh Nghịch',
};

function getLocalDateIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function playCrunchyCookieSound(ctx: AudioContext) {
  const now = ctx.currentTime;
  const sampleRate = ctx.sampleRate;

  // 3 short bandpass-filtered white noise bursts mimicking crisp cookie snap
  const bursts = [
    { offset: 0, dur: 0.045, freq: 2400, q: 2.2, gain: 0.32 },
    { offset: 0.032, dur: 0.06, freq: 1750, q: 1.8, gain: 0.36 },
    { offset: 0.078, dur: 0.04, freq: 3100, q: 2.5, gain: 0.22 },
  ];

  bursts.forEach((b) => {
    const bufferSize = Math.max(1, Math.floor(sampleRate * b.dur));
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const env = Math.pow(1 - i / bufferSize, 1.9);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(b.freq, now + b.offset);
    filter.Q.setValueAtTime(b.q, now + b.offset);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(b.gain, now + b.offset);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + b.offset + b.dur);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    src.start(now + b.offset);
    src.stop(now + b.offset + b.dur + 0.01);
  });

  // Soft warm reveal chime right after the crack
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(587.33, now + 0.11);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);
  oscGain.gain.setValueAtTime(0.001, now + 0.11);
  oscGain.gain.linearRampToValueAtTime(0.09, now + 0.14);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now + 0.11);
  osc.stop(now + 0.44);
}

function playTarotFlipSound(ctx: AudioContext) {
  const now = ctx.currentTime;
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const t = now + idx * 0.055;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

function TarotCatSvg({ mood }: { mood: CatFortuneMood }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-24 w-24 drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)]"
      aria-hidden="true"
    >
      {/* Aurora Halo */}
      <circle cx="60" cy="60" r="52" fill="url(#tarotCatGlow)" opacity="0.9" />
      <defs>
        <radialGradient id="tarotCatGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
          <stop offset="60%" stopColor="#818cf8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Stars */}
      <circle cx="22" cy="26" r="2" fill="#fde68a" />
      <circle cx="98" cy="24" r="2.2" fill="#a5f3fc" />
      <circle cx="102" cy="86" r="1.8" fill="#f9a8d4" />

      {/* Ears */}
      <path d="M32 54 L36 26 L54 42 Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
      <path d="M88 54 L84 26 L66 42 Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
      <path d="M36 48 L39 32 L49 42 Z" fill="#fda4af" />
      <path d="M84 48 L81 32 L71 42 Z" fill="#fda4af" />

      {/* Head */}
      <ellipse cx="60" cy="66" rx="31" ry="27" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" />
      {/* Forehead stripes */}
      <path d="M55 42 L55 49 M60 40 L60 50 M65 42 L65 49" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" />

      {/* Mood-specific eyes & accessories */}
      {mood === 'lucky' && (
        <>
          <path d="M44 62 Q48 56 52 62" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M68 62 Q72 56 76 62" fill="none" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
          {/* Four-leaf clover */}
          <circle cx="94" cy="48" r="5" fill="#10b981" />
          <circle cx="102" cy="48" r="5" fill="#10b981" />
          <circle cx="98" cy="43" r="5" fill="#34d399" />
          <circle cx="98" cy="52" r="5" fill="#34d399" />
          <path d="M98 54 L96 64" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {mood === 'sleepy' && (
        <>
          <path d="M43 64 Q48 68 53 64" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M67 64 Q72 68 77 64" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          {/* Crescent moon */}
          <path d="M90 32 A9 9 0 1 0 100 44 A7 7 0 1 1 90 32 Z" fill="#fde68a" />
          <text x="86" y="64" fill="#c7d2fe" fontSize="11" fontWeight="bold">
            zZ
          </text>
        </>
      )}

      {mood === 'scholar' && (
        <>
          <circle cx="48" cy="63" r="4" fill="#1e293b" />
          <circle cx="72" cy="63" r="4" fill="#1e293b" />
          <circle cx="49" cy="61.5" r="1.4" fill="#ffffff" />
          <circle cx="73" cy="61.5" r="1.4" fill="#ffffff" />
          {/* Gold spectacles */}
          <circle cx="48" cy="63" r="8.5" fill="none" stroke="#f8fafc" strokeWidth="2" />
          <circle cx="72" cy="63" r="8.5" fill="none" stroke="#f8fafc" strokeWidth="2" />
          <line x1="56.5" y1="63" x2="63.5" y2="63" stroke="#f8fafc" strokeWidth="2" />
          {/* Tiny mortarboard */}
          <polygon points="60,18 82,27 60,34 38,27" fill="#312e81" stroke="#a5b4fc" strokeWidth="1.2" />
          <line x1="80" y1="28" x2="84" y2="39" stroke="#fde047" strokeWidth="1.6" />
        </>
      )}

      {mood === 'chaotic' && (
        <>
          <circle cx="48" cy="62" r="5.5" fill="#1e293b" />
          <circle cx="72" cy="62" r="5.5" fill="#1e293b" />
          <path d="M48 58 L49.3 61 L52 62 L49.3 63 L48 66 L46.7 63 L44 62 L46.7 61 Z" fill="#fde047" />
          <path d="M72 58 L73.3 61 L76 62 L73.3 63 L72 66 L70.7 63 L68 62 L70.7 61 Z" fill="#38bdf8" />
          {/* Spark lightning */}
          <path d="M96 34 L90 46 L96 46 L91 57" fill="none" stroke="#f472b6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {/* Nose & Smile */}
      <polygon points="57,70 63,70 60,74" fill="#f43f5e" />
      <path d="M53 76 Q56.5 80 60 75 Q63.5 80 67 76" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />

      {/* Whiskers */}
      <g stroke="#78350f" strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
        <line x1="25" y1="67" x2="38" y2="69" />
        <line x1="24" y1="74" x2="38" y2="74" />
        <line x1="82" y1="69" x2="95" y2="67" />
        <line x1="82" y1="74" x2="96" y2="74" />
      </g>
    </svg>
  );
}

export function DailyFortuneWidget({
  userId = null,
  isAuthenticated = false,
}: DailyFortuneWidgetProps) {
  const storageScope = userId ?? 'guest';
  const openedKey = `linguacore_daily_fortune_opened_${storageScope}`;
  const muteKey = 'linguacore_daily_fortune_muted_v1';

  const { accent } = useAccentPreference();
  const { speak, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.92,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [todayIso, setTodayIso] = useState<string>('2026-12-18');
  const [revealStyle, setRevealStyle] = useState<FortuneRevealStyle>('cookie');
  const [isOpened, setIsOpened] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [extraFortune, setExtraFortune] = useState<FortuneProverbItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const dailyFortune = useMemo(() => getDailyFortuneByDate(todayIso), [todayIso]);
  const activeFortune = extraFortune ?? dailyFortune;
  const accentStyle = ACCENT_STYLE_MAP[activeFortune.accentColor];

  useEffect(() => {
    const localIso = getLocalDateIso();
    setTodayIso(localIso);
    try {
      const openedDate = window.localStorage.getItem(openedKey);
      if (openedDate === localIso) {
        setIsOpened(true);
      }
      const mutedVal = window.localStorage.getItem(muteKey);
      if (mutedVal === '1') {
        setIsMuted(true);
      }
    } catch {
      // Ignore storage read errors safely
    }
  }, [openedKey]);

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

  const handleOpenFortune = () => {
    if (isOpened) return;
    setIsOpened(true);

    if (!extraFortune) {
      try {
        window.localStorage.setItem(openedKey, todayIso);
      } catch {
        // Ignore quota errors
      }
    }

    if (!isMuted) {
      const ctx = getAudioCtx();
      if (ctx) {
        if (revealStyle === 'cookie') {
          playCrunchyCookieSound(ctx);
        } else {
          playTarotFlipSound(ctx);
        }
      }
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(muteKey, next ? '1' : '0');
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleReturnDaily = () => {
    setExtraFortune(null);
    setSavedNotice(null);
    setCopied(false);
    try {
      const openedDate = window.localStorage.getItem(openedKey);
      setIsOpened(openedDate === todayIso);
    } catch {
      setIsOpened(true);
    }
  };

  const handleDrawExtra = () => {
    const candidates = FORTUNE_PROVERBS.filter((f) => f.id !== activeFortune.id);
    const nextItem =
      candidates[Math.floor(Math.random() * candidates.length)] ??
      FORTUNE_PROVERBS[0]!;
    setExtraFortune(nextItem);
    setIsOpened(false);
    setSavedNotice(null);
    setCopied(false);
  };

  const handleCopyFortune = async () => {
    const shareText = [
      `🥠 Quẻ Từ Vựng LinguaCore (${todayIso})`,
      `“${activeFortune.proverb}”`,
      `→ Nghĩa: ${activeFortune.meaningVi}`,
      `🔮 Mèo bói (${activeFortune.tarotTitle}): ${activeFortune.catFortuneVi}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveToFlashcard = async () => {
    if (!isAuthenticated || savingCard) return;
    setSavingCard(true);
    setSavedNotice(null);
    try {
      const res = await saveRoleplayPhraseToFlashcardAction({
        phrase: activeFortune.proverb,
        meaningVi: activeFortune.meaningVi,
        ipa: activeFortune.ipaHint,
        usageNote: `Nghĩa đen: ${activeFortune.literalVi} · ${activeFortune.originFunFactVi}`,
        exampleSentence: activeFortune.proverb,
      });
      if (res.ok) {
        setSavedNotice(
          res.alreadyExists
            ? 'Đã có sẵn trong bộ Flashcard cá nhân'
            : 'Đã lưu thành ngữ vào Flashcard!'
        );
      } else {
        setSavedNotice(res.error ?? 'Không thể lưu thẻ lúc này');
      }
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border bg-white/90 p-5 shadow-md backdrop-blur-md transition dark:bg-slate-900/55 sm:p-6 ${accentStyle.border}`}
    >
      {/* Subtle Ambient Corner Glow */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 dark:opacity-45 ${accentStyle.glow}`}
      />

      <div className="relative z-10 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${accentStyle.badge}`}
              >
                <Sparkles className="h-3 w-3" />
                {extraFortune
                  ? 'Bốc thử giải trí'
                  : `Quẻ sáng nay · ${todayIso}`}
              </span>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {MOOD_LABEL_MAP[activeFortune.catMood]}
              </span>
            </div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              🥠 Bánh Quy May Mắn &amp; Tarot Mèo Mỗi Sáng
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch between Cookie & Tarot */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-white/85 p-0.5 text-[11px] font-extrabold dark:border-white/10 dark:bg-slate-900/80">
              <button
                type="button"
                onClick={() => setRevealStyle('cookie')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  revealStyle === 'cookie'
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                🥠 Bánh quy
              </button>
              <button
                type="button"
                onClick={() => setRevealStyle('tarot')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  revealStyle === 'tarot'
                    ? 'bg-purple-100 text-purple-900 dark:bg-purple-500/25 dark:text-purple-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                🔮 Tarot Mèo
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              title={isMuted ? 'Bật tiếng bẻ bánh' : 'Tắt tiếng bẻ bánh'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white/85 text-slate-600 transition hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-500" />
              )}
            </button>
          </div>
        </div>

        {/* Main Split Layout: Visual Unboxing Stage + Fortune Slip / Meaning */}
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          {/* Interactive Unboxing Stage */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            {revealStyle === 'cookie' ? (
              <button
                type="button"
                onClick={handleOpenFortune}
                className="group relative flex h-52 w-full flex-col items-center justify-center rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-orange-50/70 to-yellow-50/60 p-4 transition hover:border-amber-400 dark:border-white/10 dark:from-slate-900/90 dark:via-slate-900/80 dark:to-amber-950/35"
              >
                {/* Flying Crumbs when cracked */}
                {isOpened && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <span className="absolute left-1/3 top-1/3 h-2 w-2 -translate-x-8 -translate-y-6 rounded-full bg-amber-400 opacity-80 transition-all duration-700" />
                    <span className="absolute right-1/3 top-1/3 h-1.5 w-1.5 translate-x-9 -translate-y-5 rounded-full bg-orange-400 opacity-80 transition-all duration-700" />
                    <span className="absolute left-1/2 bottom-1/3 h-2 w-2 -translate-x-10 translate-y-4 rotate-45 bg-amber-300 opacity-75 transition-all duration-700" />
                    <span className="absolute right-1/2 bottom-1/3 h-1.5 w-1.5 translate-x-10 translate-y-5 rounded-full bg-yellow-400 opacity-75 transition-all duration-700" />
                  </div>
                )}

                {/* Rising Fortune Paper Slip */}
                <div
                  className={`relative z-10 mb-1 max-w-[230px] rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-1.5 text-center shadow-md transition-all duration-500 dark:border-amber-400/40 dark:bg-slate-800 ${
                    isOpened
                      ? 'translate-y-0 scale-100 opacity-100'
                      : 'pointer-events-none translate-y-5 scale-90 opacity-0'
                  }`}
                >
                  <p className="text-[11px] font-black italic text-amber-900 dark:text-amber-200">
                    “{activeFortune.proverb}”
                  </p>
                </div>

                {/* Split SVG Fortune Cookie */}
                <svg
                  viewBox="0 0 220 120"
                  className="h-28 w-52 overflow-visible drop-shadow-md"
                  aria-hidden="true"
                >
                  {/* Left Half */}
                  <g
                    className="transition-all duration-500 ease-out"
                    style={{
                      transform: isOpened
                        ? 'translate(-22px, 6px) rotate(-18deg)'
                        : 'translate(0px, 0px) rotate(0deg)',
                      transformOrigin: '100px 65px',
                    }}
                  >
                    <path
                      d="M110 24 C74 14, 34 38, 30 74 C28 92, 48 104, 72 95 C90 88, 99 72, 108 60 Z"
                      fill="#f59e0b"
                      stroke="#d97706"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M44 72 C52 50, 74 36, 98 34"
                      fill="none"
                      stroke="#fde68a"
                      strokeWidth="3"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                  </g>

                  {/* Right Half */}
                  <g
                    className="transition-all duration-500 ease-out"
                    style={{
                      transform: isOpened
                        ? 'translate(22px, 6px) rotate(18deg)'
                        : 'translate(0px, 0px) rotate(0deg)',
                      transformOrigin: '120px 65px',
                    }}
                  >
                    <path
                      d="M110 24 C146 14, 186 38, 190 74 C192 92, 172 104, 148 95 C130 88, 121 72, 112 60 Z"
                      fill="#fbbf24"
                      stroke="#d97706"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M176 72 C168 50, 146 36, 122 34"
                      fill="none"
                      stroke="#fef3c7"
                      strokeWidth="3"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                  </g>
                </svg>

                <span className="mt-1 text-xs font-extrabold text-amber-800 dark:text-amber-300">
                  {isOpened
                    ? '✨ Đã bẻ bánh giòn tan!'
                    : '👆 Bấm để bẻ đôi chiếc bánh may mắn'}
                </span>
              </button>
            ) : (
              /* 3D Flipping Dark Aurora Cat Tarot Card */
              <button
                type="button"
                onClick={handleOpenFortune}
                className="group h-56 w-44 cursor-pointer focus:outline-none"
                style={{ perspective: '1000px' }}
              >
                <div
                  className="relative h-full w-full transition-transform duration-700"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: isOpened ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Card Back */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-between rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 p-4 text-center text-white shadow-xl"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <span className="text-[10px] font-black tracking-[0.25em] text-amber-300 uppercase">
                      LINGUACORE TAROT
                    </span>
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/50 bg-indigo-500/20 text-3xl shadow-inner">
                        🌙
                      </div>
                      <p className="text-xs font-bold text-indigo-200">
                        Bấm lật lá Tarot Mèo
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-purple-300">
                      ✦ ✦ ✦
                    </span>
                  </div>

                  {/* Card Front */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-between rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 p-3.5 text-center text-white shadow-xl"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <span className="text-[10px] font-black tracking-widest text-amber-300">
                      {activeFortune.tarotNumeral}
                    </span>
                    <TarotCatSvg mood={activeFortune.catMood} />
                    <div>
                      <p className="text-xs font-black tracking-wide text-emerald-300">
                        {activeFortune.tarotTitle}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-300">
                        {MOOD_LABEL_MAP[activeFortune.catMood]}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Right Panel: Revealed Proverb, Origin Fun Fact & Cat Fortune */}
          <div className="lg:col-span-7">
            {!isOpened ? (
              <div className="flex h-full flex-col justify-center space-y-3 rounded-2xl border border-dashed border-slate-300/90 bg-slate-50/75 p-5 text-center dark:border-white/15 dark:bg-slate-800/75 lg:text-left">
                <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                  ✨ Quẻ từ vựng dành riêng cho ngày {todayIso} đang chờ bạn mở!
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Mỗi ngày có 1 câu tục ngữ/thành ngữ bản xứ kèm lời nhắn vui từ Mèo Bói và câu chuyện nguồn gốc thú vị. Bấm vào{' '}
                  <strong>{revealStyle === 'cookie' ? 'chiếc bánh quy' : 'lá bài Tarot'}</strong>{' '}
                  bên cạnh để mở ngay nhé!
                </p>
                <div>
                  <button
                    type="button"
                    onClick={handleOpenFortune}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-extrabold text-white shadow-md transition hover:brightness-105"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {revealStyle === 'cookie' ? 'Bẻ bánh quy ngay!' : 'Lật lá Tarot Mèo!'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-xs dark:border-white/10 dark:bg-slate-800/75 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-300">
                      {activeFortune.tarotNumeral} · {activeFortune.tarotTitle}
                    </p>
                    <h3 className="mt-0.5 text-base font-black text-slate-900 dark:text-white sm:text-lg">
                      “{activeFortune.proverb}”
                    </h3>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {activeFortune.ipaHint}
                    </p>
                  </div>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(activeFortune.proverb)}
                      title="Nghe phát âm thành ngữ"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="text-slate-700 dark:text-slate-200">
                    <strong className="text-emerald-700 dark:text-emerald-300">Nghĩa bóng:</strong>{' '}
                    {activeFortune.meaningVi}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    <strong>Nghĩa đen:</strong> {activeFortune.literalVi}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    <strong>📜 Nguồn gốc thú vị:</strong> {activeFortune.originFunFactVi}
                  </p>
                </div>

                {/* Cat Fortune Box */}
                <div className="rounded-xl border border-purple-200/80 bg-purple-50/70 px-3.5 py-2.5 text-xs font-semibold text-purple-950 dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-100">
                  🔮 <strong>Lời Mèo bói hôm nay:</strong> {activeFortune.catFortuneVi}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {extraFortune && (
                    <button
                      type="button"
                      onClick={handleReturnDaily}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Quẻ hôm nay
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDrawExtra}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Bốc thử thêm (Giải trí)
                  </button>

                  {isAuthenticated ? (
                    <button
                      type="button"
                      disabled={savingCard}
                      onClick={() => void handleSaveToFlashcard()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      + Lưu thành ngữ vào Flashcard
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      Đăng nhập để lưu Flashcard
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyFortune()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Đã sao chép!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Sao chép quẻ
                      </>
                    )}
                  </button>
                </div>

                {savedNotice && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {savedNotice}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

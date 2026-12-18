'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Info,
  Plane,
  Play,
  Radio,
  RotateCcw,
  Square,
  TrainFront,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PaAnnouncementAudioEngine } from '@/infrastructure/audio/pa-announcement-fx';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import {
  PA_ANNOUNCEMENTS,
  PaAnnouncementScenario,
  PaDialect,
  PaStatusCode,
  PaVenueType,
} from '@/shared/constants/pa-announcements';

interface PaSimulatorClientProps {
  userId: string;
  userDisplayName: string;
}

function getStatusLedColor(status: PaStatusCode): string {
  switch (status) {
    case 'ON TIME':
      return 'text-emerald-300 bg-emerald-500/20 border-emerald-400/40';
    case 'BOARDING':
      return 'text-sky-300 bg-sky-500/20 border-sky-400/40';
    case 'FINAL CALL':
    case 'CANCELLED':
    case 'SECURITY ALERT':
      return 'text-rose-300 bg-rose-500/25 border-rose-400/50';
    default:
      return 'text-amber-300 bg-amber-500/20 border-amber-400/50';
  }
}

function highlightKeywords(text: string, keywords: string[]): React.ReactNode {
  if (keywords.length === 0) return text;
  const escaped = keywords
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) => {
    const matched = keywords.some(
      (k) => k.toLowerCase() === part.toLowerCase()
    );
    return matched ? (
      <mark
        key={i}
        className="rounded bg-amber-300/35 px-1 py-0.5 font-black text-amber-900 dark:bg-amber-400/25 dark:text-amber-200"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    );
  });
}

export function PaSimulatorClient({
  userId,
  userDisplayName,
}: PaSimulatorClientProps) {
  const bestKey = `linguacore_pa_simulator_best_${userId}`;
  const solvedKey = `linguacore_pa_simulator_solved_${userId}`;

  const engineRef = useRef<PaAnnouncementAudioEngine | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  const [venueFilter, setVenueFilter] = useState<'all' | PaVenueType>('all');
  const [dialectFilter, setDialectFilter] = useState<'all' | PaDialect>('all');
  const [scenarioIdx, setScenarioIdx] = useState(0);

  // Audio controls
  const [noiseLevel, setNoiseLevel] = useState(35);
  const [speechRate, setSpeechRate] = useState(0.98);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playsUsed, setPlaysUsed] = useState(0);

  // Dispatch selections
  const [pickedCode, setPickedCode] = useState<string>('');
  const [pickedStatus, setPickedStatus] = useState<PaStatusCode | ''>('');
  const [pickedDetail, setPickedDetail] = useState<string>('');
  const [checked, setChecked] = useState(false);

  // Stats
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const filteredScenarios = useMemo(() => {
    return PA_ANNOUNCEMENTS.filter((item) => {
      if (venueFilter !== 'all' && item.venue !== venueFilter) return false;
      if (dialectFilter !== 'all' && item.dialect !== dialectFilter) return false;
      return true;
    });
  }, [venueFilter, dialectFilter]);

  const currentScenario: PaAnnouncementScenario =
    filteredScenarios[scenarioIdx % Math.max(1, filteredScenarios.length)] ??
    PA_ANNOUNCEMENTS[0]!;

  const maxPlays = currentScenario.difficulty === 'rush' ? 2 : 3;

  const stopBroadcast = useCallback(() => {
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (endTimerRef.current !== null) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    engineRef.current?.setDucking(false);
    engineRef.current?.stopAll();
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    try {
      const rawBest = window.localStorage.getItem(bestKey);
      if (rawBest) {
        const parsed = Number.parseInt(rawBest, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
      const rawSolved = window.localStorage.getItem(solvedKey);
      if (rawSolved) {
        const parsed = JSON.parse(rawSolved) as unknown;
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage read errors safely
    }

    const engine = new PaAnnouncementAudioEngine();
    engineRef.current = engine;

    return () => {
      stopBroadcast();
      engine.dispose();
      engineRef.current = null;
    };
  }, [bestKey, solvedKey, stopBroadcast]);

  useEffect(() => {
    engineRef.current?.setNoiseLevel(noiseLevel);
  }, [noiseLevel]);

  const playAnnouncement = useCallback(() => {
    if (isPlaying) {
      stopBroadcast();
      return;
    }
    if (!checked && playsUsed >= maxPlays) return;

    const engine = engineRef.current;
    if (!engine) return;

    setIsPlaying(true);
    if (!checked) {
      setPlaysUsed((c) => c + 1);
    }

    engine.setNoiseLevel(noiseLevel);
    engine.startAmbience();
    const chimeMs = engine.playChime(currentScenario.venue);

    startTimerRef.current = window.setTimeout(() => {
      engine.setDucking(true);

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(
          currentScenario.announcementText
        );
        utterance.lang = currentScenario.dialect;
        utterance.rate = speechRate;
        utterance.pitch = currentScenario.venue === 'airport' ? 1.03 : 0.97;

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice =
          voices.find((v) =>
            v.lang.toLowerCase().startsWith(currentScenario.dialect.toLowerCase())
          ) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        const finishVoice = () => {
          engine.setDucking(false);
          const closingMs = engine.playChime('closing');
          endTimerRef.current = window.setTimeout(() => {
            engine.stopAmbience();
            setIsPlaying(false);
          }, closingMs + 280);
        };

        utterance.onend = finishVoice;
        utterance.onerror = finishVoice;
        window.speechSynthesis.speak(utterance);
      } else {
        endTimerRef.current = globalThis.setTimeout(() => {
          engine.setDucking(false);
          engine.stopAmbience();
          setIsPlaying(false);
        }, 2200) as unknown as number;
      }
    }, chimeMs);
  }, [
    checked,
    currentScenario,
    isPlaying,
    maxPlays,
    noiseLevel,
    playsUsed,
    speechRate,
    stopBroadcast,
  ]);

  // Shortcut R to replay announcement
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        playAnnouncement();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playAnnouncement]);

  const selectScenario = (nextIdx: number) => {
    stopBroadcast();
    const len = Math.max(1, filteredScenarios.length);
    setScenarioIdx((nextIdx + len) % len);
    setPlaysUsed(0);
    setPickedCode('');
    setPickedStatus('');
    setPickedDetail('');
    setChecked(false);
    setSyncMessage(null);
  };

  const handleCheckDispatch = async () => {
    if (checked || !pickedCode || !pickedStatus || !pickedDetail) return;
    setChecked(true);

    const codeRight = pickedCode === currentScenario.target.affectedCode;
    const statusRight = pickedStatus === currentScenario.target.newStatus;
    const detailRight = pickedDetail === currentScenario.target.newDetail;
    const hitParts = [codeRight, statusRight, detailRight].filter(Boolean).length;
    const allRight = hitParts === 3;

    const noiseBonus = Math.round(noiseLevel * 0.4);
    const earned = allRight ? 120 + noiseBonus : hitParts * 35;
    const nextScore = score + earned;
    const nextStreak = allRight ? streak + 1 : 0;

    setScore(nextScore);
    setStreak(nextStreak);

    setHighScore((prev) => {
      const best = Math.max(prev, nextScore);
      try {
        window.localStorage.setItem(bestKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });

    if (allRight) {
      setSolvedIds((prev) => {
        if (prev.includes(currentScenario.id)) return prev;
        const next = [...prev, currentScenario.id];
        try {
          window.localStorage.setItem(solvedKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    }

    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, hitParts),
        totalCount: 3,
        accuracyPercent: Math.round((hitParts / 3) * 100),
        totalScore: earned,
      });
      if (res.ok) {
        setSyncMessage('Đã cộng phiên luyện nghe PA vào nhật ký học hôm nay!');
      }
    } catch {
      // Non-blocking sync
    }
  };

  const allCorrect =
    checked &&
    pickedCode === currentScenario.target.affectedCode &&
    pickedStatus === currentScenario.target.newStatus &&
    pickedDetail === currentScenario.target.newDetail;

  const noiseLabel =
    noiseLevel <= 25
      ? 'Sảnh vắng rõ tiếng'
      : noiseLevel <= 65
        ? 'Nhà ga giờ thường'
        : 'Sân bay giờ cao điểm';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
            Đã giải mã: {solvedIds.length} / {PA_ANNOUNCEMENTS.length} bản tin
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Kỷ lục: {highScore.toLocaleString('vi-VN')} đ
          </span>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-200 uppercase">
              <Radio className="h-3.5 w-3.5" />
              TERMINAL PA ACOUSTIC SIMULATOR · {PA_ANNOUNCEMENTS.length} KỊCH BẢN UK &amp; US
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              📢 Loa Thông Báo Sân Bay &amp; Nhà Ga
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Chào {userDisplayName} — Luyện nghe thực chiến trong tiếng chuông sảnh vang và tạp âm đám đông! Nghe loa PA (nhấn phím{' '}
              <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs text-amber-200">R</kbd> để phát lại) và cập nhật đúng chuyến bị thay đổi lên bảng LED.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/60 px-4 py-3 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Flame className="h-4 w-4" />
              Chuỗi {streak}
            </span>
            <span className="text-emerald-300">{score} điểm</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'airport', 'train'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                stopBroadcast();
                setVenueFilter(v);
                setScenarioIdx(0);
                setPlaysUsed(0);
                setPickedCode('');
                setPickedStatus('');
                setPickedDetail('');
                setChecked(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                venueFilter === v
                  ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              {v === 'airport' && <Plane className="h-3.5 w-3.5" />}
              {v === 'train' && <TrainFront className="h-3.5 w-3.5" />}
              {v === 'all' ? 'Tất cả' : v === 'airport' ? 'Sân bay' : 'Nhà ga tàu'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'en-GB', 'en-US'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                stopBroadcast();
                setDialectFilter(d);
                setScenarioIdx(0);
                setPlaysUsed(0);
                setPickedCode('');
                setPickedStatus('');
                setPickedDetail('');
                setChecked(false);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                dialectFilter === d
                  ? 'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-sky-200'
                  : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              {d === 'all' ? '🇬🇧+🇺🇸 Cả hai giọng' : d === 'en-GB' ? '🇬🇧 Anh–Anh' : '🇺🇸 Anh–Mỹ'}
            </button>
          ))}
        </div>
      </div>

      {/* DARK LED DEPARTURE BOARD */}
      <div className="overflow-hidden rounded-3xl border-2 border-slate-700/80 bg-slate-950 text-amber-300 shadow-2xl">
        {/* Terminal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {currentScenario.venue === 'airport' ? (
              <Plane className="h-5 w-5 text-amber-400" />
            ) : (
              <TrainFront className="h-5 w-5 text-emerald-400" />
            )}
            <div>
              <p className="font-mono text-xs font-black tracking-widest text-white uppercase">
                {currentScenario.terminalName}
              </p>
              <p className="text-[11px] font-semibold text-slate-400">
                Bản tin {(scenarioIdx % filteredScenarios.length) + 1}/{filteredScenarios.length} ·{' '}
                {currentScenario.dialect === 'en-GB' ? '🇬🇧 UK English' : '🇺🇸 US English'} ·{' '}
                {currentScenario.topicLabelVi}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase ${
                isPlaying
                  ? 'animate-pulse border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isPlaying ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              {isPlaying ? 'PA ON AIR' : 'STANDBY'}
            </span>
          </div>
        </div>

        {/* LED Table */}
        <div className="overflow-x-auto px-5 py-4">
          <table className="w-full min-w-[520px] font-mono text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] tracking-widest text-slate-400 uppercase">
                <th className="pb-2">CODE</th>
                <th className="pb-2">DESTINATION</th>
                <th className="pb-2">TIME</th>
                <th className="pb-2">GATE / PLAT</th>
                <th className="pb-2 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {currentScenario.boardRows.map((row) => {
                const isSelectedRow = pickedCode === row.code;
                const isTargetRow =
                  checked && row.code === currentScenario.target.affectedCode;
                const displayStatus = isTargetRow
                  ? currentScenario.target.newStatus
                  : row.status;
                const displayGate = isTargetRow
                  ? currentScenario.target.newDetail
                  : row.gateOrPlatform;

                return (
                  <tr
                    key={row.code}
                    onClick={() => {
                      if (!checked) setPickedCode(row.code);
                    }}
                    className={`cursor-pointer transition ${
                      isTargetRow
                        ? 'bg-emerald-500/15'
                        : isSelectedRow
                          ? 'bg-amber-500/15'
                          : 'hover:bg-white/5'
                    }`}
                  >
                    <td className="py-3 font-black text-white">
                      {row.code}
                      {isSelectedRow && !checked && (
                        <span className="ml-2 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          ĐÃ CHỌN
                        </span>
                      )}
                    </td>
                    <td className="py-3 font-bold tracking-wide text-amber-200">
                      {row.destination}
                    </td>
                    <td className="py-3 text-slate-200">{row.scheduledTime}</td>
                    <td className="py-3 font-black text-sky-300">{displayGate}</td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-block rounded-lg border px-2.5 py-0.5 text-[11px] font-black ${getStatusLedColor(displayStatus)}`}
                      >
                        {displayStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Acoustic Mixer Console */}
        <div className="space-y-3 border-t border-slate-800 bg-slate-900/75 px-5 py-4 text-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isPlaying && !checked && playsUsed >= maxPlays}
                onClick={playAnnouncement}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-black text-white shadow-lg transition disabled:opacity-50 ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square className="h-4 w-4" />
                    Dừng loa PA
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    ▶ Phát thông báo (Phím R)
                  </>
                )}
              </button>

              <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300">
                Lượt nghe: {playsUsed} / {maxPlays} {checked ? '(Mở không giới hạn)' : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-bold">
                <Volume2 className="h-4 w-4 text-amber-300" />
                <span className="whitespace-nowrap">
                  Tiếng ồn nền ({noiseLevel}% · {noiseLabel})
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={noiseLevel}
                  onChange={(e) => setNoiseLevel(Number.parseInt(e.target.value, 10))}
                  className="w-24 accent-amber-400 sm:w-32"
                />
              </label>

              <label className="flex items-center gap-2 font-bold">
                <span className="whitespace-nowrap text-sky-300">
                  Tốc độ {speechRate.toFixed(2)}x
                </span>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.05}
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number.parseFloat(e.target.value))}
                  className="w-20 accent-sky-400"
                />
              </label>
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Info className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            Mô phỏng môi trường âm học sảnh ga kết hợp giọng đọc trình duyệt (chuông ConvolverNode vang trần cao + tạp âm hồng Auto-Ducking).
          </p>
        </div>
      </div>

      {/* DISPATCH UPDATE PANEL */}
      <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            🎛️ Cập Nhật Thông Tin Nghe Được Lên Bảng LED
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => selectScenario(scenarioIdx - 1)}
              className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
            >
              ← Bản tin trước
            </button>
            <button
              type="button"
              onClick={() => selectScenario(scenarioIdx + 1)}
              className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
            >
              Bản tin sau →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 1. Affected Flight/Train */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              1. Chuyến bị ảnh hưởng
            </p>
            <div className="space-y-2">
              {currentScenario.boardRows.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  disabled={checked}
                  onClick={() => setPickedCode(r.code)}
                  className={`flex w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition ${
                    checked && r.code === currentScenario.target.affectedCode
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : pickedCode === r.code
                        ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-100'
                        : 'border-slate-200 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  <span>{r.code}</span>
                  <span className="text-[11px] opacity-80">{r.destination}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. New Status */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              2. Trạng thái mới
            </p>
            <div className="grid grid-cols-1 gap-2">
              {currentScenario.statusChoices.map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={checked}
                  onClick={() => setPickedStatus(st)}
                  className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                    checked && st === currentScenario.target.newStatus
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : pickedStatus === st
                        ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-100'
                        : 'border-slate-200 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* 3. New Gate/Platform/Time */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              3. Cổng / Sân ga / Giờ mới
            </p>
            <div className="grid grid-cols-1 gap-2">
              {currentScenario.detailChoices.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  disabled={checked}
                  onClick={() => setPickedDetail(dt)}
                  className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                    checked && dt === currentScenario.target.newDetail
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : pickedDetail === dt
                        ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-100'
                        : 'border-slate-200 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {dt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!checked ? (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!pickedCode || !pickedStatus || !pickedDetail}
              onClick={() => void handleCheckDispatch()}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Cập nhật Bảng LED &amp; Kiểm tra đáp án
            </button>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/65 p-5 dark:border-indigo-400/35 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-black ${
                  allCorrect
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {allCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5" />
                    Chuẩn 100%! Bảng LED đã cập nhật chính xác!
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-500" />
                    Đáp án chuẩn: {currentScenario.target.affectedCode} ·{' '}
                    {currentScenario.target.newStatus} · {currentScenario.target.newDetail}
                  </>
                )}
              </span>

              {syncMessage && (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                  ✓ {syncMessage}
                </span>
              )}
            </div>

            {/* Full Transcript with highlighted listening keywords */}
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/10 dark:bg-slate-800/75">
              <p className="text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                📝 Bản ghi đầy đủ (Transcript · Từ khóa nghe hiểu tô sáng)
              </p>
              <p className="mt-2 text-sm leading-relaxed font-semibold text-slate-900 dark:text-slate-100">
                {highlightKeywords(
                  currentScenario.announcementText,
                  currentScenario.keywords
                )}
              </p>
              <p className="mt-2 border-t border-slate-200/80 pt-2 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                → {currentScenario.translationVi}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={playAnnouncement}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Nghe lại kèm Transcript
              </button>
              <button
                type="button"
                onClick={() => selectScenario(scenarioIdx + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white shadow-md hover:bg-indigo-700"
              >
                Bản tin tiếp theo
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

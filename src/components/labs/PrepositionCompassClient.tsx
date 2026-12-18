'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  CONFUSABLE_TIME_PAIRS,
  FIXED_PREPOSITIONS_LIST,
  GRADABLE_EXTREME_PAIRS,
  INTENSIFIER_QUIZ,
  SPATIAL_PREPOSITIONS,
  SpatialPrepositionItem,
  TIME_PREP_QUIZ,
} from '@/shared/constants/preposition-thermometer-data';

type CompassTab = 'sandbox' | 'time' | 'thermometer';

interface PrepositionCompassClientProps {
  userId: string;
  userDisplayName: string;
}

export function PrepositionCompassClient({
  userId,
  userDisplayName,
}: PrepositionCompassClientProps) {
  const bestKey = `linguacore_prep_compass_best_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<CompassTab>('sandbox');
  const [highScore, setHighScore] = useState(0);

  // Tab 1: Spatial 2D Sandbox
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedPrep, setSelectedPrep] = useState<SpatialPrepositionItem>(
    SPATIAL_PREPOSITIONS[0]!
  );
  const [isDragging, setIsDragging] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [prepKindFilter, setPrepKindFilter] = useState<'all' | 'static' | 'movement'>('all');

  // Tab 2: Time & Fixed Prepositions
  const [activePairIdx, setActivePairIdx] = useState(0);
  const [fixedFilter, setFixedFilter] = useState<'all' | 'fixed' | 'zero-prep'>('all');
  const [timeQuizIdx, setTimeQuizIdx] = useState(0);
  const [timeQuizPicked, setTimeQuizPicked] = useState<number | null>(null);
  const [timeQuizCorrect, setTimeQuizCorrect] = useState(0);
  const [timeQuizDone, setTimeQuizDone] = useState(false);

  // Tab 3: Adjective Thermometer & Intensifiers
  const [selectedGradPairIdx, setSelectedGradPairIdx] = useState(0);
  const [quiteDialect, setQuiteDialect] = useState<'UK' | 'US'>('UK');
  const [intQuizIdx, setIntQuizIdx] = useState(0);
  const [intQuizPicked, setIntQuizPicked] = useState<number | null>(null);
  const [intQuizCorrect, setIntQuizCorrect] = useState(0);
  const [intQuizDone, setIntQuizDone] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(bestKey);
      if (raw) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed > 0) setHighScore(parsed);
      }
    } catch {
      // Ignore storage read errors safely
    }
    return () => stop();
  }, [bestKey, stop]);

  const recordQuizProgress = async (
    correct: number,
    total: number,
    label: string
  ) => {
    const score = correct * 100;
    const accuracyPercent = total > 0 ? Math.round((correct / total) * 100) : 0;
    setHighScore((prev) => {
      const best = Math.max(prev, score);
      try {
        window.localStorage.setItem(bestKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });
    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, correct),
        totalCount: total,
        accuracyPercent,
        totalScore: score,
      });
      if (res.ok) {
        setSyncNotice(`Đã ghi nhận phiên ${label} (${correct}/${total}) vào nhật ký học!`);
      }
    } catch {
      // Non-blocking sync
    }
  };

  // Drag / Click handler inside 400x240 SVG sandbox
  const snapOrbFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.max(18, Math.min(382, ((clientX - rect.left) / rect.width) * 400));
    const y = Math.max(18, Math.min(228, ((clientY - rect.top) / rect.height) * 240));
    setDragPos({ x, y });

    // Find closest spatial preposition anchor
    let closest = SPATIAL_PREPOSITIONS[0]!;
    let minDist = Number.POSITIVE_INFINITY;
    for (const item of SPATIAL_PREPOSITIONS) {
      const dx = item.orbX - x;
      const dy = item.orbY - y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        closest = item;
      }
    }
    setSelectedPrep(closest);
  };

  const filteredSpatialPreps = useMemo(() => {
    if (prepKindFilter === 'all') return SPATIAL_PREPOSITIONS;
    return SPATIAL_PREPOSITIONS.filter((p) => p.kind === prepKindFilter);
  }, [prepKindFilter]);

  const filteredFixedPreps = useMemo(() => {
    if (fixedFilter === 'all') return FIXED_PREPOSITIONS_LIST;
    return FIXED_PREPOSITIONS_LIST.filter((f) => f.trapType === fixedFilter);
  }, [fixedFilter]);

  const activeTimePair =
    CONFUSABLE_TIME_PAIRS[activePairIdx % CONFUSABLE_TIME_PAIRS.length]!;
  const currentTimeQ = TIME_PREP_QUIZ[timeQuizIdx]!;
  const currentGradPair =
    GRADABLE_EXTREME_PAIRS[selectedGradPairIdx % GRADABLE_EXTREME_PAIRS.length]!;
  const currentIntQ = INTENSIFIER_QUIZ[intQuizIdx]!;

  const orbRenderX = dragPos ? dragPos.x : selectedPrep.orbX;
  const orbRenderY = dragPos ? dragPos.y : selectedPrep.orbY;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-sky-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
          <Trophy className="h-3.5 w-3.5" />
          Kỷ lục Quiz: {highScore.toLocaleString('vi-VN')} đ
        </span>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-slate-900 via-sky-950 to-teal-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-sky-200 uppercase">
            <Compass className="h-3.5 w-3.5" />
            PREPOSITION COMPASS &amp; ADJECTIVE THERMOMETER
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            🧭 La Bàn Giới Từ &amp; 🌡️ Nhiệt Kế Tính Từ
          </h1>
          <p className="max-w-3xl text-sm text-sky-100/90">
            Chào {userDisplayName} — Kéo thả quả cầu phát sáng khám phá trực quan 21 giới từ không gian &amp; chuyển động, nắm chắc bẫy thời gian/cụm cố định và làm chủ thang độ tính từ{' '}
            <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">fairly &lt; quite &lt; pretty &lt; rather</code> +{' '}
            <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">very vs absolutely</code>!
          </p>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-3">
        {(
          [
            {
              id: 'sandbox',
              label: '1. Hộp Cát Không Gian SVG',
              sub: '21 giới từ vị trí & chuyển động',
              icon: Compass,
              activeCls:
                'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-400/60 dark:bg-sky-500/20 dark:text-sky-200',
            },
            {
              id: 'time',
              label: '2. Trục Thời Gian & Cụm Cố Định',
              sub: 'at/on/in · 24 cụm · Quiz 12 câu',
              icon: Clock,
              activeCls:
                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200',
            },
            {
              id: 'thermometer',
              label: '3. Nhiệt Kế Sắc Thái Tính Từ',
              sub: '16 cặp cực đại · UK/US quite · Quiz',
              icon: Thermometer,
              activeCls:
                'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200',
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? tab.activeCls
                  : 'border-transparent bg-slate-50/70 text-slate-600 hover:border-slate-300 dark:bg-slate-800/75 dark:text-slate-300'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">{tab.label}</p>
                <p className="truncate text-[11px] opacity-80">{tab.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 2D SPATIAL SANDBOX */}
      {activeTab === 'sandbox' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Interactive SVG Sandbox */}
            <div className="space-y-3 rounded-3xl border border-sky-200/80 bg-white/90 p-4 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-extrabold text-sky-700 dark:text-sky-300">
                  ✨ Bấm hoặc kéo quả cầu phát sáng trong hộp cát:
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-sky-800 dark:bg-sky-500/20 dark:text-sky-200">
                  Đang sáng: {selectedPrep.prep}
                </span>
              </div>

              <svg
                ref={svgRef}
                viewBox="0 0 400 240"
                onPointerDown={(e) => {
                  setIsDragging(true);
                  snapOrbFromPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (isDragging) snapOrbFromPointer(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  setIsDragging(false);
                  setDragPos(null);
                }}
                onPointerLeave={() => {
                  if (isDragging) {
                    setIsDragging(false);
                    setDragPos(null);
                  }
                }}
                className="h-64 w-full cursor-crosshair touch-none rounded-2xl border border-sky-400/30 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 shadow-inner sm:h-72"
              >
                <defs>
                  <radialGradient id="prepOrbGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="55%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle Coordinate Grid */}
                <g stroke="#334155" strokeWidth="0.6" opacity="0.45">
                  <line x1="0" y1="80" x2="400" y2="80" />
                  <line x1="0" y1="160" x2="400" y2="160" />
                  <line x1="100" y1="0" x2="100" y2="240" />
                  <line x1="200" y1="0" x2="200" y2="240" />
                  <line x1="300" y1="0" x2="300" y2="240" />
                </g>

                {/* Opposite Landmark (Left) */}
                <rect x="26" y="114" width="34" height="58" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                <text x="43" y="146" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="bold">
                  CAFÉ
                </text>

                {/* Straight Glowing Road (Bottom) */}
                <rect x="24" y="216" width="352" height="16" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                <line x1="38" y1="224" x2="362" y2="224" stroke="#64748b" strokeDasharray="8 6" strokeWidth="1.5" />

                {/* Central Box / Tunnel */}
                <rect x="142" y="100" width="106" height="84" rx="10" fill="#0f172a" fillOpacity="0.65" stroke="#38bdf8" strokeWidth="2.4" />
                <path d="M142 100 L160 86 L266 86 L248 100 Z" fill="#1e3a8a" fillOpacity="0.45" stroke="#38bdf8" strokeWidth="1.5" />
                <path d="M248 100 L266 86 L266 170 L248 184 Z" fill="#0f172a" fillOpacity="0.5" stroke="#38bdf8" strokeWidth="1.5" />
                <text x="195" y="177" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="bold">
                  GLASS BOX / TUNNEL
                </text>

                {/* Neighbor Pillar for BETWEEN */}
                <rect x="294" y="106" width="24" height="78" rx="6" fill="#312e81" stroke="#818cf8" strokeWidth="1.8" />

                {/* Cluster Stones for AMONG */}
                <circle cx="336" cy="134" r="10" fill="#475569" stroke="#94a3b8" />
                <circle cx="358" cy="138" r="9" fill="#475569" stroke="#94a3b8" />
                <circle cx="348" cy="162" r="10" fill="#475569" stroke="#94a3b8" />
                <circle cx="330" cy="160" r="8" fill="#475569" stroke="#94a3b8" />

                {/* Movement Trajectory Path if movement preposition */}
                {selectedPrep.pathD && (
                  <path
                    d={selectedPrep.pathD}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                )}

                {/* Glowing Orb */}
                <g
                  style={{
                    transform: `translate(${orbRenderX}px, ${orbRenderY}px)`,
                    transition: isDragging ? 'none' : 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle cx="0" cy="0" r="22" fill="url(#prepOrbGlow)" opacity="0.85" />
                  <circle cx="0" cy="0" r="10" fill="#fde047" stroke="#ffffff" strokeWidth="2.5" />
                  <rect x="-32" y="-32" width="64" height="17" rx="8" fill="#0f172a" stroke="#34d399" strokeWidth="1.2" />
                  <text x="0" y="-20" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="900">
                    {selectedPrep.prep}
                  </text>
                </g>
              </svg>
            </div>

            {/* Right: Active Preposition Breakdown */}
            <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-3 py-0.5 text-[11px] font-extrabold ${
                      selectedPrep.kind === 'movement'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200'
                    }`}
                  >
                    {selectedPrep.kind === 'movement'
                      ? '🏃 Chuyển động (Movement)'
                      : '📍 Vị trí tĩnh (Static)'}
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(selectedPrep.exampleEn)}
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe câu ví dụ
                    </button>
                  )}
                </div>

                <div>
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white">
                    {selectedPrep.prep}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {selectedPrep.meaningVi}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-100">
                  <strong>⚖️ Phân biệt cặp dễ nhầm:</strong> {selectedPrep.contrastNoteVi}
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/75">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    “{selectedPrep.exampleEn}”
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    → {selectedPrep.exampleVi}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* All 21 Preposition Selector Grid */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Chọn nhanh 21 giới từ không gian &amp; chuyển động:
              </h3>
              <div className="flex gap-1.5">
                {(['all', 'static', 'movement'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPrepKindFilter(k)}
                    className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
                      prepKindFilter === k
                        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200'
                        : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    {k === 'all' ? 'Tất cả (21)' : k === 'static' ? 'Vị trí tĩnh' : 'Chuyển động'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {filteredSpatialPreps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDragPos(null);
                    setSelectedPrep(item);
                  }}
                  className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                    selectedPrep.id === item.id
                      ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs dark:border-sky-400/70 dark:bg-sky-500/25 dark:text-sky-100'
                      : 'border-slate-200 bg-white/85 text-slate-700 hover:border-sky-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  {item.prep}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIME AXIS, FIXED COLLOCATIONS & 12-Q REFLEX QUIZ */}
      {activeTab === 'time' && (
        <div className="space-y-6">
          {/* AT / ON / IN Pyramid + Zero-Preposition Shield */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-3xl border border-rose-200/80 bg-white/90 p-4 dark:border-rose-400/35 dark:bg-slate-900/55">
              <span className="rounded-lg bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                AT · Điểm hẹp
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Giờ chính xác (<strong>at 7:30, at noon, at night</strong>), dịp lễ (at Tet), và <strong>at the weekend (UK)</strong>.
              </p>
            </div>
            <div className="rounded-3xl border border-amber-200/80 bg-white/90 p-4 dark:border-amber-400/35 dark:bg-slate-900/55">
              <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                ON · Ngày &amp; Thứ
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Thứ/ngày cụ thể (<strong>on Monday, on May 1st, on my birthday</strong>), và <strong>on the weekend (US)</strong>.
              </p>
            </div>
            <div className="rounded-3xl border border-emerald-200/80 bg-white/90 p-4 dark:border-emerald-400/35 dark:bg-slate-900/55">
              <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                IN · Khoảng dài
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Tháng, mùa, năm, thế kỷ, buổi trong ngày (<strong>in July, in winter, in 2026, in the morning</strong>).
              </p>
            </div>
            <div className="rounded-3xl border border-purple-200/80 bg-purple-50/70 p-4 dark:border-purple-400/40 dark:bg-slate-900/80">
              <span className="inline-flex items-center gap-1 rounded-lg bg-purple-100 px-2.5 py-0.5 text-xs font-black text-purple-800 dark:bg-purple-500/25 dark:text-purple-200">
                <ShieldAlert className="h-3.5 w-3.5" />
                ZERO GIỚI TỪ
              </span>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                KHÔNG dùng in/on/at trước: <strong>last, next, this, every, yesterday, tomorrow, today, tonight</strong>!
              </p>
            </div>
          </div>

          {/* Confusable Time Pairs Switcher */}
          <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              ⚡ Cặp Thời Gian Dễ Nhầm Kinh Điển
            </h2>
            <div className="flex flex-wrap gap-2">
              {CONFUSABLE_TIME_PAIRS.map((pair, idx) => (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => setActivePairIdx(idx)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    activePairIdx === idx
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  {pair.pairTitle}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-sky-200/80 bg-sky-50/55 p-4 dark:border-sky-400/35 dark:bg-slate-800/75">
                <span className="text-base font-black text-sky-800 dark:text-sky-300">
                  {activeTimePair.leftLabel}
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {activeTimePair.leftMeaningVi}
                </p>
                <p className="mt-2 text-xs italic text-slate-600 dark:text-slate-300">
                  “{activeTimePair.leftExampleEn}”
                </p>
              </div>
              <div className="rounded-2xl border border-purple-200/80 bg-purple-50/55 p-4 dark:border-purple-400/35 dark:bg-slate-800/75">
                <span className="text-base font-black text-purple-800 dark:text-purple-300">
                  {activeTimePair.rightLabel}
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {activeTimePair.rightMeaningVi}
                </p>
                <p className="mt-2 text-xs italic text-slate-600 dark:text-slate-300">
                  “{activeTimePair.rightExampleEn}”
                </p>
              </div>
            </div>
            <p className="rounded-xl border border-amber-300/70 bg-amber-50/80 px-3.5 py-2 text-xs font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
              💡 Mẹo nhớ nhanh: {activeTimePair.tipVi}
            </p>
          </div>

          {/* 24 Fixed Prepositions & Zero-Prep Traps */}
          <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                📌 24 Cụm Giới Từ Cố Định &amp; Bẫy KHÔNG Giới Từ
              </h2>
              <div className="flex gap-1.5">
                {(['all', 'fixed', 'zero-prep'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFixedFilter(f)}
                    className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
                      fixedFilter === f
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white/80 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    {f === 'all'
                      ? 'Tất cả (24)'
                      : f === 'fixed'
                        ? 'Cụm cố định'
                        : '🚫 Bẫy không giới từ'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredFixedPreps.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 dark:border-white/10 dark:bg-slate-800/75"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-sm font-black ${
                        item.trapType === 'zero-prep'
                          ? 'text-rose-600 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.expression}
                    </span>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(item.exampleEn)}
                        className="shrink-0 rounded-lg border border-sky-200 bg-sky-50 p-1 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                        title="Nghe ví dụ"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-100">
                    {item.meaningVi}
                  </p>
                  <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                    ⚠️ {item.watchOutVi}
                  </p>
                  <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                    “{item.exampleEn}”
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 12-Question Reflex Quiz */}
          <div className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-emerald-400/35 dark:bg-slate-900/55 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                🎯 Bài Tập Phản Xạ 12 Câu (Thời gian &amp; Cụm cố định)
              </h2>
              <span className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Đúng {timeQuizCorrect} / {TIME_PREP_QUIZ.length}
              </span>
            </div>

            {timeQuizDone ? (
              <div className="space-y-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/75 p-5 text-center dark:border-emerald-400/40 dark:bg-slate-800/75">
                <p className="text-xl font-black text-emerald-800 dark:text-emerald-300">
                  🎉 Hoàn thành 12/12 câu — Đạt {timeQuizCorrect}/{TIME_PREP_QUIZ.length}!
                </p>
                {syncNotice && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncNotice}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setTimeQuizIdx(0);
                    setTimeQuizPicked(null);
                    setTimeQuizCorrect(0);
                    setTimeQuizDone(false);
                    setSyncNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại 12 câu
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
                  <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-300">
                    Câu {timeQuizIdx + 1} / {TIME_PREP_QUIZ.length}
                  </span>
                  <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                    {currentTimeQ.prompt}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {currentTimeQ.options.map((opt, idx) => {
                    const revealed = timeQuizPicked !== null;
                    const isRight = idx === currentTimeQ.correctIndex;
                    const isPicked = timeQuizPicked === idx;
                    let cls =
                      'border-slate-200 bg-white/85 text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                    if (revealed) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                      } else if (isPicked) {
                        cls =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={revealed}
                        onClick={() => {
                          setTimeQuizPicked(idx);
                          if (isRight) setTimeQuizCorrect((c) => c + 1);
                        }}
                        className={`rounded-2xl border-2 px-3 py-3 text-sm font-extrabold transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {timeQuizPicked !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      💡 {currentTimeQ.explanationVi}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (timeQuizIdx + 1 >= TIME_PREP_QUIZ.length) {
                          setTimeQuizDone(true);
                          void recordQuizProgress(
                            timeQuizCorrect,
                            TIME_PREP_QUIZ.length,
                            'Giới từ Thời gian & Cố định'
                          );
                        } else {
                          setTimeQuizIdx((i) => i + 1);
                          setTimeQuizPicked(null);
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      {timeQuizIdx + 1 >= TIME_PREP_QUIZ.length
                        ? 'Hoàn tất 12 câu'
                        : 'Câu tiếp theo'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ADJECTIVE THERMOMETER & INTENSIFIERS */}
      {activeTab === 'thermometer' && (
        <div className="space-y-6">
          {/* Interactive Thermometer + Gradable vs Extreme Showcase */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Visual Thermometer Gauge + Active Pair */}
            <div className="space-y-4 rounded-3xl border border-rose-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  🌡️ Nhiệt Kế Tính Từ (Gradable ↔ Extreme)
                </h2>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                  Mức cực đại {currentGradPair.tempLevel}°
                </span>
              </div>

              {/* Horizontal Gradient Thermometer Bar */}
              <div className="space-y-2 rounded-2xl border border-white/15 bg-gradient-to-r from-sky-950 via-indigo-950 to-rose-950 p-4 text-white">
                <div className="flex justify-between text-[11px] font-extrabold">
                  <span className="text-sky-300">❄️ Gradable ({currentGradPair.gradable})</span>
                  <span className="text-rose-300">🔥 Extreme ({currentGradPair.extreme})</span>
                </div>
                <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500 transition-all duration-500"
                    style={{ width: `${currentGradPair.tempLevel}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-sky-400/40 bg-sky-500/15 p-3">
                    <span className="text-[10px] font-black uppercase text-sky-300">
                      ✅ VERY / REALLY + GRADABLE
                    </span>
                    <p className="mt-1 text-base font-black text-white">
                      {currentGradPair.gradable}{' '}
                      <span className="text-xs font-semibold text-sky-200">
                        ({currentGradPair.gradableVi})
                      </span>
                    </p>
                    <p className="mt-1 text-xs italic text-slate-200">
                      “{currentGradPair.goodGradableEn}”
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3">
                    <span className="text-[10px] font-black uppercase text-rose-300">
                      ✅ ABSOLUTELY / COMPLETELY + EXTREME
                    </span>
                    <p className="mt-1 text-base font-black text-white">
                      {currentGradPair.extreme}{' '}
                      <span className="text-xs font-semibold text-rose-200">
                        ({currentGradPair.extremeVi})
                      </span>
                    </p>
                    <p className="mt-1 text-xs italic text-slate-200">
                      “{currentGradPair.goodExtremeEn}”
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/35 bg-rose-950/60 px-3 py-2 text-xs">
                  <span className="font-bold text-rose-200">
                    ❌ Tránh lỗi: <span className="line-through">“{currentGradPair.commonMistakeEn}”</span>
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(currentGradPair.goodExtremeEn)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe câu chuẩn
                    </button>
                  )}
                </div>
              </div>

              {/* 16 Pair Chips */}
              <div className="flex flex-wrap gap-1.5">
                {GRADABLE_EXTREME_PAIRS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedGradPairIdx(idx)}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                      selectedGradPairIdx === idx
                        ? 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100'
                        : 'border-slate-200 bg-white/85 text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    {p.gradable} → {p.extreme}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Nuance Ladder (fairly < quite < pretty < rather) + UK vs US Switch */}
            <div className="space-y-4 rounded-3xl border border-purple-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  🎚️ Thang Sắc Thái &amp; Bẫy “quite good”
                </h2>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white/85 p-0.5 text-[11px] font-black dark:border-white/10 dark:bg-slate-900/80">
                  <button
                    type="button"
                    onClick={() => setQuiteDialect('UK')}
                    className={`rounded-lg px-2.5 py-1 ${
                      quiteDialect === 'UK'
                        ? 'bg-purple-100 text-purple-900 dark:bg-purple-500/25 dark:text-purple-200'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    🇬🇧 UK
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuiteDialect('US')}
                    className={`rounded-lg px-2.5 py-1 ${
                      quiteDialect === 'US'
                        ? 'bg-purple-100 text-purple-900 dark:bg-purple-500/25 dark:text-purple-200'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    🇺🇸 US
                  </button>
                </div>
              </div>

              {/* UK vs US live readout for "quite good" */}
              <div className="rounded-2xl border border-purple-300/80 bg-purple-50/75 p-4 dark:border-purple-400/40 dark:bg-slate-800/75">
                <p className="text-xs font-black text-purple-800 dark:text-purple-300">
                  “The presentation was quite good.” ({quiteDialect})
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {quiteDialect === 'UK'
                    ? '🇬🇧 Kiểu Anh–Anh: Khá dè dặt (~55%) — “cũng tạm ổn, được được thôi” (thậm chí hơi nhạt so với kỳ vọng!).'
                    : '🇺🇸 Kiểu Anh–Mỹ: Nhiệt tình & mạnh mẽ hơn (~80%) — “rất hay đấy!” (gần bằng really/very good).'}
                </p>
              </div>

              {/* 4-Step Nuance Ladder */}
              <div className="space-y-2 text-xs">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                  <strong className="text-sky-700 dark:text-sky-300">1. fairly (45%):</strong>{' '}
                  Nhẹ, trung tính — <em>a fairly easy exam</em>.
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                  <strong className="text-purple-700 dark:text-purple-300">2. quite (55% UK / 80% US):</strong>{' '}
                  Đi với non-gradable đổi thành <strong>100% completely</strong> (<em>quite impossible, quite right</em>)!
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                  <strong className="text-emerald-700 dark:text-emerald-300">3. pretty (70% · thân mật):</strong>{' '}
                  Hay dùng trong văn nói — <em>a pretty cool idea</em>.
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 dark:border-white/10 dark:bg-slate-800/75">
                  <strong className="text-amber-700 dark:text-amber-300">4. rather (75% · trang trọng / hơi chê):</strong>{' '}
                  Mạnh hơn fairly, hay mang ý chê/bất ngờ — <em>rather a long wait</em>.
                </div>
              </div>

              {/* Article Order Golden Rule */}
              <div className="rounded-2xl border border-emerald-300/80 bg-emerald-50/80 p-3.5 text-xs dark:border-emerald-400/40 dark:bg-emerald-500/15">
                <p className="font-black text-emerald-800 dark:text-emerald-200">
                  📏 Quy tắc vị trí mạo từ “a / an”:
                </p>
                <p className="mt-1 text-slate-800 dark:text-emerald-100">
                  ✅ <strong>quite a</strong> / <strong>rather a</strong> good movie
                  <br />
                  ✅ <strong>a fairly</strong> / <strong>a pretty</strong> good movie
                </p>
              </div>
            </div>
          </div>

          {/* Intensifier Quiz */}
          <div className="space-y-4 rounded-3xl border border-rose-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-rose-400/35 dark:bg-slate-900/55 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                <Flame className="mr-1.5 inline h-5 w-5 text-rose-500" />
                Quiz Sắc Thái Intensifiers ({INTENSIFIER_QUIZ.length} câu)
              </h2>
              <span className="rounded-xl bg-rose-100 px-3 py-1 text-xs font-black text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                Đúng {intQuizCorrect} / {INTENSIFIER_QUIZ.length}
              </span>
            </div>

            {intQuizDone ? (
              <div className="space-y-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/75 p-5 text-center dark:border-emerald-400/40 dark:bg-slate-800/75">
                <p className="text-xl font-black text-emerald-800 dark:text-emerald-300">
                  🏆 Hoàn tất Quiz Nhiệt Kế — Đạt {intQuizCorrect}/{INTENSIFIER_QUIZ.length}!
                </p>
                {syncNotice && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncNotice}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIntQuizIdx(0);
                    setIntQuizPicked(null);
                    setIntQuizCorrect(0);
                    setIntQuizDone(false);
                    setSyncNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại Quiz
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-900/80">
                  <span className="text-[11px] font-black text-rose-600 dark:text-rose-300">
                    Câu {intQuizIdx + 1} / {INTENSIFIER_QUIZ.length}
                  </span>
                  <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                    {currentIntQ.prompt}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {currentIntQ.options.map((opt, idx) => {
                    const revealed = intQuizPicked !== null;
                    const isRight = idx === currentIntQ.correctIndex;
                    const isPicked = intQuizPicked === idx;
                    let cls =
                      'border-slate-200 bg-white/85 text-slate-800 hover:border-rose-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                    if (revealed) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                      } else if (isPicked) {
                        cls =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={revealed}
                        onClick={() => {
                          setIntQuizPicked(idx);
                          if (isRight) setIntQuizCorrect((c) => c + 1);
                        }}
                        className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left text-sm font-extrabold transition ${cls}`}
                      >
                        <span>{opt}</span>
                        {revealed && isRight && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        )}
                        {revealed && isPicked && !isRight && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {intQuizPicked !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/75 p-4 dark:border-amber-400/40 dark:bg-slate-900/80">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                      {currentIntQ.explanationVi}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (intQuizIdx + 1 >= INTENSIFIER_QUIZ.length) {
                          setIntQuizDone(true);
                          void recordQuizProgress(
                            intQuizCorrect,
                            INTENSIFIER_QUIZ.length,
                            'Nhiệt Kế Tính Từ'
                          );
                        } else {
                          setIntQuizIdx((i) => i + 1);
                          setIntQuizPicked(null);
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
                    >
                      {intQuizIdx + 1 >= INTENSIFIER_QUIZ.length
                        ? 'Hoàn tất Quiz'
                        : 'Câu tiếp theo'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

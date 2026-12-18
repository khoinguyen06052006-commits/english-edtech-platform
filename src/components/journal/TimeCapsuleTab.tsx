'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Flame,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  MailOpen,
  Sparkles,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  TimeCapsuleRecord,
  TimeCapsuleSnapshotStats,
  WaxSealColor,
} from '@/infrastructure/queries/journal.queries';
import {
  createTimeCapsuleAction,
  openTimeCapsuleAction,
} from '@/presentation/actions/time-capsule.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';

interface TimeCapsuleTabProps {
  userId: string;
  userDisplayName: string;
  currentSnapshotStats: TimeCapsuleSnapshotStats;
  initialCapsules: TimeCapsuleRecord[];
  dbAvailable: boolean;
}

const UNLOCK_OPTIONS: Array<{ months: 1 | 3 | 6 | 12; label: string; desc: string }> = [
  { months: 1, label: '1 tháng', desc: 'Nhìn lại bước tiến nhanh' },
  { months: 3, label: '3 tháng', desc: 'Một quý bứt phá' },
  { months: 6, label: '6 tháng', desc: 'Nửa năm lột xác' },
  { months: 12, label: '1 năm', desc: 'Hành trình 365 ngày' },
];

const WAX_SEAL_META: Record<
  WaxSealColor,
  {
    label: string;
    fillMain: string;
    fillInner: string;
    ring: string;
    badgeClass: string;
  }
> = {
  crimson: {
    label: 'Đỏ rượu',
    fillMain: '#be123c',
    fillInner: '#9f1239',
    ring: '#fda4af',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
  aurora: {
    label: 'Ngọc cực quang',
    fillMain: '#059669',
    fillInner: '#047857',
    ring: '#6ee7b7',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  antique: {
    label: 'Vàng cổ',
    fillMain: '#b45309',
    fillInner: '#92400e',
    ring: '#fde68a',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  midnight: {
    label: 'Tím đêm',
    fillMain: '#6d28d9',
    fillInner: '#5b21b6',
    ring: '#ddd6fe',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
};

const STARTER_PROMPTS = [
  {
    label: '🎯 Mục tiêu lớn nhất',
    text: 'Dear Future Me, right now my biggest English goal is to speak confidently without translating in my head. Today I still hesitate on some expressions, so I wonder how smoothly you express yourself now!',
  },
  {
    label: '🌱 Niềm tự hào hôm nay',
    text: 'Dear Future Me, I am writing this letter to remember how proud I felt when I stayed consistent with my daily study routine. No matter how busy life gets, remember why we started this journey.',
  },
  {
    label: '✈️ Ước mơ & Trải nghiệm',
    text: 'Dear Future Me, by the time you break this wax seal, I hope you can watch a whole movie without subtitles and enjoy a real conversation with a new friend abroad!',
  },
];

const CEFR_RANK: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

function WaxSealSvg({
  color,
  size = 44,
  cracked = false,
}: {
  color: WaxSealColor;
  size?: number;
  cracked?: boolean;
}) {
  const palette = WAX_SEAL_META[color];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 drop-shadow-md"
      aria-hidden="true"
    >
      {/* Scalloped wax outer blob */}
      <path
        d="M32 4 C38 4, 41 8, 46 9 C52 10, 56 15, 56 21 C56 26, 60 28, 60 33 C60 39, 55 42, 54 47 C53 53, 47 56, 42 56 C37 56, 35 60, 30 60 C24 60, 22 55, 17 54 C11 53, 8 47, 9 41 C9 36, 4 34, 4 29 C4 23, 9 21, 10 15 C11 9, 17 7, 22 8 C26 8, 28 4, 32 4 Z"
        fill={palette.fillMain}
      />
      <circle
        cx="32"
        cy="32"
        r="19"
        fill={palette.fillInner}
        stroke={palette.ring}
        strokeWidth="1.8"
        strokeDasharray={cracked ? '4 3' : undefined}
      />
      {/* Embossed star/quill monogram */}
      <path
        d="M32 20 L34.8 28.4 L43.5 28.4 L36.4 33.5 L39.1 42 L32 36.8 L24.9 42 L27.6 33.5 L20.5 28.4 L29.2 28.4 Z"
        fill={palette.ring}
        opacity="0.92"
      />
      {cracked && (
        <path
          d="M21 15 L30 30 L26 37 L41 51"
          fill="none"
          stroke="#0f172a"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function playSealStampSound(ctx: AudioContext, variant: 'seal' | 'break') {
  const now = ctx.currentTime;
  if (variant === 'seal') {
    // Soft deep wax press thump + warm chime
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(523.25, now + 0.14);
    chime.frequency.exponentialRampToValueAtTime(783.99, now + 0.32);
    cg.gain.setValueAtTime(0.001, now + 0.14);
    cg.gain.linearRampToValueAtTime(0.08, now + 0.18);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    chime.connect(cg);
    cg.connect(ctx.destination);
    chime.start(now + 0.14);
    chime.stop(now + 0.52);
  } else {
    // Wax snap + gentle ascending open chord
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }
}

function formatDateVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function daysRemaining(unlockIso: string, nowMs: number): number {
  const diff = new Date(unlockIso).getTime() - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function TimeCapsuleTab({
  userId,
  userDisplayName,
  currentSnapshotStats,
  initialCapsules,
  dbAvailable,
}: TimeCapsuleTabProps) {
  const storageKey = `linguacore_time_capsules_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [unlockMonths, setUnlockMonths] = useState<1 | 3 | 6 | 12>(3);
  const [sealColor, setSealColor] = useState<WaxSealColor>('aurora');
  const [isSealing, setIsSealing] = useState(false);
  const [stampAnimating, setStampAnimating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [capsules, setCapsules] = useState<TimeCapsuleRecord[]>(initialCapsules);
  const [liveCefr, setLiveCefr] = useState<CEFRLevel>(
    currentSnapshotStats.cefrLevel
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [activeOpenedId, setActiveOpenedId] = useState<string>('demo-sample-capsule');

  // Pre-opened sample demo capsule so learner can immediately experience side-by-side comparison
  const demoSampleCapsule = useMemo<TimeCapsuleRecord>(() => {
    const pastDate = new Date();
    pastDate.setMonth(pastDate.getMonth() - 3);
    const unlockPast = new Date();
    unlockPast.setDate(unlockPast.getDate() - 2);
    const oldWords = Math.max(0, currentSnapshotStats.masteredWords - 120);
    const oldStreak = Math.max(1, currentSnapshotStats.longestStreak - 7);
    const oldCefr: CEFRLevel =
      CEFR_RANK[liveCefr] > 1
        ? ((['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[])[
            CEFR_RANK[liveCefr] - 2
          ] ?? 'A2')
        : 'A1';

    return {
      id: 'demo-sample-capsule',
      title: 'Thư mẫu trải nghiệm — Gửi chính mình sau 90 ngày kiên trì',
      content: `Dear Future ${userDisplayName},\n\nThree months ago I promised myself to show up for just 10 minutes a day instead of waiting for perfection. Back then, reading a full English article without pausing felt intimidating, and my vocabulary felt so small.\n\nLook at the comparison table next to this letter — every tiny Flashcard review and short journal entry really added up. Keep going, you are doing better than you think!`,
      sealColor: 'antique',
      createdAt: pastDate.toISOString(),
      unlockAt: unlockPast.toISOString(),
      openedAt: unlockPast.toISOString(),
      snapshotStats: {
        masteredWords: oldWords,
        longestStreak: oldStreak,
        cefrLevel: oldCefr,
      },
      source: 'demo',
    };
  }, [
    currentSnapshotStats.longestStreak,
    currentSnapshotStats.masteredWords,
    liveCefr,
    userDisplayName,
  ]);

  const effectiveCurrentStats = useMemo<TimeCapsuleSnapshotStats>(
    () => ({
      masteredWords: currentSnapshotStats.masteredWords,
      longestStreak: currentSnapshotStats.longestStreak,
      cefrLevel: liveCefr,
    }),
    [
      currentSnapshotStats.longestStreak,
      currentSnapshotStats.masteredWords,
      liveCefr,
    ]
  );

  // Merge localStorage capsules & placement test CEFR on mount
  useEffect(() => {
    setNowMs(Date.now());
    try {
      const placementRaw = window.localStorage.getItem(
        `linguacore_placement_result_${userId}`
      );
      if (placementRaw) {
        const parsed = JSON.parse(placementRaw) as {
          estimatedCefr?: string;
          cefrLevel?: string;
        };
        const candidate = (
          parsed.estimatedCefr ??
          parsed.cefrLevel ??
          ''
        ).toUpperCase() as CEFRLevel;
        if (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(candidate)) {
          setLiveCefr(candidate);
        }
      }

      const rawLocal = window.localStorage.getItem(storageKey);
      if (rawLocal) {
        const localItems = JSON.parse(rawLocal) as TimeCapsuleRecord[];
        if (Array.isArray(localItems) && localItems.length > 0) {
          setCapsules((prev) => {
            const byId = new Map<string, TimeCapsuleRecord>();
            prev.forEach((c) => byId.set(c.id, c));
            localItems.forEach((c) => {
              if (!byId.has(c.id)) byId.set(c.id, c);
            });
            return Array.from(byId.values()).sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      }
    } catch {
      // Ignore storage errors safely
    }

    return () => stop();
  }, [storageKey, stop, userId]);

  const persistLocalCapsules = useCallback(
    (nextList: TimeCapsuleRecord[]) => {
      try {
        const localOnly = nextList.filter((c) => c.source === 'local');
        window.localStorage.setItem(storageKey, JSON.stringify(localOnly));
      } catch {
        // Ignore storage quota errors
      }
    },
    [storageKey]
  );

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

  const handleSealLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSealing) return;
    if (!title.trim() || !content.trim()) {
      setFeedback({
        type: 'error',
        text: 'Hãy điền cả tiêu đề và nội dung bức thư tiếng Anh trước khi đóng dấu sáp nhé!',
      });
      return;
    }

    setIsSealing(true);
    setFeedback(null);
    setStampAnimating(true);

    const ctx = getAudioCtx();
    if (ctx) {
      playSealStampSound(ctx, 'seal');
    }

    try {
      const res = await createTimeCapsuleAction({
        title,
        content,
        sealColor,
        unlockMonths,
        snapshotStats: effectiveCurrentStats,
      });

      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error });
        setStampAnimating(false);
        return;
      }

      setCapsules((prev) => {
        const next = [res.capsule, ...prev];
        persistLocalCapsules(next);
        return next;
      });

      setTitle('');
      setContent('');
      setFeedback({
        type: 'success',
        text: `Đã đóng dấu sáp "${WAX_SEAL_META[sealColor].label}" và niêm phong thành công! Bức thư sẽ mở khóa vào ngày ${formatDateVi(res.capsule.unlockAt)}.`,
      });
    } finally {
      window.setTimeout(() => setStampAnimating(false), 650);
      setIsSealing(false);
    }
  };

  const handleUnsealLetter = async (cap: TimeCapsuleRecord) => {
    setOpeningId(cap.id);
    const ctx = getAudioCtx();
    if (ctx) {
      playSealStampSound(ctx, 'break');
    }

    const res = await openTimeCapsuleAction(cap.id);
    const openedAt = res.ok ? res.openedAt : new Date().toISOString();

    setCapsules((prev) => {
      const next = prev.map((item) =>
        item.id === cap.id ? { ...item, openedAt } : item
      );
      persistLocalCapsules(next);
      return next;
    });
    setActiveOpenedId(cap.id);
    setOpeningId(null);
  };

  const allCapsules = useMemo(
    () => [...capsules, demoSampleCapsule],
    [capsules, demoSampleCapsule]
  );

  const activeOpenedCapsule = useMemo(
    () =>
      allCapsules.find((c) => c.id === activeOpenedId && Boolean(c.openedAt)) ??
      demoSampleCapsule,
    [activeOpenedId, allCapsules, demoSampleCapsule]
  );

  const wordsDelta =
    effectiveCurrentStats.masteredWords -
    activeOpenedCapsule.snapshotStats.masteredWords;
  const streakDelta =
    effectiveCurrentStats.longestStreak -
    activeOpenedCapsule.snapshotStats.longestStreak;

  return (
    <div className="space-y-6">
      {!dbAvailable && (
        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200">
          Kệ thư đang chạy chế độ lưu cục bộ an toàn trên trình duyệt (chạy file{' '}
          <code className="rounded bg-amber-200/60 px-1 py-0.5 font-mono dark:bg-amber-500/20">
            supabase/migrations/0008_time_capsules.sql
          </code>{' '}
          trên Supabase SQL Editor để đồng bộ thư niêm phong đa thiết bị).
        </div>
      )}

      {/* 1. WRITE & SEAL TIME CAPSULE COMPOSER */}
      <form
        onSubmit={(e) => void handleSealLetter(e)}
        className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-0.5 text-[11px] font-extrabold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
              <Mail className="h-3.5 w-3.5" />
              TIME CAPSULE · NIÊM PHONG CHỈ SỐ HÔM NAY
            </span>
            <h2 className="text-lg font-black text-slate-900 dark:text-white sm:text-xl">
              ✉️ Viết Bức Thư Tiếng Anh Gửi Chính Mình Tương Lai
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Hệ thống tự động chụp lại chỉ số hiện tại (
              <strong>{effectiveCurrentStats.masteredWords} từ đã thuộc</strong> ·{' '}
              <strong>Streak kỷ lục {effectiveCurrentStats.longestStreak} ngày</strong> ·{' '}
              <strong>CEFR {effectiveCurrentStats.cefrLevel}</strong>) để so sánh khi mở thư!
            </p>
          </div>
          <div
            className={`transition-transform duration-500 ${
              stampAnimating ? 'scale-125 -rotate-12' : 'scale-100 rotate-0'
            }`}
          >
            <WaxSealSvg color={sealColor} size={56} />
          </div>
        </div>

        {/* 3 Starter Prompt Chips */}
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            Bí ý tưởng? Chạm để chèn mẫu câu mở đầu:
          </p>
          <div className="flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => {
                  setContent((prev) =>
                    prev.trim() ? `${prev.trimEnd()}\n\n${sp.text}` : sp.text
                  );
                }}
                className="rounded-xl border border-amber-300/80 bg-amber-50/85 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200"
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Title & Letter Body */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor="capsule-title"
              className="mb-1.5 block text-xs font-extrabold text-slate-700 dark:text-slate-200"
            >
              Tiêu đề phong thư
            </label>
            <input
              id="capsule-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Dear Future Me after 3 months of English..."
              className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none dark:border-white/10 dark:bg-slate-900/80 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="capsule-content"
              className="mb-1.5 block text-xs font-extrabold text-slate-700 dark:text-slate-200"
            >
              Nội dung bức thư tiếng Anh
            </label>
            <textarea
              id="capsule-content"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a heartfelt English letter to your future self..."
              className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none dark:border-white/10 dark:bg-slate-900/80 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Unlock Duration + 4 SVG Wax Seal Pickers */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-200">
              <CalendarClock className="h-4 w-4 text-indigo-500" />
              Chọn thời điểm mở khóa
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {UNLOCK_OPTIONS.map((opt) => (
                <button
                  key={opt.months}
                  type="button"
                  onClick={() => setUnlockMonths(opt.months)}
                  className={`rounded-xl border p-2.5 text-center transition ${
                    unlockMonths === opt.months
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-100'
                      : 'border-slate-200 bg-white/80 text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                  }`}
                >
                  <span className="block text-xs font-black">{opt.label}</span>
                  <span className="mt-0.5 block text-[10px] opacity-80">
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-200">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Chọn màu dấu sáp SVG
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['crimson', 'aurora', 'antique', 'midnight'] as WaxSealColor[]).map(
                (col) => {
                  const meta = WAX_SEAL_META[col];
                  const active = sealColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSealColor(col)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition ${
                        active
                          ? meta.badgeClass
                          : 'border-slate-200 bg-white/80 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                      }`}
                    >
                      <WaxSealSvg color={col} size={32} />
                      <span className="text-[11px] font-extrabold">
                        {meta.label}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sau khi niêm phong, nội dung thư sẽ được khóa kín đến đúng ngày hẹn mở!
          </p>
          <button
            type="submit"
            disabled={isSealing}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
          >
            {isSealing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            Đóng dấu &amp; Niêm phong
          </button>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
              feedback.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      {/* 2. LETTER SHELF (LOCKED, READY-TO-OPEN & OPENED) */}
      <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            📬 Kệ Thư Thời Gian ({allCapsules.length} phong thư)
          </h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Gồm {capsules.length} thư của bạn + 1 thư mẫu xem trước
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {allCapsules.map((cap) => {
            const leftDays = daysRemaining(cap.unlockAt, nowMs);
            const isUnlocked = leftDays === 0;
            const isOpened = Boolean(cap.openedAt);
            const isSelected = activeOpenedCapsule.id === cap.id;

            return (
              <div
                key={cap.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                  isUnlocked && !isOpened
                    ? 'animate-pulse border-amber-400 bg-amber-50/70 shadow-md dark:border-amber-400/70 dark:bg-amber-500/15'
                    : isSelected && isOpened
                      ? 'border-emerald-400 bg-emerald-50/60 dark:border-emerald-400/60 dark:bg-emerald-500/15'
                      : 'border-slate-200/80 bg-white/85 dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <WaxSealSvg
                    color={cap.sealColor}
                    size={44}
                    cracked={isOpened}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${WAX_SEAL_META[cap.sealColor].badgeClass}`}
                      >
                        Dấu {WAX_SEAL_META[cap.sealColor].label}
                      </span>
                      {cap.source === 'demo' && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200">
                          Thư mẫu trải nghiệm
                        </span>
                      )}
                      {cap.source === 'local' && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                          Lưu cục bộ
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white">
                      {cap.title}
                    </h4>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Viết ngày {formatDateVi(cap.createdAt)} · Hẹn mở{' '}
                      {formatDateVi(cap.unlockAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-white/10">
                  {!isUnlocked ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      <Lock className="h-3.5 w-3.5 text-amber-500" />
                      Đang niêm phong · Còn {leftDays} ngày
                    </span>
                  ) : !isOpened ? (
                    <>
                      <span className="text-xs font-extrabold text-amber-700 dark:text-amber-300">
                        ✨ Đã đến hạn mở khóa!
                      </span>
                      <button
                        type="button"
                        disabled={openingId === cap.id}
                        onClick={() => void handleUnsealLetter(cap)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-amber-600"
                      >
                        <MailOpen className="h-3.5 w-3.5" />
                        Phá dấu sáp &amp; Mở thư
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <MailOpen className="h-3.5 w-3.5" />
                        Đã phá dấu sáp
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveOpenedId(cap.id)}
                        className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        {isSelected ? 'Đang đọc bên dưới' : 'Đọc & So sánh'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. SIDE-BY-SIDE READER & SNAPSHOT vs CURRENT STATS COMPARISON */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-emerald-400/30 dark:bg-slate-900/55 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <WaxSealSvg color={activeOpenedCapsule.sealColor} size={42} cracked />
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {activeOpenedCapsule.source === 'demo'
                  ? 'TRẢI NGHIỆM SO SÁNH (THƯ MẪU)'
                  : 'THƯ ĐÃ MỞ KHÓA'}
              </span>
              <h3 className="text-base font-black text-slate-900 dark:text-white sm:text-lg">
                {activeOpenedCapsule.title}
              </h3>
            </div>
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={() => speak(activeOpenedCapsule.content)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Nghe đọc lại lá thư
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Old Letter Paper */}
          <article className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-5 dark:border-white/10 dark:bg-slate-800/75 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
              <span>Ngày viết: {formatDateVi(activeOpenedCapsule.createdAt)}</span>
              <span>
                Mở khóa:{' '}
                {formatDateVi(
                  activeOpenedCapsule.openedAt ?? activeOpenedCapsule.unlockAt
                )}
              </span>
            </div>
            <p className="whitespace-pre-wrap font-serif text-sm leading-7 text-slate-800 dark:text-slate-100 sm:text-base">
              {activeOpenedCapsule.content}
            </p>
          </article>

          {/* Right: Snapshot vs Current Growth Comparison Table */}
          <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-5 dark:border-white/10 dark:bg-slate-900/80 lg:col-span-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                So Sánh Bạn Lúc Viết vs Hiện Tại
              </h4>
            </div>

            <div className="space-y-2.5">
              {/* Metric 1: Mastered Words */}
              <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-emerald-500" />
                    Số từ đã thuộc
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      wordsDelta >= 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {wordsDelta >= 0 ? `+${wordsDelta} từ` : `${wordsDelta} từ`}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400">Lúc viết</span>
                    <span className="text-lg font-black text-slate-600 dark:text-slate-300">
                      {activeOpenedCapsule.snapshotStats.masteredWords}
                    </span>
                  </div>
                  <span className="text-sm font-black text-emerald-500">→</span>
                  <div className="text-right">
                    <span className="block text-[10px] text-emerald-600 dark:text-emerald-300">
                      Hiện tại
                    </span>
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-300">
                      {effectiveCurrentStats.masteredWords}
                    </span>
                  </div>
                </div>
              </div>

              {/* Metric 2: Longest Streak */}
              <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    Chuỗi Streak kỷ lục
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                    {streakDelta >= 0 ? `+${streakDelta} ngày` : `${streakDelta} ngày`}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400">Lúc viết</span>
                    <span className="text-lg font-black text-slate-600 dark:text-slate-300">
                      {activeOpenedCapsule.snapshotStats.longestStreak} ngày
                    </span>
                  </div>
                  <span className="text-sm font-black text-amber-500">→</span>
                  <div className="text-right">
                    <span className="block text-[10px] text-amber-600 dark:text-amber-300">
                      Hiện tại
                    </span>
                    <span className="text-xl font-black text-amber-600 dark:text-amber-300">
                      {effectiveCurrentStats.longestStreak} ngày
                    </span>
                  </div>
                </div>
              </div>

              {/* Metric 3: Estimated CEFR */}
              <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-purple-500" />
                    Bậc CEFR ước tính
                  </span>
                  {CEFR_RANK[effectiveCurrentStats.cefrLevel] >
                    CEFR_RANK[activeOpenedCapsule.snapshotStats.cefrLevel] && (
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                      Thăng bậc! 🎉
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="block text-[10px] text-slate-400">Lúc viết</span>
                    <span className="text-lg font-black text-slate-600 dark:text-slate-300">
                      {activeOpenedCapsule.snapshotStats.cefrLevel}
                    </span>
                  </div>
                  <span className="text-sm font-black text-purple-500">→</span>
                  <div className="text-right">
                    <span className="block text-[10px] text-purple-600 dark:text-purple-300">
                      Hiện tại
                    </span>
                    <span className="text-xl font-black text-purple-600 dark:text-purple-300">
                      {effectiveCurrentStats.cefrLevel}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

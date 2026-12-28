'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Sparkles, Sprout, Star } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

export const STUDY_CAT_VISIBLE_STORAGE_KEY = 'linguacore_study_cat_visible';
export const STUDY_CAT_EVENT = 'linguacore:study-cat-pref-updated';

export type CatEvolutionLevel = 1 | 2 | 3 | 4;

export interface CatEvolutionStage {
  level: CatEvolutionLevel;
  title: string;
  subtitle: string;
  minWords: number;
  nextThreshold: number | null;
  furPrimary: string;
  furSecondary: string;
  badgeClass: string;
}

export const CAT_EVOLUTION_STAGES: CatEvolutionStage[] = [
  {
    level: 1,
    title: 'Mèo Ngủ Gật',
    subtitle: 'Đang làm quen với những từ vựng đầu tiên',
    minWords: 0,
    nextThreshold: 50,
    furPrimary: '#fdba74',
    furSecondary: '#ffedd5',
    badgeClass:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  {
    level: 2,
    title: 'Mèo Đeo Kính',
    subtitle: 'Chăm chỉ ghi nhớ từ vựng & cấu trúc mỗi ngày',
    minWords: 50,
    nextThreshold: 200,
    furPrimary: '#fb923c',
    furSecondary: '#fff7ed',
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200',
  },
  {
    level: 3,
    title: 'Mèo Học Giả',
    subtitle: 'Vốn từ dày dạn, tự tin đọc hiểu & giao tiếp',
    minWords: 200,
    nextThreshold: 600,
    furPrimary: '#cbd5e1',
    furSecondary: '#f8fafc',
    badgeClass:
      'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  {
    level: 4,
    title: 'Mèo Bản Xứ',
    subtitle: 'Bậc thầy ngôn ngữ · Phản xạ tự nhiên như người bản xứ',
    minWords: 600,
    nextThreshold: null,
    furPrimary: '#fcd34d',
    furSecondary: '#fef9c3',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
];

export function resolveCatEvolution(wordsCount: number): {
  stage: CatEvolutionStage;
  progressPercent: number;
  wordsToNext: number;
} {
  const safeWords = Math.max(0, Math.floor(wordsCount));
  let stage = CAT_EVOLUTION_STAGES[0];
  for (let i = CAT_EVOLUTION_STAGES.length - 1; i >= 0; i -= 1) {
    if (safeWords >= CAT_EVOLUTION_STAGES[i].minWords) {
      stage = CAT_EVOLUTION_STAGES[i];
      break;
    }
  }

  if (stage.nextThreshold === null) {
    return { stage, progressPercent: 100, wordsToNext: 0 };
  }

  const span = Math.max(1, stage.nextThreshold - stage.minWords);
  const progress = Math.min(
    100,
    Math.max(0, Math.round(((safeWords - stage.minWords) / span) * 100))
  );
  return {
    stage,
    progressPercent: progress,
    wordsToNext: Math.max(0, stage.nextThreshold - safeWords),
  };
}

export function loadStudyCatVisible(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(STUDY_CAT_VISIBLE_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveStudyCatVisible(visible: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STUDY_CAT_VISIBLE_STORAGE_KEY,
      visible ? 'true' : 'false'
    );
    window.dispatchEvent(new Event(STUDY_CAT_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSeasonalAccessoryLabel(month: number): string {
  if (month === 0) return 'Phong cách tối giản tập trung';
  if (month === 12) return 'Mũ Noel & Khăn len mùa đông';
  if (month === 1 || month === 2) return 'Cành đào Tết & Khăn đỏ may mắn';
  if (month === 3 || month === 4) return 'Hoa anh đào mùa xuân';
  if (month >= 5 && month <= 7) return 'Kính râm biển mùa hè';
  if (month === 8 || month === 9) return 'Khăn len thu ấm áp';
  if (month === 10) return 'Nón phù thủy Halloween';
  return 'Khăn hổ phách mùa tri ân';
}

export interface StudyCatCompanionProps {
  /** Total learned / mastered + reviewed words from SM-2 */
  totalWords: number;
  reviewedToday: number;
  dailyWordGoal: number;
  unlockedAccessories?: string[];
  compact?: boolean;
  /** Always render even if user toggled off on Dashboard (e.g., preview inside Profile) */
  forceVisible?: boolean;
  /** Optional Focus Study Room state: studying while timer runs, resting/sleeping during break */
  studyMood?: 'studying' | 'resting';
}

export function StudyCatCompanion({
  totalWords,
  reviewedToday,
  dailyWordGoal,
  unlockedAccessories = [],
  compact = false,
  forceVisible = false,
  studyMood,
}: StudyCatCompanionProps) {
  const { activeTheme } = useExperiencePreferences();
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setVisible(loadStudyCatVisible());
    const sync = () => setVisible(loadStudyCatVisible());
    window.addEventListener(STUDY_CAT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(STUDY_CAT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const { stage, progressPercent, wordsToNext } = useMemo(
    () => resolveCatEvolution(totalWords),
    [totalWords]
  );

  const month = activeTheme.month ?? 0;
  const goalDone = dailyWordGoal > 0 && reviewedToday >= dailyWordGoal;
  const seasonalLabel = getSeasonalAccessoryLabel(month);
  const hasSpecialCrown = unlockedAccessories.includes('golden-crown');
  const hasAuroraHalo = unlockedAccessories.includes('aurora-halo');

  if (mounted && !visible && !forceVisible) {
    return null;
  }

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-md transition-all dark:border-white/10 dark:bg-slate-900/55 ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Animated Evolving SVG Study Cat */}
        <div
          className={`relative mx-auto flex shrink-0 items-center justify-center rounded-2xl border border-slate-200/70 bg-gradient-to-br from-sky-50 via-white to-amber-50/80 dark:border-white/10 dark:from-slate-800/90 dark:via-slate-900/90 dark:to-indigo-950/70 sm:mx-0 ${
            compact ? 'h-24 w-24' : 'h-28 w-28 sm:h-32 sm:w-32'
          }`}
        >
          {goalDone && (
            <span className="pointer-events-none absolute -right-1.5 -top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          )}

          <svg
            viewBox="0 0 140 140"
            className={`h-full w-full p-1.5 ${
              goalDone ? 'animate-bounce' : ''
            }`}
            role="img"
            aria-label={`Bạn đồng hành ${stage.title} cấp ${stage.level}`}
          >
            {/* Optional Aurora Halo unlocked from Lucky Chest */}
            {(hasAuroraHalo || stage.level === 4) && (
              <ellipse
                cx="70"
                cy="20"
                rx="22"
                ry="5"
                fill="none"
                stroke="#34d399"
                strokeWidth="3"
                opacity="0.85"
              />
            )}

            {/* Body */}
            <ellipse
              cx="70"
              cy="112"
              rx="32"
              ry="22"
              fill={stage.furPrimary}
            />
            <ellipse
              cx="70"
              cy="115"
              rx="18"
              ry="14"
              fill={stage.furSecondary}
            />

            {/* Ears */}
            <polygon points="36,54 45,26 62,44" fill={stage.furPrimary} />
            <polygon points="41,49 47,33 56,44" fill="#fda4af" />
            <polygon points="104,54 95,26 78,44" fill={stage.furPrimary} />
            <polygon points="99,49 93,33 84,44" fill="#fda4af" />

            {/* Head */}
            <circle cx="70" cy="68" r="34" fill={stage.furPrimary} />
            {/* Forehead stripes */}
            <path
              d="M64 38 L66 47 M70 36 L70 46 M76 38 L74 47"
              stroke="#9a3412"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.45"
            />
            {/* Cheeks */}
            <ellipse cx="49" cy="76" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.7" />
            <ellipse cx="91" cy="76" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.7" />

            {/* Eyes based on Evolution Level or Focus Study Room Mood */}
            {studyMood === 'resting' || (stage.level === 1 && studyMood !== 'studying') ? (
              <>
                {/* Sleepy closed curved eyes + Zzz */}
                <path
                  d="M52 67 Q57 72 62 67"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M78 67 Q83 72 88 67"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <text
                  x="104"
                  y="36"
                  fontSize="12"
                  fontWeight="800"
                  fill="#6366f1"
                >
                  Zzz
                </text>
              </>
            ) : (
              <>
                <circle cx="57" cy="66" r="5" fill="#0f172a" />
                <circle cx="55.5" cy="64.5" r="1.8" fill="#ffffff" />
                <circle cx="83" cy="66" r="5" fill="#0f172a" />
                <circle cx="81.5" cy="64.5" r="1.8" fill="#ffffff" />
              </>
            )}

            {/* Open miniature book when actively studying in Focus Study Room */}
            {studyMood === 'studying' && (
              <g>
                <path
                  d="M44 114 Q57 109 70 115 L70 131 Q57 125 44 130 Z"
                  fill="#f8fafc"
                  stroke="#6366f1"
                  strokeWidth="2"
                />
                <path
                  d="M96 114 Q83 109 70 115 L70 131 Q83 125 96 130 Z"
                  fill="#f1f5f9"
                  stroke="#6366f1"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Nose & Smile */}
            <polygon points="67,74 73,74 70,78" fill="#fb7185" />
            <path
              d={
                goalDone
                  ? 'M62 81 Q70 89 78 81'
                  : 'M63 80 Q66.5 84 70 80 Q73.5 84 77 80'
              }
              fill="none"
              stroke="#1e293b"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            {/* Whiskers */}
            <g stroke="#475569" strokeWidth="1.6" strokeLinecap="round" opacity="0.7">
              <line x1="30" y1="70" x2="44" y2="72" />
              <line x1="29" y1="77" x2="44" y2="77" />
              <line x1="110" y1="70" x2="96" y2="72" />
              <line x1="111" y1="77" x2="96" y2="77" />
            </g>

            {/* Lv.2+ Study Glasses (unless Summer Sunglasses override) */}
            {stage.level >= 2 && !(month >= 5 && month <= 7) && (
              <g stroke="#334155" strokeWidth="2.4" fill="rgba(255,255,255,0.22)">
                <circle cx="57" cy="66" r="9" />
                <circle cx="83" cy="66" r="9" />
                <line x1="66" y1="66" x2="74" y2="66" />
              </g>
            )}

            {/* Lv.3 Scholar Graduation Cap (when no Santa/Witch hat overlaps) */}
            {stage.level >= 3 && month !== 12 && month !== 10 && (
              <g>
                <polygon points="70,18 98,30 70,40 42,30" fill="#1e293b" />
                <rect x="55" y="34" width="30" height="8" rx="3" fill="#334155" />
                <line x1="94" y1="31" x2="98" y2="45" stroke="#f59e0b" strokeWidth="2.5" />
                <circle cx="98" cy="46" r="3" fill="#f59e0b" />
              </g>
            )}

            {/* Lv.4 or Unlocked Golden Crown */}
            {(stage.level === 4 || hasSpecialCrown) && month !== 12 && month !== 10 && (
              <polygon
                points="55,34 59,20 70,29 81,20 85,34"
                fill="#facc15"
                stroke="#d97706"
                strokeWidth="1.6"
              />
            )}

            {/* SEASONAL ACCESSORIES BY MONTH (1–12) */}
            {/* Month 12: Santa Hat + Winter Scarf */}
            {month === 12 && (
              <g>
                <path d="M44 43 Q70 8 98 40 Z" fill="#ef4444" />
                <rect x="42" y="38" width="56" height="9" rx="4.5" fill="#ffffff" />
                <circle cx="98" cy="24" r="6" fill="#ffffff" />
                <rect x="44" y="92" width="52" height="10" rx="5" fill="#dc2626" />
                <rect x="78" y="96" width="11" height="20" rx="4" fill="#16a34a" />
              </g>
            )}

            {/* Months 1-2: Tết Blossom & Lucky Red Collar */}
            {(month === 1 || month === 2) && (
              <g>
                <circle cx="96" cy="40" r="6.5" fill="#fb7185" />
                <circle cx="104" cy="46" r="5" fill="#facc15" />
                <circle cx="96" cy="40" r="2.2" fill="#fef08a" />
                <rect x="46" y="93" width="48" height="8" rx="4" fill="#ef4444" />
                <circle cx="70" cy="100" r="4.5" fill="#facc15" />
              </g>
            )}

            {/* Months 3-4: Spring Sakura Hairpin */}
            {(month === 3 || month === 4) && (
              <g>
                <circle cx="95" cy="42" r="5" fill="#f9a8d4" />
                <circle cx="102" cy="47" r="4.5" fill="#fbcfe8" />
                <circle cx="92" cy="49" r="4.5" fill="#f472b6" />
                <circle cx="96" cy="46" r="2.2" fill="#fef08a" />
              </g>
            )}

            {/* Months 5-7: Summer Cool Sunglasses */}
            {month >= 5 && month <= 7 && (
              <g>
                <rect x="45" y="59" width="22" height="13" rx="4" fill="#0f172a" />
                <rect x="73" y="59" width="22" height="13" rx="4" fill="#0f172a" />
                <line x1="67" y1="64" x2="73" y2="64" stroke="#0f172a" strokeWidth="3" />
                <line x1="48" y1="62" x2="54" y2="68" stroke="#38bdf8" strokeWidth="1.8" opacity="0.8" />
                <line x1="76" y1="62" x2="82" y2="68" stroke="#38bdf8" strokeWidth="1.8" opacity="0.8" />
              </g>
            )}

            {/* Months 8-9 & 11: Autumn Cozy Scarf */}
            {(month === 8 || month === 9 || month === 11) && (
              <g>
                <rect x="44" y="92" width="52" height="10" rx="5" fill="#d97706" />
                <rect x="52" y="96" width="11" height="19" rx="4" fill="#b45309" />
              </g>
            )}

            {/* Month 10: Halloween Witch Hat */}
            {month === 10 && (
              <g>
                <ellipse cx="70" cy="40" rx="34" ry="7" fill="#581c87" />
                <polygon points="48,39 70,8 92,39" fill="#6b21a8" />
                <rect x="53" y="33" width="34" height="5" fill="#f97316" />
                <rect x="66" y="32" width="8" height="7" fill="#facc15" />
              </g>
            )}
          </svg>
        </div>

        {/* Companion Info & EXP Progress */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${stage.badgeClass}`}
              >
                <Award className="h-3 w-3" />
                Lv.{stage.level} · {stage.title}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
                {activeTheme.emoji} {seasonalLabel}
              </span>
            </div>

            {goalDone && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Xong mục tiêu ngày!
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {studyMood === 'studying'
              ? '📖 Đang tập trung học bài cùng bạn — giữ vững nhịp Pomodoro nhé!'
              : studyMood === 'resting'
                ? '💤 Đang cuộn tròn chợp mắt nghỉ giải lao... Nhớ đứng dậy uống nước!'
                : stage.subtitle}
          </p>

          {/* EXP Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                <Star className="h-3.5 w-3.5 text-amber-500" />
                Kinh nghiệm: {totalWords.toLocaleString('vi-VN')} từ đã học/thuộc
              </span>
              <span className="text-indigo-600 dark:text-indigo-300">
                {stage.nextThreshold !== null
                  ? `Còn ${wordsToNext} từ lên Lv.${stage.level + 1}`
                  : 'Cấp tối đa Lv.4!'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/85 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-500 to-indigo-500 transition-all duration-700"
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
          </div>

          {unlockedAccessories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-bold">Phụ kiện hiếm đã mở:</span>
              {unlockedAccessories.map((acc) => (
                <span
                  key={acc}
                  className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200"
                >
                  ✨ {acc}
                </span>
              ))}
            </div>
          )}

          <div className="pt-1">
            <Link
              href="/cat-garden"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/90 bg-emerald-50/90 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
            >
              <Sprout className="h-3.5 w-3.5" strokeWidth={1.75} />
              Thăm Khu vườn Mèo & Đổi Cá Thưởng →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

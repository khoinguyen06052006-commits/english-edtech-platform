'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Atom,
  Award,
  Blocks,
  BookOpen,
  CheckSquare,
  Clock,
  Compass,
  Crosshair,
  Disc3,
  Ear,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Film,
  Gamepad2,
  Gavel,
  GitBranch,
  Globe,
  GraduationCap,
  Grid3X3,
  Hash,
  Headphones,
  Landmark,
  Layers,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  Mic,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Puzzle,
  Quote,
  Radio,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Sprout,
  Star,
  Swords,
  Target,
  Telescope,
  Timer,
  Users,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  HubAccentTone,
  HubIconName,
  HubToolItem,
} from '@/shared/constants/hub-catalog';

export const HUB_ICON_MAP: Record<HubIconName, LucideIcon> = {
  Atom,
  Award,
  Blocks,
  BookOpen,
  CheckSquare,
  Compass,
  Crosshair,
  Disc3,
  Ear,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Film,
  Gamepad2,
  Gavel,
  GitBranch,
  Globe,
  GraduationCap,
  Grid3X3,
  Hash,
  Headphones,
  Landmark,
  Layers,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  Mic,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Puzzle,
  Quote,
  Radio,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Sprout,
  Swords,
  Target,
  Telescope,
  Timer,
  Users,
  Waves,
  Wrench,
  Zap,
};

const ACCENT_ICON_BOX: Record<HubAccentTone, string> = {
  emerald:
    'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  sky: 'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300',
  indigo:
    'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  amber:
    'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
  rose: 'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300',
};

const ACCENT_CEFR_PILL: Record<HubAccentTone, string> = {
  emerald:
    'border-emerald-200/80 bg-emerald-50/90 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200',
  sky: 'border-sky-200/80 bg-sky-50/90 text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200',
  indigo:
    'border-indigo-200/80 bg-indigo-50/90 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200',
  amber:
    'border-amber-200/80 bg-amber-50/90 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200',
  rose: 'border-rose-200/80 bg-rose-50/90 text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200',
};

export interface HubToolCardProps {
  tool: HubToolItem;
  pinned: boolean;
  onTogglePin: (toolId: string) => void;
  onOpen?: (toolId: string) => void;
  extraMeta?: string | null;
  highlightBadge?: string | null;
}

export function HubToolCard({
  tool,
  pinned,
  onTogglePin,
  onOpen,
  extraMeta,
  highlightBadge,
}: HubToolCardProps) {
  const Icon = HUB_ICON_MAP[tool.iconName] ?? Sparkles;

  return (
    <article className="lc-surface-3 group relative flex flex-col justify-between p-4 transition hover:-translate-y-0.5">
      {/* Top Row: Icon + Pills + Pin Button */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ACCENT_ICON_BOX[tool.accentTone]}`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>

          <div className="flex items-center gap-1.5">
            {highlightBadge && (
              <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                {highlightBadge}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTogglePin(tool.id);
              }}
              aria-pressed={pinned}
              aria-label={pinned ? `Bỏ ghim ${tool.title}` : `Ghim ${tool.title}`}
              title={pinned ? 'Bỏ ghim khỏi đầu trang' : 'Ghim lên đầu trang'}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition active:scale-[0.96] ${
                pinned
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:border-amber-300 hover:text-amber-700 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-amber-400/40 dark:hover:text-amber-200'
              }`}
            >
              <Star
                className={`h-3 w-3 ${pinned ? 'fill-amber-500 text-amber-500 dark:fill-amber-300 dark:text-amber-300' : ''}`}
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline">{pinned ? 'Đã ghim' : 'Ghim'}</span>
            </button>
          </div>
        </div>

        <Link
          href={tool.href}
          onClick={() => onOpen?.(tool.id)}
          className="mt-3 block focus-visible:outline-none"
        >
          <h3 className="font-heading text-sm font-bold text-slate-900 transition group-hover:text-emerald-700 sm:text-[15px] dark:text-slate-50 dark:group-hover:text-emerald-300">
            {tool.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {tool.whenToUseVi}
          </p>
        </Link>
      </div>

      {/* Footer Row: CEFR + Estimated Minutes + Open Arrow */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${ACCENT_CEFR_PILL[tool.accentTone]}`}
          >
            {tool.cefrRange}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-600 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300">
            <Clock className="h-2.5 w-2.5" strokeWidth={1.75} />~{tool.estimatedMinutes}p
          </span>
          {extraMeta && (
            <span className="rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
              {extraMeta}
            </span>
          )}
        </div>

        <Link
          href={tool.href}
          onClick={() => onOpen?.(tool.id)}
          aria-label={`Mở ${tool.title}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
        >
          <span>Mở</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            strokeWidth={1.75}
          />
        </Link>
      </div>
    </article>
  );
}

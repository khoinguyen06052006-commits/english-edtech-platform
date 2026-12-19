'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Star } from 'lucide-react';
import { HUB_ICON_MAP } from '@/presentation/components/hub/HubToolCard';
import { getHubToolById, HubId, HubToolItem } from '@/shared/constants/hub-catalog';

export interface HubPinnedRecentBarProps {
  hub: HubId;
  pinnedIds: string[];
  recentIds: string[];
  mounted: boolean;
  onOpen?: (toolId: string) => void;
}

export function HubPinnedRecentBar({
  hub,
  pinnedIds,
  recentIds,
  mounted,
  onOpen,
}: HubPinnedRecentBarProps) {
  if (!mounted) return null;

  const pinnedTools = pinnedIds
    .map((id) => getHubToolById(id))
    .filter((item): item is HubToolItem => Boolean(item && item.hub === hub));

  const recentTools = recentIds
    .map((id) => getHubToolById(id))
    .filter(
      (item): item is HubToolItem =>
        Boolean(item && item.hub === hub && !pinnedIds.includes(item.id))
    )
    .slice(0, 4);

  if (pinnedTools.length === 0 && recentTools.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Đã ghim và mở gần đây"
      className="lc-surface-2 flex flex-wrap items-center gap-x-5 gap-y-2.5 px-4 py-3"
    >
      {pinnedTools.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500 dark:fill-amber-300 dark:text-amber-300" strokeWidth={1.75} />
            Đã ghim:
          </span>
          {pinnedTools.map((tool) => {
            const Icon = HUB_ICON_MAP[tool.iconName];
            return (
              <Link
                key={`pin-${tool.id}`}
                href={tool.href}
                onClick={() => onOpen?.(tool.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/85 dark:text-slate-100 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" strokeWidth={1.75} />
                <span className="max-w-[160px] truncate">{tool.title}</span>
              </Link>
            );
          })}
        </div>
      )}

      {recentTools.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
            Gần đây:
          </span>
          {recentTools.map((tool) => {
            const Icon = HUB_ICON_MAP[tool.iconName];
            return (
              <Link
                key={`recent-${tool.id}`}
                href={tool.href}
                onClick={() => onOpen?.(tool.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 active:scale-[0.98] dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" strokeWidth={1.75} />
                <span className="max-w-[160px] truncate">{tool.title}</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Gift,
  Layers,
  Loader2,
  Snowflake,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  COLLECTIBLE_REWARDS_CATALOG,
  DailyActivitySnapshot,
  LuckyChestReward,
  MAX_STREAK_FREEZE_TICKETS,
  StoredQuestState,
  buildDailyQuestsForDate,
  loadLocalQuestState,
  saveLocalQuestState,
} from '@/domain/gamification/daily-quests';
import { claimDailyQuestChestAction } from '@/presentation/actions/quests.actions';
import { Button } from '@/presentation/components/ui/button';

export interface DailyQuestsPanelProps {
  userId: string;
  snapshot: DailyActivitySnapshot;
  initialServerQuestState?: {
    chestClaimedDate: string | null;
    streakFreezeTickets: number;
    unlockedRewards: string[];
  } | null;
  onUnlockedRewardsChange?: (rewards: string[]) => void;
}

export function DailyQuestsPanel({
  userId,
  snapshot,
  initialServerQuestState = null,
  onUnlockedRewardsChange,
}: DailyQuestsPanelProps) {
  const [questState, setQuestState] = useState<StoredQuestState>(() => ({
    questDate: snapshot.dateStr,
    chestClaimedDate: initialServerQuestState?.chestClaimedDate ?? null,
    streakFreezeTickets: initialServerQuestState?.streakFreezeTickets ?? 0,
    unlockedRewards: initialServerQuestState?.unlockedRewards ?? [],
    lastReward: null,
  }));

  const [isOpeningChest, setIsOpeningChest] = useState(false);
  const [revealedReward, setRevealedReward] = useState<LuckyChestReward | null>(
    null
  );
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    const local = loadLocalQuestState(userId, snapshot.dateStr);
    const merged: StoredQuestState = {
      questDate: snapshot.dateStr,
      chestClaimedDate:
        initialServerQuestState?.chestClaimedDate ?? local.chestClaimedDate,
      streakFreezeTickets: Math.max(
        initialServerQuestState?.streakFreezeTickets ?? 0,
        local.streakFreezeTickets
      ),
      unlockedRewards: Array.from(
        new Set([
          ...(initialServerQuestState?.unlockedRewards ?? []),
          ...local.unlockedRewards,
        ])
      ),
      lastReward: local.lastReward,
    };
    setQuestState(merged);
    onUnlockedRewardsChange?.(merged.unlockedRewards);
  }, [userId, snapshot.dateStr, initialServerQuestState, onUnlockedRewardsChange]);

  const quests = useMemo(() => buildDailyQuestsForDate(snapshot), [snapshot]);
  const completedCount = quests.filter((q) => q.completed).length;
  const allCompleted = completedCount === quests.length;
  const chestAlreadyClaimedToday =
    questState.chestClaimedDate === snapshot.dateStr;

  const handleOpenChest = async () => {
    if (!allCompleted || chestAlreadyClaimedToday || isOpeningChest) return;
    setIsOpeningChest(true);
    setClaimError(null);

    const res = await claimDailyQuestChestAction({
      todayStr: snapshot.dateStr,
      currentState: questState,
    });
    setIsOpeningChest(false);

    if (!res.ok) {
      setClaimError(res.error);
      return;
    }

    setQuestState(res.nextState);
    setRevealedReward(res.reward);
    saveLocalQuestState(userId, res.nextState);
    onUnlockedRewardsChange?.(res.nextState.unlockedRewards);
  };

  const unlockedCollectionMeta = useMemo(
    () =>
      COLLECTIBLE_REWARDS_CATALOG.filter((item) =>
        questState.unlockedRewards.includes(item.rewardKey)
      ),
    [questState.unlockedRewards]
  );

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Trophy className="h-3 w-3" />
              Nhiệm vụ hằng ngày ({completedCount}/3)
            </span>
            <span
              title="Vé tự động bảo vệ chuỗi ngày học nếu bạn lỡ nghỉ đúng 1 ngày"
              className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-extrabold text-cyan-800 dark:border-cyan-400/40 dark:bg-cyan-500/20 dark:text-cyan-200"
            >
              <Snowflake className="h-3 w-3" />
              Vé Streak Freeze: {questState.streakFreezeTickets}/
              {MAX_STREAK_FREEZE_TICKETS}
            </span>
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
            🎯 Hoàn thành 3/3 nhiệm vụ để mở Rương May Mắn
          </h2>
        </div>

        {/* Lucky Chest Action */}
        <Button
          type="button"
          disabled={!allCompleted || chestAlreadyClaimedToday || isOpeningChest}
          onClick={() => void handleOpenChest()}
          className={`rounded-2xl font-extrabold transition-all ${
            allCompleted && !chestAlreadyClaimedToday
              ? 'animate-pulse bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-lg hover:scale-[1.02]'
              : chestAlreadyClaimedToday
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border border-slate-200 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-400'
          }`}
        >
          {isOpeningChest ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : chestAlreadyClaimedToday ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Gift className="h-4 w-4" />
          )}
          {chestAlreadyClaimedToday
            ? 'Đã nhận Rương hôm nay ✓'
            : allCompleted
            ? '🎁 Mở Rương May Mắn!'
            : `Khóa (${completedCount}/3)`}
        </Button>
      </div>

      {/* Reward Celebration Reveal */}
      {revealedReward && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 p-4 shadow-sm dark:border-amber-400/50 dark:bg-gradient-to-r dark:from-amber-950/50 dark:via-slate-900/90 dark:to-emerald-950/40">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/25 text-2xl">
              {revealedReward.badgeEmoji}
            </span>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                🎉 Phần thưởng Rương May Mắn!
              </p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {revealedReward.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {revealedReward.description}
              </p>
            </div>
          </div>
          <Sparkles className="h-5 w-5 text-amber-500" />
        </div>
      )}

      {claimError && (
        <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {claimError}
        </p>
      )}

      {/* 3 Quest Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {quests.map((quest) => {
          const Icon =
            quest.iconKey === 'flashcards'
              ? Layers
              : quest.iconKey === 'reading'
              ? BookOpen
              : Gamepad2;
          const pct = Math.min(
            100,
            Math.round((quest.current / Math.max(1, quest.target)) * 100)
          );
          return (
            <div
              key={quest.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                quest.completed
                  ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/45 dark:bg-emerald-500/15'
                  : 'border-slate-200/80 bg-white/80 dark:border-white/10 dark:bg-slate-800/75'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      quest.completed
                        ? 'bg-emerald-500 text-white'
                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    }`}
                  >
                    {quest.completed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                    {quest.current}/{quest.target}
                  </span>
                </div>

                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {quest.title}
                </h3>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {quest.description}
                </p>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-900/80">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      quest.completed ? 'bg-emerald-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {quest.completed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã hoàn thành!
                  </span>
                ) : (
                  <Link
                    href={quest.href}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
                  >
                    {quest.ctaLabel}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unlocked Rare Rewards Strip */}
      {unlockedCollectionMeta.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] dark:border-white/10">
          <span className="font-bold text-slate-500 dark:text-slate-400">
            Bộ sưu tập đã mở khóa:
          </span>
          {unlockedCollectionMeta.map((item) => (
            <span
              key={item.id}
              title={item.description}
              className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 font-bold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
            >
              <span>{item.badgeEmoji}</span>
              <span>{item.title.replace(/^(Phụ kiện Mèo:|Meme Mèo Hiếm:)\s*/, '')}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

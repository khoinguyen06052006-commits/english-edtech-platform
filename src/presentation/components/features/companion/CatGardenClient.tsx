'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CloudUpload,
  Coins,
  Gift,
  Lock,
  Sparkles,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CatGardenRoomSvg } from '@/components/gamification/CatGardenRoomSvg';
import {
  CAT_GARDEN_ITEMS,
  CAT_GARDEN_STAGES,
  CAT_GARDEN_STORAGE_KEY,
  CatGardenLearningMetrics,
  CatGardenSavedState,
  computeLearningRewards,
  createDefaultCatGardenState,
  GARDEN_SLOT_LABELS,
  GardenSlotId,
  purchaseGardenItem,
  resolveCatGardenStage,
  sanitizeCatGardenState,
  toggleEquipGardenItem,
} from '@/domain/gamification/cat-garden-state';
import { createSupabaseBrowserClient } from '@/infrastructure/supabase/client';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { PageHeader } from '@/presentation/components/shared/PageHeader';

interface CatGardenClientProps {
  userId: string;
  displayName: string;
  serverMetrics: {
    totalMasteredCards: number;
    currentStreak: number;
    studyDaysCount: number;
    totalCardsReviewed: number;
  };
  initialCloudState: unknown;
}

const SLOTS_ORDER: GardenSlotId[] = [
  'window',
  'furniture',
  'plant-lamp',
  'cat-accessory',
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function CatGardenClient({
  userId,
  displayName,
  serverMetrics,
  initialCloudState,
}: CatGardenClientProps) {
  const [state, setState] = useState<CatGardenSavedState>(() =>
    sanitizeCatGardenState(initialCloudState)
  );
  const [activeSlot, setActiveSlot] = useState<GardenSlotId>('cat-accessory');
  const [localBonuses, setLocalBonuses] = useState({
    timeboxCompleted: 0,
    quizBestScoreSum: 0,
  });
  const [soundMuted, setSoundMuted] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const storageKey = `${CAT_GARDEN_STORAGE_KEY}_${userId}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const localParsed = sanitizeCatGardenState(JSON.parse(raw));
        setState((prev) => {
          // Merge unlocked items safely so neither cloud nor local progress is lost
          const mergedUnlocked = Array.from(
            new Set([...prev.unlockedIds, ...localParsed.unlockedIds])
          );
          const mergedCheckins = Array.from(
            new Set([
              ...prev.claimedCheckinDates,
              ...localParsed.claimedCheckinDates,
            ])
          ).slice(-90);
          return {
            unlockedIds: mergedUnlocked,
            equipped: localParsed.equipped,
            spentFish: Math.max(prev.spentFish, localParsed.spentFish),
            claimedCheckinDates: mergedCheckins,
          };
        });
      }

      // Read lightweight local achievements (Timebox + lab high scores)
      const readInt = (k: string) => {
        const val = Number.parseInt(window.localStorage.getItem(k) ?? '0', 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      };
      const timeboxCompleted = readInt('linguacore_timebox_completed_v1');
      const quizBestScoreSum =
        readInt('linguacore_verb_patterns_highscore_v1') +
        readInt('linguacore_reported_studio_highscore_v1') +
        readInt('linguacore_what_if_lab_highscore_v1') +
        readInt('linguacore_accent_atlas_highscore_v1');
      setLocalBonuses({ timeboxCompleted, quizBestScoreSum });
    } catch {
      // Ignore storage read failures
    }
  }, [storageKey]);

  const persistLocal = (next: CatGardenSavedState) => {
    setState(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const metrics: CatGardenLearningMetrics = useMemo(
    () => ({
      ...serverMetrics,
      ...localBonuses,
    }),
    [localBonuses, serverMetrics]
  );

  const evolution = useMemo(
    () => resolveCatGardenStage(metrics.totalMasteredCards),
    [metrics.totalMasteredCards]
  );

  const rewards = useMemo(
    () => computeLearningRewards(metrics, state.claimedCheckinDates.length),
    [metrics, state.claimedCheckinDates.length]
  );

  const availableFish = Math.max(0, rewards.totalEarnedFish - state.spentFish);
  const todayIso = getTodayIso();
  const hasClaimedToday = state.claimedCheckinDates.includes(todayIso);

  const handleClaimDailyBonus = () => {
    if (hasClaimedToday) return;
    const next: CatGardenSavedState = {
      ...state,
      claimedCheckinDates: [...state.claimedCheckinDates, todayIso].slice(-90),
    };
    persistLocal(next);
    triggerSkyPulse('gold');
    setStatusMsg('Đã nhận +25 Cá Thưởng điểm danh Khu vườn hôm nay!');
  };

  const handleBuyOrEquip = (itemId: string) => {
    setStatusMsg(null);
    if (state.unlockedIds.includes(itemId)) {
      const next = toggleEquipGardenItem(state, itemId);
      persistLocal(next);
      return;
    }

    const res = purchaseGardenItem(state, itemId, rewards.totalEarnedFish);
    if (!res.ok) {
      setStatusMsg(res.reason);
      return;
    }
    persistLocal(res.nextState);
    triggerSkyPulse('emerald');
    const item = CAT_GARDEN_ITEMS.find((i) => i.id === itemId);
    setStatusMsg(`Đã đổi và trang bị "${item?.nameVi ?? 'vật phẩm'}" trong phòng!`);
  };

  const handleSyncToCloud = async () => {
    if (syncing) return;
    setSyncing(true);
    setStatusMsg(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        data: { cat_garden_v1: state },
      });
      if (error) {
        setStatusMsg(`Chưa đồng bộ được lên đám mây: ${error.message}`);
      } else {
        setStatusMsg('Đã lưu bố cục phòng Mèo vào hồ sơ tài khoản của bạn!');
      }
    } catch {
      setStatusMsg('Không thể kết nối máy chủ lúc này — dữ liệu vẫn an toàn trên máy.');
    } finally {
      setSyncing(false);
    }
  };

  const slotItems = useMemo(
    () => CAT_GARDEN_ITEMS.filter((item) => item.slot === activeSlot),
    [activeSlot]
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        badge="Khu Vườn Tiến Hóa · A1 → C2"
        badgeIcon={Sprout}
        title={`Khu Vườn Mèo Đồng Hành của ${displayName}`}
        description="Mỗi thẻ từ vựng thuộc sâu, chuỗi ngày học và bài luyện hoàn thành đều quy đổi thành Cá Thưởng để trang trí phòng học cho Mèo (0 tiền thật)."
        breadcrumbs={[
          { label: 'Khám phá', href: '/explore' },
          { label: 'Khu vườn Mèo' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2 dark:border-amber-400/35 dark:bg-amber-500/15">
              <Coins
                className="h-4 w-4 text-amber-600 dark:text-amber-300"
                strokeWidth={1.75}
              />
              <div className="leading-tight">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-800/80 dark:text-amber-200/80">
                  Cá Thưởng
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-amber-950 dark:text-amber-100">
                  {availableFish.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200/90 bg-emerald-50/90 px-3.5 py-2 dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <Sprout
                className="h-4 w-4 text-emerald-700 dark:text-emerald-300"
                strokeWidth={1.75}
              />
              <div className="leading-tight">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-800/80 dark:text-emerald-200/80">
                  Hạt Mầm
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-950 dark:text-emerald-100">
                  {rewards.seedsEarned.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>
          </div>
        }
      />

      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-100"
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-[11px] underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Room + Evolution Progress */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="lc-surface-1 space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                Phòng Học Tương Tác Trực Tiếp
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundMuted((m) => !m)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  {soundMuted ? (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {soundMuted ? 'Đang tắt tiếng' : 'Tiếng meo'}
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleSyncToCloud()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <CloudUpload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {syncing ? 'Đang đồng bộ...' : 'Lưu lên tài khoản'}
                </button>
              </div>
            </div>

            <CatGardenRoomSvg
              stage={evolution.stage}
              equipped={state.equipped}
              soundMuted={soundMuted}
            />
          </div>

          {/* 6-Stage Evolution Ladder A1 -> C2 */}
          <section className="lc-surface-2 space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Lộ Trình Tiến Hóa Mèo ({evolution.stage.cefr} · {evolution.stage.titleVi})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {evolution.stage.subtitleVi}
                </p>
              </div>
              <button
                type="button"
                disabled={hasClaimedToday}
                onClick={handleClaimDailyBonus}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  hasClaimedToday
                    ? 'bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    : 'bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950'
                }`}
              >
                <Gift className="h-3.5 w-3.5" strokeWidth={1.75} />
                {hasClaimedToday ? 'Đã nhận quà hôm nay' : 'Nhận +25 Cá hôm nay'}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-200">
                  Đã thuộc/học:{' '}
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                    {metrics.totalMasteredCards.toLocaleString('vi-VN')}
                  </span>{' '}
                  thẻ từ vựng
                </span>
                <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {evolution.stage.nextThreshold !== null
                    ? `Còn ${evolution.cardsToNext} thẻ lên bậc tiếp theo`
                    : 'Đạt đỉnh Học Giả C2!'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 transition-all duration-500"
                  style={{ width: `${Math.max(5, evolution.progressPercent)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {CAT_GARDEN_STAGES.map((st, idx) => {
                const reached = idx <= evolution.stageIndex;
                return (
                  <div
                    key={st.cefr}
                    className={`rounded-xl border p-2 text-center ${
                      reached
                        ? 'border-emerald-300/90 bg-emerald-50/90 dark:border-emerald-400/35 dark:bg-emerald-500/15'
                        : 'border-slate-200/80 bg-white/60 opacity-65 dark:border-white/10 dark:bg-slate-900/50'
                    }`}
                  >
                    <span className="block font-mono text-xs font-black text-slate-900 dark:text-slate-50">
                      {st.cefr}
                    </span>
                    <span className="block truncate text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      {st.titleVi}
                    </span>
                    <span className="block font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                      {st.minCards}+ thẻ
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Reward Shop + Fish Breakdown */}
        <div className="space-y-4 lg:col-span-5">
          <section className="lc-surface-2 space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Cửa Hàng Đổi Thưởng Học Tập
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {state.unlockedIds.length}/{CAT_GARDEN_ITEMS.length} vật phẩm đã mở · Bấm để đổi hoặc bật/tắt trang bị
                </p>
              </div>
              <Award className="h-5 w-5 text-amber-500" strokeWidth={1.75} />
            </div>

            {/* 4 Slot Filter Tabs */}
            <div className="grid grid-cols-2 gap-1.5">
              {SLOTS_ORDER.map((slot) => {
                const active = activeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setActiveSlot(slot)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950'
                        : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {GARDEN_SLOT_LABELS[slot]}
                  </button>
                );
              })}
            </div>

            {/* Items List */}
            <div className="space-y-2.5">
              {slotItems.map((item) => {
                const owned = state.unlockedIds.includes(item.id);
                const equipped = state.equipped[item.slot] === item.id;
                const canAfford = availableFish >= item.costFish;

                return (
                  <div
                    key={item.id}
                    className={`lc-surface-3 flex items-center justify-between gap-3 p-3.5 transition ${
                      equipped
                        ? 'border-emerald-500/80 dark:border-emerald-400/60'
                        : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                          {item.nameVi}
                        </h3>
                        {equipped && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                            Đang bày
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                        {item.descriptionVi}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyOrEquip(item.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        owned
                          ? equipped
                            ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200'
                            : 'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950'
                          : canAfford
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {owned ? (
                        equipped ? (
                          'Cất đi'
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Trang bị
                          </>
                        )
                      ) : (
                        <>
                          {canAfford ? (
                            <Coins className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                          <span className="font-mono tabular-nums">
                            {item.costFish}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Transparent Fish Coin Sources */}
          <section className="lc-surface-2 space-y-2.5 p-4 text-xs">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-50">
              Nguồn Cá Thưởng từ tiến độ học thật
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="lc-surface-3 p-2.5">
                <span className="block text-slate-500 dark:text-slate-400">
                  Từ vựng đã thuộc/học
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  +{rewards.breakdown.fromMastered} Cá
                </span>
              </div>
              <div className="lc-surface-3 p-2.5">
                <span className="block text-slate-500 dark:text-slate-400">
                  Chuỗi {metrics.currentStreak} ngày Streak
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-amber-700 dark:text-amber-300">
                  +{rewards.breakdown.fromStreak} Cá
                </span>
              </div>
              <div className="lc-surface-3 p-2.5">
                <span className="block text-slate-500 dark:text-slate-400">
                  Ngày học ({metrics.studyDaysCount} ngày)
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-sky-700 dark:text-sky-300">
                  +{rewards.breakdown.fromStudyDays} Cá
                </span>
              </div>
              <div className="lc-surface-3 p-2.5">
                <span className="block text-slate-500 dark:text-slate-400">
                  Quà khởi đầu & Điểm danh
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                  +{rewards.breakdown.starterGift + rewards.breakdown.fromCheckins} Cá
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

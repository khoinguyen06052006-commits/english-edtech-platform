'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  CheckCircle2,
  Compass,
  Heart,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  QUEST_CAMPAIGNS,
  QUEST_ITEM_META,
  QuestCampaign,
  QuestChoice,
  QuestItemId,
} from '@/shared/constants/quest-story-campaigns';

interface QuestStoryClientProps {
  userId: string;
  userDisplayName: string;
}

interface CampaignCheckpoint {
  nodeId: string;
  hp: number;
  confidence: number;
  inventory: QuestItemId[];
  correctCount: number;
  totalCount: number;
}

function InventoryItemSvg({ id }: { id: QuestItemId }) {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
      {id === 'oyster-card' && (
        <>
          <rect x="6" y="10" width="24" height="16" rx="3" fill="#0284c7" />
          <circle cx="14" cy="18" r="3.5" fill="#bae6fd" />
          <rect x="20" y="15" width="7" height="2" rx="1" fill="#fde047" />
        </>
      )}
      {id === 'raincoat' && (
        <path d="M18 7 L26 13 L23 29 L13 29 L10 13 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
      )}
      {id === 'power-bank' && (
        <>
          <rect x="11" y="8" width="14" height="20" rx="3" fill="#10b981" />
          <path d="M19 12 L15 19 L19 19 L17 25" fill="none" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {id === 'spare-ticket' && (
        <>
          <rect x="6" y="11" width="24" height="14" rx="2" fill="#f59e0b" />
          <line x1="12" y1="15" x2="24" y2="15" stroke="#0f172a" strokeWidth="2" />
          <line x1="12" y1="20" x2="20" y2="20" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {id === 'hot-coffee' && (
        <>
          <path d="M11 13 L25 13 L23 28 L13 28 Z" fill="#b45309" stroke="#fde68a" strokeWidth="1.4" />
          <rect x="10" y="10" width="16" height="3.5" rx="1.5" fill="#f8fafc" />
        </>
      )}
      {id === 'signature-pen' && (
        <path d="M10 26 L24 10 L27 13 L13 28 L9 29 Z" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.2" />
      )}
      {id === 'portfolio' && (
        <>
          <rect x="8" y="10" width="20" height="18" rx="3" fill="#6366f1" />
          <line x1="12" y1="16" x2="24" y2="16" stroke="#e0e7ff" strokeWidth="2" />
          <line x1="12" y1="21" x2="20" y2="21" stroke="#e0e7ff" strokeWidth="2" />
        </>
      )}
      {id === 'visitor-pass' && (
        <>
          <rect x="10" y="9" width="16" height="20" rx="3" fill="#ec4899" />
          <circle cx="18" cy="16" r="3" fill="#fdf2f8" />
          <rect x="13" y="22" width="10" height="2.5" rx="1" fill="#fde047" />
        </>
      )}
    </svg>
  );
}

export function QuestStoryClient({
  userId,
  userDisplayName,
}: QuestStoryClientProps) {
  const endingsKey = `linguacore_quest_endings_${userId}`;

  const [campaignId, setCampaignId] = useState<'london-fog' | 'manhattan-interview'>(
    'london-fog'
  );
  const activeCampaign: QuestCampaign =
    QUEST_CAMPAIGNS.find((c) => c.id === campaignId) ?? QUEST_CAMPAIGNS[0]!;

  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: activeCampaign.dialect,
    rate: 0.94,
  });

  const [nodeId, setNodeId] = useState<string>(activeCampaign.startNodeId);
  const [hp, setHp] = useState(100);
  const [confidence, setConfidence] = useState(50);
  const [inventory, setInventory] = useState<QuestItemId[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const [lastOutcome, setLastOutcome] = useState<{
    choice: QuestChoice;
    grantedItem?: QuestItemId;
  } | null>(null);
  const [unlockedEndings, setUnlockedEndings] = useState<string[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const checkpointKey = `linguacore_quest_checkpoint_${userId}_${campaignId}`;

  // Load unlocked endings on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(endingsKey);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setUnlockedEndings(
            parsed.filter((v): v is string => typeof v === 'string')
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return () => stop();
  }, [endingsKey, stop]);

  // Load campaign checkpoint whenever switching campaigns
  useEffect(() => {
    setLastOutcome(null);
    setSyncMessage(null);
    try {
      const raw = window.localStorage.getItem(checkpointKey);
      if (raw) {
        const cp = JSON.parse(raw) as CampaignCheckpoint;
        if (cp && cp.nodeId && activeCampaign.nodes[cp.nodeId]) {
          setNodeId(cp.nodeId);
          setHp(Math.max(0, Math.min(100, cp.hp ?? 100)));
          setConfidence(Math.max(0, Math.min(100, cp.confidence ?? 50)));
          setInventory(Array.isArray(cp.inventory) ? cp.inventory : []);
          setCorrectCount(cp.correctCount ?? 0);
          setTotalCount(cp.totalCount ?? 0);
          return;
        }
      }
    } catch {
      // Fallback to start
    }
    setNodeId(activeCampaign.startNodeId);
    setHp(100);
    setConfidence(50);
    setInventory([]);
    setCorrectCount(0);
    setTotalCount(0);
  }, [activeCampaign, checkpointKey]);

  const saveCheckpoint = useCallback(
    (cp: CampaignCheckpoint) => {
      try {
        window.localStorage.setItem(checkpointKey, JSON.stringify(cp));
      } catch {
        // Ignore storage quota errors
      }
    },
    [checkpointKey]
  );

  const currentNode =
    activeCampaign.nodes[nodeId] ?? activeCampaign.nodes[activeCampaign.startNodeId]!;

  const handleChoose = (choice: QuestChoice) => {
    if (lastOutcome) return;
    if (choice.requiredItem && !inventory.includes(choice.requiredItem)) return;

    const nextHp = Math.max(0, Math.min(100, hp + choice.hpDelta));
    const nextConf = Math.max(0, Math.min(100, confidence + choice.confidenceDelta));
    const nextInv =
      choice.grantItem && !inventory.includes(choice.grantItem)
        ? [...inventory, choice.grantItem]
        : inventory;
    const nextCorrect = correctCount + (choice.isGrammarCorrect ? 1 : 0);
    const nextTotal = totalCount + 1;

    setHp(nextHp);
    setConfidence(nextConf);
    setInventory(nextInv);
    setCorrectCount(nextCorrect);
    setTotalCount(nextTotal);
    setLastOutcome({
      choice,
      grantedItem:
        choice.grantItem && !inventory.includes(choice.grantItem)
          ? choice.grantItem
          : undefined,
    });

    saveCheckpoint({
      nodeId: choice.nextNodeId,
      hp: nextHp,
      confidence: nextConf,
      inventory: nextInv,
      correctCount: nextCorrect,
      totalCount: nextTotal,
    });
  };

  const handleAdvanceScene = async () => {
    if (!lastOutcome) return;
    const nextId = lastOutcome.choice.nextNodeId;
    const targetNode = activeCampaign.nodes[nextId];
    setNodeId(nextId);
    setLastOutcome(null);

    if (targetNode?.ending) {
      const endingId = targetNode.ending.id;
      setUnlockedEndings((prev) => {
        if (prev.includes(endingId)) return prev;
        const next = [...prev, endingId];
        try {
          window.localStorage.setItem(endingsKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });

      const acc =
        totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
      try {
        const res = await recordTargetRangeSessionAction({
          correctCount: Math.max(1, correctCount),
          totalCount: Math.max(1, totalCount),
          accuracyPercent: acc,
          totalScore: confidence * 10 + hp * 5,
        });
        if (res.ok) {
          setSyncMessage(
            'Đã lưu thành tích chiến dịch Text-RPG vào nhật ký học hôm nay!'
          );
        }
      } catch {
        // Non-blocking sync
      }
    }
  };

  const handleRestartCampaign = () => {
    stop();
    setNodeId(activeCampaign.startNodeId);
    setHp(100);
    setConfidence(50);
    setInventory([]);
    setCorrectCount(0);
    setTotalCount(0);
    setLastOutcome(null);
    setSyncMessage(null);
    saveCheckpoint({
      nodeId: activeCampaign.startNodeId,
      hp: 100,
      confidence: 50,
      inventory: [],
      correctCount: 0,
      totalCount: 0,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
            <Trophy className="h-3.5 w-3.5" />
            Bộ sưu tập Ending: {unlockedEndings.length} / 6
          </span>
          <button
            type="button"
            onClick={handleRestartCampaign}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Chơi lại từ đầu
          </button>
        </div>
      </div>

      {/* Campaign Switcher */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {QUEST_CAMPAIGNS.map((camp) => {
          const active = camp.id === campaignId;
          return (
            <button
              key={camp.id}
              type="button"
              onClick={() => setCampaignId(camp.id)}
              className={`rounded-3xl border-2 p-4 text-left transition ${
                active
                  ? 'border-emerald-500 bg-emerald-50/75 shadow-md dark:border-emerald-400/70 dark:bg-emerald-500/20'
                  : 'border-slate-200 bg-white/85 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-900/55'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                  {camp.dialect === 'en-GB' ? '🇬🇧 UK · ' : '🇺🇸 US · '}
                  {camp.cefrLevel}
                </span>
                {active && (
                  <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    Đang chơi
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-base font-black text-slate-900 dark:text-white">
                {camp.titleVi}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                {camp.subtitleVi}
              </p>
            </button>
          );
        })}
      </div>

      {/* LIVE RPG HUD: HP, Confidence & SVG Inventory */}
      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 md:grid-cols-12">
        {/* HP Bar */}
        <div className="space-y-1 md:col-span-3">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300">
              <Heart className="h-4 w-4 fill-current" />
              HP
            </span>
            <span className="text-slate-900 dark:text-white">{hp} / 100</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
              style={{ width: `${hp}%` }}
            />
          </div>
        </div>

        {/* Confidence Bar */}
        <div className="space-y-1 md:col-span-3">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
              <Sparkles className="h-4 w-4" />
              Tự tin
            </span>
            <span className="text-slate-900 dark:text-white">{confidence} / 100</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${confidence}%` }}
            />
          </div>
        </div>

        {/* SVG Inventory Bag */}
        <div className="md:col-span-6">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <Backpack className="h-4 w-4 text-sky-500" />
              Túi đồ SVG ({inventory.length} vật phẩm)
            </span>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Mở khóa lựa chọn bí mật!
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {inventory.length === 0 ? (
              <span className="text-[11px] italic text-slate-500 dark:text-slate-400">
                Chưa nhặt vật phẩm nào — chọn câu thoại chuẩn để nhận đồ hỗ trợ!
              </span>
            ) : (
              inventory.map((itemId) => (
                <div
                  key={itemId}
                  title={QUEST_ITEM_META[itemId].descVi}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/80 px-2 py-1 text-[11px] font-bold text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-100"
                >
                  <InventoryItemSvg id={itemId} />
                  <span>{QUEST_ITEM_META[itemId].nameVi}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* STORY STAGE */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-indigo-400/35 bg-gradient-to-br p-6 text-white shadow-2xl sm:p-7 ${activeCampaign.themeGradient}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-amber-300 uppercase">
            <Compass className="h-4 w-4" />
            Cảnh {currentNode.stepNumber} · {currentNode.locationEn}
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
            {userDisplayName} · Checkpoint tự lưu
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">
          {currentNode.narrationVi}
        </p>

        {/* NPC Dialogue Bubble */}
        <div className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/55 p-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
              💬 {currentNode.speakerName}:
            </span>
            <p className="mt-1 text-base font-extrabold text-white sm:text-lg">
              “{currentNode.npcLineEn}”
            </p>
          </div>
          {speechSupported && (
            <button
              type="button"
              onClick={() => speak(currentNode.npcLineEn)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-sky-200 hover:bg-white/20"
              title="Nghe thoại NPC"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ENDING SCREEN OR BRANCHING CHOICES */}
      {currentNode.ending ? (
        <div className="space-y-5 rounded-3xl border-2 border-amber-400/70 bg-white/90 p-6 text-center shadow-xl backdrop-blur-md dark:bg-slate-900/55 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-black text-amber-900 dark:bg-amber-500/25 dark:text-amber-200">
            {currentNode.ending.badgeVi}
          </span>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            {currentNode.ending.titleVi}
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {currentNode.ending.epilogueVi}
          </p>
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
            Chuẩn ngữ pháp: {correctCount}/{totalCount} lượt thoại · Đã mở khóa{' '}
            {unlockedEndings.length}/6 Ending
          </p>
          {syncMessage && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
              ✓ {syncMessage}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRestartCampaign}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700"
            >
              <RotateCcw className="h-4 w-4" />
              Chơi lại để săn Ending khác
            </button>
            <button
              type="button"
              onClick={() =>
                setCampaignId(
                  campaignId === 'london-fog'
                    ? 'manhattan-interview'
                    : 'london-fog'
                )
              }
              className="inline-flex items-center gap-2 rounded-2xl border border-indigo-300 bg-indigo-50 px-5 py-3 text-sm font-extrabold text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              Sang chiến dịch còn lại
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : lastOutcome ? (
        /* Outcome Feedback Card */
        <div
          className={`space-y-4 rounded-3xl border-2 p-5 shadow-lg backdrop-blur-md ${
            lastOutcome.choice.isGrammarCorrect
              ? 'border-emerald-400 bg-emerald-50/85 dark:border-emerald-400/60 dark:bg-slate-900/80'
              : 'border-rose-400 bg-rose-50/85 dark:border-rose-400/60 dark:bg-slate-900/80'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-black ${
                lastOutcome.choice.isGrammarCorrect
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {lastOutcome.choice.isGrammarCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Đáp lời chuẩn bản xứ!
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5" />
                  Ối! Câu thoại dính lỗi gây tình huống dở khóc dở cười!
                </>
              )}
            </span>

            <div className="flex flex-wrap items-center gap-2 text-xs font-black">
              {lastOutcome.choice.hpDelta !== 0 && (
                <span
                  className={
                    lastOutcome.choice.hpDelta > 0
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-rose-600 dark:text-rose-300'
                  }
                >
                  {lastOutcome.choice.hpDelta > 0 ? '+' : ''}
                  {lastOutcome.choice.hpDelta} HP
                </span>
              )}
              <span
                className={
                  lastOutcome.choice.confidenceDelta >= 0
                    ? 'text-amber-600 dark:text-amber-300'
                    : 'text-rose-600 dark:text-rose-300'
                }
              >
                {lastOutcome.choice.confidenceDelta >= 0 ? '+' : ''}
                {lastOutcome.choice.confidenceDelta} Tự tin
              </span>
            </div>
          </div>

          <p className="text-sm font-bold leading-relaxed text-slate-800 dark:text-slate-100">
            {lastOutcome.choice.outcomeVi}
          </p>

          {lastOutcome.grantedItem && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200">
              <InventoryItemSvg id={lastOutcome.grantedItem} />
              <span>
                🎒 Nhặt được vật phẩm: {QUEST_ITEM_META[lastOutcome.grantedItem].nameVi}!
              </span>
            </div>
          )}

          <div className="rounded-2xl border border-indigo-200/80 bg-white/90 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
            💡 <strong>Bài học tiếng Anh:</strong> {lastOutcome.choice.grammarLessonVi}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleAdvanceScene()}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-indigo-700"
            >
              Tiếp tục cuộc phiêu lưu
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Interactive Choice Cards */
        <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Chọn câu thoại của bạn để đối đáp:
          </p>
          <div className="space-y-2.5">
            {(currentNode.choices ?? []).map((ch) => {
              const missingRequired =
                Boolean(ch.requiredItem) && !inventory.includes(ch.requiredItem!);
              return (
                <div
                  key={ch.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 transition ${
                    missingRequired
                      ? 'border-dashed border-slate-300 bg-slate-50/70 opacity-65 dark:border-white/10 dark:bg-slate-900/55'
                      : ch.requiredItem
                        ? 'border-amber-400 bg-amber-50/70 hover:shadow-md dark:border-amber-400/60 dark:bg-amber-500/15'
                        : 'border-slate-200 bg-white/85 hover:border-emerald-400 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-emerald-400/50'
                  }`}
                >
                  <button
                    type="button"
                    disabled={missingRequired}
                    onClick={() => handleChoose(ch)}
                    className="flex-1 text-left disabled:cursor-not-allowed"
                  >
                    {ch.hintTagVi && (
                      <span
                        className={`mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                          missingRequired
                            ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            : ch.requiredItem
                              ? 'bg-amber-200 text-amber-950 dark:bg-amber-400/30 dark:text-amber-200'
                              : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                        }`}
                      >
                        {missingRequired && <Lock className="h-3 w-3" />}
                        {ch.hintTagVi}
                      </span>
                    )}
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      “{ch.englishDialogue}”
                    </p>
                  </button>

                  {speechSupported && !missingRequired && (
                    <button
                      type="button"
                      onClick={() => speak(ch.englishDialogue)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                      title="Nghe thử câu thoại"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

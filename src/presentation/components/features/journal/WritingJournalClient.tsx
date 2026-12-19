'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  Calendar,
  Check,
  CheckCircle2,
  Flame,
  Lightbulb,
  Loader2,
  Mail,
  PenLine,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { VietlishJournalInlinePanel } from '@/components/linter/VietlishLinterStudio';
import { ParaphraseChallengeCard } from '@/components/journal/ParaphraseChallengeCard';
import { TimeCapsuleTab } from '@/components/journal/TimeCapsuleTab';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  countJournalWordsAndSentences,
  matchTargetWordInText,
} from '@/domain/journal/journal-matcher';
import {
  JournalEntryRecord,
  TimeCapsuleRecord,
  TimeCapsuleSnapshotStats,
} from '@/infrastructure/queries/journal.queries';
import {
  deleteJournalEntryAction,
  saveJournalEntryAction,
} from '@/presentation/actions/journal.actions';
import { Button } from '@/presentation/components/ui/button';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  JOURNAL_PROMPTS,
  JournalPromptItem,
  JournalTargetWord,
  getDailyPromptForLevel,
} from '@/shared/constants/journal-prompts';

export interface WritingJournalClientProps {
  userId: string;
  userDisplayName: string;
  userLevel: CEFRLevel;
  todayIso: string;
  sm2TargetPool: JournalTargetWord[];
  initialEntries: JournalEntryRecord[];
  dbAvailable: boolean;
  currentSnapshotStats: TimeCapsuleSnapshotStats;
  initialTimeCapsules: TimeCapsuleRecord[];
  timeCapsulesDbAvailable: boolean;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function pickThreeTargetWords(
  sm2Pool: JournalTargetWord[],
  fallback: JournalTargetWord[],
  offset: number
): JournalTargetWord[] {
  if (sm2Pool.length >= 3) {
    const picked: JournalTargetWord[] = [];
    for (let i = 0; i < 3; i += 1) {
      picked.push(sm2Pool[(offset + i) % sm2Pool.length]);
    }
    return picked;
  }
  const combined: JournalTargetWord[] = [...sm2Pool];
  for (let i = 0; i < fallback.length && combined.length < 3; i += 1) {
    if (
      !combined.some(
        (item) => item.word.toLowerCase() === fallback[i].word.toLowerCase()
      )
    ) {
      combined.push(fallback[i]);
    }
  }
  return combined.slice(0, 3);
}

export function WritingJournalClient({
  userId,
  userDisplayName,
  userLevel,
  todayIso,
  sm2TargetPool,
  initialEntries,
  dbAvailable,
  currentSnapshotStats,
  initialTimeCapsules,
  timeCapsulesDbAvailable,
}: WritingJournalClientProps) {
  const localStorageKey = `linguacore_journal_entries_${userId}`;
  const { speak, stop: stopSpeech, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<'journal' | 'time-capsule'>('journal');
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(userLevel);
  const [promptOffset, setPromptOffset] = useState(0);
  const [wordOffset, setWordOffset] = useState(0);
  const [useSm2Words, setUseSm2Words] = useState(sm2TargetPool.length >= 3);

  const [content, setContent] = useState('');
  const [showVietlishLinter, setShowVietlishLinter] = useState(false);
  const [entries, setEntries] = useState<JournalEntryRecord[]>(initialEntries);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Sync URL ?tab=time-capsule on client mount (without Suspense boundary issues)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'time-capsule') {
        setActiveTab('time-capsule');
      }
    } catch {
      // Ignore URL read errors
    }
  }, []);

  // Merge any localStorage fallback entries with Supabase rows on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(localStorageKey);
      if (raw) {
        const localItems = JSON.parse(raw) as JournalEntryRecord[];
        if (Array.isArray(localItems) && localItems.length > 0) {
          setEntries((prev) => {
            const byId = new Map<string, JournalEntryRecord>();
            prev.forEach((e) => byId.set(e.id, e));
            localItems.forEach((e) => {
              if (!byId.has(e.id)) byId.set(e.id, e);
            });
            return Array.from(byId.values()).sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      }
    } catch {
      // Ignore storage read errors safely
    }

    return () => {
      stopSpeech();
    };
  }, [localStorageKey, stopSpeech]);

  const persistLocalEntries = useCallback(
    (nextEntries: JournalEntryRecord[]) => {
      try {
        const localOnly = nextEntries
          .filter((e) => e.source === 'local')
          .slice(0, 60);
        window.localStorage.setItem(localStorageKey, JSON.stringify(localOnly));
      } catch {
        // Ignore storage quota errors
      }
    },
    [localStorageKey]
  );

  const levelPrompts = useMemo(
    () => JOURNAL_PROMPTS.filter((p) => p.cefrLevel === selectedLevel),
    [selectedLevel]
  );

  const activePrompt: JournalPromptItem = useMemo(() => {
    if (promptOffset === 0) {
      return getDailyPromptForLevel(selectedLevel, todayIso);
    }
    const base = getDailyPromptForLevel(selectedLevel, todayIso);
    const baseIdx = levelPrompts.findIndex((p) => p.id === base.id);
    const resolvedIdx =
      ((baseIdx >= 0 ? baseIdx : 0) + promptOffset) % levelPrompts.length;
    return levelPrompts[resolvedIdx] ?? base;
  }, [selectedLevel, todayIso, promptOffset, levelPrompts]);

  const activeTargetWords = useMemo<JournalTargetWord[]>(() => {
    if (useSm2Words && sm2TargetPool.length >= 3) {
      return pickThreeTargetWords(
        sm2TargetPool,
        activePrompt.fallbackTargetWords,
        wordOffset
      );
    }
    return activePrompt.fallbackTargetWords;
  }, [useSm2Words, sm2TargetPool, activePrompt, wordOffset]);

  // Real-time word-boundary + inflection matching
  const matchedStatusMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    activeTargetWords.forEach((tw) => {
      map[tw.word] = matchTargetWordInText(content, tw.word);
    });
    return map;
  }, [content, activeTargetWords]);

  const matchedCount = useMemo(
    () =>
      activeTargetWords.filter((tw) => Boolean(matchedStatusMap[tw.word])).length,
    [activeTargetWords, matchedStatusMap]
  );

  const { wordCount, sentenceCount } = useMemo(
    () => countJournalWordsAndSentences(content),
    [content]
  );

  const handleSaveEntry = async () => {
    if (!content.trim() || isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);

    const res = await saveJournalEntryAction({
      promptDate: todayIso,
      cefrLevel: selectedLevel,
      promptText: activePrompt.promptEn,
      targetWords: activeTargetWords.map((t) => t.word),
      content,
    });

    setIsSaving(false);

    if (!res.ok) {
      setSaveFeedback({ type: 'error', message: res.error });
      return;
    }

    setEntries((prev) => {
      const next = [res.entry, ...prev];
      if (!res.persistedToDb) {
        persistLocalEntries(next);
      }
      return next;
    });

    setContent('');

    const parts: string[] = [
      res.persistedToDb
        ? 'Đã lưu bài viết vào Supabase!'
        : 'Đã lưu bài viết vào bộ nhớ trình duyệt (chế độ dự phòng)!',
    ];
    if (res.streakCredited) {
      parts.push(
        res.streakDays
          ? `Đã cộng chuỗi Streak: ${res.streakDays} ngày liên tiếp!`
          : 'Đã cộng hoạt động viết vào chuỗi Streak!'
      );
    } else {
      parts.push('Viết từ 15 từ trở lên để được cộng điểm giữ Streak nhé.');
    }

    setSaveFeedback({
      type: 'success',
      message: parts.join(' '),
    });
  };

  const handleDeleteEntry = async (entryId: string) => {
    setDeletingId(entryId);
    await deleteJournalEntryAction(entryId);
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== entryId);
      persistLocalEntries(next);
      return next;
    });
    setDeletingId(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-600 p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <PenLine className="h-3.5 w-3.5 text-amber-300" />
              DAILY MICRO-WRITING JOURNAL · 3–5 CÂU MỖI NGÀY
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              ✍️ Nhật Ký Viết Ngắn Tiếng Anh
            </h1>
            <p className="max-w-2xl text-sm text-emerald-50 sm:text-base">
              Chào {userDisplayName} — Biến từ vựng thụ động thành kỹ năng viết chủ
              động bằng cách lồng ghép 3 từ mục tiêu vào đoạn nhật ký ngắn 3–5 câu.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1 rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 backdrop-blur-sm sm:items-end">
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-100">
              <Calendar className="h-3.5 w-3.5" />
              Hôm nay · {todayIso}
            </span>
            <p className="text-xl font-black text-amber-300">
              {entries.length} bài viết đã lưu
            </p>
          </div>
        </div>
      </div>

      {/* Tab Switcher: Daily Journal vs Time Capsule */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 p-1.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <button
          type="button"
          onClick={() => setActiveTab('journal')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:flex-none ${
            activeTab === 'journal'
              ? 'bg-emerald-100 text-emerald-900 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          <PenLine className="h-4 w-4" />
          ✍️ Nhật ký viết ngắn
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('time-capsule')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:flex-none ${
            activeTab === 'time-capsule'
              ? 'bg-purple-100 text-purple-900 shadow-xs dark:bg-purple-500/20 dark:text-purple-200'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          <Mail className="h-4 w-4" />
          ✉️ Thư gửi tương lai
          <span className="rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-black text-white">
            Mới
          </span>
        </button>
      </div>

      {activeTab === 'time-capsule' ? (
        <TimeCapsuleTab
          userId={userId}
          userDisplayName={userDisplayName}
          currentSnapshotStats={currentSnapshotStats}
          initialCapsules={initialTimeCapsules}
          dbAvailable={timeCapsulesDbAvailable}
        />
      ) : (
        <>
      {!dbAvailable && (
        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200">
          Chế độ lưu dự phòng trên trình duyệt đang bật (bạn có thể chạy file{' '}
          <code className="rounded bg-amber-200/60 px-1 py-0.5 font-mono dark:bg-amber-500/20">
            supabase/migrations/0006_journal_and_quests.sql
          </code>{' '}
          trên Supabase SQL Editor để đồng bộ đa thiết bị).
        </div>
      )}

      {/* Main Writing Composer */}
      <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
        {/* Level Switcher + Shuffle Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-bold text-slate-500 dark:text-slate-400">
              Trình độ đề:
            </span>
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedLevel(lvl);
                  setPromptOffset(0);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  selectedLevel === lvl
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPromptOffset((p) => p + 1)}
              className="rounded-xl text-xs font-bold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Đổi đề khác
            </Button>
            {sm2TargetPool.length >= 3 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setUseSm2Words(true);
                  setWordOffset((o) => o + 3);
                }}
                className="rounded-xl text-xs font-bold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Đổi 3 từ SM-2
              </Button>
            )}
          </div>
        </div>

        {/* Prompt Card */}
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-400/35 dark:bg-slate-900/80 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              Đề viết {activePrompt.cefrLevel} · {activePrompt.topic}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!content.trim()) {
                  setContent(`${activePrompt.starterHintEn} `);
                } else {
                  setContent((prev) => `${prev.trimEnd()} ${activePrompt.starterHintEn} `);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
            >
              <Lightbulb className="h-3 w-3" />
              Chèn câu mở đầu
            </button>
          </div>
          <p className="mt-2.5 text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
            {activePrompt.promptEn}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {activePrompt.promptVi}
          </p>
        </div>

        {/* 3 Real-Time Target Word Chips */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              🎯 3 Từ vựng mục tiêu ({matchedCount}/3 đã dùng trong bài — tự nhận
              biết dạng chia -s/-ed/-ing):
            </p>
            {sm2TargetPool.length >= 3 && (
              <button
                type="button"
                onClick={() => setUseSm2Words((v) => !v)}
                className="text-[11px] font-bold text-indigo-600 underline hover:text-indigo-800 dark:text-indigo-300"
              >
                {useSm2Words
                  ? 'Đang lấy từ kho SM-2 của bạn (Đổi sang từ theo đề)'
                  : 'Đang dùng từ theo đề (Đổi sang từ SM-2 của bạn)'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {activeTargetWords.map((tw) => {
              const isMatched = Boolean(matchedStatusMap[tw.word]);
              return (
                <div
                  key={tw.word}
                  className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 transition-all ${
                    isMatched
                      ? 'border-emerald-500 bg-emerald-50/90 text-emerald-900 shadow-sm dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100'
                      : 'border-slate-200 bg-white/85 text-slate-800 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {isMatched ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
                      )}
                      <span className="truncate text-sm font-black">
                        {tw.word}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] opacity-80">
                      {tw.meaningVi}
                    </p>
                  </div>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(tw.word)}
                      aria-label={`Nghe phát âm ${tw.word}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-sky-700 dark:bg-slate-900/75 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Textarea Editor */}
        <div className="space-y-2.5">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder={`Viết 3–5 câu tiếng Anh của bạn tại đây... (Gợi ý: ${activePrompt.starterHintEn})`}
            className="w-full rounded-2xl border border-slate-300 bg-white/95 p-4 text-base leading-relaxed text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
          />

          {/* Live Counters + Save Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                Số từ: <strong>{wordCount}</strong>
              </span>
              <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
                Số câu: <strong>{sentenceCount}</strong>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 ${
                  wordCount >= 15
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                {wordCount >= 15
                  ? 'Đủ điều kiện cộng Streak ✓'
                  : `Cần thêm ${15 - wordCount} từ để tính Streak`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!content.trim()}
                onClick={() => setShowVietlishLinter((v) => !v)}
                className="h-11 rounded-xl border-amber-300 bg-amber-50/80 px-4 font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
              >
                <Search className="h-4 w-4" />
                🔍 Soi lỗi Vietlish
              </Button>

              <Button
                type="button"
                disabled={!content.trim() || isSaving}
                onClick={() => void handleSaveEntry()}
                className="h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Lưu vào Hành trình viết
              </Button>
            </div>
          </div>

          {showVietlishLinter && content.trim().length > 0 && (
            <VietlishJournalInlinePanel
              text={content}
              onApplyText={setContent}
              onClose={() => setShowVietlishLinter(false)}
            />
          )}
        </div>

        {saveFeedback && (
          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
              saveFeedback.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{saveFeedback.message}</span>
          </div>
        )}
      </div>

      {/* Paraphrase Challenge Mini-Card (Local MiniLM Cosine + Anti-Verbatim) */}
      <ParaphraseChallengeCard />

      {/* Writing Journey History */}
      <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <BookMarked className="h-5 w-5 text-emerald-500" />
            Hành trình viết của bạn ({entries.length} bài)
          </h2>
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/dashboard">Về Trang Tổng quan</Link>
          </Button>
        </div>

        {entries.length === 0 ? (
          <StudyEmptyState
            icon={PenLine}
            tone="emerald"
            compact
            title="Chưa có bài nhật ký nào được lưu"
            description="Hoàn thành đoạn viết đầu tiên từ 15 từ trở lên và dùng các từ SM-2 gợi ý ở phía trên để giữ chuỗi Streak mỗi ngày."
            action={{
              label: 'Bắt đầu viết ngay',
              icon: PenLine,
              onClick: () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              },
            }}
          />
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-xs dark:border-white/10 dark:bg-slate-800/75"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      {entry.cefrLevel}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {entry.promptDate} · {entry.wordCount} từ
                    </span>
                    {entry.source === 'local' && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                        Lưu cục bộ
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => speak(entry.content)}
                        title="Nghe lại bài viết"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-700 dark:border-white/10 dark:text-slate-300 dark:hover:bg-sky-500/20"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={deletingId === entry.id}
                      onClick={() => void handleDeleteEntry(entry.id)}
                      title="Xóa bài viết"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-white/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Đề: {entry.promptText}
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {entry.content}
                </p>

                {entry.targetWords.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-white/10">
                    {entry.targetWords.map((w) => {
                      const hit = entry.matchedWords.some(
                        (m) => m.toLowerCase() === w.toLowerCase()
                      );
                      return (
                        <span
                          key={w}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                            hit
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-900/70 dark:text-slate-400'
                          }`}
                        >
                          {hit && <Check className="h-3 w-3" />}
                          {w}
                        </span>
                      );
                    })}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  FastForward,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveRoleplayPhraseToFlashcardAction } from '@/presentation/actions/roleplay.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import {
  CHAT_STORIES,
  ChatBubbleMessage,
  ChatStory,
  ChatStoryParticipant,
} from '@/shared/constants/chat-stories';

const STORIES_READ_PREFIX = 'linguacore_chat_stories_read_v1_';

export function ChatStoryReader({
  userId,
  userDisplayName,
}: {
  userId: string;
  userDisplayName: string;
}) {
  const { accent } = useAccentPreference();
  const [selectedStoryId, setSelectedStoryId] = useState<string>(CHAT_STORIES[0]!.id);
  const [visibleCount, setVisibleCount] = useState<number>(2);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [flippedBubbleId, setFlippedBubbleId] = useState<string | null>(null);

  // Flashcard saving state
  const [savingTermKey, setSavingTermKey] = useState<string | null>(null);
  const [savedTermKeys, setSavedTermKeys] = useState<Record<string, boolean>>({});
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Quiz & Completion state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [readStoryIds, setReadStoryIds] = useState<string[]>([]);
  const [syncedStories, setSyncedStories] = useState<Record<string, boolean>>({});

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeStory: ChatStory = useMemo(
    () =>
      CHAT_STORIES.find((s) => s.id === selectedStoryId) ?? CHAT_STORIES[0]!,
    [selectedStoryId]
  );

  const participantMap = useMemo(() => {
    const map = new Map<string, ChatStoryParticipant>();
    for (const p of activeStory.participants) {
      map.set(p.id, p);
    }
    return map;
  }, [activeStory]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${STORIES_READ_PREFIX}${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setReadStoryIds(parsed.filter((x): x is string => typeof x === 'string'));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [userId]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const allRevealed = visibleCount >= activeStory.messages.length;

  // Speak bubble with character-distinct pitch!
  const speakBubble = useCallback(
    (text: string, pitch: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = accent;
        utt.rate = 0.96;
        utt.pitch = pitch;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore TTS failure
      }
    },
    [accent]
  );

  const revealNextBubble = useCallback(() => {
    if (isTyping || visibleCount >= activeStory.messages.length) return;
    setIsTyping(true);
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      setVisibleCount((prev) => {
        const next = Math.min(activeStory.messages.length, prev + 1);
        return next;
      });
      window.setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }, 520);
  }, [activeStory.messages.length, isTyping, visibleCount]);

  // Auto-play progression loop
  useEffect(() => {
    if (!autoPlay || allRevealed || isTyping) return;
    const t = setTimeout(() => {
      revealNextBubble();
    }, 1750);
    return () => clearTimeout(t);
  }, [allRevealed, autoPlay, isTyping, revealNextBubble, visibleCount]);

  // Mark story read & sync to daily_study_logs once all messages & quiz questions are completed
  const markStoryFinished = useCallback(
    (storyId: string, correctQuizCount: number, totalQuizCount: number) => {
      setReadStoryIds((prev) => {
        const next = prev.includes(storyId) ? prev : [...prev, storyId];
        try {
          window.localStorage.setItem(
            `${STORIES_READ_PREFIX}${userId}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore
        }
        return next;
      });

      if (!syncedStories[storyId]) {
        setSyncedStories((prev) => ({ ...prev, [storyId]: true }));
        const acc = Math.round(
          (Math.max(1, correctQuizCount) / Math.max(1, totalQuizCount)) * 100
        );
        void recordTargetRangeSessionAction({
          correctCount: Math.max(4, correctQuizCount * 3),
          totalCount: Math.max(4, totalQuizCount * 3),
          accuracyPercent: acc,
          totalScore: acc * 5,
        });
      }
    },
    [syncedStories, userId]
  );

  const handleSelectStory = (storyId: string) => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setSelectedStoryId(storyId);
    setVisibleCount(2);
    setIsTyping(false);
    setAutoPlay(false);
    setFlippedBubbleId(null);
    setQuizAnswers({});
    setSaveFeedback(null);
  };

  const handleAnswerStoryQuiz = (qId: string, optIdx: number) => {
    if (quizAnswers[qId] !== undefined) return;
    const nextAnswers = { ...quizAnswers, [qId]: optIdx };
    setQuizAnswers(nextAnswers);

    const answeredAll = activeStory.quiz.every((q) => nextAnswers[q.id] !== undefined);
    if (answeredAll) {
      const correct = activeStory.quiz.filter(
        (q) => nextAnswers[q.id] === q.correctIndex
      ).length;
      markStoryFinished(activeStory.id, correct, activeStory.quiz.length);
    }
  };

  const handleSavePhrase = async (
    msg: ChatBubbleMessage,
    termOverride?: { term: string; ipa: string; noteVi: string }
  ) => {
    const key = termOverride ? `${msg.id}:${termOverride.term}` : msg.id;
    if (savingTermKey || savedTermKeys[key]) return;
    setSavingTermKey(key);
    setSaveFeedback(null);

    const res = await saveRoleplayPhraseToFlashcardAction({
      phrase: termOverride ? termOverride.term : msg.text,
      meaningVi: termOverride ? termOverride.noteVi : msg.meaningVi,
      ipa: termOverride?.ipa ?? null,
      exampleSentence: msg.text,
      usageNote: `Chat Stories (${activeStory.titleVi}) · Chuẩn mực: ${msg.formalVersion}`,
    });

    setSavingTermKey(null);
    if (res.ok) {
      setSavedTermKeys((prev) => ({ ...prev, [key]: true }));
      setSaveFeedback(
        res.alreadyExists
          ? 'Cụm từ này đã có sẵn trong bộ thẻ của bạn!'
          : `✅ Đã lưu "${termOverride ? termOverride.term : msg.text}" vào bộ thẻ ${res.deckTitle}!`
      );
    } else {
      setSaveFeedback(`⚠️ ${res.error}`);
    }
  };

  const visibleMessages = activeStory.messages.slice(0, visibleCount);
  const nextSender =
    !allRevealed
      ? participantMap.get(activeStory.messages[visibleCount]?.senderId ?? '')
      : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero Header */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <MessageCircle className="h-3.5 w-3.5" />
                Chat Stories · {CHAT_STORIES.length} Truyện Ngắn 2 Phút (A2–C1)
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Đã đọc xong: {readStoryIds.length}/{CHAT_STORIES.length} truyện
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              💬 Truyện Kịch Tính Dạng Tin Nhắn cùng {userDisplayName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Đọc thoại ngắn tự nhiên đầy slang &amp; từ cảm thán (*Oops!, Phew!, Ugh!, tbh, btw, asap*). <strong>Chạm vào bất kỳ bong bóng chat nào</strong> để lật xem bản lịch sự chuẩn mực, nghe giọng riêng từng nhân vật và lưu thẳng vào Flashcard!
            </p>
          </div>

          <Link
            href="/reading"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
          >
            ← Thư viện Bài Đọc
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: 8 Dramatic Stories */}
        <aside className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/55">
          <h2 className="mb-3 px-1 text-sm font-extrabold text-slate-900 dark:text-white">
            Chọn tập truyện ({CHAT_STORIES.length})
          </h2>
          <div className="space-y-2">
            {CHAT_STORIES.map((story) => {
              const isSel = story.id === activeStory.id;
              const isRead = readStoryIds.includes(story.id);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => handleSelectStory(story.id)}
                  className={`flex w-full items-start justify-between gap-2.5 rounded-2xl border p-3 text-left transition ${
                    isSel
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-950 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-white'
                      : 'border-slate-200/80 bg-slate-50/75 text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="text-xl">{story.coverEmoji}</span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold">
                        {story.titleVi}
                      </p>
                      <p className="truncate text-[11px] opacity-75">
                        {story.subtitleEn}
                      </p>
                      <span className="mt-1 inline-block rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                        {story.cefrLevel} · {story.messages.length} tin nhắn
                      </span>
                    </div>
                  </div>
                  {isRead && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Dark Aurora Smartphone Messenger Frame */}
        <section className="space-y-4 lg:col-span-8">
          <div className="mx-auto overflow-hidden rounded-[2rem] border-2 border-slate-700/80 bg-[#0B1120] text-slate-100 shadow-2xl">
            {/* Smartphone Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/95 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 text-xl">
                  {activeStory.coverEmoji}
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    {activeStory.groupName}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {activeStory.titleVi} · {visibleCount}/{activeStory.messages.length} tin nhắn · Chạm bong bóng để lật xem chuẩn mực
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount(2);
                    setAutoPlay(false);
                    setFlippedBubbleId(null);
                  }}
                  title="Đọc lại từ đầu"
                  className="rounded-xl border border-white/10 bg-slate-800/80 p-2 text-slate-300 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={allRevealed}
                  onClick={() => setAutoPlay((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition disabled:opacity-40 ${
                    autoPlay
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {autoPlay ? 'Tạm dừng' : 'Tự chạy'}
                </button>
                <button
                  type="button"
                  disabled={allRevealed}
                  onClick={() => {
                    setAutoPlay(false);
                    setIsTyping(false);
                    setVisibleCount(activeStory.messages.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
                >
                  <FastForward className="h-3 w-3" />
                  Hiện nhanh tất cả
                </button>
              </div>
            </div>

            {/* Save feedback banner */}
            {saveFeedback && (
              <div className="border-b border-emerald-400/30 bg-emerald-500/15 px-5 py-2 text-xs font-bold text-emerald-200">
                {saveFeedback}
              </div>
            )}

            {/* Chat Messages Stream */}
            <div className="max-h-[480px] space-y-3.5 overflow-y-auto px-4 py-5 sm:px-6">
              {visibleMessages.map((msg) => {
                const sender = participantMap.get(msg.senderId);
                const isRight = sender?.side === 'right';
                const isFlipped = flippedBubbleId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isRight ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-1 px-1 text-[10px] font-bold text-slate-400">
                      {sender?.avatarEmoji} {sender?.name}
                    </span>

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setFlippedBubbleId((prev) =>
                          prev === msg.id ? null : msg.id
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFlippedBubbleId((prev) =>
                            prev === msg.id ? null : msg.id
                          );
                        }
                      }}
                      className={`group max-w-[88%] cursor-pointer rounded-2xl border px-4 py-3 shadow-md transition-all sm:max-w-[78%] ${
                        isFlipped
                          ? 'border-emerald-400/60 bg-slate-900/95 text-slate-100 ring-2 ring-emerald-400/25'
                          : `${sender?.bubbleColorClass ?? 'bg-slate-800 border-white/10 text-white'} hover:brightness-110`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-relaxed">
                          <span className="mr-1.5">{msg.emoji}</span>
                          {msg.text}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakBubble(msg.text, sender?.voicePitch ?? 1.0);
                          }}
                          aria-label="Nghe câu thoại"
                          className="shrink-0 rounded-lg bg-black/20 p-1.5 text-white/80 hover:bg-black/35 hover:text-white"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Flipped Card Details: Formal Version + Meaning + Slang Notes + Save to Flashcard */}
                      {isFlipped ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-3 space-y-2.5 border-t border-white/15 pt-3 text-xs"
                        >
                          <div className="rounded-xl border border-sky-400/30 bg-sky-500/15 p-2.5">
                            <span className="block text-[10px] font-extrabold uppercase text-sky-300">
                              👔 Văn phong chuẩn mực (Formal)
                            </span>
                            <p className="mt-0.5 font-semibold text-sky-100">
                              {msg.formalVersion}
                            </p>
                          </div>

                          <p className="font-medium text-emerald-200">
                            🇻🇳 {msg.meaningVi}
                          </p>

                          {msg.highlightedTerms.length > 0 && (
                            <div className="space-y-1.5">
                              {msg.highlightedTerms.map((ht) => {
                                const k = `${msg.id}:${ht.term}`;
                                const saved = Boolean(savedTermKeys[k]);
                                const busy = savingTermKey === k;
                                return (
                                  <div
                                    key={ht.term}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-800/80 px-2.5 py-2"
                                  >
                                    <div>
                                      <span className="font-mono font-extrabold text-amber-300">
                                        {ht.term}
                                      </span>{' '}
                                      <span className="font-mono text-[10px] text-slate-400">
                                        {ht.ipa}
                                      </span>
                                      <p className="text-[11px] text-slate-300">
                                        {ht.noteVi}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={busy || saved}
                                      onClick={() => void handleSavePhrase(msg, ht)}
                                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition ${
                                        saved
                                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                          : 'border-indigo-400/50 bg-indigo-500/25 text-indigo-100 hover:bg-indigo-500/40'
                                      }`}
                                    >
                                      {busy ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : saved ? (
                                        <Check className="h-3 w-3" />
                                      ) : (
                                        <BookmarkPlus className="h-3 w-3" />
                                      )}
                                      {saved ? 'Đã lưu' : '+ Lưu Flashcard'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-[10px] opacity-65">
                          Chạm để lật xem bản lịch sự &amp; nghĩa slang
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Animated "... đang gõ" indicator */}
              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="rounded-2xl border border-white/10 bg-slate-800/85 px-3.5 py-2 font-semibold">
                    {nextSender?.avatarEmoji} {nextSender?.name ?? 'Nhân vật'} đang gõ
                    <span className="ml-1 inline-flex gap-0.5">
                      <span className="animate-bounce">.</span>
                      <span className="animate-bounce [animation-delay:120ms]">.</span>
                      <span className="animate-bounce [animation-delay:240ms]">.</span>
                    </span>
                  </span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Bottom Tap-to-Continue Action Bar */}
            <div className="border-t border-white/10 bg-slate-900/95 px-5 py-3.5">
              {!allRevealed ? (
                <button
                  type="button"
                  disabled={isTyping}
                  onClick={revealNextBubble}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-60"
                >
                  {isTyping
                    ? 'Đang nhận tin nhắn...'
                    : `Tiếp tục đọc (${visibleCount}/${activeStory.messages.length})`}
                </button>
              ) : (
                <p className="text-center text-xs font-extrabold text-emerald-300">
                  ✨ Hết tập truyện! Trả lời nhanh {activeStory.quiz.length} câu đọc hiểu bên dưới để cộng Streak nhé.
                </p>
              )}
            </div>
          </div>

          {/* End-of-Story Quick Comprehension Quiz */}
          {allRevealed && (
            <section className="space-y-4 rounded-3xl border border-emerald-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/60">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Kiểm tra đọc hiểu nhanh ({activeStory.quiz.length} câu)
              </h3>

              <div className="space-y-4">
                {activeStory.quiz.map((q, qIdx) => {
                  const picked = quizAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/75"
                    >
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Câu {qIdx + 1}: {q.questionVi}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, idx) => {
                          const isCorrect = idx === q.correctIndex;
                          const isPicked = picked === idx;
                          let cls =
                            'border-slate-200 bg-white text-slate-700 hover:border-indigo-400 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200';
                          if (picked !== undefined) {
                            if (isCorrect) {
                              cls =
                                'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100';
                            } else if (isPicked) {
                              cls =
                                'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-500/25 dark:text-rose-100';
                            } else {
                              cls =
                                'border-slate-200/60 bg-slate-100/50 opacity-55 dark:border-white/5 dark:bg-slate-900/40';
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={picked !== undefined}
                              onClick={() => handleAnswerStoryQuiz(q.id, idx)}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${cls}`}
                            >
                              <span>{opt}</span>
                              {picked !== undefined && isCorrect && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                              )}
                              {picked !== undefined && isPicked && !isCorrect && (
                                <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {picked !== undefined && (
                        <p className="pt-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                          💡 {q.explanationVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}

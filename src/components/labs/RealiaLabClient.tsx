'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  FileSearch,
  Globe2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { RealiaCardArtwork } from '@/components/labs/RealiaCardArtwork';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveRoleplayPhraseToFlashcardAction } from '@/presentation/actions/roleplay.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  REALIA_CATEGORY_META,
  REALIA_DOCUMENTS,
  REALIA_FIELD_QUIZ,
  RealiaCategory,
  RealiaHotspot,
} from '@/shared/constants/realia-items';

type RealiaTab = 'explore' | 'quiz';

interface RealiaLabClientProps {
  userId: string;
  userDisplayName: string;
}

export function RealiaLabClient({
  userId,
  userDisplayName,
}: RealiaLabClientProps) {
  const bestKey = `linguacore_realia_lab_best_${userId}`;
  const { accent } = useAccentPreference();
  const { speak, stop, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.94,
  });

  const [activeTab, setActiveTab] = useState<RealiaTab>('explore');
  const [selectedCategory, setSelectedCategory] = useState<RealiaCategory>('menus');
  const [selectedDocId, setSelectedDocId] = useState<string>(REALIA_DOCUMENTS[0]!.id);
  const [activeHotspotId, setActiveHotspotId] = useState<string>(
    REALIA_DOCUMENTS[0]!.hotspots[0]!.id
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedMap, setSavedMap] = useState<Record<string, string>>({});

  // Tab 2: Field Quiz (10 scenarios)
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [highScore, setHighScore] = useState(0);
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

  const categoryDocs = useMemo(
    () => REALIA_DOCUMENTS.filter((d) => d.category === selectedCategory),
    [selectedCategory]
  );

  const activeDoc = useMemo(
    () =>
      categoryDocs.find((d) => d.id === selectedDocId) ??
      categoryDocs[0] ??
      REALIA_DOCUMENTS[0]!,
    [categoryDocs, selectedDocId]
  );

  const activeHotspot: RealiaHotspot = useMemo(
    () =>
      activeDoc.hotspots.find((h) => h.id === activeHotspotId) ??
      activeDoc.hotspots[0]!,
    [activeDoc, activeHotspotId]
  );

  const handleSelectCategory = (cat: RealiaCategory) => {
    setSelectedCategory(cat);
    const firstDoc = REALIA_DOCUMENTS.find((d) => d.category === cat);
    if (firstDoc) {
      setSelectedDocId(firstDoc.id);
      setActiveHotspotId(firstDoc.hotspots[0]!.id);
    }
  };

  const handleSelectDoc = (docId: string) => {
    setSelectedDocId(docId);
    const found = REALIA_DOCUMENTS.find((d) => d.id === docId);
    if (found && found.hotspots[0]) {
      setActiveHotspotId(found.hotspots[0].id);
    }
  };

  const handleSaveHotspot = async (hs: RealiaHotspot) => {
    if (savingId || savedMap[hs.id]) return;
    setSavingId(hs.id);
    try {
      const res = await saveRoleplayPhraseToFlashcardAction({
        phrase: hs.label.replace(/\s*⚠️$/, ''),
        meaningVi: hs.meaningVi,
        usageNote: hs.ukUsContrastVi ?? `Tài liệu thực tế: ${activeDoc.title}`,
        exampleSentence: hs.exampleEn,
      });
      if (res.ok) {
        setSavedMap((prev) => ({
          ...prev,
          [hs.id]: res.alreadyExists ? 'Đã có trong thẻ' : 'Đã lưu vào Flashcard!',
        }));
      }
    } finally {
      setSavingId(null);
    }
  };

  const currentQuizQ = REALIA_FIELD_QUIZ[quizIdx]!;

  const handleFinishQuiz = async (finalCorrect: number) => {
    setQuizFinished(true);
    const totalScore = finalCorrect * 100;
    const accuracy = Math.round((finalCorrect / REALIA_FIELD_QUIZ.length) * 100);
    setHighScore((prev) => {
      const best = Math.max(prev, totalScore);
      try {
        window.localStorage.setItem(bestKey, String(best));
      } catch {
        // Ignore quota errors
      }
      return best;
    });
    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(1, finalCorrect),
        totalCount: REALIA_FIELD_QUIZ.length,
        accuracyPercent: accuracy,
        totalScore,
      });
      if (res.ok) {
        setSyncNotice('Đã lưu kết quả Quiz Thực Địa vào nhật ký học hôm nay!');
      }
    } catch {
      // Non-blocking sync
    }
  };

  const quizAccuracy = Math.round((quizCorrect / REALIA_FIELD_QUIZ.length) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-amber-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về Tổng quan
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
          <Trophy className="h-3.5 w-3.5" />
          Kỷ lục Thực Địa: {highScore.toLocaleString('vi-VN')} đ
        </span>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-slate-900 via-teal-950 to-indigo-950 p-6 text-white shadow-xl sm:p-7">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold tracking-wider text-emerald-200 uppercase">
            <FileSearch className="h-3.5 w-3.5" />
            REAL-WORLD ENGLISH REALIA LAB · {REALIA_DOCUMENTS.length} TÀI LIỆU ĐỜI THỰC
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            🧾 Phòng Giải Mã “Đồ Thật” (Realia Lab)
          </h1>
          <p className="max-w-3xl text-sm text-teal-100/90">
            Chào {userDisplayName} — Đọc sành sỏi những thứ bạn thực sự chạm tay ngoài đời khi đi du lịch, du học hay làm việc ở Anh–Mỹ: Thực đơn (<code className="rounded bg-white/15 px-1 py-0.5 text-xs">GF / VG / Entrée</code>), Nhãn thuốc &amp; Tem giặt ủi, Biển báo (<code className="rounded bg-white/15 px-1 py-0.5 text-xs">Give Way / Mind the Gap</code>) và Tin thuê nhà / JD (<code className="rounded bg-white/15 px-1 py-0.5 text-xs">PCM / OTE / Pro rata</code>).
          </p>
        </div>
      </div>

      {/* 2-Tab Switcher */}
      <div className="grid grid-cols-1 gap-2 rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
            activeTab === 'explore'
              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-transparent bg-slate-50/70 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
          }`}
        >
          <FileSearch className="h-4 w-4" />
          1. Khám phá Hotspot ({REALIA_DOCUMENTS.length} tài liệu 4 nhóm)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
            activeTab === 'quiz'
              ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
              : 'border-transparent bg-slate-50/70 text-slate-600 dark:bg-slate-800/75 dark:text-slate-300'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          2. Quiz Thực Địa ({REALIA_FIELD_QUIZ.length} câu tình huống)
        </button>
      </div>

      {/* TAB 1: HOTSPOT EXPLORER */}
      {activeTab === 'explore' && (
        <div className="space-y-5">
          {/* 4 Category Pills */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(['menus', 'medicine_care', 'signs', 'housing_jobs'] as RealiaCategory[]).map(
              (cat) => {
                const meta = REALIA_CATEGORY_META[cat];
                const active = selectedCategory === cat;
                const count = REALIA_DOCUMENTS.filter((d) => d.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      active
                        ? meta.badgeClass
                        : 'border-slate-200 bg-white/85 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-lg">{meta.emoji}</span>
                    <p className="mt-1 text-xs font-extrabold">{meta.labelVi}</p>
                    <p className="text-[10px] opacity-80">{count} tài liệu thực tế</p>
                  </button>
                );
              }
            )}
          </div>

          {/* Document Selector Strip inside category */}
          <div className="flex flex-wrap gap-2">
            {categoryDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => handleSelectDoc(doc.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                  activeDoc.id === doc.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-white/85 text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {doc.title}
              </button>
            ))}
          </div>

          {/* Split View: Visual Realia Card + Hotspot Decoder */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <RealiaCardArtwork
                doc={activeDoc}
                activeHotspotId={activeHotspot.id}
                onSelectHotspot={setActiveHotspotId}
              />
            </div>

            <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 lg:col-span-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                      GIẢI MÃ HOTSPOT ĐANG CHỌN
                    </span>
                    <h2 className="mt-0.5 text-xl font-black text-slate-900 dark:text-white">
                      {activeHotspot.label}
                    </h2>
                  </div>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(activeHotspot.exampleEn)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm font-bold leading-relaxed text-slate-800 dark:text-slate-100">
                  {activeHotspot.meaningVi}
                </p>

                {activeHotspot.ukUsContrastVi && (
                  <div className="rounded-2xl border border-amber-300/80 bg-amber-50/85 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-100">
                    <p className="flex items-center gap-1 font-extrabold text-amber-700 dark:text-amber-300">
                      <Globe2 className="h-3.5 w-3.5" />
                      Khác biệt Anh (UK) vs Mỹ (US):
                    </p>
                    <p className="mt-1">{activeHotspot.ukUsContrastVi}</p>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Câu giao tiếp thực tế
                  </span>
                  <p className="mt-1 text-sm font-bold italic text-indigo-800 dark:text-indigo-200">
                    “{activeHotspot.exampleEn}”
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                <button
                  type="button"
                  disabled={
                    savingId === activeHotspot.id ||
                    Boolean(savedMap[activeHotspot.id])
                  }
                  onClick={() => void handleSaveHotspot(activeHotspot)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-75"
                >
                  {savedMap[activeHotspot.id] ? (
                    <>
                      <Check className="h-4 w-4" />
                      {savedMap[activeHotspot.id]}
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-4 w-4" />
                      + Lưu vào Flashcard
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 10-QUESTION REAL-WORLD FIELD QUIZ */}
      {activeTab === 'quiz' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 sm:p-7">
          {!quizStarted ? (
            <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-3xl text-white shadow-lg">
                🧭
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Quiz Thực Địa Đời Thật (10 Tình Huống Sống Còn)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Kiểm tra khả năng xoay xở thật ngoài đời: chọn món thuần chay không gluten, đọc tem giặt len, phân biệt Use by / Best before, đọc biển báo đường bộ &amp; giải mã tin thuê nhà PCM / OTE!
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizStarted(true);
                  setQuizFinished(false);
                  setQuizIdx(0);
                  setQuizPicked(null);
                  setQuizCorrect(0);
                  setSyncNotice(null);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-110"
              >
                <Play className="h-4 w-4" />
                Bắt đầu 10 tình huống thực địa
              </button>
            </div>
          ) : quizFinished ? (
            <div className="space-y-5">
              <div className="space-y-2 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <Trophy className="h-3.5 w-3.5" />
                  Hoàn tất Quiz Thực Địa!
                </span>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                  Đúng {quizCorrect} / {REALIA_FIELD_QUIZ.length} tình huống ({quizAccuracy}%)
                </h2>
                {syncNotice && (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                    ✓ {syncNotice}
                  </p>
                )}
              </div>

              <div className="mx-auto max-w-xl">
                <MemeCard
                  meme={getMemeForQuizScore(quizAccuracy)}
                  heading="Phản ứng của Hướng dẫn viên Mèo"
                  compact
                />
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setQuizFinished(false);
                    setQuizIdx(0);
                    setQuizPicked(null);
                    setQuizCorrect(0);
                    setSyncNotice(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Thử lại 10 tình huống
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-slate-800 dark:text-emerald-300">
                  Tình huống {quizIdx + 1} / {REALIA_FIELD_QUIZ.length}
                </span>
                <span
                  className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${REALIA_CATEGORY_META[currentQuizQ.category].badgeClass}`}
                >
                  {REALIA_CATEGORY_META[currentQuizQ.category].emoji}{' '}
                  {REALIA_CATEGORY_META[currentQuizQ.category].labelVi}
                </span>
              </div>

              <div className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/55 p-5 dark:border-white/10 dark:bg-slate-900/80">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {currentQuizQ.scenarioVi}
                </h3>
                <div className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-xs font-bold text-amber-200">
                  {currentQuizQ.documentSnippet}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentQuizQ.options.map((opt, idx) => {
                  const revealed = quizPicked !== null;
                  const isRight = idx === currentQuizQ.correctIndex;
                  const isSelected = quizPicked === idx;
                  let cls =
                    'border-slate-200 bg-white/85 text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100';
                  if (revealed) {
                    if (isRight) {
                      cls =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                    } else if (isSelected) {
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
                        setQuizPicked(idx);
                        if (isRight) setQuizCorrect((c) => c + 1);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-4 text-left text-xs font-extrabold transition sm:text-sm ${cls}`}
                    >
                      <span>{opt}</span>
                      {revealed && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {revealed && isSelected && !isRight && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {quizPicked !== null && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/80 p-4 dark:border-amber-400/40 dark:bg-slate-900/80">
                  <p className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                    💡 {currentQuizQ.explanationVi}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (quizIdx + 1 >= REALIA_FIELD_QUIZ.length) {
                        void handleFinishQuiz(quizCorrect);
                      } else {
                        setQuizIdx((i) => i + 1);
                        setQuizPicked(null);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    {quizIdx + 1 >= REALIA_FIELD_QUIZ.length
                      ? 'Xem tổng kết'
                      : 'Tình huống tiếp theo'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Puzzle,
  RotateCcw,
  ScanLine,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  SYNTAX_CATEGORY_META,
  SYNTAX_MORPH_LESSONS,
  SYNTAX_ROLE_STYLES,
  SyntaxCategory,
  SyntaxRole,
  SyntaxToken,
} from '@/shared/constants/syntax-morph-lessons';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';

const CATEGORIES: SyntaxCategory[] = [
  'active_passive',
  'statement_question',
  'cleft_emphasis',
  'inversion',
];

const ROLES_ORDER: SyntaxRole[] = ['S', 'Aux', 'V', 'O', 'AdvPrep', 'Focus'];

function deterministicShuffle<T>(arr: readonly T[], seed: number): T[] {
  const copy = [...arr];
  let s = (seed + 1) * 2654435761;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function SyntaxMorphVisualizer() {
  const { accent, toggleAccent } = useAccentPreference();
  const { speak, isSupported: ttsSupported } = useSpeech({ rate: 0.94 });

  const [category, setCategory] = useState<SyntaxCategory>('active_passive');
  const [lessonIndexInCategory, setLessonIndexInCategory] = useState(0);
  const [activeFormIdx, setActiveFormIdx] = useState(0);

  // "Thử tự ghép lại" interactive practice mode
  const [practiceMode, setPracticeMode] = useState(false);
  const [pickedTokenIds, setPickedTokenIds] = useState<string[]>([]);
  const [practiceStatus, setPracticeStatus] = useState<
    'idle' | 'correct' | 'wrong'
  >('idle');
  const [shuffleNonce, setShuffleNonce] = useState(1);

  // FLIP Animation Refs: record previous bounding boxes of each shared token ID
  const tokenRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const categoryLessons = useMemo(
    () => SYNTAX_MORPH_LESSONS.filter((l) => l.category === category),
    [category]
  );

  const currentLesson =
    categoryLessons[lessonIndexInCategory] ?? categoryLessons[0]!;
  const activeForm =
    currentLesson.forms[activeFormIdx] ?? currentLesson.forms[0]!;
  const targetPracticeForm =
    currentLesson.forms[currentLesson.forms.length - 1]!;

  // Capture current tile coordinates right before mutating form state
  const captureRectsForFlip = useCallback(() => {
    const nextMap = new Map<string, DOMRect>();
    tokenRefs.current.forEach((node, id) => {
      nextMap.set(id, node.getBoundingClientRect());
    });
    prevRectsRef.current = nextMap;
  }, []);

  const handleSelectForm = useCallback(
    (nextIdx: number) => {
      if (nextIdx === activeFormIdx) return;
      captureRectsForFlip();
      setActiveFormIdx(nextIdx);
    },
    [activeFormIdx, captureRectsForFlip]
  );

  const handleSelectLesson = useCallback((idx: number) => {
    prevRectsRef.current.clear();
    setLessonIndexInCategory(idx);
    setActiveFormIdx(0);
    setPracticeMode(false);
    setPickedTokenIds([]);
    setPracticeStatus('idle');
  }, []);

  const handleSelectCategory = useCallback((nextCat: SyntaxCategory) => {
    prevRectsRef.current.clear();
    setCategory(nextCat);
    setLessonIndexInCategory(0);
    setActiveFormIdx(0);
    setPracticeMode(false);
    setPickedTokenIds([]);
    setPracticeStatus('idle');
  }, []);

  // FLIP animation executed synchronously after React commits new token order
  useLayoutEffect(() => {
    if (practiceMode) return;
    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      prevRectsRef.current.clear();
      return;
    }

    tokenRefs.current.forEach((node, id) => {
      const prev = prevRects.get(id);
      const next = node.getBoundingClientRect();

      if (prev) {
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          node.style.transition = 'none';
          node.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          // Force layout reflow
          void node.offsetWidth;
          node.style.transition =
            'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease';
          node.style.transform = 'translate3d(0, 0, 0)';
        }
      } else {
        // Newly inserted token (e.g. "was", "by", "did", "It was"): smooth pop-in
        node.style.transition = 'none';
        node.style.opacity = '0';
        node.style.transform = 'translate3d(0, -14px, 0) scale(0.92)';
        void node.offsetWidth;
        node.style.transition =
          'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease';
        node.style.opacity = '1';
        node.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }
    });

    prevRectsRef.current.clear();
  }, [activeFormIdx, currentLesson.id, practiceMode]);

  // Cleanup inline transform styles when unmounting/switching
  useEffect(() => {
    return () => {
      prevRectsRef.current.clear();
    };
  }, []);

  // Practice mode shuffled bank
  const shuffledPracticeTokens = useMemo<SyntaxToken[]>(() => {
    const tokens = targetPracticeForm.tokens;
    const shuffled = deterministicShuffle(
      tokens,
      lessonIndexInCategory * 17 + shuffleNonce
    );
    // Avoid starting already solved
    const alreadyExact = shuffled.every((t, i) => t.id === tokens[i]?.id);
    if (alreadyExact && shuffled.length >= 2) {
      [shuffled[0], shuffled[1]] = [shuffled[1]!, shuffled[0]!];
    }
    return shuffled;
  }, [lessonIndexInCategory, shuffleNonce, targetPracticeForm.tokens]);

  const tokenById = useMemo(
    () => new Map(targetPracticeForm.tokens.map((t) => [t.id, t])),
    [targetPracticeForm.tokens]
  );

  const handleTogglePractice = () => {
    setPracticeMode((prev) => !prev);
    setPickedTokenIds([]);
    setPracticeStatus('idle');
    setShuffleNonce((n) => n + 1);
  };

  const handlePickBankToken = (id: string) => {
    if (pickedTokenIds.includes(id)) return;
    setPickedTokenIds((prev) => [...prev, id]);
    setPracticeStatus('idle');
  };

  const handleRemovePickedToken = (id: string) => {
    setPickedTokenIds((prev) => prev.filter((item) => item !== id));
    setPracticeStatus('idle');
  };

  const handleCheckPractice = () => {
    const expectedIds = targetPracticeForm.tokens.map((t) => t.id);
    const isExact =
      pickedTokenIds.length === expectedIds.length &&
      pickedTokenIds.every((id, idx) => id === expectedIds[idx]);
    setPracticeStatus(isExact ? 'correct' : 'wrong');
    if (isExact && ttsSupported) {
      speak(targetPracticeForm.fullSentence, { lang: accent });
    }
  };

  const catMeta = SYNTAX_CATEGORY_META[category];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-cyan-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-3 py-1 text-[11px] font-extrabold text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200">
                <ScanLine className="h-3.5 w-3.5" />
                Syntax X-Ray Lab · {SYNTAX_MORPH_LESSONS.length} Bộ Biến Đổi Câu
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Hoạt ảnh trượt FLIP · Không dùng AI Key
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              🩻 Máy X-Quang Biến Hình Câu Tiếng Anh
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Bấm nút chuyển dạng câu để nhìn trực tiếp các khối ngữ pháp (Chủ ngữ, Trợ động từ, Động từ, Tân ngữ) trượt và hoán đổi vị trí trước mắt bạn. Hiểu bản chất thay vì học vẹt công thức!
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAccent}
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-extrabold text-slate-700 transition hover:border-cyan-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200"
          >
            Giọng đọc: {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
          </button>
        </div>

        {/* 4 Category Pills */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((catId) => {
            const meta = SYNTAX_CATEGORY_META[catId];
            const count = SYNTAX_MORPH_LESSONS.filter(
              (l) => l.category === catId
            ).length;
            const active = category === catId;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => handleSelectCategory(catId)}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-50/90 shadow-xs dark:border-cyan-400/60 dark:bg-cyan-500/20'
                    : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {meta.labelVi}
                  </span>
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 font-mono text-[10px] font-black text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                    {count}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {meta.shortLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main X-Ray Stage + Lesson List */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT (8 cols): Interactive Morphing Stage */}
        <div className="space-y-5 lg:col-span-8">
          <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-md backdrop-blur-md sm:p-7 dark:border-white/10 dark:bg-slate-900/80">
            {/* Lesson Title + Formula + Prev/Next */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                    {currentLesson.cefrLevel}
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Mẫu {lessonIndexInCategory + 1} / {categoryLessons.length}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                  {currentLesson.titleVi}
                </h2>
                <p className="mt-0.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  {currentLesson.formulaVi}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleSelectLesson(
                      (lessonIndexInCategory - 1 + categoryLessons.length) %
                        categoryLessons.length
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  aria-label="Bài trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectLesson(
                      (lessonIndexInCategory + 1) % categoryLessons.length
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  aria-label="Bài kế tiếp"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Color Role Legend */}
            <div className="flex flex-wrap items-center gap-1.5 border-y border-slate-100 py-2.5 dark:border-white/10">
              {ROLES_ORDER.map((role) => {
                const st = SYNTAX_ROLE_STYLES[role];
                return (
                  <span
                    key={role}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${st.chipClass}`}
                  >
                    <span className={`rounded px-1 text-[9px] font-black ${st.badgeClass}`}>
                      {st.label}
                    </span>
                    {st.descVi}
                  </span>
                );
              })}
            </div>

            {!practiceMode ? (
              <>
                {/* Form Morph Switcher Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {currentLesson.forms.map((form, idx) => {
                      const active = idx === activeFormIdx;
                      return (
                        <button
                          key={form.id}
                          type="button"
                          onClick={() => handleSelectForm(idx)}
                          className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold transition ${
                            active
                              ? 'border-cyan-500 bg-cyan-50 text-cyan-900 shadow-xs dark:border-cyan-400/70 dark:bg-cyan-500/25 dark:text-cyan-100'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                          }`}
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                          {form.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleTogglePractice}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    <Puzzle className="h-3.5 w-3.5" />
                    Thử tự ghép lại
                  </button>
                </div>

                {/* FLIP Animated Token Stage */}
                <div className="min-h-[146px] rounded-2xl border border-slate-200/80 bg-slate-50/85 p-5 dark:border-white/10 dark:bg-slate-950/60">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {activeForm.tokens.map((token) => {
                      const roleStyle = SYNTAX_ROLE_STYLES[token.role];
                      return (
                        <div
                          key={token.id}
                          ref={(node) => {
                            if (node) {
                              tokenRefs.current.set(token.id, node);
                            } else {
                              tokenRefs.current.delete(token.id);
                            }
                          }}
                          className={`flex flex-col items-start rounded-2xl border-2 px-3.5 py-2.5 shadow-xs ${roleStyle.chipClass}`}
                        >
                          <div className="mb-1 flex items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.2 text-[9px] font-black tracking-wide ${roleStyle.badgeClass}`}
                            >
                              {roleStyle.label}
                            </span>
                            {token.tag && (
                              <span className="text-[10px] font-bold opacity-80">
                                {token.tag}
                              </span>
                            )}
                          </div>
                          <span className="text-base font-black tracking-tight sm:text-lg">
                            {token.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Full Sentence + Audio Playback */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3.5 dark:border-white/10">
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        “{activeForm.fullSentence}”
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {activeForm.meaningVi}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentLesson.forms.map((form) => (
                        <button
                          key={`tts-${form.id}`}
                          type="button"
                          disabled={!ttsSupported}
                          onClick={() =>
                            speak(form.fullSentence, { lang: accent })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe {form.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mechanical Vietnamese Explanation Box */}
                <div className="rounded-2xl border border-amber-200/90 bg-amber-50/80 p-4 dark:border-amber-400/35 dark:bg-amber-500/15">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-200">
                    <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                    Giải thích cơ chế biến đổi ({activeForm.label}):
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                    {activeForm.transformationNoteVi}
                  </p>
                </div>
              </>
            ) : (
              /* INTERACTIVE "THỬ TỰ GHÉP LẠI" MODE */
              <div className="space-y-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-5 dark:border-emerald-400/30 dark:bg-slate-950/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      🧩 Chế độ Thử tự ghép lại
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      Chuyển câu gốc sang dạng{' '}
                      <span className="text-cyan-700 dark:text-cyan-300">
                        {targetPracticeForm.label}
                      </span>
                      :
                    </p>
                    <p className="mt-1 text-xs italic text-slate-600 dark:text-slate-300">
                      Câu gốc: “{currentLesson.forms[0]!.fullSentence}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleTogglePractice}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Quay lại xem X-Quang
                  </button>
                </div>

                {/* Answer Construction Slot */}
                <div className="min-h-[76px] rounded-2xl border-2 border-dashed border-emerald-300 bg-white/80 p-3.5 dark:border-emerald-400/40 dark:bg-slate-900/75">
                  {pickedTokenIds.length === 0 ? (
                    <p className="py-2 text-center text-xs text-slate-400">
                      Bấm lần lượt các khối từ bên dưới để ghép thành câu {targetPracticeForm.label}...
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {pickedTokenIds.map((id) => {
                        const tok = tokenById.get(id);
                        if (!tok) return null;
                        const st = SYNTAX_ROLE_STYLES[tok.role];
                        return (
                          <button
                            key={`picked-${id}`}
                            type="button"
                            onClick={() => handleRemovePickedToken(id)}
                            className={`rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold transition hover:opacity-80 ${st.chipClass}`}
                            title="Bấm để bỏ khối này ra"
                          >
                            {tok.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Shuffled Token Bank */}
                <div className="flex flex-wrap gap-2">
                  {shuffledPracticeTokens.map((tok) => {
                    const used = pickedTokenIds.includes(tok.id);
                    const st = SYNTAX_ROLE_STYLES[tok.role];
                    return (
                      <button
                        key={`bank-${tok.id}`}
                        type="button"
                        disabled={used}
                        onClick={() => handlePickBankToken(tok.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition disabled:opacity-25 ${st.chipClass}`}
                      >
                        <span className="mr-1 opacity-65">[{st.label}]</span>
                        {tok.text}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={pickedTokenIds.length === 0}
                    onClick={handleCheckPractice}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-40"
                  >
                    Kiểm tra cấu trúc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPickedTokenIds([]);
                      setPracticeStatus('idle');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Làm lại
                  </button>
                </div>

                {practiceStatus === 'correct' && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-100/80 p-3 text-xs font-bold text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p>Chính xác 100%! “{targetPracticeForm.fullSentence}”</p>
                      <p className="mt-0.5 font-medium opacity-90">
                        {targetPracticeForm.transformationNoteVi}
                      </p>
                    </div>
                  </div>
                )}

                {practiceStatus === 'wrong' && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p>Thứ tự chưa khớp — hãy kiểm tra vị trí Trợ động từ (Aux) và Chủ ngữ (S) nhé!</p>
                      <p className="mt-0.5 font-medium">
                        Gợi ý công thức: <code className="font-mono">{currentLesson.formulaVi}</code>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT (4 cols): Lesson Picker Inside Category */}
        <aside className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md lg:col-span-4 dark:border-white/10 dark:bg-slate-900/80">
          <div className="border-b border-slate-100 pb-3 dark:border-white/10">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {catMeta.labelVi}
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {catMeta.descriptionVi}
            </p>
          </div>

          <div className="space-y-2">
            {categoryLessons.map((lesson, idx) => {
              const active = idx === lessonIndexInCategory;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => handleSelectLesson(idx)}
                  className={`w-full rounded-2xl border p-3 text-left transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-50/90 shadow-xs dark:border-cyan-400/60 dark:bg-cyan-500/20'
                      : 'border-slate-200/70 bg-slate-50/70 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {idx + 1}. {lesson.titleVi}
                    </span>
                    <span className="shrink-0 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-black text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                      {lesson.cefrLevel}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {lesson.forms[0]!.fullSentence}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

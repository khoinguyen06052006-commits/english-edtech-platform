'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  GRAMMAR_LEVEL_META,
  GrammarExercise,
  GrammarProgressStatus,
  GrammarTopic,
  resolveVocabLinksForGrammarTopic,
  UserGrammarProgress,
} from '@/core/entities/grammar.entity';
import { GrammarTopicNeighbor } from '@/infrastructure/queries/grammar.queries';
import { submitGrammarPracticeAction } from '@/presentation/actions/grammar.actions';
import { ContentReportButton } from '@/presentation/components/shared/ContentReportButton';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';

interface HighlightedSentenceProps {
  sentence: string;
  highlightPhrase: string;
}

function HighlightedSentence({
  sentence,
  highlightPhrase,
}: HighlightedSentenceProps) {
  const phrase = highlightPhrase.trim();
  if (!phrase) return <span>{sentence}</span>;

  let idx = sentence.indexOf(phrase);
  if (idx === -1) {
    idx = sentence.toLowerCase().indexOf(phrase.toLowerCase());
  }
  if (idx === -1) return <span>{sentence}</span>;

  const before = sentence.slice(0, idx);
  const match = sentence.slice(idx, idx + phrase.length);
  const after = sentence.slice(idx + phrase.length);

  return (
    <span>
      {before}
      <mark className="rounded bg-violet-100 px-1 py-0.5 font-extrabold text-violet-950 ring-1 ring-violet-300 dark:bg-purple-500/25 dark:text-purple-100 dark:ring-purple-400/50">
        {match}
      </mark>
      {after}
    </span>
  );
}

function cleanSpeechSentence(raw: string): string {
  let clean = raw;
  if (clean.includes('->')) {
    clean = clean.split('->').pop()?.trim() ?? clean;
  }
  return clean
    .replace(/^(Sai|Đúng|BrE|AmE|Informal|Formal):\s*/gi, '')
    .replace(/\([^)]*[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ][^)]*\)/gi, '')
    .trim();
}

const EXERCISE_TYPE_LABELS: Record<GrammarExercise['type'], string> = {
  fill_blank: 'Điền cấu trúc',
  error_correction: 'Sửa lỗi sai',
  sentence_order: 'Sắp xếp câu',
};

interface GrammarStudioClientProps {
  topic: GrammarTopic;
  initialProgress: UserGrammarProgress | null;
  prevTopic: GrammarTopicNeighbor | null;
  nextTopic: GrammarTopicNeighbor | null;
}

export function GrammarStudioClient({
  topic,
  initialProgress,
  prevTopic,
  nextTopic,
}: GrammarStudioClientProps) {
  const { speak, isSupported } = useSpeech();

  const [status, setStatus] = useState<GrammarProgressStatus>(
    initialProgress?.status ?? 'not_started'
  );
  const [bestScore, setBestScore] = useState<number>(
    initialProgress?.bestScore ?? 0
  );

  // Per-question interaction states
  const [checkedAnswers, setCheckedAnswers] = useState<
    Record<string, { answer: string; isCorrect: boolean }>
  >({});
  const [sentenceOrderSelections, setSentenceOrderSelections] = useState<
    Record<string, number[]>
  >({});

  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [hasSavedCompletion, setHasSavedCompletion] = useState(false);
  const [streakDays, setStreakDays] = useState<number | null>(null);

  const totalExercises = topic.exercises.length;
  const answeredCount = Object.keys(checkedAnswers).length;
  const correctCount = useMemo(
    () =>
      Object.values(checkedAnswers).filter((entry) => entry.isCorrect).length,
    [checkedAnswers]
  );
  const allCompleted = totalExercises > 0 && answeredCount === totalExercises;
  const currentScorePercent = allCompleted
    ? Math.round((correctCount / totalExercises) * 100)
    : 0;

  // Automatically record completion when user finishes the final drill question
  useEffect(() => {
    if (!allCompleted || hasSavedCompletion) return;

    let cancelled = false;
    const persist = async () => {
      setIsSavingProgress(true);
      try {
        const res = await submitGrammarPracticeAction({
          topicId: topic.id,
          topicSlug: topic.slug,
          scorePercent: currentScorePercent,
        });

        if (!cancelled) {
          if (res.ok) {
            setStatus(res.data.status);
            setBestScore(res.data.bestScore);
            if (res.data.currentStreak != null) {
              setStreakDays(res.data.currentStreak);
            }
          }
          setHasSavedCompletion(true);
        }
      } finally {
        if (!cancelled) setIsSavingProgress(false);
      }
    };

    void persist();
    return () => {
      cancelled = true;
    };
  }, [
    allCompleted,
    currentScorePercent,
    hasSavedCompletion,
    topic.id,
    topic.slug,
  ]);

  const handleSelectChoice = (exercise: GrammarExercise, option: string) => {
    if (checkedAnswers[exercise.id]) return;
    const isCorrect =
      option.trim().toLowerCase() ===
      exercise.correct_answer.trim().toLowerCase();

    setCheckedAnswers((prev) => ({
      ...prev,
      [exercise.id]: { answer: option, isCorrect },
    }));
  };

  const handleToggleSentenceChunk = (exerciseId: string, chunkIdx: number) => {
    if (checkedAnswers[exerciseId]) return;
    setSentenceOrderSelections((prev) => {
      const current = prev[exerciseId] ?? [];
      if (current.includes(chunkIdx)) {
        return {
          ...prev,
          [exerciseId]: current.filter((idx) => idx !== chunkIdx),
        };
      }
      return {
        ...prev,
        [exerciseId]: [...current, chunkIdx],
      };
    });
  };

  const handleCheckSentenceOrder = (exercise: GrammarExercise) => {
    if (checkedAnswers[exercise.id]) return;
    const pickedIndices = sentenceOrderSelections[exercise.id] ?? [];
    const assembled = pickedIndices
      .map((idx) => exercise.options[idx] ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    const target = exercise.correct_answer.replace(/\s+/g, ' ').trim();
    const isCorrect = assembled.toLowerCase() === target.toLowerCase();

    setCheckedAnswers((prev) => ({
      ...prev,
      [exercise.id]: { answer: assembled, isCorrect },
    }));
  };

  const handleResetDrill = () => {
    setCheckedAnswers({});
    setSentenceOrderSelections({});
    setHasSavedCompletion(false);
  };

  const levelMeta =
    GRAMMAR_LEVEL_META.find((m) => m.level === topic.cefrLevel) ??
    GRAMMAR_LEVEL_META[0]!;

  const vocabLinks = useMemo(
    () => resolveVocabLinksForGrammarTopic(topic),
    [topic]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Top Breadcrumb + Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/grammar?level=${topic.cefrLevel}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Thư viện Ngữ pháp
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-white dark:border dark:border-white/15 dark:bg-slate-800 dark:text-slate-100">
            {topic.code}
          </span>
          <span className={`rounded-full px-3 py-1 ${levelMeta.badgeClass}`}>
            {levelMeta.label}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:border dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
            {topic.category}
          </span>

          {status === 'mastered' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã nắm vững ({bestScore}%)
            </span>
          ) : status === 'learning' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              Đang học ({bestScore}%)
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-500 dark:border dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-400">
              Chưa thực hành
            </span>
          )}

          <ContentReportButton
            contentType="grammar"
            contentId={topic.id}
            contentLabel={`${topic.code} · ${topic.titleVi}`}
          />
        </div>
      </div>

      {/* Hero Title + Formula Highlight Card */}
      <section className="overflow-hidden rounded-3xl border border-violet-200/90 bg-white shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <div className="aurora-keep-banner border-b border-violet-100 bg-gradient-to-br from-violet-50/80 via-white to-indigo-50/70 p-6 sm:p-8 dark:border-white/10 dark:from-purple-950/40 dark:via-slate-900/80 dark:to-indigo-950/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
                {topic.titleVi}
              </h1>
              <p className="mt-1 text-sm font-semibold text-violet-700 dark:text-purple-300">
                {topic.titleEn}
              </p>
            </div>
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-sm sm:flex dark:bg-purple-500/25 dark:border dark:border-purple-400/40 dark:text-purple-200">
              <GraduationCap className="h-6 w-6" />
            </span>
          </div>

          {/* Core Formula Highlight Block */}
          <div className="mt-5 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-400/35 dark:bg-slate-800/80">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              ✦ Công thức / Cấu trúc cốt lõi
            </p>
            <p className="mt-1.5 font-mono text-sm font-bold leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
              {topic.formula}
            </p>
          </div>
        </div>

        {/* Core Explanation + Highlighted Bilingual Examples */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <BookMarked className="h-4 w-4 text-violet-600 dark:text-purple-400" />
              Cách dùng &amp; Bản chất cần nhớ
            </h2>
            <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
              {topic.explanationVi}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ví dụ song ngữ (tô sáng cấu trúc)
            </h2>
            <div className="space-y-3">
              {topic.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-800/75"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                      <HighlightedSentence
                        sentence={ex.en}
                        highlightPhrase={ex.highlight_phrase}
                      />
                    </p>
                    <button
                      type="button"
                      disabled={!isSupported}
                      onClick={() => speak(cleanSpeechSentence(ex.en))}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 disabled:opacity-40 dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:border-purple-400/50 dark:hover:text-purple-200"
                      title="Nghe phát âm ví dụ"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-violet-600 dark:text-purple-400" />
                      Nghe
                    </button>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">→ {ex.vi}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Common Mistakes Callout Box */}
          <div className="rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50/90 to-rose-50/70 p-5 dark:border-amber-400/35 dark:bg-amber-500/15 dark:from-amber-500/15 dark:to-rose-500/10">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
                  Bẫy Lỗi Sai Thường Gặp Cần Tránh
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                  {topic.commonMistakes}
                </p>
              </div>
            </div>
          </div>

          {/* Cross-link to Mindmap / Flashcards for Group 1 & mapped topics */}
          {vocabLinks.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-400/30 dark:bg-emerald-500/15">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                  <h3 className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                    Ôn từ vựng liên quan trên Cây Tri Thức &amp; Flashcard SM-2
                  </h3>
                </div>
                <Link
                  href="/flashcards"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Mở Flashcards
                </Link>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {vocabLinks.map((vl) => (
                  <Link
                    key={vl.slug}
                    href={`/flashcards?branch=${vl.branchId}&leaf=${vl.slug}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/90 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50 dark:border-emerald-400/30 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-emerald-400/60 dark:hover:bg-slate-800"
                  >
                    <span className="truncate">{vl.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Mini-Drill Section */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold text-indigo-800 dark:border dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Phòng Luyện Tập Tức Thì ({answeredCount}/{totalExercises} câu)
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              Đạt từ 80% trở lên để đánh dấu &ldquo;Đã nắm vững&rdquo; chủ điểm này
            </h2>
          </div>

          {answeredCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetDrill}
              className="gap-1.5 rounded-xl text-xs font-bold dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Làm lại bài tập
            </Button>
          )}
        </div>

        {/* Progress Track */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/90">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
            style={{
              width: `${
                totalExercises > 0
                  ? Math.round((answeredCount / totalExercises) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="mt-6 space-y-6">
          {topic.exercises.map((ex, idx) => {
            const result = checkedAnswers[ex.id];
            const pickedIndices = sentenceOrderSelections[ex.id] ?? [];

            return (
              <div
                key={ex.id}
                className={`rounded-2xl border p-5 transition ${
                  result
                    ? result.isCorrect
                      ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-400/40 dark:bg-emerald-500/10'
                      : 'border-rose-300 bg-rose-50/40 dark:border-rose-400/40 dark:bg-rose-500/10'
                    : 'border-slate-200 bg-slate-50/50 dark:border-white/10 dark:bg-slate-800/75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                    Câu {idx + 1}/{totalExercises}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-sm dark:border dark:border-indigo-400/30 dark:bg-slate-900/80 dark:text-indigo-200">
                    {EXERCISE_TYPE_LABELS[ex.type]}
                  </span>
                </div>

                <p className="mt-2 whitespace-pre-line text-sm font-bold leading-relaxed text-slate-900 dark:text-slate-100">
                  {ex.prompt}
                </p>

                {ex.type === 'sentence_order' ? (
                  <div className="mt-4 space-y-3">
                    {/* Answer Tray */}
                    <div className="min-h-[48px] rounded-2xl border-2 border-dashed border-slate-300 bg-white p-3 dark:border-white/15 dark:bg-slate-900/70">
                      {pickedIndices.length === 0 ? (
                        <p className="text-xs text-slate-400 dark:text-slate-400">
                          Bấm lần lượt vào các cụm từ bên dưới để ghép thành câu đúng...
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {pickedIndices.map((chunkIdx, orderPos) => (
                            <button
                              key={`${chunkIdx}-${orderPos}`}
                              type="button"
                              disabled={Boolean(result)}
                              onClick={() =>
                                handleToggleSentenceChunk(ex.id, chunkIdx)
                              }
                              className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-900 transition hover:bg-indigo-100 disabled:opacity-80 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
                            >
                              {ex.options[chunkIdx]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Word Bank */}
                    <div className="flex flex-wrap gap-2">
                      {ex.options.map((chunk, chunkIdx) => {
                        const used = pickedIndices.includes(chunkIdx);
                        return (
                          <button
                            key={chunkIdx}
                            type="button"
                            disabled={used || Boolean(result)}
                            onClick={() =>
                              handleToggleSentenceChunk(ex.id, chunkIdx)
                            }
                            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              used
                                ? 'border-slate-200 bg-slate-100 text-slate-300 dark:border-white/5 dark:bg-slate-800/40 dark:text-slate-600'
                                : 'border-slate-200 bg-white text-slate-800 shadow-sm hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:border-indigo-400/50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {chunk}
                          </button>
                        );
                      })}
                    </div>

                    {!result && (
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          disabled={pickedIndices.length === 0}
                          onClick={() => handleCheckSentenceOrder(ex)}
                          className="rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          Kiểm tra câu này
                        </Button>
                        {pickedIndices.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSentenceOrderSelections((prev) => ({
                                ...prev,
                                [ex.id]: [],
                              }))
                            }
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                          >
                            Xóa xếp lại
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {ex.options.map((option, optIdx) => {
                      const isChosen = result?.answer === option;
                      const isRightOption =
                        option.trim().toLowerCase() ===
                        ex.correct_answer.trim().toLowerCase();

                      let btnClass =
                        'border-slate-200 bg-white text-slate-800 hover:border-violet-400 hover:bg-violet-50/40 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:border-purple-400/50 dark:hover:bg-slate-800';
                      if (result) {
                        if (isRightOption) {
                          btnClass =
                            'border-emerald-500 bg-emerald-100/90 text-emerald-950 font-bold dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100';
                        } else if (isChosen && !isRightOption) {
                          btnClass =
                            'border-rose-500 bg-rose-100/90 text-rose-950 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-100';
                        } else {
                          btnClass =
                            'border-slate-200 bg-white/70 text-slate-500 dark:border-white/10 dark:bg-slate-900/40 dark:text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() => handleSelectChoice(ex, option)}
                          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${btnClass}`}
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-extrabold">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="leading-relaxed">{option}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {result && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-white px-4 py-3 text-xs text-slate-700 shadow-sm dark:border dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200">
                    {result.isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {result.isCorrect
                          ? 'Chính xác!'
                          : `Chưa đúng — Đáp án chuẩn: "${ex.correct_answer}"`}
                      </p>
                      <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                        {ex.explanation_vi}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Completion Banner + Streak + Cat Meme */}
        {allCompleted && (
          <div className="mt-7 space-y-5 border-t border-slate-100 pt-6 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Kết quả luyện tập ngữ pháp
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-950 dark:text-emerald-100">
                  {correctCount}/{totalExercises} câu đúng ({currentScorePercent}%)
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  {isSavingProgress ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang lưu tiến độ vào hệ thống...
                    </span>
                  ) : currentScorePercent >= 80 ? (
                    '🎉 Tuyệt vời! Chủ điểm này đã chuyển sang trạng thái Đã nắm vững.'
                  ) : (
                    '💡 Đạt từ 80% để hoàn tất Đã nắm vững — bạn có thể bấm Làm lại để nâng điểm!'
                  )}
                </p>
              </div>

              {streakDays != null && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-sm dark:border dark:border-white/10 dark:bg-slate-800/85">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Chuỗi học tập
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {streakDays} ngày liên tiếp
                    </p>
                  </div>
                </div>
              )}
            </div>

            <MemeCard
              meme={getMemeForQuizScore(currentScorePercent)}
              heading="Cat Meme chúc mừng luyện xong ngữ pháp"
              compact
            />
          </div>
        )}
      </section>

      {/* Previous / Next Topic Sequential Navigation (GR-A1-01 -> GR-C2-12) */}
      <nav className="grid gap-3 sm:grid-cols-2">
        {prevTopic ? (
          <Link
            href={`/grammar/${prevTopic.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/40 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-400">
                ← Bài trước · {prevTopic.code} ({prevTopic.cefrLevel})
              </p>
              <p className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {prevTopic.titleVi}
              </p>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextTopic && (
          <Link
            href={`/grammar/${nextTopic.slug}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-right shadow-sm transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-purple-400/40 dark:hover:bg-slate-800"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-violet-600 dark:text-purple-300">
                Bài tiếp theo · {nextTopic.code} ({nextTopic.cefrLevel}) →
              </p>
              <p className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {nextTopic.titleVi}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-violet-600 dark:text-purple-300" />
          </Link>
        )}
      </nav>
    </div>
  );
}

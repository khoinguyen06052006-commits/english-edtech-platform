'use client';

import React, { useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import {
  cosineSimilarity,
  evaluateParaphraseChallenge,
  PARAPHRASE_CHALLENGE_PROMPTS,
  ParaphraseEvaluation,
} from '@/lib/local-ai/vector-math';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';

/**
 * Interactive "Thử thách viết lại câu (Paraphrase)" mini-card embedded inside `/journal`.
 * Uses local MiniLM Cosine Similarity + >75% anti-verbatim overlap filter (0 API keys).
 */
export function ParaphraseChallengeCard() {
  const { minilm, loadMiniLm, embedTexts } = useLocalAi();
  const [promptIdx, setPromptIdx] = useState(0);
  const [userDraft, setUserDraft] = useState('');
  const [isScoring, setIsScoring] = useState(false);
  const [evaluation, setEvaluation] = useState<ParaphraseEvaluation | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePrompt = useMemo(
    () =>
      PARAPHRASE_CHALLENGE_PROMPTS[
        promptIdx % PARAPHRASE_CHALLENGE_PROMPTS.length
      ]!,
    [promptIdx]
  );

  const handleNextPrompt = () => {
    setPromptIdx((i) => (i + 1) % PARAPHRASE_CHALLENGE_PROMPTS.length);
    setUserDraft('');
    setEvaluation(null);
    setErrorMsg(null);
  };

  const handleEvaluateParaphrase = async () => {
    const clean = userDraft.trim();
    if (clean.length < 8) {
      setErrorMsg('Hãy viết một câu tiếng Anh hoàn chỉnh trước khi chấm nhé.');
      return;
    }

    setErrorMsg(null);
    setIsScoring(true);

    try {
      let cosineScore = 0;
      if (minilm.status !== 'ready') {
        const loaded = await loadMiniLm();
        if (!loaded) {
          setErrorMsg(
            'Chưa thể tải MiniLM cục bộ lúc này — hãy thử lại khi có mạng ổn định.'
          );
          return;
        }
      }

      const [vecSrc, vecUser] = await embedTexts([activePrompt.sourceEn, clean]);
      if (!vecSrc || !vecUser || vecSrc.length === 0 || vecUser.length === 0) {
        setErrorMsg('Không tính được vector ngữ nghĩa. Hãy thử lại.');
        return;
      }
      cosineScore = cosineSimilarity(vecSrc, vecUser);
      setEvaluation(
        evaluateParaphraseChallenge(activePrompt.sourceEn, clean, cosineScore)
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Lỗi khi chấm Paraphrase cục bộ.'
      );
    } finally {
      setIsScoring(false);
    }
  };

  return (
    <section className="space-y-4 rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-md backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Target className="h-3.5 w-3.5" />
              🎯 Thử thách viết lại câu (Paraphrase · MiniLM cục bộ)
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {activePrompt.level} · {activePrompt.topicVi}
            </span>
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Viết lại câu sau bằng từ vựng &amp; cấu trúc khác (không chép &gt;75% từ gốc)
          </h2>
        </div>

        <button
          type="button"
          onClick={handleNextPrompt}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Đổi câu khác
        </button>
      </div>

      {/* Source Sentence */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/75">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
          “{activePrompt.sourceEn}”
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          {activePrompt.meaningVi}
        </p>
        <p className="mt-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
          💡 Gợi ý: {activePrompt.hintVi}
        </p>
      </div>

      {/* User Paraphrase Input */}
      <div className="space-y-2.5">
        <textarea
          value={userDraft}
          onChange={(e) => {
            setUserDraft(e.target.value);
            setEvaluation(null);
          }}
          rows={2}
          placeholder="Nhập câu viết lại (Paraphrase) bằng tiếng Anh tại đây..."
          className="w-full rounded-2xl border border-slate-200 bg-slate-50/75 p-3.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-white/10 dark:bg-slate-950/60 dark:text-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Brain className="h-3.5 w-3.5 text-indigo-500" />
            {minilm.status === 'ready'
              ? 'Bộ não MiniLM đã sẵn sàng chấm Cosine Similarity 0ms!'
              : minilm.status === 'loading'
                ? `Đang tải MiniLM (${minilm.progressPercent}%)...`
                : 'Bấm chấm sẽ tự kích hoạt tải opt-in MiniLM (~25 MB, 0 API Key).'}
          </span>

          <button
            type="button"
            disabled={!userDraft.trim() || isScoring || minilm.status === 'loading'}
            onClick={() => void handleEvaluateParaphrase()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {isScoring || minilm.status === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : minilm.status === 'ready' ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {minilm.status === 'ready'
              ? 'Chấm độ sát nghĩa (%)'
              : 'Tải MiniLM & Chấm Paraphrase'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs font-bold text-rose-600 dark:text-rose-300">
          {errorMsg}
        </p>
      )}

      {evaluation && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs ${
            evaluation.passed
              ? 'border-emerald-300 bg-emerald-50/85 text-emerald-950 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-100'
              : 'border-amber-300 bg-amber-50/85 text-amber-950 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-100'
          }`}
        >
          {evaluation.passed ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black">{evaluation.verdictLabelVi}</span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[11px] font-black text-indigo-700 dark:bg-slate-900/75 dark:text-indigo-200">
                Sát nghĩa: {evaluation.semanticPercent}%
              </span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[11px] font-black text-slate-700 dark:bg-slate-900/75 dark:text-slate-200">
                Trùng từ gốc: {evaluation.overlapPercent}%
              </span>
            </div>
            <p className="leading-relaxed">{evaluation.feedbackVi}</p>
          </div>
        </div>
      )}
    </section>
  );
}

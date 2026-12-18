'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Brain,
  Check,
  Clock,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  GeneratedQuizSession,
  VocabQuizQuestionMode,
  VocabQuizSourceMode,
} from '@/application/dtos/vocab-quiz.dto';
import { CEFRLevel, Deck } from '@/core/entities/flashcard.entity';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { loadSavedMistakeCards } from '@/shared/data/demo-learning-data';
import { LOCAL_AI_MINILM_MODEL_ID } from '@/lib/local-ai/local-ai-client';
import { getAllCachedCardVectors } from '@/lib/local-ai/vector-cache';
import {
  selectSmartSemanticDistractors,
  VectorCandidate,
} from '@/lib/local-ai/vector-math';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';

interface VocabQuizConfiguratorProps {
  decks: Deck[];
  isAuthenticated: boolean;
  onQuizGenerated: (session: GeneratedQuizSession) => void;
}

const LEVEL_OPTIONS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const COUNT_OPTIONS: Array<10 | 15 | 20 | 30> = [10, 15, 20, 30];

export function VocabQuizConfigurator({
  decks,
  isAuthenticated,
  onQuizGenerated,
}: VocabQuizConfiguratorProps) {
  const [sourceMode, setSourceMode] = useState<VocabQuizSourceMode>(
    decks.length > 0 ? 'decks' : 'levels'
  );
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>(() =>
    decks[0] ? [decks[0].id] : []
  );
  const [deckSearch, setDeckSearch] = useState('');
  const [selectedLevels, setSelectedLevels] = useState<CEFRLevel[]>(['A2', 'B1']);
  const [questionMode, setQuestionMode] =
    useState<VocabQuizQuestionMode>('mixed');
  const [questionCount, setQuestionCount] = useState<10 | 15 | 20 | 30>(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { cachedVectorCount } = useLocalAi();
  const [useSemanticDistractors, setUseSemanticDistractors] = useState(true);

  const filteredDecks = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    return decks.filter((d) => {
      if (d.cardsCount <= 0) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.topic.toLowerCase().includes(q) ||
        d.cefrLevel.toLowerCase().includes(q)
      );
    });
  }, [deckSearch, decks]);

  const toggleDeck = (deckId: string) => {
    setSelectedDeckIds((prev) =>
      prev.includes(deckId)
        ? prev.filter((id) => id !== deckId)
        : [...prev, deckId]
    );
  };

  const toggleLevel = (lvl: CEFRLevel) => {
    setSelectedLevels((prev) =>
      prev.includes(lvl) ? prev.filter((l) => l !== lvl) : [...prev, lvl]
    );
  };

  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      let semanticDistractorMap:
        | Record<string, { en: string[]; vi: string[] }>
        | undefined;

      // If MiniLM vector cache exists in IndexedDB, compute same-POS Cosine [0.45..0.82] distractors
      if (useSemanticDistractors && cachedVectorCount >= 12) {
        try {
          const cached = await getAllCachedCardVectors(LOCAL_AI_MINILM_MODEL_ID);
          if (cached.length >= 12) {
            const candidates: VectorCandidate[] = cached.map((v) => ({
              id: v.cardId,
              frontText: v.frontText,
              backText: v.backText,
              partOfSpeech: v.partOfSpeech ?? null,
              vector: v.vector,
            }));

            const deckIdSet = new Set(selectedDeckIds);
            const focusList =
              sourceMode === 'decks' && deckIdSet.size > 0
                ? candidates.filter((_, idx) =>
                    cached[idx]?.deckId
                      ? deckIdSet.has(cached[idx]!.deckId!)
                      : false
                  )
                : candidates;

            const targets = (focusList.length > 0 ? focusList : candidates).slice(
              0,
              60
            );
            const builtMap: Record<string, { en: string[]; vi: string[] }> = {};
            for (const target of targets) {
              const picked = selectSmartSemanticDistractors(target, candidates, {
                count: 3,
                minCosine: 0.45,
                maxCosine: 0.82,
              });
              if (picked.length > 0) {
                builtMap[target.frontText.trim().toLowerCase()] = {
                  en: picked.map((p) => p.frontText),
                  vi: picked.map((p) => p.backText),
                };
              }
            }
            if (Object.keys(builtMap).length > 0) {
              semanticDistractorMap = builtMap;
            }
          }
        } catch {
          // Safe fallback to standard server distractors
        }
      }

      const response = await fetch('/api/quiz/vocab-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceMode,
          deckIds: sourceMode === 'decks' ? selectedDeckIds : [],
          cefrLevels: sourceMode === 'levels' ? selectedLevels : [],
          questionMode,
          questionCount,
          localMistakes:
            sourceMode === 'learned_and_mistakes'
              ? loadSavedMistakeCards()
              : [],
          semanticDistractorMap,
        }),
      });

      const payload = (await response.json()) as GeneratedQuizSession & {
        error?: string;
      };

      if (!response.ok || !payload.questions) {
        setErrorMessage(
          payload.error ?? 'Không thể tạo đề thi từ kho từ vựng.'
        );
        setIsGenerating(false);
        return;
      }

      onQuizGenerated(payload);
    } catch {
      setErrorMessage('Lỗi kết nối khi tạo đề từ kho từ vựng.');
    } finally {
      setIsGenerating(false);
    }
  };

  const estimatedMinutes = Math.round((questionCount * 45) / 60);

  return (
    <Card className="mx-auto max-w-4xl space-y-7 p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6 dark:border-white/10">
        <div className="space-y-1.5">
          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            100% Kho Từ Vựng Chuẩn Hóa Supabase
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Tạo đề kiểm tra từ Kho Từ Vựng
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tự động xáo trộn thành 4 dạng câu hỏi (Anh→Việt, Việt→Anh, Điền câu ví dụ, Từ đồng nghĩa) trực tiếp từ thẻ Flashcard.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
          <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>
            45s/câu · ~{estimatedMinutes} phút
          </span>
        </div>
      </div>

      {cachedVectorCount >= 12 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 text-xs dark:border-indigo-400/35 dark:bg-indigo-500/15">
          <span className="inline-flex items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
            <Brain className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
            MiniLM cục bộ ({cachedVectorCount} vector): Tự chọn đáp án nhiễu cùng từ loại ở vùng khó vừa (Cosine 0.45–0.82)
          </span>
          <button
            type="button"
            onClick={() => setUseSemanticDistractors((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-extrabold transition ${
              useSemanticDistractors
                ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {useSemanticDistractors ? 'Đang bật' : 'Tắt (ngẫu nhiên)'}
          </button>
        </div>
      )}

      {/* 1. Source Mode Selector */}
      <div className="space-y-4">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          1. Chọn nguồn từ vựng
        </label>

        <div className="grid gap-3 md:grid-cols-3">
          {(
            [
              {
                id: 'decks',
                title: 'Chọn bộ thẻ (Decks)',
                desc: 'Chọn 1 hoặc nhiều bộ thẻ bạn muốn ôn',
                icon: Layers,
              },
              {
                id: 'levels',
                title: 'Lọc theo trình độ (A1–C2)',
                desc: 'Tổng hợp ngẫu nhiên theo cấp độ CEFR',
                icon: Sparkles,
              },
              {
                id: 'learned_and_mistakes',
                title: 'Từ đã học / Hay làm sai',
                desc: 'Ưu tiên từ vựng yếu trong SM-2 & Quiz',
                icon: RotateCcw,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = sourceMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSourceMode(item.id)}
                className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/70 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:border dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-3 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
                <span className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-panel A: Select 1 or multiple Decks */}
        {sourceMode === 'decks' && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={deckSearch}
                  onChange={(e) => setDeckSearch(e.target.value)}
                  placeholder="Tìm bộ thẻ theo tên, chủ đề hoặc trình độ..."
                  className="h-10 bg-white pl-9 text-xs dark:bg-slate-800/80"
                />
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-300">
                  Đã chọn: <strong>{selectedDeckIds.length}</strong> bộ
                </span>
                {selectedDeckIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDeckIds([])}
                    className="text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>
            </div>

            {filteredDecks.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Không tìm thấy bộ thẻ có dữ liệu từ vựng phù hợp.
              </p>
            ) : (
              <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredDecks.map((deck) => {
                  const isChecked = selectedDeckIds.includes(deck.id);
                  return (
                    <button
                      key={deck.id}
                      type="button"
                      onClick={() => toggleDeck(deck.id)}
                      className={`flex items-start justify-between gap-2 rounded-xl border bg-white p-3 text-left transition dark:bg-slate-800/75 ${
                        isChecked
                          ? 'border-emerald-500 ring-1 ring-emerald-500 dark:border-emerald-400/60 dark:ring-emerald-400/50'
                          : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="line-clamp-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                          {deck.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                            {deck.cefrLevel}
                          </span>
                          <span>{deck.cardsCount} thẻ</span>
                        </div>
                      </div>

                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isChecked
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-500'
                            : 'border-slate-300 bg-white dark:border-white/20 dark:bg-slate-900/70'
                        }`}
                      >
                        {isChecked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sub-panel B: Filter by CEFR levels */}
        {sourceMode === 'levels' && (
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-900/80">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn 1 hoặc nhiều cấp độ CEFR muốn kiểm tra:
            </p>
            <div className="flex flex-wrap gap-2">
              {LEVEL_OPTIONS.map((lvl) => {
                const selected = selectedLevels.includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleLevel(lvl)}
                    className={`rounded-xl border-2 px-4 py-2 text-xs font-extrabold transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-600 text-white dark:border-indigo-400/60 dark:bg-indigo-500/25 dark:text-indigo-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-panel C: Learned & Mistake review */}
        {sourceMode === 'learned_and_mistakes' && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
            {isAuthenticated ? (
              <p>
                Hệ thống sẽ tự động ưu tiên lọc các từ có số lần quên cao trong{' '}
                <strong>user_card_progress</strong> (SM-2) và các từ bạn từng trả lời sai trong{' '}
                <strong>quiz_attempts</strong> để tập trung ôn trúng điểm yếu.
              </p>
            ) : (
              <p>
                Bạn chưa đăng nhập — hệ thống sẽ tạo đề từ các từ sai bạn đã lưu trên trình duyệt này. Đăng nhập để đồng bộ đầy đủ dữ liệu học SM-2 và lịch sử làm bài trên Supabase.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 2. Question Mode & 3. Question Count */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Hình thức câu hỏi
          </label>
          <div className="space-y-2">
            {(
              [
                {
                  id: 'mixed',
                  title: 'Hỗn hợp (Trắc nghiệm + Điền từ)',
                  hint: 'Đa dạng 4 dạng câu hỏi: Anh–Việt, Việt–Anh, ví dụ & đồng nghĩa',
                },
                {
                  id: 'multiple_choice',
                  title: 'Chỉ trắc nghiệm (4 đáp án)',
                  hint: 'Hỗ trợ chọn nhanh bằng phím tắt A, B, C, D',
                },
                {
                  id: 'fill_in_blank',
                  title: 'Chỉ gõ từ (Luyện chính tả)',
                  hint: 'Tự gõ từ tiếng Anh vào câu ví dụ hoặc theo nghĩa tiếng Việt',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setQuestionMode(opt.id)}
                className={`w-full rounded-2xl border-2 px-4 py-3 text-left transition ${
                  questionMode === opt.id
                    ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400/50 dark:bg-indigo-500/20'
                    : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  {opt.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{opt.hint}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            3. Số lượng câu hỏi
          </label>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {COUNT_OPTIONS.map((count) => {
              const selected = questionCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  className={`rounded-2xl border-2 p-3.5 text-center transition ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-400/50 dark:bg-emerald-500/20'
                      : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {count}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">câu</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-white/10">
        <p className="text-xs text-slate-500">
          Các từ làm sai sẽ tự động được đánh dấu ôn lại trong{' '}
          <strong>SM-2 Flashcards</strong> &amp; <strong>Ôn lỗi sai</strong>.
        </p>

        <Button
          type="button"
          size="lg"
          disabled={isGenerating}
          onClick={() => void handleGenerate()}
          className="border-b-4 border-emerald-700 bg-emerald-500 px-8 font-extrabold text-white hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang sinh câu hỏi...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Bắt đầu làm bài
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}

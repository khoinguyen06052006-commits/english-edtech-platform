'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Headphones,
  Languages,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { formatPartOfSpeechLabel } from '@/core/entities/flashcard.entity';
import {
  GrammarHighlightColorTag,
  READING_CATEGORY_LABELS,
  READING_LEVEL_META,
  ReadingGrammarHighlight,
  ReadingPassage,
  ReadingVocabularyNote,
  UserReadingProgress,
} from '@/core/entities/reading.entity';
import {
  completeReadingPassageAction,
  markReadingInProgressAction,
  saveReadingWordToFlashcardAction,
} from '@/presentation/actions/reading.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { AudioCommutePlayer } from '@/presentation/components/features/audio/AudioCommutePlayer';
import { ReadingDictationCloze } from '@/presentation/components/features/reading/ReadingDictationCloze';
import { loadLocalCustomPassages } from '@/presentation/components/features/reading/ReadingCatalogClient';
import { Button } from '@/presentation/components/ui/button';
import {
  SpeechSequenceItem,
  useReadingSpeech,
} from '@/presentation/hooks/useReadingSpeech';
import { findMatchingGrammarTopicForHighlight } from '@/shared/utils/grammar-matcher';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  findVocabularyNoteForWord,
  normalizeLookupWord,
  parseParagraphSegments,
  resolveLemmaKey,
} from '@/shared/utils/reading-tokenizer';

type FontScale = 'S' | 'M' | 'L';
type InspectorTab = 'vocab' | 'grammar';

interface SelectedWordState {
  tokenKey: string;
  word: string;
  normalizedWord: string;
  lemmaKey: string;
  sentenceText: string;
  paragraphTranslationVi: string;
  note: ReadingVocabularyNote | null;
  isLoadingLookup: boolean;
}

const FONT_CLASSES: Record<FontScale, string> = {
  S: 'text-[15px] leading-7',
  M: 'text-[17px] leading-8',
  L: 'text-[19px] leading-9',
};

const GRAMMAR_UNDERLINE_CLASSES: Record<GrammarHighlightColorTag, string> = {
  indigo: 'border-indigo-400/90 hover:bg-indigo-50/70 dark:hover:bg-indigo-500/20',
  emerald: 'border-emerald-400/90 hover:bg-emerald-50/70 dark:hover:bg-emerald-500/20',
  amber: 'border-amber-500/90 hover:bg-amber-50/70 dark:hover:bg-amber-500/20',
  rose: 'border-rose-400/90 hover:bg-rose-50/70 dark:hover:bg-rose-500/20',
  violet: 'border-violet-400/90 hover:bg-violet-50/70 dark:hover:bg-violet-500/20',
  sky: 'border-sky-400/90 hover:bg-sky-50/70 dark:hover:bg-sky-500/20',
};

const GRAMMAR_TAG_BADGE: Record<GrammarHighlightColorTag, string> = {
  indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/40',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/40',
  amber: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40',
  rose: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/40',
  violet: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-purple-500/20 dark:text-purple-200 dark:border-purple-400/40',
  sky: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/40',
};

interface InteractiveReaderProps {
  initialPassage: ReadingPassage | null;
  slug: string;
  initialProgress: UserReadingProgress | null;
  initialSavedFrontTexts: string[];
  relatedPassages: Array<
    Pick<
      ReadingPassage,
      'slug' | 'title' | 'titleVi' | 'cefrLevel' | 'category' | 'estimatedMinutes'
    >
  >;
  initialMode?: 'read' | 'dictation';
}

export function InteractiveReader({
  initialPassage,
  slug,
  initialProgress,
  initialSavedFrontTexts,
  relatedPassages,
  initialMode = 'read',
}: InteractiveReaderProps) {
  const [passage, setPassage] = useState<ReadingPassage | null>(initialPassage);
  const [checkedLocalPassage, setCheckedLocalPassage] = useState(
    Boolean(initialPassage)
  );

  // Reading Preferences & UI Controls
  const [fontScale, setFontScale] = useState<FontScale>('M');
  const [showGrammarHighlights, setShowGrammarHighlights] = useState(true);
  const [revealedParagraphIds, setRevealedParagraphIds] = useState<Set<string>>(
    () => new Set()
  );

  // Selection & Inspector State
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('vocab');
  const [selectedWord, setSelectedWord] = useState<SelectedWordState | null>(
    null
  );
  const [selectedGrammar, setSelectedGrammar] =
    useState<ReadingGrammarHighlight | null>(null);
  const [altWordCandidate, setAltWordCandidate] = useState<{
    tokenKey: string;
    word: string;
    sentenceText: string;
    paragraphTranslationVi: string;
  } | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Saved words & inline custom Vietnamese meaning state
  const [savedWordsSet, setSavedWordsSet] = useState<Set<string>>(
    () => new Set(initialSavedFrontTexts.map((w) => w.toLowerCase()))
  );
  const [isSavingWord, setIsSavingWord] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [customMeaningInput, setCustomMeaningInput] = useState('');

  // Comprehension Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScorePercent, setQuizScorePercent] = useState<number | null>(
    initialProgress?.quizScore ?? null
  );
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [streakDays, setStreakDays] = useState<number | null>(null);
  const [hasLocalCompletion, setHasLocalCompletion] = useState(
    initialProgress?.status === 'completed'
  );
  const [audioCommuteOpen, setAudioCommuteOpen] = useState(false);
  const [dictationMode, setDictationMode] = useState(
    initialMode === 'dictation'
  );
  const [commuteActiveSentence, setCommuteActiveSentence] = useState<{
    text: string;
    paragraphId: string;
  } | null>(null);

  const handleCommuteSentenceChange = useCallback(
    (sentenceText: string | null, paragraphId: string | null) => {
      if (!sentenceText || !paragraphId) {
        setCommuteActiveSentence(null);
      } else {
        setCommuteActiveSentence({ text: sentenceText, paragraphId });
      }
    },
    []
  );

  // Lookup cache for non-curated words clicked in the article
  const lookupCacheRef = useRef<Map<string, ReadingVocabularyNote | null>>(
    new Map()
  );

  // Speech engine
  const speech = useReadingSpeech();

  // Check localStorage for saved custom passage if not persisted to DB yet
  useEffect(() => {
    if (!initialPassage) {
      const localMatch = loadLocalCustomPassages().find((p) => p.slug === slug);
      if (localMatch) {
        setPassage(localMatch);
      }
      setCheckedLocalPassage(true);
    }
  }, [initialPassage, slug]);

  // Mark passage as "in_progress" on first visit if no progress record exists yet
  useEffect(() => {
    if (!passage || initialProgress) return;
    void markReadingInProgressAction({
      passageId: passage.id,
      passageSlug: passage.slug,
    });
  }, [passage, initialProgress]);

  // Parsed paragraphs with exact grammar segments & word tokens
  const parsedParagraphs = useMemo(() => {
    if (!passage) return [];
    return passage.paragraphs.map((para) => {
      const highlightsForPara = passage.grammarHighlights.filter(
        (gh) => gh.paragraph_id === para.id
      );
      const parsed = parseParagraphSegments(para.text, highlightsForPara);
      return {
        paragraph: para,
        sentences: parsed.sentences,
        segments: parsed.segments,
      };
    });
  }, [passage]);

  // Flat list of sentences for full-passage TTS playback
  const speechSequenceItems = useMemo<SpeechSequenceItem[]>(() => {
    const items: SpeechSequenceItem[] = [];
    for (const block of parsedParagraphs) {
      for (const s of block.sentences) {
        items.push({
          key: `${block.paragraph.id}:${s.index}`,
          text: s.text,
        });
      }
    }
    return items;
  }, [parsedParagraphs]);

  // Auto-scroll active spoken sentence into gentle view
  useEffect(() => {
    if (!speech.activeSentenceKey) return;
    const el = document.querySelector(
      `[data-sentence-key="${speech.activeSentenceKey}"]`
    );
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [speech.activeSentenceKey]);

  const inspectWord = useCallback(
    async (params: {
      tokenKey: string;
      rawWord: string;
      sentenceText: string;
      paragraphTranslationVi: string;
    }) => {
      if (!passage) return;
      const norm = normalizeLookupWord(params.rawWord);
      if (!norm) return;

      const curatedNote = findVocabularyNoteForWord(
        params.rawWord,
        passage.vocabularyNotes
      );
      const lemmaKey = resolveLemmaKey(params.rawWord, curatedNote);

      setSelectedGrammar(null);
      setAltWordCandidate(null);
      setInspectorTab('vocab');
      setSaveFeedback(null);
      setMobileDrawerOpen(true);

      if (curatedNote) {
        setCustomMeaningInput(curatedNote.context_meaning_vi);
        setSelectedWord({
          tokenKey: params.tokenKey,
          word: params.rawWord,
          normalizedWord: norm,
          lemmaKey,
          sentenceText: params.sentenceText,
          paragraphTranslationVi: params.paragraphTranslationVi,
          note: curatedNote,
          isLoadingLookup: false,
        });
        return;
      }

      // Check local lookup cache first
      if (lookupCacheRef.current.has(norm)) {
        const cached = lookupCacheRef.current.get(norm) ?? null;
        setCustomMeaningInput(cached?.meaning_vi ?? '');
        setSelectedWord({
          tokenKey: params.tokenKey,
          word: params.rawWord,
          normalizedWord: norm,
          lemmaKey: cached?.lemma ?? norm,
          sentenceText: params.sentenceText,
          paragraphTranslationVi: params.paragraphTranslationVi,
          note: cached,
          isLoadingLookup: false,
        });
        return;
      }

      setCustomMeaningInput('');
      setSelectedWord({
        tokenKey: params.tokenKey,
        word: params.rawWord,
        normalizedWord: norm,
        lemmaKey: norm,
        sentenceText: params.sentenceText,
        paragraphTranslationVi: params.paragraphTranslationVi,
        note: null,
        isLoadingLookup: true,
      });

      try {
        const res = await fetch(
          `/api/reading/lookup?word=${encodeURIComponent(norm)}`
        );
        const data = (await res.json()) as { note: ReadingVocabularyNote | null };
        lookupCacheRef.current.set(norm, data.note ?? null);

        setSelectedWord((prev) => {
          if (!prev || prev.tokenKey !== params.tokenKey) return prev;
          return {
            ...prev,
            lemmaKey: data.note?.lemma ?? prev.lemmaKey,
            note: data.note ?? null,
            isLoadingLookup: false,
          };
        });
        if (data.note?.meaning_vi) {
          setCustomMeaningInput(data.note.meaning_vi);
        }
      } catch {
        setSelectedWord((prev) =>
          prev && prev.tokenKey === params.tokenKey
            ? { ...prev, isLoadingLookup: false }
            : prev
        );
      }
    },
    [passage]
  );

  const inspectGrammarHighlight = useCallback(
    (
      gh: ReadingGrammarHighlight,
      clickedWordMeta?: {
        tokenKey: string;
        word: string;
        sentenceText: string;
        paragraphTranslationVi: string;
      },
      scrollIntoText = false
    ) => {
      setSelectedWord(null);
      setSelectedGrammar(gh);
      setAltWordCandidate(clickedWordMeta ?? null);
      setInspectorTab('grammar');
      setMobileDrawerOpen(true);

      if (scrollIntoText) {
        if (!showGrammarHighlights) {
          setShowGrammarHighlights(true);
        }
        requestAnimationFrame(() => {
          const target = document.querySelector(`[data-grammar-id="${gh.id}"]`);
          if (target && typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }
    },
    [showGrammarHighlights]
  );

  const handleSaveSelectedWordToFlashcard = async () => {
    if (!passage || !selectedWord) return;
    const front = selectedWord.note?.lemma || selectedWord.normalizedWord;
    const meaning =
      customMeaningInput.trim() ||
      selectedWord.note?.context_meaning_vi ||
      selectedWord.note?.meaning_vi ||
      `Từ xuất hiện trong bài đọc "${passage.title}"`;

    setIsSavingWord(true);
    setSaveFeedback(null);

    try {
      const res = await saveReadingWordToFlashcardAction({
        passageId: passage.id,
        passageSlug: passage.slug,
        word: front,
        meaningVi: meaning,
        ipa: selectedWord.note?.ipa ?? null,
        partOfSpeech: selectedWord.note?.part_of_speech ?? null,
        exampleSentence:
          selectedWord.note?.example_en || selectedWord.sentenceText,
        exampleTranslation:
          selectedWord.note?.example_vi || selectedWord.paragraphTranslationVi,
        synonyms: selectedWord.note?.synonyms ?? [],
        cefrLevel: passage.cefrLevel,
      });

      if (!res.ok) {
        setSaveFeedback(res.error);
        setIsSavingWord(false);
        return;
      }

      setSavedWordsSet((prev) => {
        const next = new Set(prev);
        next.add(front.toLowerCase());
        next.add(selectedWord.normalizedWord.toLowerCase());
        return next;
      });
      setSaveFeedback('Đã lưu vào bộ thẻ "Từ vựng từ Bài Đọc"!');
    } catch {
      setSaveFeedback('Không thể lưu thẻ lúc này.');
    } finally {
      setIsSavingWord(false);
    }
  };

  const toggleParagraphTranslation = (paragraphId: string) => {
    setRevealedParagraphIds((prev) => {
      const next = new Set(prev);
      if (next.has(paragraphId)) {
        next.delete(paragraphId);
      } else {
        next.add(paragraphId);
      }
      return next;
    });
  };

  const handleSubmitComprehensionQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passage) return;
    const total = passage.comprehensionQuestions.length;
    if (total === 0) return;

    let correctCount = 0;
    for (const q of passage.comprehensionQuestions) {
      if (quizAnswers[q.id] === q.correctOptionId) {
        correctCount += 1;
      }
    }
    const percent = Math.round((correctCount / total) * 100);
    setQuizScorePercent(percent);
    setQuizSubmitted(true);
    setIsSubmittingQuiz(true);

    try {
      const res = await completeReadingPassageAction({
        passageId: passage.id,
        passageSlug: passage.slug,
        scorePercent: percent,
        savedWordsCount: savedWordsSet.size,
      });

      if (res.ok) {
        setHasLocalCompletion(true);
        if (res.data.currentStreak != null) {
          setStreakDays(res.data.currentStreak);
        }
      }
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  if (!checkedLocalPassage) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!passage) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <BookOpen className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-slate-100">
          Không tìm thấy bài đọc này
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Bài đọc có thể đã bị xóa hoặc chưa được đồng bộ trên trình duyệt hiện tại.
        </p>
        <Link
          href="/reading"
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Thư viện Bài Đọc
        </Link>
      </div>
    );
  }

  const levelMeta =
    READING_LEVEL_META.find((m) => m.level === passage.cefrLevel) ??
    READING_LEVEL_META[0]!;

  const isCurrentWordSaved = selectedWord
    ? savedWordsSet.has(
        (selectedWord.note?.lemma ?? selectedWord.normalizedWord).toLowerCase()
      ) || savedWordsSet.has(selectedWord.normalizedWord.toLowerCase())
    : false;

  const inspectorBody = (
    <div className="flex h-full flex-col">
      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:border dark:border-white/10 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setInspectorTab('vocab')}
          className={`rounded-xl border py-2 text-xs font-extrabold transition ${
            inspectorTab === 'vocab'
              ? 'border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          📖 Từ vựng ({passage.vocabularyNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setInspectorTab('grammar')}
          className={`rounded-xl border py-2 text-xs font-extrabold transition ${
            inspectorTab === 'grammar'
              ? 'border-slate-200/80 bg-white text-indigo-700 shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          ✦ Ngữ pháp ({passage.grammarHighlights.length})
        </button>
      </div>

      {/* Tab Content */}
      {inspectorTab === 'vocab' ? (
        <div className="mt-4 space-y-4">
          {selectedWord ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-400/35 dark:bg-amber-500/15">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-950 dark:text-slate-50">
                      {selectedWord.word}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      {selectedWord.note?.part_of_speech && (
                        <span className="rounded-full bg-white px-2 py-0.5 font-bold text-amber-800 shadow-sm dark:border dark:border-amber-400/35 dark:bg-slate-800/80 dark:text-amber-200">
                          {formatPartOfSpeechLabel(
                            selectedWord.note.part_of_speech
                          )}
                        </span>
                      )}
                      {selectedWord.note?.ipa && (
                        <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                          {selectedWord.note.ipa}
                        </span>
                      )}
                    </div>
                  </div>

                  {selectedWord.lemmaKey !== selectedWord.normalizedWord && (
                    <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 dark:bg-amber-500/25 dark:text-amber-200">
                      Gốc: {selectedWord.lemmaKey}
                    </span>
                  )}
                </div>

                {/* Audio Buttons */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!speech.isSupported}
                    onClick={() => speech.speakSingle(selectedWord.word)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-amber-100/70 disabled:opacity-50 dark:border-amber-400/40 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                    Nghe từ
                  </button>
                  <button
                    type="button"
                    disabled={!speech.isSupported}
                    onClick={() =>
                      speech.speakSingle(selectedWord.sentenceText)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Play className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                    Nghe cả câu
                  </button>
                </div>
              </div>

              {selectedWord.isLoadingLookup ? (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                  Đang tra từ điển song ngữ cho &ldquo;{selectedWord.word}&rdquo;...
                </div>
              ) : selectedWord.note ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Nghĩa sát ngữ cảnh trong bài
                    </p>
                    <p className="mt-1 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      {selectedWord.note.context_meaning_vi}
                    </p>
                    {selectedWord.note.meaning_vi !==
                      selectedWord.note.context_meaning_vi && (
                      <p className="mt-1 text-xs text-slate-600">
                        Nghĩa phổ thông: {selectedWord.note.meaning_vi}
                      </p>
                    )}
                  </div>

                  {selectedWord.note.example_en && (
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-slate-800/75">
                      <p className="font-semibold text-slate-800">
                        &ldquo;{selectedWord.note.example_en}&rdquo;
                      </p>
                      {selectedWord.note.example_vi && (
                        <p className="mt-1 text-slate-600">
                          → {selectedWord.note.example_vi}
                        </p>
                      )}
                    </div>
                  )}

                  {selectedWord.note.synonyms.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Từ đồng nghĩa
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedWord.note.synonyms.map((syn) => (
                          <span
                            key={syn}
                            className="rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200"
                          >
                            {syn}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                  <p className="text-xs font-semibold text-slate-700">
                    Từ này chưa có chú giải sẵn. Bạn có thể nhập nhanh nghĩa tiếng Việt để lưu thành Flashcard riêng:
                  </p>
                  <input
                    type="text"
                    value={customMeaningInput}
                    onChange={(e) => setCustomMeaningInput(e.target.value)}
                    placeholder="Nhập nghĩa tiếng Việt của từ..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
                  />
                </div>
              )}

              {/* Context Sentence Reminder */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-800/75">
                <p className="font-bold text-slate-500">Câu chứa từ trong bài:</p>
                <p className="mt-1 italic text-slate-800">
                  &ldquo;{selectedWord.sentenceText}&rdquo;
                </p>
              </div>

              {/* Save to Flashcard Button */}
              <div className="space-y-2">
                <Button
                  type="button"
                  disabled={isSavingWord || isCurrentWordSaved}
                  onClick={handleSaveSelectedWordToFlashcard}
                  className={`h-10 w-full gap-2 rounded-2xl text-xs font-bold ${
                    isCurrentWordSaved
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-b-4 border-amber-600 bg-amber-500 text-white hover:bg-amber-600'
                  }`}
                >
                  {isSavingWord ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang lưu thẻ...
                    </>
                  ) : isCurrentWordSaved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" />
                      Đã lưu vào Flashcard
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-4 w-4" />+ Lưu vào Flashcard
                    </>
                  )}
                </Button>

                {saveFeedback && (
                  <p className="text-center text-[11px] font-semibold text-emerald-700">
                    {saveFeedback}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 p-4 text-center dark:border-amber-400/40 dark:bg-amber-500/10">
                <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  Chạm vào bất kỳ từ nào bên văn bản
                </p>
                <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-200/80">
                  Từ sẽ tự động sáng nổi bật cùng các từ đồng gốc trong bài để bạn tra nghĩa, nghe phát âm và lưu Flashcard SM-2.
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Từ vựng trọng tâm trong bài ({passage.vocabularyNotes.length})
                </p>
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {passage.vocabularyNotes.map((note) => {
                    const saved =
                      savedWordsSet.has(note.lemma.toLowerCase()) ||
                      savedWordsSet.has(note.word.toLowerCase());
                    return (
                      <button
                        key={note.word}
                        type="button"
                        onClick={() =>
                          inspectWord({
                            tokenKey: `list-${note.word}`,
                            rawWord: note.word,
                            sentenceText: note.example_en,
                            paragraphTranslationVi: note.example_vi,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-left transition hover:border-amber-300 hover:bg-amber-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-amber-400/50 dark:hover:bg-amber-500/15"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900">
                            {note.word}{' '}
                            <span className="font-mono font-normal text-slate-400">
                              {note.ipa}
                            </span>
                          </p>
                          <p className="truncate text-[11px] text-slate-600">
                            {note.context_meaning_vi}
                          </p>
                        </div>
                        {saved && (
                          <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {selectedGrammar ? (
            <div className="space-y-3">
              {altWordCandidate && (
                <button
                  type="button"
                  onClick={() =>
                    inspectWord({
                      tokenKey: altWordCandidate.tokenKey,
                      rawWord: altWordCandidate.word,
                      sentenceText: altWordCandidate.sentenceText,
                      paragraphTranslationVi:
                        altWordCandidate.paragraphTranslationVi,
                    })
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30"
                >
                  <span>
                    Tra từ đơn &ldquo;{altWordCandidate.word}&rdquo; thay thế
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 dark:border-indigo-400/40 dark:bg-indigo-500/15">
                <span
                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    GRAMMAR_TAG_BADGE[selectedGrammar.color_tag]
                  }`}
                >
                  Cụm ngữ pháp đang chọn
                </span>
                <h3 className="mt-2 text-base font-extrabold text-indigo-950 dark:text-indigo-100">
                  {selectedGrammar.grammar_point}
                </h3>
                <p className="mt-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold italic text-indigo-800 shadow-sm dark:border dark:border-white/10 dark:bg-slate-900/75 dark:text-indigo-200">
                  &ldquo;{selectedGrammar.phrase}&rdquo;
                </p>
                <div className="mt-2.5 rounded-xl border border-indigo-200/70 bg-white/90 px-3 py-2 dark:border-white/10 dark:bg-slate-900/75">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-300">
                    Công thức chuẩn
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-slate-900">
                    {selectedGrammar.formula}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Giải thích chi tiết
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {selectedGrammar.explanation_vi}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Ví dụ minh họa
                </p>
                {selectedGrammar.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-900">{ex.en}</p>
                      <button
                        type="button"
                        onClick={() => speech.speakSingle(ex.en)}
                        className="shrink-0 rounded-lg p-1 text-slate-500 hover:bg-white hover:text-indigo-600 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                        title="Nghe ví dụ"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-slate-600">→ {ex.vi}</p>
                  </div>
                ))}
              </div>

              {(() => {
                const matchedGrammarTopic = findMatchingGrammarTopicForHighlight({
                  grammarPoint: selectedGrammar.grammar_point,
                  grammarCode: selectedGrammar.grammar_code,
                  grammarSlug: selectedGrammar.grammar_slug,
                  formula: selectedGrammar.formula,
                  phrase: selectedGrammar.phrase,
                  passageLevel: passage.cefrLevel,
                });
                return (
                  <Link
                    href={`/grammar/${matchedGrammarTopic.slug}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-violet-200 bg-violet-50/90 px-4 py-3 text-xs transition hover:border-violet-400 hover:bg-violet-100/80 dark:border-purple-400/40 dark:bg-purple-500/20 dark:hover:bg-purple-500/30"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-purple-300">
                        {matchedGrammarTopic.code} · {matchedGrammarTopic.cefrLevel}
                      </p>
                      <p className="truncate font-bold text-violet-950 dark:text-purple-100">
                        Học chi tiết chủ điểm này →
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-violet-700 dark:text-purple-200" />
                  </Link>
                );
              })()}

              <button
                type="button"
                onClick={() => setSelectedGrammar(null)}
                className="w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                ← Xem danh sách tất cả cấu trúc trong bài
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600">
                Chọn 1 cấu trúc bên dưới để cuộn tới và làm sáng nổi bật ngay trong văn bản:
              </p>
              {passage.grammarHighlights.map((gh) => (
                <button
                  key={gh.id}
                  type="button"
                  onClick={() => inspectGrammarHighlight(gh, undefined, true)}
                  className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-500/15"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        GRAMMAR_TAG_BADGE[gh.color_tag]
                      }`}
                    >
                      {gh.grammar_point}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-slate-900">
                    &ldquo;{gh.phrase}&rdquo;
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                    {gh.formula}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Top Breadcrumb + Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/reading?level=${passage.cefrLevel}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Thư viện Bài Đọc
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className={`rounded-full px-3 py-1 ${levelMeta.badgeClass}`}>
            {levelMeta.label}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:border dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
            {READING_CATEGORY_LABELS[passage.category]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-slate-600 dark:border dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
            <Clock className="h-3.5 w-3.5" />~{passage.estimatedMinutes} phút ·{' '}
            {passage.wordCount} từ
          </span>
          {hasLocalCompletion && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã hoàn thành
              {quizScorePercent != null ? ` (${quizScorePercent}%)` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Main Split Workspace: 70% Text Left (lg:col-span-8) / 30% Sticky Inspector Right (lg:col-span-4) */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN */}
        <div className="space-y-6 lg:col-span-8">
          {/* Interactive Controls Toolbar */}
          <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/85">
            {/* Full-Passage Audio Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {speech.isPlayingSequence ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={speech.stop}
                  className="h-8 gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Dừng đọc
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={!speech.isSupported}
                  onClick={() => speech.playSequence(speechSequenceItems)}
                  className="h-8 gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Nghe toàn bài
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  speech.stop();
                  setAudioCommuteOpen(true);
                }}
                className="h-8 gap-1.5 rounded-xl border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
              >
                <Headphones className="h-3.5 w-3.5" />
                🎧 Nghe Thụ Động
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  speech.stop();
                  setDictationMode((v) => !v);
                }}
                className={`h-8 gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                  dictationMode
                    ? 'border-sky-500 bg-sky-600 text-white hover:bg-sky-700 dark:border-sky-400 dark:bg-sky-500/30 dark:text-sky-100'
                    : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                {dictationMode ? '📖 Về Đọc hiểu' : '🎧 Nghe Điền Từ'}
              </Button>

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                {([0.75, 1, 1.25] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => speech.changeRate(r)}
                    className={`rounded-lg border px-2 py-1 transition ${
                      speech.rate === r
                        ? 'border-slate-200/80 bg-white text-indigo-700 shadow-sm dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>

            {/* Grammar Toggle + Font Scale */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGrammarHighlights((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                  showGrammarHighlights
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                🔍 Soi Ngữ Pháp
              </button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  speech.stop();
                  setAudioCommuteOpen(true);
                }}
                className="h-8 gap-1.5 rounded-xl border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
              >
                <Headphones className="h-3.5 w-3.5" />
                🎧 Nghe Thụ Động
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  speech.stop();
                  setDictationMode((v) => !v);
                }}
                className={`h-8 gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                  dictationMode
                    ? 'border-sky-500 bg-sky-600 text-white hover:bg-sky-700 dark:border-sky-400 dark:bg-sky-500/30 dark:text-sky-100'
                    : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                {dictationMode ? '📖 Về Đọc hiểu' : '🎧 Nghe Điền Từ'}
              </Button>

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                {(['S', 'M', 'L'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`rounded-lg border px-2.5 py-1 transition ${
                      fontScale === sz
                        ? 'border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                    title={`Cỡ chữ ${sz}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reading Article Canvas OR Interactive Dictation Cloze */}
          {dictationMode ? (
            <ReadingDictationCloze
              passageTitle={passage.title}
              paragraphs={passage.paragraphs}
              onExitDictation={() => setDictationMode(false)}
            />
          ) : (
          <article className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-slate-900/75">
            <header className="border-b border-slate-100 pb-5 dark:border-white/10">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {passage.title}
              </h1>
              <p className="mt-1 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
                {passage.titleVi}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {passage.summaryVi}
              </p>
            </header>

            <div className="mt-6 space-y-7">
              {parsedParagraphs.map(({ paragraph, sentences, segments }, pIdx) => {
                const isTranslationOpen = revealedParagraphIds.has(paragraph.id);

                return (
                  <div key={paragraph.id} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Đoạn {pIdx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speech.speakSingle(paragraph.text)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-indigo-300"
                        >
                          <Volume2 className="h-3 w-3" />
                          Nghe đoạn
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleParagraphTranslation(paragraph.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                            isTranslationOpen
                              ? 'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isTranslationOpen ? (
                            <>
                              <EyeOff className="h-3 w-3" />
                              Ẩn bản dịch
                            </>
                          ) : (
                            <>
                              <Languages className="h-3 w-3" />
                              Dịch đoạn này
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <p
                      className={`select-text text-slate-800 ${FONT_CLASSES[fontScale]}`}
                    >
                      {segments.map((seg, segIdx) => {
                        const isGrammarActive =
                          seg.type === 'grammar' &&
                          seg.grammarHighlight?.id === selectedGrammar?.id;

                        const renderToken = (
                          token: (typeof seg.tokens)[number],
                          tIdx: number,
                          insideGrammar: ReadingGrammarHighlight | undefined
                        ) => {
                          const sentenceKey = `${paragraph.id}:${token.sentenceIndex}`;
                          const isCommuteSpoken = Boolean(
                            commuteActiveSentence &&
                              commuteActiveSentence.paragraphId === paragraph.id &&
                              sentences[token.sentenceIndex]?.text?.trim() ===
                                commuteActiveSentence.text.trim()
                          );
                          const isSpokenSentence =
                            speech.activeSentenceKey === sentenceKey ||
                            isCommuteSpoken;

                          if (token.type === 'punctuation') {
                            return (
                              <span
                                key={`${segIdx}-${tIdx}`}
                                data-sentence-key={
                                  tIdx === 0 ? sentenceKey : undefined
                                }
                                className={
                                  isSpokenSentence
                                    ? 'bg-sky-100/90 transition-colors dark:bg-sky-500/20'
                                    : undefined
                                }
                              >
                                {token.text}
                              </span>
                            );
                          }

                          const tokenKey = `${paragraph.id}:${token.start}`;
                          const isSelectedExact =
                            selectedWord?.tokenKey === tokenKey;
                          const matchedNote = findVocabularyNoteForWord(
                            token.text,
                            passage.vocabularyNotes
                          );
                          const tokenLemma = resolveLemmaKey(
                            token.text,
                            matchedNote
                          );
                          const isSameLemma =
                            Boolean(selectedWord) &&
                            !isSelectedExact &&
                            tokenLemma === selectedWord?.lemmaKey;

                          let tokenClass =
                            'cursor-pointer transition-colors hover:bg-amber-100/60 hover:rounded dark:hover:bg-amber-400/15 ';
                          if (isSelectedExact) {
                            tokenClass =
                              'cursor-pointer bg-amber-200 ring-2 ring-amber-500 text-slate-950 font-semibold rounded px-1 dark:bg-amber-400/25 dark:ring-amber-400/60 dark:text-amber-100 ';
                          } else if (isSameLemma) {
                            tokenClass =
                              'cursor-pointer bg-amber-100/70 text-slate-900 rounded px-0.5 dark:bg-amber-400/15 dark:text-amber-100 ';
                          } else if (isSpokenSentence) {
                            tokenClass +=
                              'bg-sky-100/90 rounded-sm ring-1 ring-sky-200 dark:bg-sky-500/20 dark:ring-sky-400/40 ';
                          }

                          const sentenceText =
                            sentences[token.sentenceIndex]?.text ??
                            paragraph.text;

                          return (
                            <span
                              key={`${segIdx}-${tIdx}`}
                              data-sentence-key={sentenceKey}
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (insideGrammar && showGrammarHighlights) {
                                  inspectGrammarHighlight(insideGrammar, {
                                    tokenKey,
                                    word: token.text,
                                    sentenceText,
                                    paragraphTranslationVi:
                                      paragraph.translation_vi,
                                  });
                                } else {
                                  void inspectWord({
                                    tokenKey,
                                    rawWord: token.text,
                                    sentenceText,
                                    paragraphTranslationVi:
                                      paragraph.translation_vi,
                                  });
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  void inspectWord({
                                    tokenKey,
                                    rawWord: token.text,
                                    sentenceText,
                                    paragraphTranslationVi:
                                      paragraph.translation_vi,
                                  });
                                }
                              }}
                              className={tokenClass}
                            >
                              {token.text}
                            </span>
                          );
                        };

                        if (seg.type === 'grammar' && seg.grammarHighlight) {
                          const gh = seg.grammarHighlight;
                          const wrapperClass = isGrammarActive
                            ? 'bg-indigo-100 ring-2 ring-indigo-500 text-indigo-950 rounded px-1.5 py-0.5 transition-all dark:bg-indigo-500/25 dark:ring-indigo-400/60 dark:text-indigo-100'
                            : showGrammarHighlights
                            ? `border-b-2 border-dashed pb-0.5 transition-colors ${GRAMMAR_UNDERLINE_CLASSES[gh.color_tag]}`
                            : '';

                          return (
                            <span
                              key={segIdx}
                              data-grammar-id={gh.id}
                              className={wrapperClass}
                              title={
                                showGrammarHighlights
                                  ? `Ngữ pháp: ${gh.grammar_point}`
                                  : undefined
                              }
                            >
                              {seg.tokens.map((tok, tIdx) =>
                                renderToken(tok, tIdx, gh)
                              )}
                            </span>
                          );
                        }

                        return (
                          <span key={segIdx}>
                            {seg.tokens.map((tok, tIdx) =>
                              renderToken(tok, tIdx, undefined)
                            )}
                          </span>
                        );
                      })}
                    </p>

                    {isTranslationOpen && (
                      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-sm leading-relaxed text-emerald-950 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-100">
                        <span className="mr-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                          Tiếng Việt:
                        </span>
                        {paragraph.translation_vi}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
          )}

          {/* End-of-Passage Comprehension Quiz */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/10">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Kiểm tra đọc hiểu cuối bài
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  Trả lời {passage.comprehensionQuestions.length} câu hỏi để hoàn thành bài đọc &amp; giữ Streak
                </h2>
              </div>

              {quizSubmitted && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="gap-1.5 rounded-xl text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại bài đọc hiểu
                </Button>
              )}
            </div>

            <form
              onSubmit={handleSubmitComprehensionQuiz}
              className="mt-5 space-y-6"
            >
              {passage.comprehensionQuestions.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctOptionId;

                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-4 transition ${
                      quizSubmitted
                        ? isCorrect
                          ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-400/40 dark:bg-emerald-500/10'
                          : 'border-rose-300 bg-rose-50/40 dark:border-rose-400/40 dark:bg-rose-500/10'
                        : 'border-slate-200 bg-slate-50/40 dark:border-white/10 dark:bg-slate-800/75'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">
                      Câu {qIdx + 1}. {q.prompt}
                    </p>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => {
                        const selected = chosen === opt.id;
                        const isRightOpt = opt.id === q.correctOptionId;

                        let optClass =
                          'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:border-indigo-400/50';
                        if (quizSubmitted) {
                          if (isRightOpt) {
                            optClass =
                              'border-emerald-500 bg-emerald-100/80 text-emerald-950 font-bold dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100';
                          } else if (selected && !isRightOpt) {
                            optClass =
                              'border-rose-500 bg-rose-100/80 text-rose-950 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-100';
                          } else {
                            optClass =
                              'border-slate-200 bg-white/70 text-slate-500 dark:border-white/10 dark:bg-slate-900/40 dark:text-slate-400';
                          }
                        } else if (selected) {
                          optClass =
                            'border-indigo-600 bg-indigo-50 text-indigo-950 font-bold ring-1 ring-indigo-500 dark:border-indigo-400/60 dark:bg-indigo-500/20 dark:text-indigo-100 dark:ring-indigo-400/50';
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt.id,
                              }))
                            }
                            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${optClass}`}
                          >
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-extrabold">
                              {opt.id}
                            </span>
                            <span className="leading-relaxed">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs text-slate-700 shadow-sm dark:border dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200">
                        {isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                        )}
                        <div>
                          <span className="font-bold text-slate-900">
                            Giải thích:
                          </span>{' '}
                          {q.explanation_vi}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {!quizSubmitted && (
                <Button
                  type="submit"
                  disabled={
                    isSubmittingQuiz ||
                    Object.keys(quizAnswers).length <
                      passage.comprehensionQuestions.length
                  }
                  className="h-11 w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 text-sm font-bold text-white hover:bg-emerald-600 disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:border-white/10 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                >
                  {isSubmittingQuiz ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang chấm điểm &amp; cập nhật tiến độ...
                    </>
                  ) : (
                    'Nộp bài & Chấm điểm đọc hiểu'
                  )}
                </Button>
              )}
            </form>

            {/* Quiz Result + Streak + Cat Meme Celebration */}
            {quizSubmitted && quizScorePercent != null && (
              <div className="mt-6 space-y-5 border-t border-slate-100 pt-6 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Kết quả đọc hiểu
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-950 dark:text-emerald-100">
                      Điểm số: {quizScorePercent}%
                    </p>
                    <p className="text-xs text-emerald-800 dark:text-emerald-200">
                      Bạn đã lưu <strong>{savedWordsSet.size}</strong> từ vựng từ kho bài đọc này.
                    </p>
                  </div>

                  {streakDays != null && (
                    <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-sm dark:border dark:border-white/10 dark:bg-slate-800/85">
                      <Flame className="h-5 w-5 text-orange-500" />
                      <div>
                        <p className="text-[11px] font-bold text-slate-500">
                          Chuỗi học tập
                        </p>
                        <p className="text-sm font-extrabold text-slate-900">
                          {streakDays} ngày liên tiếp
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <MemeCard
                  meme={getMemeForQuizScore(quizScorePercent)}
                  heading="Cat Meme chúc mừng hoàn thành bài đọc"
                  compact
                />
              </div>
            )}
          </section>

          {/* Related Same-Level Passages */}
          {relatedPassages.length > 0 && (
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
              <h3 className="text-sm font-extrabold text-slate-900">
                Đọc tiếp bài cùng trình độ {passage.cefrLevel}
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {relatedPassages.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/reading/${rel.slug}`}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20"
                  >
                    <p className="line-clamp-1 text-xs font-extrabold text-slate-900">
                      {rel.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-indigo-600 dark:text-indigo-300">
                      {rel.titleVi}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold text-slate-500">
                      ~{rel.estimatedMinutes} phút ·{' '}
                      {READING_CATEGORY_LABELS[rel.category]}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Inspector (30% on Desktop) */}
        <aside className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block">
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            {inspectorBody}
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM DRAWER INSPECTOR */}
      <div className="lg:hidden">
        {!mobileDrawerOpen && (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 rounded-full border-b-4 border-indigo-700 bg-indigo-600 px-4 py-3 text-xs font-bold text-white shadow-lg"
          >
            <Eye className="h-4 w-4" />
            Mở Bảng Phân Tích
          </button>
        )}

        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            <div
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <div className="relative z-10 max-h-[78vh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-slate-900/95">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Bảng phân tích Từ vựng &amp; Ngữ pháp
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                  aria-label="Đóng bảng phân tích"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {inspectorBody}
            </div>
          </div>
        )}
      </div>

      <AudioCommutePlayer
        isOpen={audioCommuteOpen}
        onClose={() => setAudioCommuteOpen(false)}
        onReadingSentenceChange={handleCommuteSentenceChange}
        source={{
          kind: 'reading',
          title: passage.title,
          titleVi: passage.titleVi,
          paragraphs: passage.paragraphs,
        }}
      />
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  GraduationCap,
  History,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  analyzeCustomText,
  AUTO_MY_READER_DECK_VALUE,
  GrammarScanMatch,
  normalizeWordKey,
  parseSrtToCleanText,
} from '@/domain/reading/custom-text-analyzer';
import type {
  MyReaderServerData,
  PersonalDeckOption,
} from '@/infrastructure/queries/my-reader.queries';
import { saveReaderWordToPersonalDeckAction } from '@/presentation/actions/my-reader.actions';
import { useSpeech } from '@/presentation/hooks/useSpeech';

const MY_READER_HISTORY_KEY = 'linguacore_my_reader_history_v1';
const MAX_SAVED_TEXTS = 10;

interface SavedCustomTextEntry {
  id: string;
  title: string;
  text: string;
  sourceType: 'paste' | 'txt' | 'srt';
  estimatedCefr: CEFRLevel;
  wordCount: number;
  knownPercentage: number;
  savedAt: string;
}

interface DictionaryLookupResult {
  word: string;
  ipa: string | null;
  partOfSpeech: string | null;
  definitions: Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
  }>;
  synonyms: string[];
  status: 'ok' | 'not_found' | 'offline';
}

interface SamplePreset {
  id: string;
  label: string;
  levelTag: string;
  title: string;
  text: string;
}

const SAMPLE_TEXTS: SamplePreset[] = [
  {
    id: 'sample-a2',
    label: 'Truyện ngắn A2',
    levelTag: 'A2',
    title: 'A Rainy Sunday in Hanoi',
    text: `Every Sunday morning, Minh walks to a small coffee shop near the lake. He used to stay home and watch television, but now he enjoys reading English books while it rains outside.

Last week, he met a friendly tourist from Canada. They have talked about street food, music, and travel plans for almost an hour. If Minh practices speaking every weekend, he will feel much more confident at work.`,
  },
  {
    id: 'sample-b2',
    label: 'Bài báo Công nghệ B2',
    levelTag: 'B2',
    title: 'How Deep Focus Reshapes Modern Learning',
    text: `In an era of relentless notifications, sustained attention has become a remarkably scarce resource. Cognitive researchers have demonstrated that fragmented study sessions significantly impair long-term memory consolidation.

Not only does deliberate reading expand academic vocabulary, it also strengthens grammatical intuition through repeated exposure. When complex structures are encountered in authentic contexts, learners retain nuances far more effectively than through isolated memorization. If digital platforms were designed around calm focus rather than constant alerts, students would achieve deeper mastery in half the time.`,
  },
  {
    id: 'sample-srt',
    label: 'Mẫu phụ đề phim (.srt)',
    levelTag: 'B1–B2',
    title: 'Midnight Train — Subtitle Excerpt',
    text: `We have waited for this moment since last autumn. Honestly, I would rather take a small risk today than regret staying silent for the rest of my life.

Never have I seen such determination in a single team. The blueprints were carefully reviewed before midnight, and every essential component has already been tested under pressure.`,
  },
];

const CEFR_BADGE_STYLES: Record<CEFRLevel, string> = {
  A1: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
  A2: 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-400/40 dark:bg-teal-500/20 dark:text-teal-200',
  B1: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200',
  B2: 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200',
  C1: 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200',
  C2: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
};

function loadHistory(): SavedCustomTextEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MY_READER_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedCustomTextEntry =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.text === 'string'
      )
      .slice(0, MAX_SAVED_TEXTS);
  } catch {
    return [];
  }
}

function persistHistory(entries: SavedCustomTextEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      MY_READER_HISTORY_KEY,
      JSON.stringify(entries.slice(0, MAX_SAVED_TEXTS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function extractContextSentence(paragraphText: string, word: string): string {
  const sentences = paragraphText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lower = word.toLowerCase();
  const found = sentences.find((s) => s.toLowerCase().includes(lower));
  return (found ?? paragraphText).slice(0, 280);
}

interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    definitions?: Array<{
      definition?: string;
      example?: string;
    }>;
    synonyms?: string[];
  }>;
}

const lookupCache = new Map<string, DictionaryLookupResult>();

async function lookupFreeDictionary(word: string): Promise<DictionaryLookupResult> {
  const key = normalizeWordKey(word);
  if (!key) {
    return {
      word,
      ipa: null,
      partOfSpeech: null,
      definitions: [],
      synonyms: [],
      status: 'not_found',
    };
  }

  const cached = lookupCache.get(key);
  if (cached) return cached;

  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`
    );

    if (!response.ok) {
      const notFoundResult: DictionaryLookupResult = {
        word: key,
        ipa: null,
        partOfSpeech: null,
        definitions: [],
        synonyms: [],
        status: 'not_found',
      };
      lookupCache.set(key, notFoundResult);
      return notFoundResult;
    }

    const data = (await response.json()) as DictionaryApiEntry[];
    const first = data[0];
    const ipa =
      first?.phonetic ||
      first?.phonetics?.find((p) => Boolean(p.text))?.text ||
      null;

    const definitions: DictionaryLookupResult['definitions'] = [];
    const synonymSet = new Set<string>();

    for (const meaning of first?.meanings ?? []) {
      const pos = meaning.partOfSpeech ?? 'phrase';
      for (const syn of meaning.synonyms ?? []) {
        if (syn && synonymSet.size < 5) synonymSet.add(syn);
      }
      for (const def of (meaning.definitions ?? []).slice(0, 2)) {
        if (def.definition && definitions.length < 4) {
          definitions.push({
            partOfSpeech: pos,
            definition: def.definition,
            example: def.example,
          });
        }
      }
    }

    const result: DictionaryLookupResult = {
      word: first?.word ?? key,
      ipa,
      partOfSpeech: definitions[0]?.partOfSpeech ?? null,
      definitions,
      synonyms: Array.from(synonymSet),
      status: definitions.length > 0 ? 'ok' : 'not_found',
    };
    lookupCache.set(key, result);
    return result;
  } catch {
    return {
      word: key,
      ipa: null,
      partOfSpeech: null,
      definitions: [],
      synonyms: [],
      status: 'offline',
    };
  }
}

export function MyReaderClient({
  initialData,
}: {
  initialData: MyReaderServerData;
}) {
  const { speak, stop, isSpeaking, isSupported: speechSupported } = useSpeech();

  const [inputTab, setInputTab] = useState<'paste' | 'upload'>('paste');
  const [titleInput, setTitleInput] = useState(SAMPLE_TEXTS[1].title);
  const [rawText, setRawText] = useState(SAMPLE_TEXTS[1].text);
  const [sourceType, setSourceType] = useState<'paste' | 'txt' | 'srt'>('paste');
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [showKnownHighlight, setShowKnownHighlight] = useState(true);
  const [showNewHighlight, setShowNewHighlight] = useState(true);
  const [showGrammarHighlight, setShowGrammarHighlight] = useState(true);

  const [extraKnownWords, setExtraKnownWords] = useState<string[]>([]);
  const [personalDecks, setPersonalDecks] = useState<PersonalDeckOption[]>(
    initialData.personalDecks
  );
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    initialData.defaultReaderDeckId ?? AUTO_MY_READER_DECK_VALUE
  );

  // Selected word inspector state
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedContextSentence, setSelectedContextSentence] = useState<string>('');
  const [lookupState, setLookupState] = useState<DictionaryLookupResult | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [meaningInput, setMeaningInput] = useState('');
  const [isSavingCard, setIsSavingCard] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Selected grammar detail chip
  const [activeGrammarMatch, setActiveGrammarMatch] =
    useState<GrammarScanMatch | null>(null);

  // Saved reading history (max 10 in localStorage)
  const [history, setHistory] = useState<SavedCustomTextEntry[]>([]);
  const [historySavedFlash, setHistorySavedFlash] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const combinedKnownWords = useMemo(
    () => [...initialData.knownFrontTexts, ...extraKnownWords],
    [initialData.knownFrontTexts, extraKnownWords]
  );

  const analysis = useMemo(
    () => analyzeCustomText(rawText, combinedKnownWords),
    [rawText, combinedKnownWords]
  );

  const grammarById = useMemo(() => {
    const map = new Map<string, GrammarScanMatch>();
    for (const gm of analysis.grammarMatches) {
      map.set(gm.id, gm);
    }
    return map;
  }, [analysis.grammarMatches]);

  // Handle .txt / .srt file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isSrt = lowerName.endsWith('.srt') || lowerName.endsWith('.vtt');
    const reader = new FileReader();

    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setUploadNotice('File trống hoặc không đọc được nội dung văn bản.');
        return;
      }

      const cleanTitle = file.name.replace(/\.(txt|srt|vtt)$/i, '');
      setTitleInput(cleanTitle);

      if (isSrt) {
        const cleaned = parseSrtToCleanText(content);
        setRawText(cleaned.cleanText);
        setSourceType('srt');
        setUploadNotice(
          `Đã lọc sạch file phụ đề "${file.name}": gỡ ${cleaned.removedTimestamps} mốc thời gian, ${cleaned.removedSequenceLines} dòng số thứ tự và ${cleaned.removedTags} thẻ HTML.`
        );
      } else {
        setRawText(content.trim());
        setSourceType('txt');
        setUploadNotice(`Đã nạp thành công văn bản từ file "${file.name}".`);
      }

      setInputTab('paste');
      setSelectedWord(null);
      setActiveGrammarMatch(null);
    };

    reader.onerror = () => {
      setUploadNotice('Không thể đọc file này. Vui lòng thử lại với file .txt hoặc .srt mã hóa UTF-8.');
    };

    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  };

  // Save current text to recent 10 localStorage library
  const handleSaveToHistory = useCallback(() => {
    if (!analysis.cleanText) return;
    const entryTitle =
      titleInput.trim() ||
      analysis.cleanText.split(/\s+/).slice(0, 7).join(' ') + '...';

    const newEntry: SavedCustomTextEntry = {
      id: `reader-${Date.now()}`,
      title: entryTitle,
      text: analysis.cleanText,
      sourceType,
      estimatedCefr: analysis.estimatedCefrLevel,
      wordCount: analysis.totalWords,
      knownPercentage: analysis.knownPercentage,
      savedAt: new Date().toISOString(),
    };

    setHistory((prev) => {
      const deduped = prev.filter((item) => item.text !== newEntry.text);
      const next = [newEntry, ...deduped].slice(0, MAX_SAVED_TEXTS);
      persistHistory(next);
      return next;
    });

    setHistorySavedFlash(true);
    window.setTimeout(() => setHistorySavedFlash(false), 2000);
  }, [analysis, titleInput, sourceType]);

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistHistory(next);
      return next;
    });
  };

  const handleLoadHistory = (entry: SavedCustomTextEntry) => {
    setTitleInput(entry.title);
    setRawText(entry.text);
    setSourceType(entry.sourceType);
    setUploadNotice(null);
    setSelectedWord(null);
    setActiveGrammarMatch(null);
  };

  // Click any word -> pronounce + free dictionary lookup + open inspector
  const handleInspectWord = useCallback(
    async (rawWord: string, paragraphText: string, grammarId?: string) => {
      const clean = normalizeWordKey(rawWord);
      if (!clean) return;

      setSelectedWord(clean);
      setSelectedContextSentence(extractContextSentence(paragraphText, rawWord));
      setSaveMessage(null);
      setMeaningInput('');

      if (grammarId) {
        const gm = grammarById.get(grammarId) ?? null;
        setActiveGrammarMatch(gm);
      }

      if (speechSupported) {
        speak(clean, { lang: accent, rate: 0.95 });
      }

      setIsLookingUp(true);
      const result = await lookupFreeDictionary(clean);
      setLookupState(result);
      if (result.definitions[0]?.definition) {
        setMeaningInput(result.definitions[0].definition);
      }
      setIsLookingUp(false);
    },
    [accent, grammarById, speak, speechSupported]
  );

  const handleSaveWordToDeck = async () => {
    if (!selectedWord) return;
    const trimmedMeaning =
      meaningInput.trim() ||
      lookupState?.definitions[0]?.definition ||
      `Từ mới từ My Reader (${titleInput.trim() || 'Văn bản cá nhân'})`;

    setIsSavingCard(true);
    setSaveMessage(null);

    const res = await saveReaderWordToPersonalDeckAction({
      word: selectedWord,
      meaningVi: trimmedMeaning,
      ipa: lookupState?.ipa ?? null,
      partOfSpeech: lookupState?.partOfSpeech ?? null,
      exampleSentence:
        selectedContextSentence || lookupState?.definitions[0]?.example || null,
      synonyms: lookupState?.synonyms ?? [],
      deckId: selectedDeckId,
    });

    setIsSavingCard(false);

    if (!res.ok) {
      setSaveMessage({
        type: 'error',
        text: res.error ?? 'Không thể lưu thẻ lúc này.',
      });
      return;
    }

    // Mark word as known live in current reader
    setExtraKnownWords((prev) =>
      prev.includes(selectedWord) ? prev : [...prev, selectedWord]
    );

    if (res.createdNewDeck && res.deckId && res.deckTitle) {
      setPersonalDecks((prev) => [
        {
          id: res.deckId!,
          slug: 'my-reader-vocab',
          title: res.deckTitle!,
          cardsCount: 1,
        },
        ...prev,
      ]);
      setSelectedDeckId(res.deckId);
    }

    setSaveMessage({
      type: 'success',
      text: res.alreadyExists
        ? `Từ "${selectedWord}" đã có sẵn trong bộ "${res.deckTitle}".`
        : `Đã lưu "${selectedWord}" vào bộ "${res.deckTitle}"!`,
    });
  };

  const handleToggleSpeakAll = () => {
    if (!speechSupported || !analysis.cleanText) return;
    if (isSpeaking) {
      stop();
      return;
    }
    speak(analysis.cleanText.slice(0, 1800), { lang: accent, rate: 0.94 });
  };

  return (
    <div className="space-y-6">
      {/* Header Hero */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <FileText className="h-3.5 w-3.5" />
                My Reader · Máy Quét CEFR &amp; Ngữ Pháp Cục Bộ
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                100% Tức thì · Hỗ trợ .txt &amp; .srt
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Phòng &ldquo;Đọc Mọi Văn Bản Của Tôi&rdquo;
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              Dán bài báo, lời bài hát, email hoặc tải phụ đề phim <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">.srt</code> — hệ thống tự ước tính bậc CEFR, đối chiếu với vốn từ SM-2 của {initialData.userDisplayName}, soi cấu trúc ngữ pháp và cho phép chạm tra từ lưu Flashcard tức thì.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/reading"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Thư viện 240 bài đọc
            </Link>
            <Link
              href="/study-room"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
            >
              Phòng Tự Học
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Input Studio: Paste Text or Upload .txt / .srt */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setInputTab('paste')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                inputTab === 'paste'
                  ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Dán văn bản
            </button>
            <button
              type="button"
              onClick={() => setInputTab('upload')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                inputTab === 'upload'
                  ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <FileUp className="h-3.5 w-3.5" />
              Tải file .txt / .srt
            </button>
          </div>

          {/* Sample presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-400">
              Thử nhanh:
            </span>
            {SAMPLE_TEXTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setTitleInput(sample.title);
                  setRawText(sample.text);
                  setSourceType('paste');
                  setUploadNotice(null);
                  setSelectedWord(null);
                  setActiveGrammarMatch(null);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-indigo-400/40 dark:hover:bg-indigo-500/20"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {inputTab === 'paste' ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Đặt tiêu đề cho văn bản (không bắt buộc)..."
                className="flex-1 rounded-2xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleSaveToHistory}
                disabled={!analysis.cleanText}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
              >
                {historySavedFlash ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã lưu vào thư viện cá nhân!
                  </>
                ) : (
                  <>
                    <History className="h-3.5 w-3.5" />
                    Lưu đọc tiếp sau ({history.length}/{MAX_SAVED_TEXTS})
                  </>
                )}
              </button>
            </div>

            <textarea
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setSourceType('paste');
              }}
              rows={5}
              placeholder="Dán bất kỳ đoạn tiếng Anh nào vào đây (bài báo, lời bài hát, email, đoạn truyện hoặc nội dung .srt)..."
              className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100"
            />
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200/90 bg-indigo-50/40 px-6 py-8 text-center dark:border-indigo-400/30 dark:bg-slate-800/60">
            <FileUp className="h-9 w-9 text-indigo-500 dark:text-indigo-300" />
            <p className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
              Chọn file văn bản (.txt) hoặc phụ đề phim (.srt / .vtt)
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300">
              Với file phụ đề <code className="font-mono font-bold">.srt</code>, hệ thống sẽ tự động gỡ bỏ số thứ tự, mốc thời gian <code className="font-mono">00:01:23,000 --&gt; ...</code> và thẻ HTML <code className="font-mono">&lt;i&gt;</code> để ghép thành đoạn đọc sạch sẽ.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.srt,.vtt,text/plain"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700 active:translate-y-0.5"
            >
              <FileUp className="h-4 w-4" />
              Chọn file từ máy tính
            </button>
          </div>
        )}

        {uploadNotice && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
        )}
      </section>

      {/* Instant CEFR + Known Words Dashboard */}
      {analysis.totalWords > 0 && (
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-slate-900/55">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${
                  CEFR_BADGE_STYLES[analysis.estimatedCefrLevel]
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                Độ khó ước tính: {analysis.cefrLabelVi}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />~{analysis.estimatedMinutes} phút đọc
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Tổng số từ
                </p>
                <p className="mt-0.5 text-lg font-black text-slate-900 dark:text-white">
                  {analysis.totalWords.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Từ duy nhất
                </p>
                <p className="mt-0.5 text-lg font-black text-indigo-700 dark:text-indigo-300">
                  {analysis.uniqueWords.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Số câu
                </p>
                <p className="mt-0.5 text-lg font-black text-slate-900 dark:text-white">
                  {analysis.sentenceCount}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  TB từ / câu
                </p>
                <p className="mt-0.5 text-lg font-black text-slate-900 dark:text-white">
                  {analysis.avgSentenceLength}
                </p>
              </div>
            </div>
          </div>

          {/* Known Vocabulary Meter */}
          <div className="flex flex-col justify-between rounded-3xl border border-emerald-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md lg:col-span-5 dark:border-white/10 dark:bg-slate-900/55">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Độ phủ từ vựng cá nhân
              </p>
              <p className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                Bạn đã biết khoảng{' '}
                <span className="text-emerald-600 dark:text-emerald-300">
                  {analysis.knownPercentage}%
                </span>{' '}
                từ vựng trong văn bản này
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {analysis.comparisonSource === 'sm2_progress'
                  ? `Đối chiếu với ${initialData.studiedCount + extraKnownWords.length} từ trong SM-2 cá nhân + từ lõi A1–A2.`
                  : 'Bạn chưa có nhiều thẻ SM-2 nên đang đối chiếu tạm với bảng tần suất lõi A1–A2 cục bộ.'}
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${analysis.knownPercentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-emerald-700 dark:text-emerald-300">
                  ✓ {analysis.knownWordsCount} lượt từ quen thuộc
                </span>
                <span className="text-amber-700 dark:text-amber-300">
                  ★ {analysis.unknownWordsCount} lượt từ mới ({analysis.topNewWords.length} từ nổi bật)
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Interactive Reader + Word Inspector Split */}
      {analysis.totalWords > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Highlighted Reader */}
          <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md lg:col-span-8 sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
            {/* Reader Controls Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3.5 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewHighlight((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    showNewHighlight
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-slate-800/75'
                  }`}
                >
                  ● Từ mới
                </button>
                <button
                  type="button"
                  onClick={() => setShowKnownHighlight((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    showKnownHighlight
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-slate-800/75'
                  }`}
                >
                  ● Từ đã biết
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrammarHighlight((v) => !v)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    showGrammarHighlight
                      ? 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-white/10 dark:bg-slate-800/75'
                  }`}
                >
                  ● Cấu trúc ngữ pháp ({analysis.grammarMatches.length})
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setAccent('en-US')}
                    className={`rounded-lg px-2 py-1 transition ${
                      accent === 'en-US'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-500/25 dark:text-indigo-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    🇺🇸 US
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccent('en-GB')}
                    className={`rounded-lg px-2 py-1 transition ${
                      accent === 'en-GB'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-500/25 dark:text-indigo-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    🇬🇧 UK
                  </button>
                </div>

                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleSpeakAll}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                  >
                    {isSpeaking ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Dừng đọc
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Nghe toàn bài
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              💡 Bấm trực tiếp vào bất kỳ từ tiếng Anh nào bên dưới để nghe phát âm, tra từ điển miễn phí và lưu vào bộ Flashcard cá nhân.
            </p>

            {/* Rendered Interactive Paragraphs */}
            <article className="space-y-4 text-[15px] leading-8 text-slate-800 sm:text-base dark:text-slate-100">
              {analysis.paragraphs.map((paragraph) => (
                <p key={paragraph.index} className="break-words">
                  {paragraph.tokens.map((token, idx) => {
                    if (token.kind === 'separator') {
                      const hasGrammar =
                        showGrammarHighlight && Boolean(token.grammarMatchId);
                      return (
                        <span
                          key={idx}
                          className={
                            hasGrammar
                              ? 'border-b-2 border-purple-400/70 bg-purple-100/50 dark:border-purple-400/60 dark:bg-purple-500/15'
                              : undefined
                          }
                        >
                          {token.text}
                        </span>
                      );
                    }

                    const isSelected =
                      selectedWord !== null &&
                      token.normalized === selectedWord;
                    const hasGrammar =
                      showGrammarHighlight && Boolean(token.grammarMatchId);

                    let tokenStyle =
                      'cursor-pointer rounded px-0.5 py-0.5 transition-colors hover:bg-indigo-100/90 dark:hover:bg-indigo-500/30';

                    if (isSelected) {
                      tokenStyle =
                        'cursor-pointer rounded bg-indigo-600 px-1 py-0.5 font-bold text-white shadow-xs dark:bg-indigo-500 dark:text-white';
                    } else if (hasGrammar) {
                      tokenStyle =
                        'cursor-pointer border-b-2 border-purple-500/80 bg-purple-100/60 px-0.5 py-0.5 font-medium text-purple-950 transition-colors hover:bg-purple-200/80 dark:border-purple-400/70 dark:bg-purple-500/20 dark:text-purple-100 dark:hover:bg-purple-500/35';
                    } else if (!token.isKnown && showNewHighlight) {
                      tokenStyle =
                        'cursor-pointer rounded bg-amber-100/85 px-1 py-0.5 font-semibold text-amber-950 underline decoration-amber-400/80 decoration-dotted underline-offset-4 transition-colors hover:bg-amber-200/90 dark:bg-amber-500/20 dark:text-amber-200 dark:decoration-amber-400/60 dark:hover:bg-amber-500/35';
                    } else if (token.isKnown && showKnownHighlight) {
                      tokenStyle =
                        'cursor-pointer rounded px-0.5 py-0.5 decoration-emerald-400/50 hover:bg-emerald-100/70 hover:underline dark:hover:bg-emerald-500/20';
                    }

                    return (
                      <span
                        key={idx}
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          void handleInspectWord(
                            token.text,
                            paragraph.rawText,
                            token.grammarMatchId
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            void handleInspectWord(
                              token.text,
                              paragraph.rawText,
                              token.grammarMatchId
                            );
                          }
                        }}
                        className={tokenStyle}
                      >
                        {token.text}
                      </span>
                    );
                  })}
                </p>
              ))}
            </article>

            {/* Detected Grammar Structures Strip */}
            {analysis.grammarMatches.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
                <div className="flex items-center gap-2 text-xs font-extrabold text-purple-800 dark:text-purple-200">
                  <GraduationCap className="h-4 w-4" />
                  Cấu trúc ngữ pháp tự động phát hiện ({analysis.grammarMatches.length})
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {analysis.grammarMatches.slice(0, 10).map((gm) => (
                    <div
                      key={gm.id}
                      onClick={() => setActiveGrammarMatch(gm)}
                      className={`cursor-pointer rounded-2xl border p-3 transition hover:-translate-y-0.5 ${
                        activeGrammarMatch?.id === gm.id
                          ? 'border-purple-400 bg-purple-50/90 dark:border-purple-400/60 dark:bg-purple-500/20'
                          : 'border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-slate-800/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-purple-700 dark:text-purple-300">
                          {gm.labelVi}
                        </span>
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-500/25 dark:text-purple-200">
                          {gm.grammarLink.code}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
                        &ldquo;{gm.phrase}&rdquo;
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {gm.formula}
                        </span>
                        <Link
                          href={`/grammar/${gm.grammarLink.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0 text-[11px] font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
                        >
                          Mở bài học →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Word Inspector & Save to Flashcard */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="sticky top-20 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Tra từ &amp; Lưu Flashcard
                </h2>
                {selectedWord && (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                    Đang chọn
                  </span>
                )}
              </div>

              {!selectedWord ? (
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/75 p-4 text-center dark:border-white/10 dark:bg-slate-800/60">
                    <Volume2 className="mx-auto h-7 w-7 text-indigo-400" />
                    <p className="mt-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                      Chạm vào bất kỳ từ nào trong văn bản
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Hệ thống sẽ đọc giọng US/UK, tra phiên âm IPA + định nghĩa và cho phép lưu vào bộ thẻ cá nhân chỉ với 1 bấm.
                    </p>
                  </div>

                  {analysis.topNewWords.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        Từ mới nổi bật trong bài ({analysis.topNewWords.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {analysis.topNewWords.slice(0, 14).map((item) => (
                          <button
                            key={item.word}
                            type="button"
                            onClick={() =>
                              void handleInspectWord(
                                item.word,
                                analysis.paragraphs[0]?.rawText ?? rawText
                              )
                            }
                            className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
                          >
                            {item.word}
                            {item.count > 1 && (
                              <span className="ml-1 text-[10px] opacity-70">
                                ×{item.count}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {/* Word Header & Audio US/UK */}
                  <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-3.5 dark:border-indigo-400/30 dark:bg-slate-800/80">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xl font-black text-slate-900 dark:text-white">
                          {selectedWord}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                          {lookupState?.ipa && (
                            <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                              {lookupState.ipa}
                            </span>
                          )}
                          {lookupState?.partOfSpeech && (
                            <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                              {lookupState.partOfSpeech}
                            </span>
                          )}
                        </div>
                      </div>

                      {speechSupported && (
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              speak(selectedWord, { lang: 'en-US', rate: 0.92 })
                            }
                            title="Nghe giọng Mỹ (US)"
                            className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-white/15 dark:bg-slate-900/80 dark:text-indigo-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            US
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              speak(selectedWord, { lang: 'en-GB', rate: 0.92 })
                            }
                            title="Nghe giọng Anh (UK)"
                            className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-white/15 dark:bg-slate-900/80 dark:text-indigo-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            UK
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dictionary Definitions */}
                  {isLookingUp ? (
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                      Đang tra từ điển mở miễn phí...
                    </div>
                  ) : lookupState?.status === 'ok' ? (
                    <div className="max-h-40 space-y-2 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75">
                      {lookupState.definitions.map((def, i) => (
                        <div key={i} className="space-y-0.5">
                          <p className="text-slate-800 dark:text-slate-100">
                            <span className="mr-1.5 font-bold text-indigo-600 dark:text-indigo-300">
                              ({def.partOfSpeech})
                            </span>
                            {def.definition}
                          </p>
                          {def.example && (
                            <p className="italic text-slate-500 dark:text-slate-400">
                              &ldquo;{def.example}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
                      {lookupState?.status === 'offline'
                        ? 'Không kết nối được từ điển trực tuyến — bạn vẫn có thể nghe phát âm cục bộ và tự nhập nghĩa bên dưới để lưu Flashcard.'
                        : 'Từ điển mở chưa có mục từ chính xác cho biến thể này — bạn có thể tự nhập nghĩa tiếng Việt ngắn gọn bên dưới.'}
                    </div>
                  )}

                  {/* Context Sentence */}
                  {selectedContextSentence && (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        Ngữ cảnh trong bài:{' '}
                      </span>
                      &ldquo;{selectedContextSentence}&rdquo;
                    </div>
                  )}

                  {/* Save to Flashcard Form */}
                  <div className="space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-white/10">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Nghĩa tiếng Việt / Ghi chú mặt sau thẻ
                      </label>
                      <input
                        type="text"
                        value={meaningInput}
                        onChange={(e) => setMeaningInput(e.target.value)}
                        placeholder="Nhập nghĩa tiếng Việt ngắn gọn..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Lưu vào bộ Flashcard cá nhân
                      </label>
                      <select
                        value={selectedDeckId}
                        onChange={(e) => setSelectedDeckId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/90 dark:text-slate-100"
                      >
                        <option value={AUTO_MY_READER_DECK_VALUE}>
                          ✨ My Reader Vocab (Tự động tạo/lưu)
                        </option>
                        {personalDecks.map((deck) => (
                          <option key={deck.id} value={deck.id}>
                            {deck.title} ({deck.cardsCount} thẻ)
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSaveWordToDeck()}
                      disabled={isSavingCard}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5 disabled:opacity-60"
                    >
                      {isSavingCard ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-4 w-4" />
                      )}
                      + Lưu vào bộ Flashcard cá nhân
                    </button>

                    {saveMessage && (
                      <p
                        className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                          saveMessage.type === 'success'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                        }`}
                      >
                        {saveMessage.text}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Recent 10 Saved Custom Texts (localStorage) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Văn bản đã lưu gần đây ({history.length}/{MAX_SAVED_TEXTS})
            </h2>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Lưu trên trình duyệt để đọc tiếp hôm sau
          </span>
        </div>

        {history.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-400">
            Chưa có văn bản nào được lưu. Bấm nút &ldquo;Lưu đọc tiếp sau&rdquo; ở khung nhập liệu phía trên để cất giữ tới 10 bài báo, lời nhạc hoặc phụ đề yêu thích.
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 transition hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                        CEFR_BADGE_STYLES[entry.estimatedCefr]
                      }`}
                    >
                      {entry.estimatedCefr}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(entry.id)}
                      aria-label={`Xóa ${entry.title}`}
                      className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-xs font-extrabold text-slate-900 dark:text-white">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {entry.wordCount} từ · Biết ~{entry.knownPercentage}% ·{' '}
                    {entry.sourceType.toUpperCase()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLoadHistory(entry)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25"
                >
                  Mở đọc tiếp
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

'use client';

import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Volume2,
} from 'lucide-react';
import {
  Card as FlashcardEntity,
  PART_OF_SPEECH_LABELS,
  PART_OF_SPEECH_VALUES,
} from '@/core/entities/flashcard.entity';
import { normalizePartOfSpeechTag } from '@/core/services/vocab-sanitization.service';
import { addCardToDeckAction } from '@/presentation/actions/flashcard.actions';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Textarea } from '@/presentation/components/ui/textarea';
import { useSpeech } from '@/presentation/hooks/useSpeech';

interface AddCardFormProps {
  deckId: string;
  deckTopic: string;
  deckLevel: string;
  onCardAdded?: (card: FlashcardEntity) => void;
}

const PART_OF_SPEECH_OPTIONS = PART_OF_SPEECH_VALUES.map((value) => ({
  value,
  label: PART_OF_SPEECH_LABELS[value],
}));

interface FreeDictionaryEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    synonyms?: string[];
    definitions?: Array<{
      definition?: string;
      example?: string;
      synonyms?: string[];
    }>;
  }>;
}

export function AddCardForm({
  deckId,
  onCardAdded,
}: AddCardFormProps) {
  const router = useRouter();
  const wordInputRef = useRef<HTMLInputElement | null>(null);
  const { isSpeaking, speak } = useSpeech({ lang: 'en-US', rate: 0.92 });

  const [word, setWord] = useState('');
  const [ipa, setIpa] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('noun');
  const [meaningVi, setMeaningVi] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [exampleVi, setExampleVi] = useState('');
  const [synonymsInput, setSynonymsInput] = useState('');

  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const parsedSynonyms = synonymsInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleDictionaryLookup = async () => {
    const trimmedWord = word.trim();
    if (!trimmedWord || isLookingUp) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng nhập từ tiếng Anh vào ô Từ vựng trước.',
      });
      wordInputRef.current?.focus();
      return;
    }

    setIsLookingUp(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(
          trimmedWord.toLowerCase()
        )}`
      );

      if (!response.ok) {
        setFeedback({
          type: 'error',
          text: `Không tìm thấy "${trimmedWord}" trên từ điển Anh–Anh mở (chỉ hỗ trợ từ đơn tiếng Anh). Bạn hãy nhập thủ công thông tin bên dưới.`,
        });
        return;
      }

      const entries = (await response.json()) as FreeDictionaryEntry[];
      const first = Array.isArray(entries) ? entries[0] : undefined;
      if (!first || !first.meanings?.length) {
        setFeedback({
          type: 'error',
          text: `Từ điển chưa có dữ liệu chi tiết cho "${trimmedWord}". Vui lòng tự điền thông tin bên dưới.`,
        });
        return;
      }

      const resolvedIpa =
        first.phonetic?.trim() ||
        first.phonetics?.find((p) => p.text?.trim())?.text?.trim() ||
        '';

      const preferredMeaning =
        first.meanings.find((m) =>
          m.definitions?.some((d) => d.example?.trim())
        ) ?? first.meanings[0];

      const resolvedPos = normalizePartOfSpeechTag(
        preferredMeaning?.partOfSpeech,
        trimmedWord
      );

      let resolvedExample = '';
      for (const meaning of [preferredMeaning, ...first.meanings]) {
        const hit = meaning?.definitions?.find((d) => d.example?.trim());
        if (hit?.example?.trim()) {
          resolvedExample = hit.example.trim();
          break;
        }
      }

      const synPool = [
        ...(preferredMeaning?.synonyms ?? []),
        ...(preferredMeaning?.definitions?.[0]?.synonyms ?? []),
      ]
        .map((s) => s.trim())
        .filter(
          (s) => s.length > 0 && s.toLowerCase() !== trimmedWord.toLowerCase()
        );
      const uniqueSyns = Array.from(new Set(synPool)).slice(0, 4);

      if (resolvedIpa) setIpa(resolvedIpa);
      setPartOfSpeech(resolvedPos);
      if (resolvedExample) setExampleEn(resolvedExample);
      if (uniqueSyns.length > 0 && !synonymsInput.trim()) {
        setSynonymsInput(uniqueSyns.join(', '));
      }

      setFeedback({
        type: 'success',
        text: `Đã tra nhanh IPA, từ loại${
          resolvedExample ? ' và ví dụ tiếng Anh' : ''
        }! Hãy nhập Nghĩa tiếng Việt rồi bấm "Lưu thẻ".`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Không thể kết nối tới từ điển mở lúc này. Vui lòng thử lại hoặc nhập thủ công.',
      });
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSaveCard = async (e: FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFeedback(null);

    const result = await addCardToDeckAction({
      deckId,
      word,
      ipa,
      partOfSpeech,
      meaningVi,
      exampleEn,
      exampleVi,
      synonyms: parsedSynonyms,
    });

    setIsSaving(false);

    if (!result.ok) {
      setFeedback({ type: 'error', text: result.error });
      return;
    }

    onCardAdded?.(result.data);
    router.refresh();

    setWord('');
    setIpa('');
    setPartOfSpeech('noun');
    setMeaningVi('');
    setExampleEn('');
    setExampleVi('');
    setSynonymsInput('');
    setFeedback({
      type: 'success',
      text: `Đã lưu thẻ "${result.data.frontText}" vào bộ thẻ!`,
    });
    wordInputRef.current?.focus();
  };

  return (
    <Card className="space-y-5 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Thêm từ vựng mới vào bộ thẻ
          </h2>
          <p className="text-xs text-slate-500">
            Nhập từ tiếng Anh rồi nhấn <strong>🔍 Tra nhanh từ điển</strong> để điền nhanh IPA, từ loại và ví dụ tiếng Anh.
          </p>
        </div>
        <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 dark:border dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200">
          Từ điển Anh–Anh mở
        </Badge>
      </div>

      <form onSubmit={handleSaveCard} className="space-y-4">
        {/* Word + Pronounce + Dictionary Lookup */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Từ vựng (Word / Phrase) <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              ref={wordInputRef}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="VD: ubiquitous, follow up, mitigate..."
              className="flex-1 text-base font-semibold"
              required
            />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!word.trim()}
                onClick={() => speak(word)}
                title="Nghe thử phát âm"
                className="shrink-0"
              >
                <Volume2
                  className={`h-4 w-4 ${
                    isSpeaking ? 'animate-pulse text-indigo-600' : ''
                  }`}
                />
                Nghe thử
              </Button>

              <Button
                type="button"
                disabled={isLookingUp || !word.trim()}
                onClick={() => void handleDictionaryLookup()}
                className="shrink-0 border-b-2 border-indigo-800 bg-indigo-600 font-bold text-white hover:bg-indigo-700"
              >
                {isLookingUp ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tra từ điển...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Tra nhanh từ điển
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* IPA + Part of Speech + Meaning */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Phiên âm (IPA)
            </label>
            <Input
              value={ipa}
              onChange={(e) => setIpa(e.target.value)}
              placeholder="/juːˈbɪk.wɪ.təs/"
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Từ loại (Part of speech)
            </label>
            <select
              value={partOfSpeech}
              onChange={(e) => setPartOfSpeech(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
            >
              {PART_OF_SPEECH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="dark:bg-slate-900 dark:text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Nghĩa tiếng Việt <span className="text-rose-500">*</span>
            </label>
            <Input
              value={meaningVi}
              onChange={(e) => setMeaningVi(e.target.value)}
              placeholder="có mặt ở khắp mọi nơi"
              required
            />
          </div>
        </div>

        {/* Example En + Example Vi */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                Câu ví dụ (Tiếng Anh)
              </label>
              {exampleEn.trim() && (
                <button
                  type="button"
                  onClick={() => speak(exampleEn)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  <Volume2 className="h-3 w-3" />
                  Nghe câu ví dụ
                </button>
              )}
            </div>
            <Textarea
              value={exampleEn}
              onChange={(e) => setExampleEn(e.target.value)}
              placeholder="Smartphones have become ubiquitous in modern classrooms."
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Dịch ví dụ (Tiếng Việt)
            </label>
            <Textarea
              value={exampleVi}
              onChange={(e) => setExampleVi(e.target.value)}
              placeholder="Điện thoại thông minh đã trở nên phổ biến ở khắp lớp học hiện đại."
              rows={2}
            />
          </div>
        </div>

        {/* Synonyms */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Từ đồng nghĩa (phân cách bằng dấu phẩy)
          </label>
          <Input
            value={synonymsInput}
            onChange={(e) => setSynonymsInput(e.target.value)}
            placeholder="omnipresent, pervasive, widespread"
          />
          {parsedSynonyms.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {parsedSynonyms.map((syn) => (
                <Badge key={syn} variant="secondary">
                  {syn}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            disabled={isSaving}
            className="border-b-4 border-emerald-700 bg-emerald-500 px-6 font-extrabold text-white hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang lưu thẻ...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Lưu thẻ
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}

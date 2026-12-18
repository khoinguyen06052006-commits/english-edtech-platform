'use client';

import React, { useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Loader2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { formatPartOfSpeechLabel } from '@/core/entities/flashcard.entity';
import { WordOfTheDayData } from '@/infrastructure/queries/dashboard-extras.queries';
import { saveMistakeToFlashcardAction } from '@/presentation/actions/quiz.actions';
import { Button } from '@/presentation/components/ui/button';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { persistSavedMistakeCard } from '@/shared/data/demo-learning-data';

export interface WordOfTheDayCardProps {
  word: WordOfTheDayData;
  isAuthenticated: boolean;
}

export function WordOfTheDayCard({
  word,
  isAuthenticated,
}: WordOfTheDayCardProps) {
  const { speak, isSupported: speechSupported } = useSpeech({
    lang: 'en-US',
    rate: 0.92,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (saved || isSaving) return;
    setIsSaving(true);

    persistSavedMistakeCard({
      frontText: word.frontText,
      backText: word.backText,
      ipa: word.ipa,
      exampleSentence: word.exampleSentence,
      exampleTranslation: word.exampleTranslation,
      topic: `Word of the Day (${word.cefrLevel})`,
    });

    if (isAuthenticated) {
      await saveMistakeToFlashcardAction({
        frontText: word.frontText,
        backText: word.backText,
        ipa: word.ipa,
        exampleSentence: word.exampleSentence,
        exampleTranslation: word.exampleTranslation,
        topic: `Word of the Day (${word.cefrLevel})`,
      });
    }

    setSaved(true);
    setIsSaving(false);
  };

  return (
    <section className="flex flex-col justify-between rounded-3xl border border-sky-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800 dark:bg-sky-500/20 dark:text-sky-200">
            <Sparkles className="h-3 w-3" />
            Từ Của Ngày · {word.dateStr}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[11px] font-black text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              {word.cefrLevel}
            </span>
            {word.partOfSpeech && (
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {formatPartOfSpeechLabel(word.partOfSpeech)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {word.frontText}
          </h2>
          {word.ipa && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              UK / US {word.ipa}
            </span>
          )}
        </div>

        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
          {word.backText}
        </p>

        {word.exampleSentence && (
          <div className="rounded-2xl border border-slate-200/75 bg-slate-50/75 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              “{word.exampleSentence}”
            </p>
            {word.exampleTranslation && (
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                {word.exampleTranslation}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-white/10">
        <div className="flex items-center gap-1.5">
          {speechSupported && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => speak(word.frontText, { lang: 'en-US' })}
                className="h-8 rounded-xl px-2.5 text-xs font-bold"
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇺🇸 US
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => speak(word.frontText, { lang: 'en-GB' })}
                className="h-8 rounded-xl px-2.5 text-xs font-bold"
              >
                <Volume2 className="h-3.5 w-3.5" />
                🇬🇧 UK
              </Button>
            </>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          disabled={saved || isSaving}
          onClick={() => void handleSave()}
          className={`h-8 rounded-xl px-3 text-xs font-bold ${
            saved
              ? 'bg-emerald-600 text-white'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <BookmarkCheck className="h-3.5 w-3.5" />
          ) : (
            <BookmarkPlus className="h-3.5 w-3.5" />
          )}
          {saved ? 'Đã lưu vào SM-2 ✓' : '+ Lưu vào bộ ôn tập'}
        </Button>
      </div>
    </section>
  );
}

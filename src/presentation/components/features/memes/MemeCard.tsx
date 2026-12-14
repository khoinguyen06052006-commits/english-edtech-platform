'use client';

import { useEffect, useState } from 'react';
import { EyeOff, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { Button } from '@/presentation/components/ui/button';
import { EnglishMemeItem } from '@/shared/constants/english-memes';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { CatMemeIllustration } from '@/presentation/components/features/memes/CatMemeIllustration';

interface MemeCardProps {
  meme: EnglishMemeItem;
  heading?: string;
  onShuffle?: () => void;
  showDisableButton?: boolean;
  compact?: boolean;
}

export function MemeCard({
  meme,
  heading,
  onShuffle,
  showDisableButton = true,
  compact = false,
}: MemeCardProps) {
  const { memesEnabled, setMemesEnabled } = useExperiencePreferences();
  const { speak, isSupported } = useSpeech();
  const [hasCustomImage, setHasCustomImage] = useState(false);

  useEffect(() => {
    setHasCustomImage(false);
    if (!meme.optionalImagePath) return;

    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {
      if (!cancelled) setHasCustomImage(true);
    };
    probe.onerror = () => {
      if (!cancelled) setHasCustomImage(false);
    };
    probe.src = meme.optionalImagePath;

    return () => {
      cancelled = true;
    };
  }, [meme.optionalImagePath]);

  if (!memesEnabled) {
    return null;
  }

  return (
    <div
      className={`overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-br ${meme.bgGradientClass} shadow-sm backdrop-blur-md dark:border-white/10 dark:from-slate-900/80 dark:via-slate-900/70 dark:to-slate-800/75`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 bg-white/75 px-4 py-2.5 backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white dark:border dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
            <Sparkles className="h-3 w-3 text-amber-300" />
            {heading ?? meme.tagLabel}
          </span>
          {heading && (
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {meme.tagLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onShuffle && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onShuffle}
              className="h-7 rounded-full bg-white px-2.5 text-[11px] font-bold dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3 w-3" />
              Đổi meme khác
            </Button>
          )}
          {showDisableButton && (
            <button
              type="button"
              onClick={() => setMemesEnabled(false)}
              title="Tạm ẩn Meme (có thể bật lại trong Hồ sơ)"
              className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            >
              <EyeOff className="h-3 w-3" />
              <span className="hidden sm:inline">Ẩn</span>
            </button>
          )}
        </div>
      </div>

      {/* Cat Meme Body */}
      <div
        className={`flex flex-col gap-4 ${compact ? 'p-4' : 'p-5 sm:flex-row sm:items-center'}`}
      >
        {/* Custom Real Image (if placed in public/memes/cats/) OR Exclusive SVG Cat Illustration */}
        <div className="mx-auto shrink-0 sm:mx-0">
          {hasCustomImage ? (
            <img
              src={meme.optionalImagePath}
              alt={meme.catArchetype}
              className={`rounded-2xl border border-slate-200/80 bg-white object-cover shadow-sm dark:border-white/10 dark:bg-slate-800/80 ${
                compact ? 'h-[120px] w-[120px]' : 'h-[132px] w-[132px]'
              }`}
            />
          ) : (
            <CatMemeIllustration
              archetype={meme.catArchetype}
              size={compact ? 120 : 132}
            />
          )}
        </div>

        {/* English Caption + Vietnamese Sub + Vocab Takeaway */}
        <div className="min-w-0 flex-1 space-y-3 text-left">
          <div className="space-y-1.5">
            <p className="text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
              &ldquo;{meme.englishCaption}&rdquo;
            </p>
            <p className="text-xs font-medium leading-relaxed text-slate-600">
              {meme.vietnameseSub}
            </p>
          </div>

          {/* Góc Học lỏm 1 từ từ Meme */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-800/75">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                🐾 Học lỏm 1 từ từ Meme
              </p>
              <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                <strong className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {meme.vocabWord}
                </strong>{' '}
                <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                  {meme.vocabIpa}
                </span>{' '}
                <span className="text-slate-400">
                  ({meme.vocabPartOfSpeech})
                </span>{' '}
                — <span className="font-semibold">{meme.vocabMeaning}</span>
              </p>
            </div>

            {isSupported && (
              <button
                type="button"
                onClick={() => speak(meme.vocabWord)}
                title={`Phát âm từ học lỏm: ${meme.vocabWord}`}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Phát âm</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

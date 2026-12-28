'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Globe,
  Headphones,
  Info,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { WorldAccentMapSvg } from '@/components/labs/WorldAccentMapSvg';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { saveReaderWordToPersonalDeckAction } from '@/presentation/actions/my-reader.actions';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import {
  ACCENT_ATLAS_QUIZ,
  ACCENT_REGIONS,
  AccentRegionCode,
  AccentRegionProfile,
  RegionalSlangCard,
  SHARED_COMPARISON_SENTENCE,
} from '@/shared/constants/accent-atlas-data';

type AtlasTab = 'explore' | 'quiz';
const HIGH_SCORE_KEY = 'linguacore_accent_atlas_highscore_v1';

interface ResolvedRegionVoice {
  voice: SpeechSynthesisVoice | null;
  isNativeMatch: boolean;
  fallbackLabel: string;
}

function resolveBestVoiceForRegion(
  voices: SpeechSynthesisVoice[],
  langTag: AccentRegionProfile['langTag']
): ResolvedRegionVoice {
  if (voices.length === 0) {
    return {
      voice: null,
      isNativeMatch: false,
      fallbackLabel: 'en-US/en-GB',
    };
  }

  const normalizedTarget = langTag.toLowerCase();
  const exactMatches = voices.filter(
    (v) => v.lang.toLowerCase().replace('_', '-') === normalizedTarget
  );
  if (exactMatches.length > 0) {
    const preferred =
      exactMatches.find((v) =>
        /natural|neural|online|google|samantha|daniel|karen|moira|rishi|tessa/i.test(
          v.name
        )
      ) ?? exactMatches[0]!;
    return {
      voice: preferred,
      isNativeMatch: true,
      fallbackLabel: preferred.lang,
    };
  }

  // Honest fallback to en-GB or en-US
  const fallbackPriority =
    langTag === 'en-AU' || langTag === 'en-IE' || langTag === 'en-IN'
      ? ['en-gb', 'en-us']
      : ['en-us', 'en-gb'];

  for (const fb of fallbackPriority) {
    const match = voices.find((v) =>
      v.lang.toLowerCase().replace('_', '-').startsWith(fb)
    );
    if (match) {
      return {
        voice: match,
        isNativeMatch: false,
        fallbackLabel: match.lang,
      };
    }
  }

  const anyEnglish = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return {
    voice: anyEnglish ?? null,
    isNativeMatch: false,
    fallbackLabel: anyEnglish?.lang ?? 'en-US/en-GB',
  };
}

export function AccentAtlasClient() {
  const [activeTab, setActiveTab] = useState<AtlasTab>('explore');
  const [selectedCode, setSelectedCode] = useState<AccentRegionCode>('gb');
  const [speechRate, setSpeechRate] = useState<number>(0.96);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [savedCardIds, setSavedCardIds] = useState<Record<string, boolean>>({});
  const [savingCardId, setSavingCardId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedCode, setPickedCode] = useState<AccentRegionCode | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(HIGH_SCORE_KEY) ?? '0');
      if (Number.isFinite(saved) && saved > 0) setHighScore(saved);
    } catch {
      // Ignore storage errors
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setVoices(list);
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const voiceMap = useMemo(() => {
    const map: Record<AccentRegionCode, ResolvedRegionVoice> = {
      gb: resolveBestVoiceForRegion(voices, 'en-GB'),
      us: resolveBestVoiceForRegion(voices, 'en-US'),
      au: resolveBestVoiceForRegion(voices, 'en-AU'),
      ie: resolveBestVoiceForRegion(voices, 'en-IE'),
      in: resolveBestVoiceForRegion(voices, 'en-IN'),
      ca: resolveBestVoiceForRegion(voices, 'en-CA'),
    };
    return map;
  }, [voices]);

  const nativeAvailability = useMemo(() => {
    const out: Partial<Record<AccentRegionCode, boolean>> = {};
    for (const r of ACCENT_REGIONS) {
      out[r.code] = voiceMap[r.code].isNativeMatch;
    }
    return out;
  }, [voiceMap]);

  const activeRegion = useMemo(
    () =>
      ACCENT_REGIONS.find((r) => r.code === selectedCode) ?? ACCENT_REGIONS[0]!,
    [selectedCode]
  );

  const activeVoiceInfo = voiceMap[activeRegion.code];

  const speakWithRegion = useCallback(
    (text: string, regionCode: AccentRegionCode, tokenId: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setToastMsg('Trình duyệt hiện tại chưa hỗ trợ Web Speech API.');
        return;
      }
      const region =
        ACCENT_REGIONS.find((r) => r.code === regionCode) ?? ACCENT_REGIONS[0]!;
      const resolved = voiceMap[region.code];

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = resolved.voice?.lang ?? region.langTag;
      if (resolved.voice) {
        utter.voice = resolved.voice;
      }
      utter.rate = speechRate;
      setSpeakingId(tokenId);
      utter.onend = () => setSpeakingId(null);
      utter.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utter);
    },
    [speechRate, voiceMap]
  );

  const handleSaveCard = async (
    card: RegionalSlangCard,
    region: AccentRegionProfile
  ) => {
    if (savingCardId || savedCardIds[card.id]) return;
    setSavingCardId(card.id);
    setToastMsg(null);
    try {
      const res = await saveReaderWordToPersonalDeckAction({
        word: card.word,
        meaningVi: `[${region.regionNameVi} · ${region.langTag}] ${card.meaningVi} (= ${card.internationalEquivalent})`,
        ipa: card.ipa,
        partOfSpeech: card.partOfSpeech,
        exampleSentence: card.exampleEn,
      });
      if (res.ok) {
        setSavedCardIds((prev) => ({ ...prev, [card.id]: true }));
        setToastMsg(
          res.alreadyExists
            ? `"${card.word}" đã có sẵn trong bộ thẻ cá nhân của bạn.`
            : `Đã lưu "${card.word}" vào bộ thẻ ${res.deckTitle ?? 'cá nhân'}!`
        );
      } else {
        setToastMsg(res.error ?? 'Không thể lưu thẻ lúc này.');
      }
    } finally {
      setSavingCardId(null);
    }
  };

  const currentQuiz = ACCENT_ATLAS_QUIZ[quizIndex]!;

  const handlePickQuiz = (code: AccentRegionCode) => {
    if (pickedCode !== null) return;
    setPickedCode(code);
    if (code === currentQuiz.correctCode) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 < ACCENT_ATLAS_QUIZ.length) {
      setQuizIndex((prev) => prev + 1);
      setPickedCode(null);
      return;
    }

    const total = ACCENT_ATLAS_QUIZ.length;
    const accuracy = Math.round((score / total) * 100);
    setQuizDone(true);

    if (score > highScore) {
      setHighScore(score);
      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
      } catch {
        // Ignore
      }
    }

    if (accuracy >= 80) {
      triggerSkyPulse('emerald');
    }

    void recordTargetRangeSessionAction({
      correctCount: score,
      totalCount: total,
      accuracyPercent: accuracy,
      totalScore: score * 100,
    });
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setPickedCode(null);
    setScore(0);
    setQuizDone(false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        badge="Nghe đời thực · 6 Vùng Giọng"
        badgeIcon={Globe}
        title="Bản Đồ Giọng Tiếng Anh Thế Giới"
        description="Khám phá đặc điểm ngữ âm, so sánh cùng một câu nói qua 6 quốc gia (Anh, Mỹ, Úc, Ireland, Ấn Độ, Canada) và luyện tai đoán vùng miền."
        breadcrumbs={[
          { label: 'Luyện', href: '/practice' },
          { label: 'Bản đồ giọng thế giới' },
        ]}
        actions={
          <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-200/90 bg-emerald-50/90 px-3.5 py-2 dark:border-emerald-400/35 dark:bg-emerald-500/15">
            <Award
              className="h-4 w-4 text-emerald-700 dark:text-emerald-300"
              strokeWidth={1.75}
            />
            <div className="leading-tight">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-800/80 dark:text-emerald-200/80">
                Kỷ lục Đoán Vùng
              </span>
              <span className="font-mono text-sm font-extrabold tabular-nums text-emerald-950 dark:text-emerald-100">
                {highScore}/{ACCENT_ATLAS_QUIZ.length}
              </span>
            </div>
          </div>
        }
      />

      {/* Mode Switch Tabs */}
      <section className="lc-surface-2 flex flex-wrap items-center justify-between gap-3 p-3">
        <div role="tablist" aria-label="Chế độ Bản đồ giọng" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'explore'}
            onClick={() => setActiveTab('explore')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'explore'
                ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950'
                : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Globe className="h-4 w-4" strokeWidth={1.75} />
            Khám phá 6 Vùng Giọng
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            onClick={() => setActiveTab('quiz')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'quiz'
                ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950'
                : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Headphones className="h-4 w-4" strokeWidth={1.75} />
            Mini-Quiz Đoán Vùng Miền ({ACCENT_ATLAS_QUIZ.length} câu)
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500 dark:text-slate-400">
            Tốc độ đọc:
          </span>
          {[0.82, 0.96, 1.1].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setSpeechRate(rate)}
              className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums transition ${
                speechRate === rate
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {rate === 0.82 ? '0.8x' : rate === 0.96 ? '1.0x' : '1.1x'}
            </button>
          ))}
        </div>
      </section>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-100"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-[11px] underline"
          >
            Đóng
          </button>
        </div>
      )}

      {activeTab === 'explore' ? (
        <div className="space-y-6">
          {/* Interactive World Map */}
          <section className="lc-surface-1 space-y-4 p-4 sm:p-5">
            <WorldAccentMapSvg
              selectedCode={selectedCode}
              onSelect={setSelectedCode}
              nativeAvailability={nativeAvailability}
            />

            {/* Quick 6-Region Pills */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {ACCENT_REGIONS.map((region) => {
                const isSelected = region.code === selectedCode;
                const isNative = voiceMap[region.code].isNativeMatch;
                return (
                  <button
                    key={region.code}
                    type="button"
                    onClick={() => setSelectedCode(region.code)}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-700 text-white shadow-sm dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                        : 'border-slate-200/90 bg-white text-slate-800 hover:border-emerald-400 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-emerald-400/50'
                    }`}
                  >
                    <span className="text-xs font-extrabold">
                      {region.regionNameVi}
                    </span>
                    <span
                      className={`mt-0.5 text-[10px] font-semibold ${
                        isSelected
                          ? 'text-emerald-100 dark:text-emerald-950/80'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {region.langTag} {isNative ? '· Bản xứ' : '· Dự phòng'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Region Deep-Dive + Honest Voice Badge */}
          <section className="lc-surface-2 space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-xl font-extrabold text-slate-900 dark:text-slate-50">
                    {activeRegion.regionNameVi} ({activeRegion.regionNameEn})
                  </h2>
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
                    {activeRegion.langTag}
                  </span>
                </div>

                {/* Honest Voice Availability Badge */}
                <div className="mt-2">
                  {activeVoiceInfo.isNativeMatch ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Giọng bản xứ trên máy ({activeVoiceInfo.voice?.name})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
                      <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Giọng dự phòng ({activeVoiceInfo.fallbackLabel}) — máy chưa cài gói giọng vùng này
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dual Audio Comparison Cards */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="lc-surface-3 space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    So sánh cùng 1 câu qua 6 vùng giọng
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakWithRegion(
                        SHARED_COMPARISON_SENTENCE.en,
                        activeRegion.code,
                        'shared-sentence'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {speakingId === 'shared-sentence' ? 'Đang đọc...' : 'Nghe giọng này'}
                  </button>
                </div>
                <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-50">
                  “{SHARED_COMPARISON_SENTENCE.en}”
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {SHARED_COMPARISON_SENTENCE.vi}
                </p>
                <p className="rounded-xl bg-sky-50/90 px-3 py-2 text-[11px] text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
                  {SHARED_COMPARISON_SENTENCE.watchPointsVi}
                </p>
              </div>

              <div className="lc-surface-3 space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Câu đặc trưng bản địa ({activeRegion.regionNameVi})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakWithRegion(
                        activeRegion.signatureSentenceEn,
                        activeRegion.code,
                        'sig-sentence'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {speakingId === 'sig-sentence' ? 'Đang đọc...' : 'Nghe câu mẫu'}
                  </button>
                </div>
                <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-50">
                  “{activeRegion.signatureSentenceEn}”
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {activeRegion.signatureSentenceVi}
                </p>
              </div>
            </div>

            {/* Phonetic Highlights */}
            <div className="lc-surface-3 p-4">
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.75} />
                Đặc điểm ngữ âm nhận diện nhanh
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {activeRegion.phoneticHighlightsVi.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white/80 p-2.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-mono text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Regional Slang Flashcards */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Từ vựng & Tiếng lóng đặc trưng ({activeRegion.slangCards.length} thẻ)
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Bấm vào thẻ để xem câu ví dụ · Lưu nhanh vào Flashcard cá nhân
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {activeRegion.slangCards.map((card) => {
                  const flipped = Boolean(flippedCards[card.id]);
                  const isSaved = Boolean(savedCardIds[card.id]);
                  const isSaving = savingCardId === card.id;

                  return (
                    <div
                      key={card.id}
                      className="lc-surface-3 flex flex-col justify-between gap-3 p-4 transition hover:border-emerald-400/70"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setFlippedCards((prev) => ({
                            ...prev,
                            [card.id]: !prev[card.id],
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setFlippedCards((prev) => ({
                              ...prev,
                              [card.id]: !prev[card.id],
                            }));
                          }
                        }}
                        className="cursor-pointer space-y-1.5 text-left outline-none"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                              {card.word}
                            </h4>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {card.ipa} · {card.partOfSpeech}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Nghe phát âm ${card.word}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              speakWithRegion(card.word, activeRegion.code, card.id);
                            }}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        {!flipped ? (
                          <div className="space-y-1 pt-1">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {card.meaningVi}
                            </p>
                            <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                              Quốc tế: {card.internationalEquivalent}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1 rounded-xl bg-slate-100/90 p-2.5 text-xs dark:bg-slate-800/90">
                            <p className="font-medium italic text-slate-800 dark:text-slate-100">
                              “{card.exampleEn}”
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakWithRegion(
                                  card.exampleEn,
                                  activeRegion.code,
                                  `${card.id}-ex`
                                );
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                            >
                              <Volume2 className="h-3 w-3" strokeWidth={1.75} />
                              Nghe cả câu
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() =>
                            setFlippedCards((prev) => ({
                              ...prev,
                              [card.id]: !prev[card.id],
                            }))
                          }
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {flipped ? 'Xem nghĩa' : 'Lật xem ví dụ'}
                        </button>
                        <button
                          type="button"
                          disabled={isSaved || isSaving}
                          onClick={() => void handleSaveCard(card, activeRegion)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            isSaved
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border border-emerald-300/90 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-3 w-3" strokeWidth={1.75} />
                              Đã lưu
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3 w-3" strokeWidth={1.75} />
                              {isSaving ? 'Đang lưu...' : '+ Lưu vào Flashcard'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* TAB 2: Mini-Quiz "Đoán Vùng Miền" */
        <section className="lc-surface-2 mx-auto max-w-3xl space-y-5 p-5 sm:p-6">
          {quizDone ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <Award className="h-7 w-7" strokeWidth={1.75} />
              </div>
              <h2 className="font-heading text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                Hoàn thành Mini-Quiz Đoán Vùng Miền!
              </h2>
              <p className="font-mono text-3xl font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                {score} / {ACCENT_ATLAS_QUIZ.length}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {score >= 8
                  ? 'Đôi tai bản địa xuất sắc! Bạn nhận diện từ vựng và chất giọng toàn cầu cực kỳ nhạy.'
                  : 'Khởi đầu rất ổn! Hãy quay lại bản đồ nghe thêm 6 vùng giọng và thử phá kỷ lục nhé.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                  Chơi lại 10 câu
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
                >
                  Quay về Bản đồ
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  Câu {quizIndex + 1} / {ACCENT_ATLAS_QUIZ.length} ·{' '}
                  {currentQuiz.mode === 'listening' ? 'Nghe & Đoán' : 'Từ vựng vùng miền'}
                </span>
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  Điểm: {score}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
                  style={{
                    width: `${((quizIndex + 1) / ACCENT_ATLAS_QUIZ.length) * 100}%`,
                  }}
                />
              </div>

              <div className="lc-surface-3 space-y-3 p-5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {currentQuiz.promptVi}
                </p>
                <p className="text-base font-bold leading-relaxed text-slate-900 dark:text-slate-50">
                  {currentQuiz.sentenceEn}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakWithRegion(
                        currentQuiz.sentenceEn,
                        currentQuiz.correctCode,
                        currentQuiz.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:text-emerald-950"
                  >
                    <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                    Nghe câu đọc
                  </button>
                  {pickedCode !== null && currentQuiz.highlightTerm && (
                    <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                      Gợi ý khóa: {currentQuiz.highlightTerm}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {ACCENT_REGIONS.map((region) => {
                  const isPicked = pickedCode === region.code;
                  const isCorrect = region.code === currentQuiz.correctCode;
                  let btnStyle =
                    'border-slate-200/90 bg-white text-slate-800 hover:border-emerald-500 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-100 dark:hover:border-emerald-400';
                  if (pickedCode !== null) {
                    if (isCorrect) {
                      btnStyle =
                        'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-100';
                    } else if (isPicked) {
                      btnStyle =
                        'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-100';
                    } else {
                      btnStyle =
                        'border-slate-200/60 bg-white/50 text-slate-400 dark:border-white/5 dark:bg-slate-900/40 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={region.code}
                      type="button"
                      disabled={pickedCode !== null}
                      onClick={() => handlePickQuiz(region.code)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm font-bold transition ${btnStyle}`}
                    >
                      <div>
                        <span className="block">{region.regionNameVi}</span>
                        <span className="text-[11px] font-medium opacity-75">
                          {region.langTag}
                        </span>
                      </div>
                      {pickedCode !== null && isCorrect && (
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-600 dark:text-emerald-300"
                          strokeWidth={1.75}
                        />
                      )}
                      {pickedCode !== null && isPicked && !isCorrect && (
                        <XCircle
                          className="h-4 w-4 text-rose-600 dark:text-rose-300"
                          strokeWidth={1.75}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {pickedCode !== null && (
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-white/10 dark:bg-slate-900/80">
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {currentQuiz.explanationVi}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950"
                  >
                    {quizIndex + 1 < ACCENT_ATLAS_QUIZ.length
                      ? 'Câu tiếp theo'
                      : 'Xem kết quả'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

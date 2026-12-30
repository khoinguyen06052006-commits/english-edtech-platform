'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  HelpCircle,
  Layers,
  RotateCcw,
  Sparkles,
  UserPlus,
  Volume2,
  XCircle,
} from 'lucide-react';

import {
  notifySpeechEnd,
  notifySpeechStart,
} from '@/lib/audio/speech-ducking';

interface DemoFlashcard {
  id: string;
  word: string;
  ipa: string;
  pos: string;
  cefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  usageNote: string;
}

interface DemoTrapQuestion {
  id: string;
  tag: string;
  prompt: string;
  highlight: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  ahaTitle: string;
  ahaExplanation: string;
}

const DEMO_FLASHCARDS: DemoFlashcard[] = [
  {
    id: 'demo-1',
    word: 'reliable',
    ipa: '/rɪˈlaɪ.ə.bəl/',
    pos: 'Tính từ (adj.)',
    cefr: 'A2',
    meaningVi: 'đáng tin cậy, ổn định',
    exampleEn: 'This train is always reliable, even in heavy rain.',
    exampleVi: 'Chuyến tàu này luôn đáng tin cậy, kể cả khi mưa lớn.',
    usageNote:
      'Dùng được cho cả người (giữ lời, đúng hẹn) lẫn máy móc/dịch vụ chạy ổn định.',
  },
  {
    id: 'demo-2',
    word: 'catch up on',
    ipa: '/kætʃ ʌp ɒn/',
    pos: 'Cụm động từ (phr. v.)',
    cefr: 'B1',
    meaningVi: 'làm bù, cập nhật phần đã bị lỡ',
    exampleEn: 'I need to catch up on some sleep this weekend.',
    exampleVi: 'Cuối tuần này tôi cần ngủ bù một chút.',
    usageNote:
      'Thường đi với sleep, work, emails, reading — rất tự nhiên trong giao tiếp hằng ngày.',
  },
  {
    id: 'demo-3',
    word: 'itinerary',
    ipa: '/aɪˈtɪn.ər.er.i/',
    pos: 'Danh từ (n.)',
    cefr: 'B2',
    meaningVi: 'lịch trình chi tiết (chuyến đi, công tác)',
    exampleEn: 'We sent the updated travel itinerary to every guest.',
    exampleVi: 'Chúng tôi đã gửi lịch trình chuyến đi cập nhật cho từng vị khách.',
    usageNote:
      'Khác với schedule (thời khóa biểu chung), itinerary chuyên chỉ lộ trình di chuyển.',
  },
  {
    id: 'demo-4',
    word: 'procrastinate',
    ipa: '/prəˈkræs.tɪ.neɪt/',
    pos: 'Động từ (v.)',
    cefr: 'B2',
    meaningVi: 'trì hoãn, chần chừ việc cần làm',
    exampleEn: 'He tends to procrastinate whenever a big report is due.',
    exampleVi: 'Anh ấy hay chần chừ mỗi khi sắp tới hạn nộp báo cáo lớn.',
    usageNote:
      'Dùng cho thói quen cố tình lần lữa việc quan trọng; khác với postpone (hoãn có lịch).',
  },
  {
    id: 'demo-5',
    word: 'nuance',
    ipa: '/ˈnjuː.ɑːns/',
    pos: 'Danh từ (n.)',
    cefr: 'C1',
    meaningVi: 'sắc thái tinh tế, khác biệt rất nhỏ',
    exampleEn: 'Listening closely helps you catch the nuance in her tone.',
    exampleVi: 'Lắng nghe kỹ giúp bạn bắt được sắc thái tinh tế trong giọng nói của cô ấy.',
    usageNote:
      'Từ "ăn điểm" cao trong IELTS Speaking/Writing khi bàn về ngôn ngữ, văn hóa hoặc cảm xúc.',
  },
];

const DEMO_TRAP_QUESTIONS: DemoTrapQuestion[] = [
  {
    id: 'trap-false-friend',
    tag: 'Bẫy False Friend',
    prompt: 'Trong câu dưới đây, từ "actually" có nghĩa chuẩn xác là gì?',
    highlight: 'I actually live in Da Nang, not Ho Chi Minh City.',
    options: [
      { id: 'a', label: 'Hiện tại tôi đang sống ở Đà Nẵng' },
      { id: 'b', label: 'Thực ra tôi sống ở Đà Nẵng (đính chính nhẹ)' },
      { id: 'c', label: 'Thật sự thì tôi rất thích Đà Nẵng' },
    ],
    correctId: 'b',
    ahaTitle: 'À há! "Actually" KHÔNG có nghĩa là "hiện tại"',
    ahaExplanation:
      'Rất nhiều người học nhầm "actually" với "currently" (hiện tại). Trong tiếng Anh tự nhiên, "actually" dùng để đính chính nhẹ hoặc nêu sự thật bất ngờ ("thực ra thì...").',
  },
  {
    id: 'trap-punctuation',
    tag: 'Dấu câu đổi nghĩa',
    prompt: 'Thiếu dấu phẩy trong câu "Let\'s eat Grandma!" làm thay đổi nghĩa thế nào?',
    highlight: '"Let\'s eat, Grandma!"  vs  "Let\'s eat Grandma!"',
    options: [
      {
        id: 'a',
        label: 'Không khác nhau nhiều, chỉ là nhịp nghỉ ngắn hơn',
      },
      {
        id: 'b',
        label: 'Từ "Ăn cơm thôi bà ơi!" biến thành "Ăn thịt... bà thôi!"',
      },
      {
        id: 'c',
        label: 'Câu có dấu phẩy là câu hỏi, câu không dấu phẩy là câu mệnh lệnh',
      },
    ],
    correctId: 'b',
    ahaTitle: 'À há! Dấu phẩy hô ngữ (Vocative Comma) "cứu mạng" cả câu',
    ahaExplanation:
      'Khi gọi tên người nghe ở cuối câu, bắt buộc có dấu phẩy trước tên gọi ("Let\'s eat, Grandma!"). Thiếu dấu phẩy, "Grandma" lập tức trở thành tân ngữ trực tiếp của động từ "eat"!',
  },
  {
    id: 'trap-british-subtext',
    tag: 'Sắc thái lịch sự kiểu Anh',
    prompt: 'Khi sếp người Anh nói câu này trong cuộc họp, ý thật sự của họ là gì?',
    highlight: '"That is a very brave proposal."',
    options: [
      { id: 'a', label: 'Họ khen ý tưởng quá dũng cảm và duyệt làm ngay' },
      {
        id: 'b',
        label: 'Họ đang cảnh báo khéo rằng đề xuất này quá mạo hiểm / khó khả thi',
      },
      { id: 'c', label: 'Họ muốn bạn trình bày thêm một lần nữa cho rõ hơn' },
    ],
    correctId: 'b',
    ahaTitle: 'À há! Nghệ thuật nói giảm nói tránh kiểu Anh (Understatement)',
    ahaExplanation:
      'Trong văn hóa công sở Anh, "a very brave proposal" hay "quite interesting" thường là cách từ chối cực kỳ lịch sự thay cho "ý tưởng này quá rủi ro, bạn nên cân nhắc lại".',
  },
];

type PreviewTab = 'flashcards' | 'traps';

export function GuestInteractivePreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('flashcards');

  // Tab 1: Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardRatings, setCardRatings] = useState<
    Record<string, 'known' | 'review'>
  >({});
  const [flashcardsCompleted, setFlashcardsCompleted] = useState(false);

  // Tab 2: Trap quiz state
  const [trapIndex, setTrapIndex] = useState(0);
  const [selectedTrapOption, setSelectedTrapOption] = useState<string | null>(
    null
  );
  const [trapResults, setTrapResults] = useState<Record<string, boolean>>({});
  const [trapsCompleted, setTrapsCompleted] = useState(false);

  // Speech state
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    setSpeechSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window
    );
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      notifySpeechEnd(true);
    };
  }, []);

  const speakText = useCallback((text: string, id: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      notifySpeechEnd(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.94;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith('en-us') &&
            /google|samantha|aria|natural/i.test(v.name)
        ) ?? voices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
      if (preferred) {
        utterance.voice = preferred;
      }
      setSpeakingId(id);
      notifySpeechStart();
      utterance.onend = () => {
        setSpeakingId(null);
        notifySpeechEnd();
      };
      utterance.onerror = () => {
        setSpeakingId(null);
        notifySpeechEnd();
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
      notifySpeechEnd(true);
    }
  }, []);

  const currentCard = DEMO_FLASHCARDS[cardIndex]!;
  const currentTrap = DEMO_TRAP_QUESTIONS[trapIndex]!;

  const knownCardsCount = Object.values(cardRatings).filter(
    (v) => v === 'known'
  ).length;
  const correctTrapsCount = Object.values(trapResults).filter(Boolean).length;

  const handleRateCard = (rating: 'known' | 'review') => {
    const nextRatings = { ...cardRatings, [currentCard.id]: rating };
    setCardRatings(nextRatings);

    if (cardIndex + 1 < DEMO_FLASHCARDS.length) {
      setIsFlipped(false);
      setCardIndex((prev) => prev + 1);
    } else {
      setFlashcardsCompleted(true);
    }
  };

  const handleResetFlashcards = () => {
    setCardIndex(0);
    setIsFlipped(false);
    setCardRatings({});
    setFlashcardsCompleted(false);
  };

  const handleSelectTrapOption = (optionId: string) => {
    if (selectedTrapOption !== null) return;
    setSelectedTrapOption(optionId);
    const isCorrect = optionId === currentTrap.correctId;
    setTrapResults((prev) => ({ ...prev, [currentTrap.id]: isCorrect }));
  };

  const handleNextTrap = () => {
    if (trapIndex + 1 < DEMO_TRAP_QUESTIONS.length) {
      setTrapIndex((prev) => prev + 1);
      setSelectedTrapOption(null);
    } else {
      setTrapsCompleted(true);
    }
  };

  const handleResetTraps = () => {
    setTrapIndex(0);
    setSelectedTrapOption(null);
    setTrapResults({});
    setTrapsCompleted(false);
  };

  const showConversion =
    (activeTab === 'flashcards' && flashcardsCompleted) ||
    (activeTab === 'traps' && trapsCompleted);

  return (
    <section
      aria-label="Chạm thử 30 giây không cần đăng nhập"
      className="lc-surface-2 space-y-5 p-5 sm:p-6"
    >
      {/* Top Header + 2-Tab Switcher */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            Chạm thử 30 giây · Không cần đăng nhập
          </span>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl dark:text-slate-50">
            Trải nghiệm ngay cảm giác học trên LinguaCore
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Chọn chế độ trải nghiệm nhanh"
          className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1 dark:border-white/10 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'flashcards'}
            onClick={() => setActiveTab('flashcards')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'flashcards'
                ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950'
                : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Lật 5 Flashcard (A1–C1)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'traps'}
            onClick={() => setActiveTab('traps')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'traps'
                ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950'
                : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Brain className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>3 câu Bẫy thực tế</span>
          </button>
        </div>
      </div>

      {/* Conversion Card when finished */}
      {showConversion ? (
        <div className="lc-surface-3 space-y-5 p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
          </div>

          <div className="mx-auto max-w-xl space-y-2">
            <h3 className="font-heading text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {activeTab === 'flashcards'
                ? `Bạn đã nắm chắc ${knownCardsCount}/${DEMO_FLASHCARDS.length} từ mẫu!`
                : `Bạn đã giải mã đúng ${correctTrapsCount}/${DEMO_TRAP_QUESTIONS.length} câu bẫy thực tế!`}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Tạo tài khoản miễn phí để lưu tiến độ học tập, tự động nhắc ôn
              đúng thời điểm vàng và mở trọn bộ hơn 40 phòng luyện tập từ A1 đến
              C2.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
              <span>Bắt đầu miễn phí</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>

            <button
              type="button"
              onClick={
                activeTab === 'flashcards'
                  ? handleResetFlashcards
                  : handleResetTraps
              }
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Thử lại bộ này</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  activeTab === 'flashcards' ? 'traps' : 'flashcards'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
            >
              <span>
                {activeTab === 'flashcards'
                  ? 'Thử tiếp 3 câu Bẫy thực tế'
                  : 'Thử tiếp 5 Flashcard A1–C1'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : activeTab === 'flashcards' ? (
        /* ── TAB 1: 5 SAMPLE FLASHCARDS (A1 -> C1) ── */
        <div className="grid items-stretch gap-4 lg:grid-cols-12">
          {/* Interactive Flip Card */}
          <div className="flex flex-col justify-between lg:col-span-8">
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  Thẻ {cardIndex + 1}/{DEMO_FLASHCARDS.length}
                </span>
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                  CEFR {currentCard.cefr}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {currentCard.pos}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {DEMO_FLASHCARDS.map((c, i) => {
                  const status = cardRatings[c.id];
                  return (
                    <span
                      key={c.id}
                      className={`h-2 rounded-full transition-all ${
                        i === cardIndex
                          ? 'w-5 bg-emerald-600 dark:bg-emerald-400'
                          : status === 'known'
                            ? 'w-2 bg-emerald-500/70'
                            : status === 'review'
                              ? 'w-2 bg-amber-400'
                              : 'w-2 bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              aria-label={
                isFlipped
                  ? 'Bấm để lật lại mặt trước từ vựng'
                  : 'Bấm để lật xem nghĩa tiếng Việt và ví dụ'
              }
              className="lc-surface-3 group relative flex min-h-[240px] cursor-pointer flex-col justify-between p-6 transition hover:border-emerald-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:border-emerald-400/45"
            >
              {!isFlipped ? (
                /* Front Face */
                <div className="flex flex-1 flex-col items-center justify-center space-y-3 py-4 text-center">
                  <p className="font-heading text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
                    {currentCard.word}
                  </p>
                  <p className="font-mono text-sm font-medium text-slate-500 dark:text-slate-400">
                    {currentCard.ipa}
                  </p>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(currentCard.word, `word-${currentCard.id}`);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                        speakingId === `word-${currentCard.id}`
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/40'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Nghe phát âm chuẩn</span>
                    </button>
                  )}
                </div>
              ) : (
                /* Back Face */
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-white/10">
                    <div>
                      <p className="font-heading text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                        {currentCard.meaningVi}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-200">
                          {currentCard.word}
                        </strong>{' '}
                        · <span className="font-mono">{currentCard.ipa}</span>
                      </p>
                    </div>

                    {speechSupported && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(
                            currentCard.exampleEn,
                            `ex-${currentCard.id}`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Nghe câu ví dụ</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-slate-900/70">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      &ldquo;{currentCard.exampleEn}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {currentCard.exampleVi}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      Ghi chú dùng từ:{' '}
                    </span>
                    {currentCard.usageNote}
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
                <span>
                  {isFlipped
                    ? 'Bấm lại vào thẻ để quay về mặt từ vựng'
                    : 'Chạm vào thẻ để lật xem nghĩa & câu ví dụ'}
                </span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  {isFlipped ? 'Mặt sau' : 'Lật thẻ →'}
                </span>
              </div>
            </div>

            {/* Quick rating buttons */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-1 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRateCard('review')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
                >
                  <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
                  <span>Cần ôn lại</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRateCard('known')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Đã biết từ này</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Quick Summary & Unlock Card */}
          <div className="lc-surface-3 flex flex-col justify-between p-5 lg:col-span-4">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Vì sao nhớ lâu gấp 3 lần?
              </p>
              <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={1.75}
                  />
                  <span>
                    Mỗi từ có đủ phiên âm IPA, giọng đọc chuẩn, câu ví dụ song
                    ngữ và mẹo tránh dùng nhầm.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={1.75}
                  />
                  <span>
                    Đánh giá <strong>Cần ôn / Đã biết</strong> tự động xếp lịch
                    nhắc ôn lại ngay trước lúc bạn sắp quên.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={1.75}
                  />
                  <span>
                    Kho từ phân cấp đầy đủ 114+ chủ đề từ A1 đến C2 hoàn toàn
                    miễn phí.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/10">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
              >
                <span>Mở khóa trọn bộ 3.400+ từ chuẩn</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* ── TAB 2: 3 REAL-WORLD ENGLISH TRAP QUESTIONS ── */
        <div className="lc-surface-3 space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Câu {trapIndex + 1}/{DEMO_TRAP_QUESTIONS.length}
              </span>
              <span className="rounded-full border border-violet-200/80 bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200">
                {currentTrap.tag}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {DEMO_TRAP_QUESTIONS.map((q, idx) => (
                <span
                  key={q.id}
                  className={`h-2 rounded-full transition-all ${
                    idx === trapIndex
                      ? 'w-5 bg-emerald-600 dark:bg-emerald-400'
                      : trapResults[q.id] === true
                        ? 'w-2 bg-emerald-500'
                        : trapResults[q.id] === false
                          ? 'w-2 bg-rose-400'
                          : 'w-2 bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {currentTrap.prompt}
            </p>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 px-4 py-3 font-mono text-sm font-semibold text-slate-900 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-100">
              {currentTrap.highlight}
            </div>
          </div>

          <div className="grid gap-2.5">
            {currentTrap.options.map((opt) => {
              const isSelected = selectedTrapOption === opt.id;
              const isCorrect = opt.id === currentTrap.correctId;
              const answered = selectedTrapOption !== null;

              let styleClass =
                'border-slate-200/90 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:border-emerald-400/40';
              if (answered && isCorrect) {
                styleClass =
                  'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100';
              } else if (answered && isSelected && !isCorrect) {
                styleClass =
                  'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-100';
              } else if (answered) {
                styleClass =
                  'border-slate-200/70 bg-slate-50/60 text-slate-500 opacity-75 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-400';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectTrapOption(opt.id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-xs font-semibold transition sm:text-sm ${styleClass}`}
                >
                  <span>{opt.label}</span>
                  {answered && isCorrect && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300"
                      strokeWidth={1.75}
                    />
                  )}
                  {answered && isSelected && !isCorrect && (
                    <XCircle
                      className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300"
                      strokeWidth={1.75}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedTrapOption !== null && (
            <div className="space-y-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/75 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <p className="text-xs font-extrabold text-emerald-900 sm:text-sm dark:text-emerald-200">
                {currentTrap.ahaTitle}
              </p>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {currentTrap.ahaExplanation}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextTrap}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <span>
                    {trapIndex + 1 < DEMO_TRAP_QUESTIONS.length
                      ? 'Câu tiếp theo'
                      : 'Xem kết quả'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkPlus,
  CheckCircle2,
  Languages,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  completeRoleplaySessionAction,
  saveRoleplayPhraseToFlashcardAction,
} from '@/presentation/actions/roleplay.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { useSpeechRecognition } from '@/presentation/hooks/useSpeechRecognition';
import { getMemeForQuizScore } from '@/shared/constants/english-memes';
import {
  NpcExpression,
  ROLEPLAY_SCENARIOS,
  ROLEPLAY_TONE_META,
  RoleplayChoice,
  RoleplayKeyPhrase,
  RoleplayScenario,
} from '@/shared/constants/roleplay-scenarios';

const ROLEPLAY_PROGRESS_KEY = 'linguacore_roleplay_best_scores_v1';

interface TurnHistoryItem {
  nodeId: string;
  npcLine: string;
  choice: RoleplayChoice;
}

const MOOD_LABEL_VI: Record<NpcExpression, { emoji: string; label: string }> = {
  impressed: { emoji: '🤩', label: 'Rất ấn tượng' },
  happy: { emoji: '😊', label: 'Hài lòng & vui vẻ' },
  neutral: { emoji: '🙂', label: 'Bình tĩnh' },
  surprised: { emoji: '😮', label: 'Hơi bất ngờ' },
  concerned: { emoji: '😟', label: 'Hơi căng thẳng / lo lắng' },
};

function computeTranscriptOverlap(spoken: string, target: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);
  const targetWords = clean(target);
  const spokenSet = new Set(clean(spoken));
  if (targetWords.length === 0) return 0;
  let hits = 0;
  for (let i = 0; i < targetWords.length; i += 1) {
    if (spokenSet.has(targetWords[i])) hits += 1;
  }
  return Math.round((hits / targetWords.length) * 100);
}

function loadBestScores(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ROLEPLAY_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveBestScore(scenarioId: string, score: number): Record<string, number> {
  const existing = loadBestScores();
  const next = {
    ...existing,
    [scenarioId]: Math.max(existing[scenarioId] ?? 0, score),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ROLEPLAY_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

function RoleplayCharacterAvatar({
  theme,
  mood,
  size = 'lg',
}: {
  theme: RoleplayScenario['characterTheme'];
  mood: NpcExpression;
  size?: 'sm' | 'lg';
}) {
  const dim = size === 'sm' ? 'h-14 w-14' : 'h-28 w-28 sm:h-32 sm:w-32';
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 shadow-sm dark:border-white/15 dark:from-slate-800/90 dark:via-slate-900/90 dark:to-indigo-950/70 ${dim}`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label={`Biểu cảm nhân vật ${mood}`}>
        {/* Subtle aura halo */}
        <circle cx="60" cy="54" r="44" fill={theme.accentColor} opacity="0.14" />

        {/* Shoulders / Outfit */}
        <path
          d="M18 120 C20 90 36 82 60 82 C84 82 100 90 102 120 Z"
          fill={theme.shirt}
        />

        {/* Outfit Accessories */}
        {theme.accessory === 'apron' && (
          <path d="M40 90 L80 90 L84 120 L36 120 Z" fill="#fef3c7" opacity="0.92" />
        )}
        {theme.accessory === 'tie' && (
          <polygon points="60,84 55,95 60,116 65,95" fill={theme.accentColor} />
        )}
        {theme.accessory === 'lanyard' && (
          <path d="M45 84 L60 104 L75 84" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
        )}
        {theme.accessory === 'blazer' && (
          <polygon points="48,82 60,104 72,82" fill="#f8fafc" opacity="0.9" />
        )}

        {/* Neck */}
        <rect x="52" y="72" width="16" height="14" rx="6" fill={theme.skin} />

        {/* Hair Back */}
        <circle cx="60" cy="46" r="29" fill={theme.hair} />

        {/* Face */}
        <ellipse cx="60" cy="53" r="24" rx="24" ry="25" fill={theme.skin} />

        {/* Hair Fringe */}
        <path
          d="M36 47 C38 25 82 25 84 47 C74 36 46 36 36 47 Z"
          fill={theme.hair}
        />

        {/* Headset if applicable */}
        {theme.accessory === 'headset' && (
          <g>
            <path
              d="M33 50 A27 27 0 0 1 87 50"
              fill="none"
              stroke="#334155"
              strokeWidth="4"
            />
            <rect x="29" y="45" width="7" height="14" rx="3" fill="#0f172a" />
            <rect x="84" y="45" width="7" height="14" rx="3" fill="#0f172a" />
          </g>
        )}

        {/* Eyebrows by mood */}
        {mood === 'concerned' ? (
          <g stroke={theme.hair} strokeWidth="2.4" strokeLinecap="round">
            <line x1="45" y1="45" x2="54" y2="42" />
            <line x1="75" y1="45" x2="66" y2="42" />
          </g>
        ) : mood === 'surprised' ? (
          <g stroke={theme.hair} strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M45 41 Q50 37 55 41" />
            <path d="M65 41 Q70 37 75 41" />
          </g>
        ) : (
          <g stroke={theme.hair} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M45 43 Q50 40 55 43" />
            <path d="M65 43 Q70 40 75 43" />
          </g>
        )}

        {/* Eyes */}
        {mood === 'impressed' ? (
          <>
            <path d="M45 53 Q50 47 55 53" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M65 53 Q70 47 75 53" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
            <text x="86" y="34" fontSize="14">✨</text>
          </>
        ) : (
          <>
            <circle cx="50" cy="52" r={mood === 'surprised' ? 4 : 3.2} fill="#0f172a" />
            <circle cx="70" cy="52" r={mood === 'surprised' ? 4 : 3.2} fill="#0f172a" />
            <circle cx="49" cy="51" r="1.1" fill="#ffffff" />
            <circle cx="69" cy="51" r="1.1" fill="#ffffff" />
          </>
        )}

        {/* Glasses if applicable */}
        {theme.accessory === 'glasses' && (
          <g stroke="#1e293b" strokeWidth="2" fill="rgba(255,255,255,0.2)">
            <rect x="42" y="46" width="15" height="11" rx="3" />
            <rect x="63" y="46" width="15" height="11" rx="3" />
            <line x1="57" y1="51" x2="63" y2="51" />
          </g>
        )}

        {/* Rosy cheeks for happy / impressed */}
        {(mood === 'happy' || mood === 'impressed') && (
          <>
            <ellipse cx="43" cy="60" rx="4.5" ry="2.4" fill="#fb7185" opacity="0.45" />
            <ellipse cx="77" cy="60" rx="4.5" ry="2.4" fill="#fb7185" opacity="0.45" />
          </>
        )}

        {/* Mouth by expression */}
        {mood === 'impressed' && (
          <path d="M50 64 Q60 74 70 64 Z" fill="#e11d48" />
        )}
        {mood === 'happy' && (
          <path d="M51 64 Q60 72 69 64" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        )}
        {mood === 'neutral' && (
          <line x1="53" y1="65" x2="67" y2="65" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {mood === 'surprised' && (
          <circle cx="60" cy="66" r="4.5" fill="#0f172a" />
        )}
        {mood === 'concerned' && (
          <path d="M52 68 Q60 62 68 68" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
}

export function RoleplayPlayer({ userDisplayName }: { userDisplayName: string }) {
  const [selectedScenario, setSelectedScenario] =
    useState<RoleplayScenario | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [currentMood, setCurrentMood] = useState<NpcExpression>('happy');
  const [pendingChoice, setPendingChoice] = useState<RoleplayChoice | null>(null);
  const [history, setHistory] = useState<TurnHistoryItem[]>([]);
  const [scorePoints, setScorePoints] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const [showViSubtitles, setShowViSubtitles] = useState(true);
  const [speakAloudMode, setSpeakAloudMode] = useState(false);
  const [speakingTargetChoice, setSpeakingTargetChoice] =
    useState<RoleplayChoice | null>(null);
  const [voiceMatchScore, setVoiceMatchScore] = useState<number | null>(null);

  const [bestScores, setBestScores] = useState<Record<string, number>>({});
  const [savedPhrases, setSavedPhrases] = useState<Record<string, string>>({});
  const [savingPhraseKey, setSavingPhraseKey] = useState<string | null>(null);
  const [sessionSyncedNotice, setSessionSyncedNotice] = useState<string | null>(
    null
  );

  const activeAccent = selectedScenario?.accent ?? 'en-US';
  const { speak, stop, isSupported: ttsSupported } = useSpeech({
    lang: activeAccent,
    rate: 0.94,
  });

  const handleVoiceFinal = useCallback(
    (transcript: string) => {
      if (!speakingTargetChoice) return;
      const pct = computeTranscriptOverlap(transcript, speakingTargetChoice.text);
      setVoiceMatchScore(pct);
    },
    [speakingTargetChoice]
  );

  const speechRec = useSpeechRecognition({
    lang: activeAccent,
    onFinalTranscript: handleVoiceFinal,
  });

  useEffect(() => {
    setBestScores(loadBestScores());
  }, []);

  useEffect(() => {
    return () => {
      stop();
      speechRec.stopListening();
    };
  }, [stop, speechRec.stopListening]);

  const currentNode = useMemo(() => {
    if (!selectedScenario || !currentNodeId) return null;
    return selectedScenario.nodes[currentNodeId] ?? null;
  }, [selectedScenario, currentNodeId]);

  const maxPossibleScore = (selectedScenario?.totalTurns ?? 4) * 25;
  const politenessPercent =
    history.length === 0 && !pendingChoice
      ? 100
      : Math.min(
          100,
          Math.round(
            (scorePoints /
              Math.max(1, (history.length + (pendingChoice ? 1 : 0)) * 25)) *
              100
          )
        );

  const finalScorePercent = Math.min(
    100,
    Math.round((scorePoints / Math.max(1, maxPossibleScore)) * 100)
  );

  const handleStartScenario = (scenario: RoleplayScenario) => {
    stop();
    speechRec.stopListening();
    speechRec.resetTranscript();

    const startNode = scenario.nodes[scenario.startNodeId];
    setSelectedScenario(scenario);
    setCurrentNodeId(scenario.startNodeId);
    setCurrentMood(startNode?.defaultMood ?? 'happy');
    setPendingChoice(null);
    setHistory([]);
    setScorePoints(0);
    setIsFinished(false);
    setSpeakingTargetChoice(null);
    setVoiceMatchScore(null);
    setSessionSyncedNotice(null);

    if (startNode && ttsSupported) {
      speak(startNode.npcLine, { lang: scenario.accent, rate: 0.94 });
    }
  };

  const commitChoice = useCallback(
    (choice: RoleplayChoice) => {
      if (!selectedScenario || !currentNode) return;
      speechRec.stopListening();
      setSpeakingTargetChoice(null);
      setVoiceMatchScore(null);
      setPendingChoice(choice);
      setCurrentMood(choice.npcMood);
      setScorePoints((prev) => prev + choice.scoreDelta);

      if (ttsSupported) {
        speak(choice.npcReaction, { lang: selectedScenario.accent, rate: 0.94 });
      }
    },
    [currentNode, selectedScenario, speak, speechRec, ttsSupported]
  );

  const handleClickChoice = (choice: RoleplayChoice) => {
    if (pendingChoice) return;
    if (speakAloudMode && speechRec.isSupported) {
      setSpeakingTargetChoice(choice);
      setVoiceMatchScore(null);
      speechRec.resetTranscript();
      return;
    }
    commitChoice(choice);
  };

  const handleAdvanceTurn = () => {
    if (!selectedScenario || !currentNode || !pendingChoice) return;

    const updatedHistory: TurnHistoryItem[] = [
      ...history,
      {
        nodeId: currentNode.id,
        npcLine: currentNode.npcLine,
        choice: pendingChoice,
      },
    ];
    setHistory(updatedHistory);

    const nextId = pendingChoice.nextNodeId;
    setPendingChoice(null);

    if (!nextId || !selectedScenario.nodes[nextId]) {
      setIsFinished(true);
      const pct = Math.min(
        100,
        Math.round((scorePoints / Math.max(1, maxPossibleScore)) * 100)
      );
      setBestScores(saveBestScore(selectedScenario.id, pct));

      void completeRoleplaySessionAction({
        scenarioId: selectedScenario.id,
        scorePercent: pct,
        turnsCount: updatedHistory.length,
      }).then((res) => {
        if (res.ok) {
          setSessionSyncedNotice(
            `Đã cộng phiên hội thoại vào nhật ký học hôm nay${
              res.currentStreak ? ` · Streak ${res.currentStreak} ngày` : ''
            }!`
          );
        }
      });
      return;
    }

    const nextNode = selectedScenario.nodes[nextId];
    setCurrentNodeId(nextId);
    setCurrentMood(nextNode.defaultMood);

    if (ttsSupported) {
      speak(nextNode.npcLine, { lang: selectedScenario.accent, rate: 0.94 });
    }
  };

  const handleSavePhrase = async (kp: RoleplayKeyPhrase, exampleSentence: string) => {
    setSavingPhraseKey(kp.phrase);
    const res = await saveRoleplayPhraseToFlashcardAction({
      phrase: kp.phrase,
      meaningVi: kp.meaningVi,
      ipa: kp.ipa,
      usageNote: kp.usageNote,
      exampleSentence,
    });
    setSavingPhraseKey(null);

    if (res.ok) {
      setSavedPhrases((prev) => ({
        ...prev,
        [kp.phrase]: res.alreadyExists
          ? 'Đã có sẵn trong Roleplay Phrases'
          : 'Đã lưu vào Roleplay Phrases ✓',
      }));
    } else {
      setSavedPhrases((prev) => ({
        ...prev,
        [kp.phrase]: res.error ?? 'Lỗi lưu thẻ',
      }));
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // VIEW 1: SCENARIO PICKER LOBBY
  // ───────────────────────────────────────────────────────────────────────────
  if (!selectedScenario) {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Roleplay Studio · 6 Kịch Bản Phân Nhánh Thực Chiến
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  🇬🇧 en-GB &amp; 🇺🇸 en-US · Visual Novel
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                Hội Thoại Phân Nhánh Thực Chiến cùng {userDisplayName}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                Chọn sắc thái câu trả lời (Thân mật / Lịch sự / Trang trọng), quan sát biểu cảm nhân vật thay đổi trực tiếp, nhận góp ý văn hóa bản xứ và lưu các mẫu câu đắt giá vào Flashcard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/ipa-lab"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200"
              >
                Phòng IPA 44 âm
              </Link>
              <Link
                href="/numbers-lab"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
              >
                Nghe Số &amp; Ngày tháng
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ROLEPLAY_SCENARIOS.map((sc) => {
            const best = bestScores[sc.id];
            return (
              <div
                key={sc.id}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <RoleplayCharacterAvatar
                      theme={sc.characterTheme}
                      mood="happy"
                      size="sm"
                    />
                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {sc.cefrBadge}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
                        {sc.accent === 'en-GB' ? '🇬🇧 Anh–Anh' : '🇺🇸 Anh–Mỹ'}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                    {sc.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {sc.subtitleVi}
                  </p>
                  <p className="mt-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    📍 {sc.locationLabel} · Nhân vật: {sc.npcName} ({sc.npcRoleVi})
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-white/10">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500 dark:text-slate-400">
                      {sc.totalTurns} lượt thoại phân nhánh
                    </span>
                    {typeof best === 'number' && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300">
                        <Award className="h-3.5 w-3.5" />
                        Kỷ lục: {best}%
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartScenario(sc)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-700 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700 active:translate-y-0.5"
                  >
                    Bắt đầu nhập vai
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // VIEW 2: SUMMARY SCREEN
  // ───────────────────────────────────────────────────────────────────────────
  if (isFinished) {
    const resultMeme = getMemeForQuizScore(finalScorePercent);
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                Hoàn thành hội thoại · {selectedScenario.title}
              </span>
              <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                Điểm Tự Nhiên &amp; Lịch Sự: {finalScorePercent}%
              </h1>
              {sessionSyncedNotice && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {sessionSyncedNotice}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleStartScenario(selectedScenario)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại kịch bản này
              </button>
              <button
                type="button"
                onClick={() => setSelectedScenario(null)}
                className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Chọn tình huống khác
              </button>
            </div>
          </div>

          <div className="mt-5">
            <MemeCard meme={resultMeme} heading="Phản ứng từ Mèo Giao Tiếp" compact />
          </div>
        </section>

        {/* Key Golden Phrases Takeaway + 1-click Save to Flashcard */}
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            💎 Các mẫu câu thực chiến đắt giá trong tình huống này
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Nghe lại chuẩn giọng {selectedScenario.accent} và lưu trực tiếp vào bộ thẻ cá nhân &ldquo;Roleplay Phrases&rdquo; để ôn theo SM-2.
          </p>

          <div className="mt-4 space-y-3">
            {history.map((turn, idx) => {
              const kp = turn.choice.keyPhrase;
              const statusText = savedPhrases[kp.phrase];
              const isSaving = savingPhraseKey === kp.phrase;

              return (
                <div
                  key={`${turn.nodeId}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-800/75"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                        Lượt {idx + 1}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {kp.phrase}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                      {kp.ipa}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      → {kp.meaningVi}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      💡 {kp.usageNote}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {ttsSupported && (
                      <button
                        type="button"
                        onClick={() =>
                          speak(kp.phrase, {
                            lang: selectedScenario.accent,
                            rate: 0.92,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSaving || Boolean(statusText?.includes('✓'))}
                      onClick={() => void handleSavePhrase(kp, turn.choice.text)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-70 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      {statusText ?? 'Lưu vào Flashcard'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // VIEW 3: VISUAL NOVEL INTERACTIVE STAGE
  // ───────────────────────────────────────────────────────────────────────────
  const moodMeta = MOOD_LABEL_VI[currentMood];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              stop();
              speechRec.stopListening();
              setSelectedScenario(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Danh sách
          </button>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
              {selectedScenario.title}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Lượt {currentNode?.stepNumber ?? 1}/{selectedScenario.totalTurns} ·{' '}
              {selectedScenario.accent === 'en-GB' ? '🇬🇧 en-GB' : '🇺🇸 en-US'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Naturalness & Politeness Meter */}
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 dark:border-emerald-400/30 dark:bg-emerald-500/15">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
              Độ tự nhiên &amp; Lịch sự:
            </span>
            <span className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-300">
              {politenessPercent}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowViSubtitles((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
              showViSubtitles
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-400'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            Dịch VI
          </button>

          <button
            type="button"
            onClick={() => {
              if (!speechRec.isSupported) return;
              setSpeakAloudMode((v) => !v);
              setSpeakingTargetChoice(null);
            }}
            disabled={speechRec.checkedSupport && !speechRec.isSupported}
            title={
              speechRec.isSupported
                ? 'Bật chế độ tự đọc to câu trả lời qua micro'
                : 'Trình duyệt không hỗ trợ SpeechRecognition — đang dùng chế độ bấm chọn + nghe mẫu'
            }
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-55 ${
              speakAloudMode && speechRec.isSupported
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
            }`}
          >
            {speakAloudMode && speechRec.isSupported ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )}
            Tự đọc to
          </button>
        </div>
      </div>

      {speechRec.checkedSupport && !speechRec.isSupported && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/85 px-4 py-2 text-xs text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
          Trình duyệt hiện tại không hỗ trợ nhận diện micro <code className="font-mono">SpeechRecognition</code> — bạn vẫn luyện mượt ở chế độ bấm chọn đáp án và nghe phát âm chuẩn {selectedScenario.accent}.
        </div>
      )}

      {/* Visual Novel Character & Dialogue Box */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex flex-row items-center gap-3 sm:flex-col">
            <RoleplayCharacterAvatar
              theme={selectedScenario.characterTheme}
              mood={currentMood}
            />
            <div className="sm:text-center">
              <p className="text-sm font-black text-slate-900 dark:text-white">
                {selectedScenario.npcName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedScenario.npcRoleVi}
              </p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200">
                {moodMeta.emoji} {moodMeta.label}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 dark:border-indigo-400/30 dark:bg-slate-800/80">
              <div className="flex items-start justify-between gap-3">
                <p className="text-base font-bold leading-relaxed text-slate-900 dark:text-white">
                  &ldquo;
                  {pendingChoice
                    ? pendingChoice.npcReaction
                    : currentNode?.npcLine}
                  &rdquo;
                </p>
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speak(
                        pendingChoice
                          ? pendingChoice.npcReaction
                          : currentNode?.npcLine ?? '',
                        { lang: selectedScenario.accent, rate: 0.94 }
                      )
                    }
                    aria-label="Nghe nhân vật nói lại"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-slate-900/80 dark:text-indigo-200"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {showViSubtitles && (
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {pendingChoice
                    ? pendingChoice.npcReactionVi
                    : currentNode?.npcLineVi}
                </p>
              )}
            </div>

            {!pendingChoice && currentNode && (
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                🎯 Gợi ý tình huống: {currentNode.contextHintVi}
              </p>
            )}
          </div>
        </div>

        {/* Either Feedback Card (after choice) OR Reply Choices */}
        {pendingChoice ? (
          <div className="mt-5 space-y-4 border-t border-slate-200/80 pt-5 dark:border-white/10">
            <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/75 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                  Bạn đã chọn ({ROLEPLAY_TONE_META[pendingChoice.tone].label}) · +
                  {pendingChoice.scoreDelta}/25 điểm tự nhiên
                </span>
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speak(pendingChoice.text, {
                        lang: selectedScenario.accent,
                        rate: 0.92,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-400/40 dark:bg-slate-900/80 dark:text-emerald-200"
                  >
                    <Volume2 className="h-3 w-3" />
                    Nghe lại câu bạn chọn
                  </button>
                )}
              </div>

              <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                &ldquo;{pendingChoice.text}&rdquo;
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                💡 <strong>Nhận xét ngữ cảnh:</strong> {pendingChoice.feedbackVi}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAdvanceTurn}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5"
              >
                {pendingChoice.nextNodeId ? 'Lượt thoại tiếp theo' : 'Xem bảng tổng kết'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3 border-t border-slate-200/80 pt-5 dark:border-white/10">
            {/* Optional Speak Aloud Practice Box */}
            {speakAloudMode && speakingTargetChoice && (
              <div className="rounded-2xl border border-rose-200/90 bg-rose-50/75 p-4 dark:border-rose-400/35 dark:bg-rose-500/15">
                <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                  🎙️ Hãy đọc to câu trả lời bạn vừa chọn:
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  &ldquo;{speakingTargetChoice.text}&rdquo;
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speechRec.isListening
                        ? speechRec.stopListening()
                        : speechRec.startListening()
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white transition ${
                      speechRec.isListening
                        ? 'bg-rose-600 animate-pulse'
                        : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {speechRec.isListening ? 'Đang nghe... (Bấm dừng)' : 'Bắt đầu nói'}
                  </button>

                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(speakingTargetChoice.text, {
                          lang: selectedScenario.accent,
                          rate: 0.9,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe mẫu
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => commitChoice(speakingTargetChoice)}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    Xác nhận gửi lời thoại →
                  </button>
                </div>

                {(speechRec.interimTranscript || speechRec.finalTranscript) && (
                  <p className="mt-2 text-xs text-slate-700 dark:text-slate-200">
                    Bạn vừa nói:{' '}
                    <span className="font-semibold">
                      &ldquo;{speechRec.finalTranscript || speechRec.interimTranscript}&rdquo;
                    </span>
                    {voiceMatchScore !== null && (
                      <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 font-extrabold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                        Khớp {voiceMatchScore}%
                      </span>
                    )}
                  </p>
                )}

                {speechRec.errorMessage && (
                  <p className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {speechRec.errorMessage}
                  </p>
                )}
              </div>
            )}

            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chọn cách phản hồi của bạn:
            </p>

            <div className="space-y-2.5">
              {(currentNode?.choices ?? []).map((choice) => {
                const toneMeta = ROLEPLAY_TONE_META[choice.tone];
                const isTargeted = speakingTargetChoice?.id === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleClickChoice(choice)}
                    className={`group flex w-full flex-col gap-1.5 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 ${
                      isTargeted
                        ? 'border-rose-400 bg-rose-50/70 dark:border-rose-400/50 dark:bg-rose-500/15'
                        : 'border-slate-200/90 bg-slate-50/75 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-500/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${toneMeta.badgeClass}`}
                      >
                        {toneMeta.label}
                      </span>
                      <span className="text-[11px] font-bold text-indigo-600 opacity-0 transition group-hover:opacity-100 dark:text-indigo-300">
                        {speakAloudMode && speechRec.isSupported
                          ? 'Chọn để đọc to →'
                          : 'Chọn câu này →'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {choice.text}
                    </p>
                    {showViSubtitles && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {choice.translationVi}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

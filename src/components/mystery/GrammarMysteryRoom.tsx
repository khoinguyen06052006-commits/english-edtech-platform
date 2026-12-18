'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  Gavel,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { enqueueOfflineStudyLog } from '@/lib/offline/offline-vault';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { MemeCard } from '@/presentation/components/features/memes/MemeCard';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { ENGLISH_MEMES } from '@/shared/constants/english-memes';
import {
  GRAMMAR_MYSTERY_CASES,
  MysterySuspect,
  SuspectPortraitStyle,
  TestimonyLine,
} from '@/shared/constants/mystery-cases';

const SOLVED_CASES_STORAGE_KEY = 'linguacore_mystery_solved_v1';

/**
 * Bespoke expressive SVG detective suspect portraits (zero external images).
 */
function SuspectPortraitSvg({
  style,
  accentColor,
}: {
  style: SuspectPortraitStyle;
  accentColor: string;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 bg-slate-950/90 shadow-md"
      aria-hidden="true"
    >
      {/* Background Noir Glow */}
      <circle cx="48" cy="44" r="34" fill={accentColor} fillOpacity="0.16" />
      {/* Shoulders / Coat */}
      <path
        d="M16 92 C18 70, 32 64, 48 64 C64 64, 78 70, 80 92 Z"
        fill="#1E293B"
        stroke={accentColor}
        strokeWidth="2"
      />
      {/* Collar / Tie / Accessory */}
      {(style === 'cfo' || style === 'paralegal' || style === 'security') && (
        <polygon points="48,66 43,86 48,92 53,86" fill={accentColor} />
      )}
      {style === 'guard' && (
        <rect x="34" y="20" width="28" height="8" rx="3" fill="#0EA5E9" />
      )}
      {/* Head */}
      <circle cx="48" cy="40" r="18" fill="#FDE68A" />
      {/* Hair silhouette */}
      <path
        d={
          style === 'curator' || style === 'cfo' || style === 'restorer'
            ? 'M29 40 C29 22, 67 22, 67 40 L69 52 L62 46 C62 32, 34 32, 34 46 L27 52 Z'
            : 'M30 36 C31 20, 65 20, 66 36 C60 28, 36 28, 30 36 Z'
        }
        fill="#0F172A"
      />
      {/* Eyes */}
      <circle cx="42" cy="41" r="2.2" fill="#0F172A" />
      <circle cx="54" cy="41" r="2.2" fill="#0F172A" />
      {/* Glasses for archivist / engineer / paralegal */}
      {(style === 'archivist' || style === 'engineer' || style === 'paralegal') && (
        <g stroke="#0F172A" strokeWidth="1.6" fill="none">
          <rect x="36.5" y="37" width="10" height="7" rx="2" />
          <rect x="49.5" y="37" width="10" height="7" rx="2" />
          <line x1="46.5" y1="40.5" x2="49.5" y2="40.5" />
        </g>
      )}
      {/* Camera strap badge for photographer */}
      {style === 'photographer' && (
        <rect
          x="38"
          y="72"
          width="20"
          height="13"
          rx="3"
          fill="#0F172A"
          stroke={accentColor}
          strokeWidth="1.5"
        />
      )}
      {/* Expression mouth */}
      <path
        d={
          style === 'security' || style === 'photographer'
            ? 'M43 50 Q48 47 53 50'
            : 'M43 49 Q48 53 53 49'
        }
        fill="none"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GrammarMysteryRoom() {
  const { accent, toggleAccent } = useAccentPreference();
  const { speak, isSupported: ttsSupported } = useSpeech({ rate: 0.94 });

  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [selectedSuspectId, setSelectedSuspectId] = useState<string>(
    GRAMMAR_MYSTERY_CASES[0]!.suspects[0]!.id
  );
  const [inspectedLineIds, setInspectedLineIds] = useState<Record<string, boolean>>({});
  const [discoveredClueIds, setDiscoveredClueIds] = useState<string[]>([]);
  const [lastInspectedLine, setLastInspectedLine] = useState<TestimonyLine | null>(
    null
  );
  const [accusedSuspectId, setAccusedSuspectId] = useState<string | null>(null);
  const [accusationResult, setAccusationResult] = useState<
    'idle' | 'solved' | 'wrong'
  >('idle');
  const [solvedCaseIds, setSolvedCaseIds] = useState<string[]>([]);
  const [streakNotice, setStreakNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SOLVED_CASES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSolvedCaseIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const currentCase = GRAMMAR_MYSTERY_CASES[activeCaseIdx]!;
  const currentSuspect: MysterySuspect =
    currentCase.suspects.find((s) => s.id === selectedSuspectId) ??
    currentCase.suspects[0]!;

  const totalContradictionsInCase = useMemo(
    () =>
      currentCase.suspects.reduce(
        (sum, s) =>
          sum + s.testimonies.filter((t) => t.isContradiction).length,
        0
      ),
    [currentCase]
  );

  const detectiveCatMeme = useMemo(() => {
    const found = ENGLISH_MEMES.find((m) => m.catArchetype === 'detective-cat');
    return found ?? ENGLISH_MEMES[0]!;
  }, []);

  const handleSelectCase = (idx: number) => {
    const next = GRAMMAR_MYSTERY_CASES[idx]!;
    setActiveCaseIdx(idx);
    setSelectedSuspectId(next.suspects[0]!.id);
    setInspectedLineIds({});
    setDiscoveredClueIds([]);
    setLastInspectedLine(null);
    setAccusedSuspectId(null);
    setAccusationResult('idle');
    setStreakNotice(null);
  };

  const handleInspectTestimony = (line: TestimonyLine) => {
    setInspectedLineIds((prev) => ({ ...prev, [line.id]: true }));
    setLastInspectedLine(line);
    if (line.isContradiction) {
      setDiscoveredClueIds((prev) =>
        prev.includes(line.id) ? prev : [...prev, line.id]
      );
    }
  };

  const handleAccuseSuspect = async (suspectId: string) => {
    setAccusedSuspectId(suspectId);
    if (suspectId !== currentCase.culpritId) {
      setAccusationResult('wrong');
      return;
    }

    setAccusationResult('solved');
    setSolvedCaseIds((prev) => {
      const next = prev.includes(currentCase.id) ? prev : [...prev, currentCase.id];
      try {
        window.localStorage.setItem(
          SOLVED_CASES_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
      return next;
    });

    // Credit daily_study_logs & Streak cleanly
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      await enqueueOfflineStudyLog(5);
      setStreakNotice(
        '✈️ Đang ngoại tuyến: đã lưu chiến tích phá án vào Két sắt đồng bộ Streak.'
      );
      return;
    }

    try {
      const res = await recordTargetRangeSessionAction({
        correctCount: Math.max(3, discoveredClueIds.length),
        totalCount: totalContradictionsInCase,
        accuracyPercent: 100,
        totalScore: 500,
      });
      if (res.ok) {
        setStreakNotice(
          `🔥 Phá án thành công! Đã ghi nhận vào nhật ký học tập hôm nay${
            res.streakStats?.currentStreak
              ? ` (Streak: ${res.streakStats.currentStreak} ngày)`
              : ''
          }.`
        );
      }
    } catch {
      await enqueueOfflineStudyLog(5);
    }
  };

  const discoveredClueDetails = useMemo(() => {
    const list: Array<{ suspectName: string; line: TestimonyLine }> = [];
    for (const s of currentCase.suspects) {
      for (const t of s.testimonies) {
        if (discoveredClueIds.includes(t.id)) {
          list.push({ suspectName: s.name, line: t });
        }
      }
    }
    return list;
  }, [currentCase.suspects, discoveredClueIds]);

  return (
    <div className="space-y-6">
      {/* Noir Detective Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-slate-950 via-indigo-950/90 to-slate-900 p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-200">
                <FileSearch className="h-3.5 w-3.5" />
                GRAMMAR DETECTIVE STUDIO · VISUAL NOVEL
              </span>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                Đã phá: {solvedCaseIds.length}/{GRAMMAR_MYSTERY_CASES.length} vụ án
              </span>
            </div>
            <h1 className="text-xl font-black tracking-tight sm:text-2xl">
              🕵️ Phòng Trinh Thám Ngữ Pháp
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Đọc hồ sơ hiện trường, thẩm vấn từng nghi phạm và bấm vào <strong>câu lời khai chứa mâu thuẫn ngữ pháp / lệch thì</strong> để thu thập manh mối trước khi chỉ mặt thủ phạm!
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAccent}
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-white/20"
          >
            Giọng thoại: {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
          </button>
        </div>

        {/* 3 Case Selector Cards */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {GRAMMAR_MYSTERY_CASES.map((c, idx) => {
            const active = idx === activeCaseIdx;
            const solved = solvedCaseIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCase(idx)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/20 shadow-md'
                    : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    Vụ án #{c.caseNumber} · {c.cefrLevel}
                  </span>
                  {solved && (
                    <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                      ✓ Đã phá
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-black text-white">{c.titleVi}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-300">
                  {c.grammarFocusVi}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Investigation Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT (4 cols): Case Dossier + Evidence Board + Accusation Box */}
        <div className="space-y-4 lg:col-span-4">
          {/* Case Timeline Log */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Nhật ký hiện trường
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-black text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                {currentCase.cefrLevel}
              </span>
            </div>
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Trọng tâm: {currentCase.grammarFocusVi}
            </p>
            <ul className="space-y-2">
              {currentCase.crimeSceneLogVi.map((log, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300"
                >
                  {log}
                </li>
              ))}
            </ul>
          </div>

          {/* Collected Clues Board */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                <Search className="h-4 w-4 text-emerald-500" />
                Bảng Manh Mối ({discoveredClueIds.length}/
                {totalContradictionsInCase})
              </h3>
            </div>

            {discoveredClueDetails.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                Chưa thu thập được manh mối nào. Hãy bấm vào các câu lời khai bên phải để soi mâu thuẫn ngữ pháp!
              </p>
            ) : (
              <div className="space-y-2">
                {discoveredClueDetails.map(({ suspectName, line }) => (
                  <div
                    key={line.id}
                    className="rounded-xl border border-amber-300/80 bg-amber-50/75 p-2.5 text-xs dark:border-amber-400/35 dark:bg-amber-500/15"
                  >
                    <p className="font-extrabold text-amber-900 dark:text-amber-200">
                      {line.clueTitleVi ?? 'Manh mối mâu thuẫn'} ({suspectName})
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-950/90 dark:text-amber-100/90">
                      {line.grammarPointVi}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Final Accusation Panel */}
          <div className="space-y-3 rounded-3xl border border-rose-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md dark:border-rose-400/30 dark:bg-slate-900/80">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
              <Gavel className="h-4 w-4 text-rose-500" />
              Kết luận thủ phạm
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {discoveredClueIds.length >= 2
                ? 'Bạn đã có đủ manh mối! Hãy chỉ mặt thủ phạm thực sự:'
                : 'Gợi ý: Tìm ít nhất 2 manh mối trước khi kết luận cho chắc chắn nhé.'}
            </p>

            <div className="grid gap-2">
              {currentCase.suspects.map((s) => (
                <button
                  key={`accuse-${s.id}`}
                  type="button"
                  onClick={() => void handleAccuseSuspect(s.id)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                    accusationResult === 'solved' && s.id === currentCase.culpritId
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : accusedSuspectId === s.id && accusationResult === 'wrong'
                        ? 'border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-400/60 dark:bg-rose-500/20 dark:text-rose-200'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-rose-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-100'
                  }`}
                >
                  <span>
                    👉 Buộc tội: {s.name} ({s.roleVi})
                  </span>
                  <Scale className="h-3.5 w-3.5 opacity-60" />
                </button>
              ))}
            </div>

            {accusationResult === 'wrong' && (
              <p className="flex items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                Chưa đúng rồi thám tử! Hãy đọc kỹ lại lời khai và tìm câu bị lệch thì / sai cấu trúc suy luận.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT (8 cols): Interrogation Room + Clickable Testimony Visual Novel */}
        <div className="space-y-5 lg:col-span-8">
          {/* Suspect Selector Tabs with Bespoke SVG Portraits */}
          <div className="grid gap-3 sm:grid-cols-3">
            {currentCase.suspects.map((s) => {
              const active = s.id === currentSuspect.id;
              const cluesFoundHere = s.testimonies.filter(
                (t) => t.isContradiction && discoveredClueIds.includes(t.id)
              ).length;

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSuspectId(s.id);
                    setLastInspectedLine(null);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    active
                      ? 'border-indigo-400 bg-indigo-50/90 shadow-sm dark:border-indigo-400/60 dark:bg-indigo-500/20'
                      : 'border-slate-200/80 bg-white/90 hover:border-slate-300 dark:border-white/10 dark:bg-slate-900/75 dark:hover:border-white/20'
                  }`}
                >
                  <SuspectPortraitSvg
                    style={s.portrait}
                    accentColor={s.accentColor}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                      {s.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {s.roleVi}
                    </p>
                    {cluesFoundHere > 0 && (
                      <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                        🔎 {cluesFoundHere} manh mối
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Visual Novel Interrogation Stage */}
          <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-md backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <SuspectPortraitSvg
                  style={currentSuspect.portrait}
                  accentColor={currentSuspect.accentColor}
                />
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    Thẩm vấn: {currentSuspect.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentSuspect.roleVi} — {currentSuspect.alibiSummaryVi}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Bấm từng câu thoại để soi lỗi!
              </span>
            </div>

            <div className="space-y-3">
              {currentSuspect.testimonies.map((line, i) => {
                const inspected = Boolean(inspectedLineIds[line.id]);
                const isClue = inspected && line.isContradiction;
                const isClean = inspected && !line.isContradiction;

                return (
                  <div
                    key={line.id}
                    onClick={() => handleInspectTestimony(line)}
                    className={`cursor-pointer rounded-2xl border-2 p-4 transition ${
                      isClue
                        ? 'border-amber-400 bg-amber-50/85 shadow-sm dark:border-amber-400/60 dark:bg-amber-500/15'
                        : isClean
                          ? 'border-emerald-300/80 bg-emerald-50/50 dark:border-emerald-400/35 dark:bg-emerald-500/10'
                          : 'border-slate-200/80 bg-slate-50/75 hover:border-indigo-300 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-indigo-400/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                            Lời khai #{i + 1}
                          </span>
                          {isClue && (
                            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                              🚨 PHÁT HIỆN MÂU THUẪN!
                            </span>
                          )}
                          {isClean && (
                            <span className="rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-black text-white">
                              ✓ Hợp lệ
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-extrabold leading-relaxed text-slate-900 dark:text-white">
                          “{line.textEn}”
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {line.translationVi}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!ttsSupported}
                        onClick={(e) => {
                          e.stopPropagation();
                          speak(line.textEn, { lang: accent });
                        }}
                        className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-40 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200"
                        title="Nghe lời khai"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Grammar Deduction Feedback Card */}
            {lastInspectedLine && (
              <div
                className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                  lastInspectedLine.isContradiction
                    ? 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-100'
                    : 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-100'
                }`}
              >
                <p className="flex items-center gap-1.5 font-extrabold">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  Phân tích ngữ pháp: {lastInspectedLine.grammarPointVi}
                </p>
                <p className="mt-1">{lastInspectedLine.explanationVi}</p>
              </div>
            )}
          </div>

          {/* Solved Case Celebration + Detective Cat Meme! */}
          {accusationResult === 'solved' && (
            <div className="space-y-4 rounded-3xl border border-emerald-300/80 bg-emerald-50/80 p-6 shadow-md backdrop-blur-md dark:border-emerald-400/45 dark:bg-slate-900/85">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-emerald-900 dark:text-emerald-200">
                    🎉 Phá án xuất sắc — Vụ án #{currentCase.caseNumber}:{' '}
                    {currentCase.titleVi}!
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {currentCase.solutionSummaryVi}
                  </p>
                  {streakNotice && (
                    <p className="pt-1 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                      {streakNotice}
                    </p>
                  )}
                </div>
              </div>

              <MemeCard
                meme={detectiveCatMeme}
                heading="Mèo Thám Tử khen ngợi suy luận ngữ pháp của bạn!"
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

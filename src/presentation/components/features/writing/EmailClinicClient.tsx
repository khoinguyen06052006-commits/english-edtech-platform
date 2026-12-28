'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  PenLine,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  classifyEmailToneZone,
  diagnoseBusinessEmail,
} from '@/domain/writing/email-clinic-analyzer';
import {
  applyAllVietlishFixes,
  applyVietlishFix,
} from '@/domain/writing/vietlish-rules';
import { triggerSkyPulse } from '@/lib/events/sky-pulse';
import { recordTargetRangeSessionAction } from '@/presentation/actions/game.actions';
import { PageHeader } from '@/presentation/components/shared/PageHeader';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  EMAIL_CLINIC_CASES,
  EmailBlockKey,
  EmailClinicCase,
} from '@/shared/constants/email-clinic-cases';

const BLOCK_LABELS: Array<{ key: EmailBlockKey; labelVi: string }> = [
  { key: 'subject', labelVi: '1. Tiêu đề (Subject)' },
  { key: 'opener', labelVi: '2. Mở đầu (Opener)' },
  { key: 'body', labelVi: '3. Nội dung chính (Body)' },
  { key: 'closer', labelVi: '4. Kết thư (Closer)' },
];

type ClinicTab = 'builder' | 'diagnose';

export function EmailClinicClient() {
  const { speak } = useSpeech();

  const [activeTab, setActiveTab] = useState<ClinicTab>('builder');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    EMAIL_CLINIC_CASES[0]!.id
  );
  // Selected option index (0..2) per block
  const [blockPicks, setBlockPicks] = useState<Record<EmailBlockKey, number>>({
    subject: 1,
    opener: 0,
    body: 0,
    closer: 0,
  });

  // Tab 2: Custom Email editor state
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const activeCase: EmailClinicCase = useMemo(
    () =>
      EMAIL_CLINIC_CASES.find((c) => c.id === selectedCaseId) ??
      EMAIL_CLINIC_CASES[0]!,
    [selectedCaseId]
  );

  const handleSelectCase = (item: EmailClinicCase) => {
    setSelectedCaseId(item.id);
    // Reset to mixed starting picks so learners actively tune tone into Golden Zone!
    setBlockPicks({ subject: 0, opener: 1, body: 2, closer: 1 });
    setSaveNotice(null);
  };

  const assembled = useMemo(() => {
    const subj = activeCase.blocks.subject[blockPicks.subject]!;
    const open = activeCase.blocks.opener[blockPicks.opener]!;
    const body = activeCase.blocks.body[blockPicks.body]!;
    const close = activeCase.blocks.closer[blockPicks.closer]!;

    const avgDirectness = Math.round(
      (subj.directness + open.directness + body.directness + close.directness) / 4
    );
    const avgDiplomacy = Math.round(
      (subj.diplomacy + open.diplomacy + body.diplomacy + close.diplomacy) / 4
    );
    const tone = classifyEmailToneZone(avgDirectness, avgDiplomacy);
    const fullBody = `${open.text}\n\n${body.text}\n\n${close.text}`;
    const fullEmailText = `Subject: ${subj.text}\n\n${fullBody}`;

    return {
      subj,
      open,
      body,
      close,
      avgDirectness,
      avgDiplomacy,
      tone,
      fullBody,
      fullEmailText,
    };
  }, [activeCase, blockPicks]);

  const diagnosis = useMemo(
    () => diagnoseBusinessEmail(customSubject, customBody),
    [customSubject, customBody]
  );

  const handleCopyAssembled = async () => {
    try {
      await navigator.clipboard.writeText(assembled.fullEmailText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleTransferToCustomTab = () => {
    setCustomSubject(assembled.subj.text);
    setCustomBody(assembled.fullBody);
    setActiveTab('diagnose');
  };

  const handleRecordClinicPractice = async (score: number) => {
    triggerSkyPulse('emerald');
    try {
      await recordTargetRangeSessionAction({
        correctCount: 5,
        totalCount: 5,
        accuracyPercent: Math.max(65, score),
        totalScore: score * 10,
      });
      setSaveNotice(
        `Đã lưu lượt thực hành Email công sở (${score}/100) vào nhật ký học tập hôm nay!`
      );
    } catch {
      setSaveNotice('Đã ghi nhận hoàn thành tình huống Email công sở.');
    }
  };

  // SVG 2-Axis Chart coordinates (X = Directness 0..100, Y = Diplomacy 100..0)
  const svgW = 320;
  const svgH = 220;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;
  const dotX = padL + (assembled.avgDirectness / 100) * innerW;
  const dotY = padT + ((100 - assembled.avgDiplomacy) / 100) * innerH;

  // Golden Zone rectangle: directness [58..88], diplomacy [66..100]
  const goldX = padL + (58 / 100) * innerW;
  const goldW = ((88 - 58) / 100) * innerW;
  const goldY = padT;
  const goldH = ((100 - 66) / 100) * innerH;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader
        badge="15 Tình Huống Công Sở Khó Xử · Biểu Đồ 2 Trục"
        badgeIcon={Mail}
        title="Phòng Khám Email Công Sở (Email Clinic)"
        description="Lắp ghép 4 khối Tiêu đề · Mở đầu · Nội dung · Kết thư để đưa sắc thái vào Vùng vàng công sở (Thẳng thắn ↔ Khéo léo), hoặc tự viết và chẩn đoán nhanh lỗi gắt/slang/Vietlish."
        breadcrumbs={[
          { label: 'Hôm nay', href: '/dashboard' },
          { label: 'Luyện', href: '/practice' },
          { label: 'Phòng Khám Email' },
        ]}
        actions={
          <div className="inline-flex rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === 'builder'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Lắp ghép &amp; Sắc thái</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!customSubject && !customBody) {
                  setCustomSubject(assembled.subj.text);
                  setCustomBody(assembled.fullBody);
                }
                setActiveTab('diagnose');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === 'diagnose'
                  ? 'bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Tự viết &amp; Chẩn đoán</span>
            </button>
          </div>
        }
      />

      {activeTab === 'builder' ? (
        <>
          {/* 15 Case Picker Strip */}
          <section className="lc-surface-2 space-y-2.5 p-4">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
              Chọn tình huống công sở ({EMAIL_CLINIC_CASES.length} ca thực tế):
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {EMAIL_CLINIC_CASES.map((item, idx) => {
                const active = item.id === activeCase.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCase(item)}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50/85 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-100'
                        : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                    }`}
                  >
                    <p className="font-mono text-[10px] font-bold opacity-75">
                      #{idx + 1} · {item.cefrLevel}
                    </p>
                    <p className="mt-0.5 max-w-[210px] truncate font-bold">
                      {item.titleVi}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2-Column Builder & Live 2-Axis Tone Chart */}
          <div className="grid items-start gap-5 lg:grid-cols-12">
            {/* LEFT (7 cols): Case Context + 4 Assembly Blocks */}
            <div className="space-y-4 lg:col-span-7">
              <article className="lc-surface-3 space-y-1.5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200">
                    Người nhận: {activeCase.recipientLabel}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    CEFR {activeCase.cefrLevel}
                  </span>
                </div>
                <h2 className="font-heading text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                  {activeCase.titleVi}
                </h2>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeCase.contextVi}
                </p>
              </article>

              {BLOCK_LABELS.map(({ key, labelVi }) => {
                const options = activeCase.blocks[key];
                const pickedIdx = blockPicks[key];
                const picked = options[pickedIdx]!;

                return (
                  <article key={key} className="lc-surface-3 space-y-2.5 p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                        {labelVi}
                      </h3>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        Thẳng thắn {picked.directness} · Khéo léo {picked.diplomacy}
                      </span>
                    </div>

                    <div className="grid gap-2">
                      {options.map((opt, idx) => {
                        const selected = pickedIdx === idx;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setBlockPicks((prev) => ({ ...prev, [key]: idx }))
                            }
                            className={`rounded-2xl border p-3 text-left transition ${
                              selected
                                ? 'border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/35 dark:border-emerald-400/65 dark:bg-emerald-500/15'
                                : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20'
                            }`}
                          >
                            <p className="whitespace-pre-line text-xs font-semibold leading-relaxed text-slate-900 sm:text-[13px] dark:text-slate-100">
                              {opt.text}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 px-3 py-2 text-[11px] leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-300">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        Phân tích sắc thái:{' '}
                      </span>
                      {picked.nuanceVi}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* RIGHT (5 cols): 2-Axis SVG Tone Chart + Live Assembled Email */}
            <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
              {/* 2-Axis SVG Tone Radar */}
              <article className="lc-surface-3 space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    Biểu đồ Sắc thái Email (2 trục)
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      assembled.tone.zone === 'golden'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : assembled.tone.zone === 'too-harsh'
                          ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                          : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200'
                    }`}
                  >
                    {assembled.tone.zone === 'golden'
                      ? 'Vùng vàng'
                      : assembled.tone.zone === 'too-harsh'
                        ? 'Hơi gay gắt'
                        : 'Cần chỉnh'}
                  </span>
                </div>

                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full rounded-2xl border border-slate-200/80 bg-slate-50/90 dark:border-white/10 dark:bg-slate-900/80"
                  role="img"
                  aria-label="Biểu đồ 2 trục Thẳng thắn và Khéo léo"
                >
                  {/* Golden Zone Box */}
                  <rect
                    x={goldX}
                    y={goldY}
                    width={goldW}
                    height={goldH}
                    rx="8"
                    className="fill-emerald-500/18 stroke-emerald-500/70"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={goldX + goldW / 2}
                    y={goldY + 14}
                    textAnchor="middle"
                    className="fill-emerald-700 text-[9px] font-extrabold dark:fill-emerald-300"
                  >
                    VÙNG VÀNG
                  </text>

                  {/* Center Quadrant Guides */}
                  <line
                    x1={padL + innerW / 2}
                    y1={padT}
                    x2={padL + innerW / 2}
                    y2={padT + innerH}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={padL}
                    y1={padT + innerH / 2}
                    x2={padL + innerW}
                    y2={padT + innerH / 2}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeDasharray="3 3"
                  />

                  {/* Axes */}
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={padT + innerH}
                    className="stroke-slate-400 dark:stroke-slate-600"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={padL}
                    y1={padT + innerH}
                    x2={padL + innerW}
                    y2={padT + innerH}
                    className="stroke-slate-400 dark:stroke-slate-600"
                    strokeWidth="1.5"
                  />

                  {/* Quadrant micro-labels */}
                  <text
                    x={padL + 8}
                    y={padT + 14}
                    className="fill-amber-700 text-[9px] font-semibold dark:fill-amber-300"
                  >
                    Quá vòng vo
                  </text>
                  <text
                    x={padL + innerW - 6}
                    y={padT + innerH - 8}
                    textAnchor="end"
                    className="fill-rose-700 text-[9px] font-semibold dark:fill-rose-300"
                  >
                    Quá gay gắt
                  </text>

                  {/* Axis Titles */}
                  <text
                    x={padL + innerW / 2}
                    y={svgH - 8}
                    textAnchor="middle"
                    className="fill-slate-600 text-[10px] font-bold dark:fill-slate-300"
                  >
                    Thẳng thắn (Directness: {assembled.avgDirectness}/100) →
                  </text>
                  <text
                    x={12}
                    y={padT + innerH / 2}
                    textAnchor="middle"
                    transform={`rotate(-90 12 ${padT + innerH / 2})`}
                    className="fill-slate-600 text-[10px] font-bold dark:fill-slate-300"
                  >
                    Khéo léo ({assembled.avgDiplomacy}) →
                  </text>

                  {/* Animated Target Dot */}
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r="11"
                    className={
                      assembled.tone.zone === 'golden'
                        ? 'fill-emerald-500/25'
                        : assembled.tone.zone === 'too-harsh'
                          ? 'fill-rose-500/25'
                          : 'fill-amber-500/25'
                    }
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r="6"
                    className={
                      assembled.tone.zone === 'golden'
                        ? 'fill-emerald-600 stroke-white dark:fill-emerald-400 dark:stroke-slate-900'
                        : assembled.tone.zone === 'too-harsh'
                          ? 'fill-rose-600 stroke-white dark:fill-rose-400 dark:stroke-slate-900'
                          : 'fill-amber-500 stroke-white dark:stroke-slate-900'
                    }
                    strokeWidth="2"
                  />
                </svg>

                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {assembled.tone.labelVi}
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {assembled.tone.descriptionVi}
                  </p>
                </div>
              </article>

              {/* Live Assembled Email Preview */}
              <article className="lc-surface-3 space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Bức email hoàn chỉnh của bạn
                  </h3>
                  <button
                    type="button"
                    onClick={() => speak(assembled.fullBody)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Nghe đọc</span>
                  </button>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/85 p-4 text-xs dark:border-white/10 dark:bg-slate-900/80">
                  <p className="border-b border-slate-200/80 pb-2 font-bold text-slate-900 dark:border-white/10 dark:text-slate-50">
                    <span className="text-slate-500 dark:text-slate-400">
                      Subject:{' '}
                    </span>
                    {assembled.subj.text}
                  </p>
                  <p className="whitespace-pre-line leading-relaxed text-slate-800 dark:text-slate-200">
                    {assembled.fullBody}
                  </p>
                </div>

                {saveNotice && (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{saveNotice}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyAssembled()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                  >
                    {copiedNotice ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>
                      {copiedNotice ? 'Đã sao chép!' : 'Sao chép làm mẫu thật'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTransferToCustomTab}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Tự sửa thêm</span>
                  </button>
                </div>

                {assembled.tone.zone === 'golden' && (
                  <button
                    type="button"
                    onClick={() => void handleRecordClinicPractice(92)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Chạm Vùng vàng! Lưu tiến độ ca này</span>
                  </button>
                )}
              </article>
            </div>
          </div>
        </>
      ) : (
        /* TAB 2: CUSTOM EMAIL COMPOSER + LIVE LOCAL DIAGNOSIS */
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <article className="lc-surface-3 space-y-4 p-5 lg:col-span-7">
            <div>
              <h2 className="font-heading text-base font-extrabold text-slate-900 dark:text-slate-50">
                Tự soạn / Chỉnh sửa Email của bạn
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Hệ thống tự động soi tiêu đề, lời chào/kết thư, slang chat, giọng
                quá gắt và lỗi dịch Vietlish theo thời gian thực.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email-clinic-subject"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Tiêu đề (Subject)
              </label>
              <input
                id="email-clinic-subject"
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                placeholder="Ví dụ: Quick Follow-up: Q3 Budget Review by Thursday 3 PM"
                className="h-11 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email-clinic-body"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Nội dung Email (Body)
              </label>
              <textarea
                id="email-clinic-body"
                rows={11}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                placeholder="Hi Alex,&#10;&#10;I hope your week is going well...&#10;&#10;Best regards,&#10;Minh"
                className="w-full resize-y rounded-2xl border border-slate-200/90 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => speak(customBody)}
                disabled={!customBody.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
              >
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Nghe đọc lại</span>
              </button>

              <button
                type="button"
                disabled={!customBody.trim()}
                onClick={() => void handleRecordClinicPractice(diagnosis.score)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50 [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Hoàn tất &amp; Lưu tiến độ</span>
              </button>
            </div>
          </article>

          {/* Diagnosis Report Panel */}
          <div className="space-y-4 lg:col-span-5">
            <article className="lc-surface-3 space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  Kết quả chẩn đoán Email
                </h3>
                <span className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-1 font-mono text-sm font-extrabold tabular-nums text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200">
                  {diagnosis.score}/100
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                <div
                  className={`rounded-xl border p-2 ${
                    diagnosis.subjectOk
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200'
                  }`}
                >
                  Tiêu đề: {diagnosis.subjectOk ? 'Rõ' : 'Cần sửa'}
                </div>
                <div
                  className={`rounded-xl border p-2 ${
                    diagnosis.hasGreeting
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200'
                  }`}
                >
                  Lời chào: {diagnosis.hasGreeting ? 'Có' : 'Thiếu'}
                </div>
                <div
                  className={`rounded-xl border p-2 ${
                    diagnosis.hasSignOff
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200'
                  }`}
                >
                  Kết thư: {diagnosis.hasSignOff ? 'Có' : 'Thiếu'}
                </div>
              </div>

              {diagnosis.issues.length === 0 &&
              diagnosis.vietlishReport.totalIssues === 0 &&
              customBody.trim().length > 0 ? (
                <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>
                    Email đạt chuẩn công sở chuyên nghiệp — không phát hiện slang,
                    giọng gay gắt hay lỗi Vietlish!
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  {diagnosis.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className="rounded-xl border border-amber-200/80 bg-amber-50/75 p-3 text-xs dark:border-amber-400/35 dark:bg-amber-500/15"
                    >
                      <p className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        {issue.messageVi}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
                        Gợi ý: {issue.suggestionVi}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* Reused Vietlish Linter for Custom Email */}
            {diagnosis.vietlishReport.totalIssues > 0 && (
              <article className="lc-surface-3 space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Kính lúp Vietlish ({diagnosis.vietlishReport.totalIssues} lỗi)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomBody(
                        applyAllVietlishFixes(
                          customBody,
                          diagnosis.vietlishReport.matches
                        )
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-emerald-500 dark:text-emerald-950"
                  >
                    <Wand2 className="h-3 w-3" strokeWidth={1.75} />
                    <span>Sửa tất cả</span>
                  </button>
                </div>

                {diagnosis.vietlishReport.matches.slice(0, 5).map((m) => (
                  <div
                    key={m.matchId}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-white/10 dark:bg-slate-800/75"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold">
                        <span className="text-rose-600 line-through dark:text-rose-300">
                          {m.matchedText}
                        </span>{' '}
                        →{' '}
                        <span className="text-emerald-700 dark:text-emerald-300">
                          {m.replacementText}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomBody(applyVietlishFix(customBody, m))
                        }
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        Sửa
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {m.messageVi}
                    </p>
                  </div>
                ))}
              </article>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

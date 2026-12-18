'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Image as ImageIcon, Sparkles } from 'lucide-react';
import { resolveCatEvolution } from '@/presentation/components/features/companion/StudyCatCompanion';
import { Modal } from '@/presentation/components/ui/modal';

export interface WeeklyWrappedInput {
  userName: string;
  currentStreak: number;
  longestStreak: number;
  weeklyCardsReviewed: number;
  weeklyQuizzesCompleted: number;
  totalLearnedWords: number;
  activeDaysThisWeek: number;
  bestDayLabel: string;
  bestDayCards: number;
  readingsCompleted?: number;
  grammarMastered?: number;
}

type CanvasAspect = 'story' | 'square';

interface LocalActivityBonus {
  focusMinutes: number;
  mockExamsCount: number;
  roleplaysCompleted: number;
  mistakesTracked: number;
}

function readLocalActivityBonuses(): LocalActivityBonus {
  if (typeof window === 'undefined') {
    return {
      focusMinutes: 0,
      mockExamsCount: 0,
      roleplaysCompleted: 0,
      mistakesTracked: 0,
    };
  }

  let focusMinutes = 0;
  let mockExamsCount = 0;
  let roleplaysCompleted = 0;
  let mistakesTracked = 0;

  try {
    const focusRaw = window.localStorage.getItem(
      'linguacore_study_room_focus_log_v1'
    );
    if (focusRaw) {
      const parsed = JSON.parse(focusRaw) as { totalFocusMinutes?: number };
      focusMinutes = Math.max(0, Number(parsed.totalFocusMinutes) || 0);
    }
  } catch {
    // ignore
  }

  try {
    const mockRaw = window.localStorage.getItem(
      'linguacore_mock_exam_history_v1'
    );
    if (mockRaw) {
      const parsed = JSON.parse(mockRaw);
      if (Array.isArray(parsed)) mockExamsCount = parsed.length;
    }
  } catch {
    // ignore
  }

  try {
    const rpRaw = window.localStorage.getItem(
      'linguacore_roleplay_best_scores_v1'
    );
    if (rpRaw) {
      const parsed = JSON.parse(rpRaw) as Record<string, number>;
      if (parsed && typeof parsed === 'object') {
        roleplaysCompleted = Object.keys(parsed).length;
      }
    }
  } catch {
    // ignore
  }

  try {
    const mRaw = window.localStorage.getItem('linguacore_saved_mistake_cards');
    if (mRaw) {
      const parsed = JSON.parse(mRaw);
      if (Array.isArray(parsed)) mistakesTracked = parsed.length;
    }
  } catch {
    // ignore
  }

  return {
    focusMinutes,
    mockExamsCount,
    roleplaysCompleted,
    mistakesTracked,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderWeeklyWrappedCanvas(
  data: WeeklyWrappedInput,
  localBonus: LocalActivityBonus,
  aspect: CanvasAspect
): string {
  const width = 1080;
  const height = aspect === 'story' ? 1350 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const fontFamily = 'system-ui, "Segoe UI", Roboto, sans-serif';
  const cat = resolveCatEvolution(data.totalLearnedWords).stage;

  // 1. Deep Dark Aurora Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#070D1D');
  bgGrad.addColorStop(0.45, '#0F172A');
  bgGrad.addColorStop(1, '#111834');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Aurora Radial Glows
  const glow1 = ctx.createRadialGradient(180, 180, 40, 180, 180, 520);
  glow1.addColorStop(0, 'rgba(16, 185, 129, 0.32)');
  glow1.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(width - 140, height * 0.38, 30, width - 140, height * 0.38, 520);
  glow2.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
  glow2.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  const glow3 = ctx.createRadialGradient(width * 0.45, height - 140, 30, width * 0.45, height - 140, 460);
  glow3.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
  glow3.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = glow3;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let i = 0; i < 42; i += 1) {
    const sx = ((i * 197 + 83) % (width - 80)) + 40;
    const sy = ((i * 271 + 47) % (height - 80)) + 40;
    const sr = i % 3 === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer Glass Frame
  const pad = 64;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 42);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  const innerX = pad + 48;
  const innerW = width - (pad + 48) * 2;
  let y = pad + 64;

  // Brand Pill
  drawRoundedRect(ctx, innerX, y, 360, 48, 24);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#6EE7B7';
  ctx.font = `700 22px ${fontFamily}`;
  ctx.fillText('✨ LINGUACORE · WEEKLY WRAPPED', innerX + 24, y + 32);

  // Date range label on right
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000);
  const dateTag = `${weekAgo.getDate()}/${weekAgo.getMonth() + 1} – ${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`;
  ctx.fillStyle = '#94A3B8';
  ctx.font = `600 22px ${fontFamily}`;
  ctx.textAlign = 'right';
  ctx.fillText(dateTag, innerX + innerW, y + 32);
  ctx.textAlign = 'left';

  y += aspect === 'story' ? 105 : 85;

  // Title Headline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${aspect === 'story' ? 54 : 46}px ${fontFamily}`;
  ctx.fillText(`Tuần bứt phá của`, innerX, y);
  y += aspect === 'story' ? 66 : 56;

  const nameGrad = ctx.createLinearGradient(innerX, y - 40, innerX + 520, y);
  nameGrad.addColorStop(0, '#34D399');
  nameGrad.addColorStop(0.55, '#38BDF8');
  nameGrad.addColorStop(1, '#C084FC');
  ctx.fillStyle = nameGrad;
  ctx.font = `900 ${aspect === 'story' ? 58 : 48}px ${fontFamily}`;
  ctx.fillText(data.userName.slice(0, 24), innerX, y);

  y += aspect === 'story' ? 54 : 42;

  // Companion Lv Badge
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 25px ${fontFamily}`;
  ctx.fillText(
    `🐱 Bạn đồng hành: Lv.${cat.level} · ${cat.title} (${data.totalLearnedWords.toLocaleString('vi-VN')} từ SM-2)`,
    innerX,
    y
  );

  y += aspect === 'story' ? 52 : 36;

  // 4 Primary Metric Cards (2x2 Grid)
  const cardGap = 24;
  const cardW = (innerW - cardGap) / 2;
  const cardH = aspect === 'story' ? 215 : 168;

  const activitiesTotal =
    data.weeklyQuizzesCompleted +
    (data.readingsCompleted ?? 0) +
    (data.grammarMastered ?? 0) +
    localBonus.mockExamsCount +
    localBonus.roleplaysCompleted;

  const metricCards = [
    {
      label: 'THẺ ÔN TRONG 7 NGÀY',
      value: `${data.weeklyCardsReviewed.toLocaleString('vi-VN')}`,
      sub: `${data.activeDaysThisWeek}/7 ngày học tích cực`,
      accent: '#34D399',
    },
    {
      label: 'CHUỖI STREAK HIỆN TẠI',
      value: `${data.currentStreak} ngày`,
      sub: `Kỷ lục dài nhất: ${data.longestStreak} ngày`,
      accent: '#FBBF24',
    },
    {
      label: 'BÀI TẬP & THỬ THÁCH',
      value: `${activitiesTotal} bài`,
      sub: `Quiz · Đọc · Ngữ pháp · Roleplay`,
      accent: '#38BDF8',
    },
    {
      label: 'NGÀY HỌC CHĂM NHẤT',
      value: data.bestDayCards > 0 ? data.bestDayLabel : 'Sẵn sàng!',
      sub:
        data.bestDayCards > 0
          ? `Đạt ${data.bestDayCards} thẻ trong ngày`
          : 'Bắt đầu học hôm nay để lập kỷ lục',
      accent: '#C084FC',
    },
  ];

  metricCards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = innerX + col * (cardW + cardGap);
    const cy = y + row * (cardH + cardGap);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 28);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 18px ${fontFamily}`;
    ctx.fillText(card.label, cx + 28, cy + 44);

    ctx.fillStyle = card.accent;
    ctx.font = `900 ${aspect === 'story' ? 54 : 44}px ${fontFamily}`;
    ctx.fillText(card.value, cx + 28, cy + (aspect === 'story' ? 122 : 102));

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 20px ${fontFamily}`;
    ctx.fillText(card.sub, cx + 28, cy + cardH - 32);
  });

  y += cardH * 2 + cardGap * 2 + (aspect === 'story' ? 20 : 8);

  // Bonus Highlights Banner
  const bonusH = aspect === 'story' ? 148 : 112;
  drawRoundedRect(ctx, innerX, y, innerW, bonusH, 28);
  const bannerGrad = ctx.createLinearGradient(innerX, y, innerX + innerW, y + bonusH);
  bannerGrad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  bannerGrad.addColorStop(1, 'rgba(99, 102, 241, 0.22)');
  ctx.fillStyle = bannerGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `700 24px ${fontFamily}`;
  ctx.fillText(
    '🌟 Điểm nhấn nỗ lực tuần này',
    innerX + 30,
    y + (aspect === 'story' ? 52 : 42)
  );

  ctx.fillStyle = '#A7F3D0';
  ctx.font = `600 22px ${fontFamily}`;
  const bonusSummary = [
    `⏱️ ${localBonus.focusMinutes}p tập trung`,
    `📝 ${localBonus.mistakesTracked} lỗi sai đã lưu chữa`,
    `🎭 ${localBonus.roleplaysCompleted} Roleplay`,
  ].join('   ·   ');
  ctx.fillText(bonusSummary, innerX + 30, y + (aspect === 'story' ? 104 : 82));

  // Footer
  const footerY = height - pad - 34;
  ctx.fillStyle = '#64748B';
  ctx.font = `600 20px ${fontFamily}`;
  ctx.fillText(
    'Học tiếng Anh thông minh chuẩn CEFR A1 → C2 · Không cần API Key',
    innerX,
    footerY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#34D399';
  ctx.font = `800 22px ${fontFamily}`;
  ctx.fillText('LinguaCore Studio', innerX + innerW, footerY);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export function WeeklyWrappedCard({
  data,
  variant = 'button',
}: {
  data: WeeklyWrappedInput;
  variant?: 'button' | 'banner';
}) {
  const [open, setOpen] = useState(false);
  const [aspect, setAspect] = useState<CanvasAspect>('story');
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const regenerate = useCallback(
    (nextAspect: CanvasAspect) => {
      const localBonus = readLocalActivityBonuses();
      const url = renderWeeklyWrappedCanvas(data, localBonus, nextAspect);
      setPreviewUrl(url);
    },
    [data]
  );

  useEffect(() => {
    if (!open) return;
    regenerate(aspect);
  }, [open, aspect, regenerate]);

  const handleDownloadPng = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    const dateSlug = new Date().toISOString().slice(0, 10);
    link.download = `linguacore-weekly-wrapped-${aspect}-${dateSlug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      {variant === 'banner' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-purple-200/80 bg-gradient-to-r from-indigo-50/85 via-white to-purple-50/85 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55 dark:from-slate-900/70 dark:via-slate-900/55 dark:to-purple-950/40">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-indigo-500 to-purple-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                ✨ Tổng Kết Tuần Học Tập (Weekly Wrapped)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                7 ngày qua: {data.weeklyCardsReviewed} thẻ · Streak {data.currentStreak} ngày · Xuất ảnh PNG 1080×1350 chuẩn Story/Zalo!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-purple-700 bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            ✨ Xem Tổng Kết Tuần (PNG)
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-purple-700 bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:translate-y-0.5"
        >
          <Sparkles className="h-3.5 w-3.5" />
          ✨ Xem Tổng Kết Tuần (PNG)
        </button>
      )}

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="✨ Tổng Kết Tuần Học Tập (Weekly Wrapped)"
        description="Ảnh Dark Aurora chất lượng cao vẽ bằng HTML5 Canvas hỗ trợ đầy đủ tiếng Việt — sẵn sàng tải về làm kỷ niệm hoặc chia sẻ Story/Zalo."
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAspect('story')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  aspect === 'story'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                📱 1080 × 1350 (Story / Zalo)
              </button>
              <button
                type="button"
                onClick={() => setAspect('square')}
                className={`rounded-xl px-3.5 py-1.5 transition ${
                  aspect === 'square'
                    ? 'bg-white text-indigo-700 shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                🖼️ 1080 × 1080 (Vuông)
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!previewUrl}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Tải ảnh PNG
            </button>
          </div>

          {previewUrl && (
            <div className="flex justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-950 p-3 dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Xem trước ảnh Tổng kết tuần LinguaCore"
                className="max-h-[60vh] w-auto rounded-2xl shadow-2xl"
              />
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

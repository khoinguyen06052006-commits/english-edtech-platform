'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Gamepad2,
  GitBranch,
  GraduationCap,
  Headphones,
  Layers,
  LogIn,
  Sparkles,
  Target,
  UserPlus,
} from 'lucide-react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { SeasonalBannerArt } from '@/presentation/components/features/dashboard/SeasonalBannerArt';
import { GuestInteractivePreview } from '@/presentation/components/landing/GuestInteractivePreview';
import { HomeAmbientMusicBar } from '@/presentation/components/shared/HomeAmbientMusicBar';

const CORE_PILLARS = [
  {
    id: 'vocab',
    title: 'Từ vựng & Cây Mindmap',
    subtitle: '114 chủ đề thực tế từ A1 đến C2',
    description:
      'Ghi nhớ tự nhiên qua thẻ lật 3D, nghe chép chính tả và lịch ôn lặp lại thông minh giúp nhớ sâu lâu quên.',
    badge: 'Flashcards & Mindmap',
    icon: GitBranch,
    pillClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30',
  },
  {
    id: 'reading',
    title: 'Bài đọc phân cấp A1–C2',
    subtitle: 'Chạm tra nghĩa từng từ ngay trong văn bản',
    description:
      'Đọc hiểu song ngữ, soi cấu trúc ngữ pháp nổi bật, nghe đọc chuẩn bản xứ và lưu từ mới vào sổ ôn chỉ với 1 chạm.',
    badge: 'Reading Studio',
    icon: BookOpen,
    pillClass:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
  },
  {
    id: 'grammar',
    title: 'Ngữ pháp thực chiến',
    subtitle: '116+ chủ điểm & bài học nhanh 60 giây',
    description:
      'Công thức trực quan, phân tích lỗi người Việt hay mắc kèm bài tập vận dụng có giải thích chi tiết bằng tiếng Việt.',
    badge: 'Grammar Mastery',
    icon: GraduationCap,
    pillClass:
      'bg-violet-50 text-violet-800 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30',
  },
];

const ECOSYSTEM_MODES = [
  {
    title: 'Lộ trình 4 kỹ năng',
    desc: 'Phát âm 44 âm IPA, nhại giọng Shadowing, hội thoại phân nhánh và nhật ký viết.',
    icon: Target,
  },
  {
    title: 'Mini-Game phản xạ',
    desc: 'Bắn mục tiêu từ vựng, đấu giá ngữ pháp, ô chữ tự động và đối kháng 1v1 thời gian thực.',
    icon: Gamepad2,
  },
  {
    title: 'Phòng tự học đa âm thanh',
    desc: 'Trộn tiếng mưa, lửa trại, quán cà phê cùng đồng hồ Pomodoro chạy mượt xuyên trang.',
    icon: Headphones,
  },
  {
    title: 'Vũ trụ & Lâu đài trí nhớ',
    desc: 'Khám phá bản đồ sao từ vựng, không gian 3D ghi nhớ theo địa điểm và gốc từ Latin/Hy Lạp.',
    icon: Compass,
  },
];

export function GuestLanding() {
  const { activeTheme } = useExperiencePreferences();

  return (
    <div className="space-y-8 pb-20 sm:pb-16">
      {/* Hero Section */}
      <section className="lc-surface-1 relative overflow-hidden p-6 sm:p-10">
        {activeTheme.motif !== 'minimal' && (
          <div className="pointer-events-none absolute right-6 top-6 z-0 opacity-85">
            <SeasonalBannerArt motif={activeTheme.motif} />
          </div>
        )}

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              40+ công cụ học tiếng Anh miễn phí · Chuẩn CEFR A1 → C2
            </span>
          </div>

          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
            Học tiếng Anh bài bản, hứng thú và bền bỉ mỗi ngày cùng LinguaCore
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            Kết hợp độ gọn gàng của không gian ghi chú hiện đại với nhịp luyện tập
            đầy cảm hứng: học từ vựng theo Cây Mindmap, đọc hiểu tương tác A1–C2,
            làm chủ 116+ chủ điểm ngữ pháp và rèn phản xạ qua các phòng thực hành thực chiến.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
              <span>Bắt đầu miễn phí</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.75} />
              <span>Đăng nhập</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 30-Second Interactive Guest Preview (Zero Supabase queries) */}
      <GuestInteractivePreview />

      {/* 3 Core Pillars Preview (Zero 0/X numbers for guests) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Lộ trình cốt lõi
            </p>
            <h2 className="mt-0.5 font-heading text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
              3 Trụ cột xây dựng nền tảng tiếng Anh vững chắc
            </h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CORE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.id}
                className="lc-surface-3 flex flex-col justify-between p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}
                    >
                      {pillar.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-base font-bold text-slate-900 dark:text-slate-50">
                      {pillar.title}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {pillar.subtitle}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5 dark:border-white/10">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                  >
                    <span>Tạo tài khoản để mở lộ trình</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4 Interactive Studio Highlights */}
      <section className="lc-surface-2 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-slate-900 dark:text-slate-50">
              Hệ sinh thái thực hành sống động
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Học tập trung trong 5, 12 hoặc 25 phút mỗi ngày — tự động lưu tiến độ và duy trì chuỗi Streak.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200">
            <Layers className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.75} />
            Hoạt động mượt trên Web &amp; Di động
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ECOSYSTEM_MODES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="lc-surface-3 p-4">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-3 font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Default Homepage Ambient Music Pill (Shared single YouTube IFrame) */}
      <HomeAmbientMusicBar variant="floating" />
    </div>
  );
}

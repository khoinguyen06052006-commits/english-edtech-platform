import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import Link from 'next/link';
import {
  BookOpen,
  CheckSquare,
  Flame,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  RotateCcw,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { MonthlyThemeSelector } from '@/presentation/components/layout/MonthlyThemeSelector';
import { SnowfallToggle } from '@/presentation/components/layout/SnowfallToggle';
import { ExperiencePreferencesProvider } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { SnowfallEffect } from '@/presentation/components/shared/SnowfallEffect';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'LinguaCore — Nền Tảng Học Tiếng Anh Thông Minh',
  description:
    'Học từ vựng, ngữ pháp và luyện thi IELTS/TOEIC với Flashcard SRS 3D, Bài Test AI và Hồ sơ phân tích tiến độ.',
};

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/mindmap', label: 'Cây Từ Vựng', icon: GitBranch },
  { href: '/reading', label: 'Bài Đọc', icon: BookOpen },
  { href: '/grammar', label: 'Ngữ Pháp', icon: GraduationCap },
  { href: '/flashcards', label: 'Flashcards', icon: BookOpen },
  { href: '/quizzes', label: 'Bài Test', icon: CheckSquare },
  { href: '/review-mistakes', label: 'Ôn lỗi sai', icon: RotateCcw },
  { href: '/profile', label: 'Hồ sơ', icon: UserIcon },
];

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let isAuthenticated = false;
  let currentStreak = 0;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        isAuthenticated = true;
        const { data: profile } = await supabase
          .from('profiles')
          .select('current_streak')
          .eq('id', user.id)
          .maybeSingle();

        if (profile) {
          currentStreak = profile.current_streak;
        }
      }
    } catch {
      // Safe fallback when cookies/Supabase are unavailable
    }
  }

  return (
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <ExperiencePreferencesProvider>
        <SnowfallEffect />
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <span className="block text-base font-bold tracking-tight text-slate-900">
                  LinguaCore
                </span>
                <span className="block text-[11px] font-medium text-slate-500">
                  English SRS &amp; Exam Studio
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5">
              <SnowfallToggle />
              <MonthlyThemeSelector />

              <Link
                href="/profile"
                title="Chuỗi ngày học liên tiếp"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100"
              >
                <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
                <span>{currentStreak} ngày</span>
              </Link>

              {isAuthenticated ? (
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-600 active:translate-y-px"
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  Hồ sơ
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 active:translate-y-px"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>

          {/* Mobile compact nav */}
          <nav className="flex items-center justify-around border-t border-slate-100 px-2 py-1.5 md:hidden">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">{children}</main>
        </ExperiencePreferencesProvider>
      </body>
    </html>
  );
}

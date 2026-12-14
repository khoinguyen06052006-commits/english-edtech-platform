'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CheckSquare,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogIn,
  Menu,
  RotateCcw,
  Sparkles,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { MonthlyThemeSelector } from '@/presentation/components/layout/MonthlyThemeSelector';
import { SnowfallToggle } from '@/presentation/components/layout/SnowfallToggle';
import { SurfaceModeToggle } from '@/presentation/components/layout/SurfaceModeToggle';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { buildAuthHref } from '@/shared/utils/auth-redirect';

const PRIMARY_NAV_ITEMS = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/mindmap', label: 'Cây Từ Vựng', icon: GitBranch },
  { href: '/reading', label: 'Bài Đọc', icon: BookOpen },
  { href: '/grammar', label: 'Ngữ Pháp', icon: GraduationCap },
  { href: '/flashcards', label: 'Flashcards', icon: Layers },
  { href: '/quizzes', label: 'Bài Test', icon: CheckSquare },
  { href: '/review-mistakes', label: 'Ôn lỗi sai', icon: RotateCcw },
];

interface SiteHeaderProps {
  isAuthenticated: boolean;
  currentStreak: number;
}

export function SiteHeader({
  isAuthenticated,
  currentStreak,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { activeTheme } = useExperiencePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close mobile drawer on route transitions
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const isNavItemActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/' || pathname?.startsWith('/dashboard');
    }
    return pathname?.startsWith(href);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b bg-white/80 backdrop-blur-xl transition-colors duration-500 dark:border-white/10 dark:bg-slate-950/75 ${activeTheme.meshPalette.headerBorderClass}`}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Left: Mobile Drawer Trigger + Brand */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-700 transition hover:bg-slate-100 xl:hidden dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm sm:h-9 sm:w-9">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-slate-50">
                  LinguaCore
                </span>
                <span className="hidden text-[10px] font-medium text-slate-500 2xl:block dark:text-slate-400">
                  English SRS &amp; Studio
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Single-Row Desktop Navigation (7 links, compact spacing so Hồ sơ never clips) */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-0.5 xl:flex 2xl:gap-1"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.href);
              const navHref = isAuthenticated
                ? item.href
                : buildAuthHref('/login', item.href);
              return (
                <Link
                  key={item.href}
                  href={navHref}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2 py-1.5 text-[13px] font-medium transition 2xl:px-3 2xl:py-2 2xl:text-sm ${
                    active
                      ? 'border-emerald-200/80 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Controls + Authenticated Streak/Profile OR Guest Login/Register */}
          <div className="flex shrink-0 items-center gap-1.5">
            <SnowfallToggle />
            <SurfaceModeToggle />
            <MonthlyThemeSelector />

            {isAuthenticated ? (
              <>
                <Link
                  href="/profile"
                  title="Chuỗi ngày học liên tiếp"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30"
                >
                  <Flame className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400" />
                  <span>{currentStreak} ngày</span>
                </Link>

                <Link
                  href="/profile"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600 active:translate-y-px"
                >
                  <UserIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Hồ sơ</span>
                </Link>
              </>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href="/login"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/90 dark:text-slate-100"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" />
                  <span>Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600 active:translate-y-px"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  <span>Đăng ký</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Tablet / Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between border-r border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-slate-900">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/10">
                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white">
                    LinguaCore
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Đóng menu"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.href);
                  const navHref = isAuthenticated
                    ? item.href
                    : buildAuthHref('/login', item.href);
                  return (
                    <Link
                      key={item.href}
                      href={navHref}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-white/10">
              {isAuthenticated ? (
                <Link
                  href="/profile"
                  onClick={() => setDrawerOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600"
                >
                  <UserIcon className="h-4 w-4" />
                  Trang Hồ sơ ({currentStreak} ngày)
                </Link>
              ) : (
                <div className="space-y-2">
                  <Link
                    href="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600"
                  >
                    <LogIn className="h-4 w-4" />
                    Đăng nhập để bắt đầu học
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <UserPlus className="h-4 w-4" />
                    Tạo tài khoản miễn phí
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

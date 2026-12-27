'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Compass,
  Flame,
  Gamepad2,
  Home,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Target,
  Timer,
  UserPlus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { openCommandPalette } from '@/components/navigation/CommandPalette';
import { BackgroundStudioPopover } from '@/presentation/components/layout/BackgroundStudioPopover';
import { SurfaceModeToggle } from '@/presentation/components/layout/SurfaceModeToggle';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { useFocusMode } from '@/presentation/components/providers/FocusModeProvider';
import {
  NAV_ROUTE_MAP,
  PrimaryNavId,
  resolveActiveNavId,
} from '@/shared/constants/navigation-map';

const SIDEBAR_STORAGE_KEY = 'linguacore_sidebar_collapsed_v1';

const NAV_ICONS: Record<PrimaryNavId, LucideIcon> = {
  today: Home,
  learn: BookOpen,
  practice: Target,
  games: Gamepad2,
  explore: Compass,
};

function getInitials(displayName: string | null | undefined): string {
  const clean = (displayName ?? '').trim();
  if (!clean) return 'LC';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export interface AppShellProps {
  isAuthenticated: boolean;
  currentStreak: number;
  userDisplayName?: string | null;
  children: ReactNode;
}

export function AppShell({
  isAuthenticated,
  currentStreak,
  userDisplayName = null,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { activeTheme } = useExperiencePreferences();
  const { isFocusActive } = useFocusMode();

  // Default: expanded (228px) on >= 1280px, collapsed (72px) on 1024px–1279px
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') {
        setSidebarCollapsed(true);
        return;
      }
      if (saved === 'false') {
        setSidebarCollapsed(false);
        return;
      }
    } catch {
      // Ignore storage read error
    }
    // Auto-collapse on lg (1024–1279px) when no manual preference is saved
    if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
      setSidebarCollapsed(true);
    }
  }, []);

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const isAuthPage =
    Boolean(pathname?.startsWith('/login')) ||
    Boolean(pathname?.startsWith('/register')) ||
    Boolean(pathname?.startsWith('/forgot-password')) ||
    Boolean(pathname?.startsWith('/reset-password'));

  // Mode 1: Guest or Auth Pages (/login, /register, or unauthenticated visitor on /)
  const isMemberShell = isAuthenticated && !isAuthPage;
  const activeNavId = resolveActiveNavId(pathname);
  const isProfileActive = Boolean(pathname?.startsWith('/profile'));
  const initials = getInitials(userDisplayName);

  if (!isMemberShell) {
    return (
      <>
        <header
          data-no-print="true"
          className={`lc-topbar sticky top-0 z-40 h-14 border-b bg-white/85 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-slate-950/80 ${activeTheme.meshPalette.headerBorderClass}`}
        >
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="font-heading text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                LinguaCore
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              <SurfaceModeToggle iconOnly />
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/85 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Đăng ký</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="lc-main-shell relative z-10 mx-auto max-w-6xl px-4 py-6 pb-16 sm:px-6">
          {children}
        </main>
      </>
    );
  }

  // Mode 2: Authenticated Member Shell (TopBar 56px + Collapsible Sidebar + Mobile 5-Tab Bottom Bar)
  const showSidebar = !isFocusActive;
  const showMobileBottomNav = !isFocusActive;

  return (
    <>
      {/* ── TopBar (56px = h-14, z-40, single row, SINGLE Logo on left) ── */}
      <header
        data-no-print="true"
        className={`lc-topbar sticky top-0 z-40 h-14 border-b bg-white/85 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-slate-950/80 ${activeTheme.meshPalette.headerBorderClass}`}
      >
        <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-4">
          {/* Left: Sidebar Toggle (Desktop >= 1024px) + Single Logo */}
          <div className="flex shrink-0 items-center gap-2">
            {showSidebar && (
              <button
                type="button"
                onClick={handleToggleSidebar}
                title={
                  sidebarCollapsed
                    ? 'Mở rộng thanh điều hướng'
                    : 'Thu gọn thanh điều hướng'
                }
                aria-label={
                  sidebarCollapsed
                    ? 'Mở rộng thanh điều hướng'
                    : 'Thu gọn thanh điều hướng'
                }
                className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] lg:inline-flex dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            )}

            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="font-heading text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-slate-50">
                LinguaCore
              </span>
            </Link>
          </div>

          {/* Center: CommandPalette Search Trigger (xl: wide pill, < xl: clean icon button) */}
          <div className="flex flex-1 items-center justify-end xl:justify-center">
            <button
              type="button"
              onClick={openCommandPalette}
              title="Tìm nhanh bài học, từ vựng, phòng Lab (Ctrl+K)"
              aria-label="Mở tìm kiếm nhanh (Ctrl+K)"
              className="hidden h-9 w-72 items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 text-xs font-medium text-slate-500 transition hover:border-emerald-400/70 hover:bg-white hover:text-slate-800 active:scale-[0.99] xl:inline-flex dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:border-emerald-400/50 dark:hover:text-slate-100"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">Tìm bài học, từ vựng, phòng Lab...</span>
              </span>
              <kbd className="shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-300">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={openCommandPalette}
              title="Tìm kiếm siêu tốc (Ctrl+K)"
              aria-label="Tìm kiếm siêu tốc (Ctrl+K)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/90 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98] xl:hidden dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-200"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Right: Exactly 5 compact clusters (Streak · Timebox · Background Studio · Theme · Profile Avatar) */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* 1. Streak Pill */}
            <Link
              href="/profile"
              title="Chuỗi ngày học liên tiếp"
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-200/90 bg-amber-50 px-2 text-xs font-bold tabular-nums text-amber-800 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
            >
              <Flame
                className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                strokeWidth={1.75}
              />
              <span>{currentStreak}</span>
            </Link>

            {/* 2. Timebox Quick Trigger */}
            <Link
              href="/timebox"
              title="Học theo quỹ thời gian 5 / 12 / 25 phút"
              aria-label="Học theo quỹ thời gian"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition active:scale-[0.98] ${
                pathname?.startsWith('/timebox')
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-200/90 bg-white/90 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-200'
              }`}
            >
              <Timer className="h-4 w-4" strokeWidth={1.75} />
            </Link>

            {/* 3. Background Studio Popover */}
            <BackgroundStudioPopover />

            {/* 4. Light / Dark Mode Toggle */}
            <SurfaceModeToggle iconOnly />

            {/* 5. Profile Avatar Link (never clipped) */}
            <Link
              href="/profile"
              title={
                userDisplayName
                  ? `Hồ sơ của ${userDisplayName}`
                  : 'Hồ sơ & Cài đặt'
              }
              aria-label="Mở trang Hồ sơ"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[10px] font-extrabold leading-none dark:bg-emerald-950/20">
                {initials}
              </span>
              <span className="hidden sm:inline">Hồ sơ</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Left Collapsible Sidebar (Desktop >= 1024px, sits below TopBar, NO duplicate Logo) ── */}
      {showSidebar && (
        <aside
          aria-label="Điều hướng chính"
          data-no-print="true"
          className={`lc-sidebar fixed bottom-0 left-0 top-14 z-30 hidden flex-col justify-between border-r border-slate-200/80 bg-white/85 px-2.5 py-3 backdrop-blur-xl transition-[width] duration-200 lg:flex dark:border-white/10 dark:bg-slate-950/80 ${
            sidebarCollapsed ? 'w-[72px]' : 'w-[228px]'
          }`}
        >
          <nav className="space-y-1">
            {NAV_ROUTE_MAP.map((item) => {
              const Icon = NAV_ICONS[item.id];
              const active = activeNavId === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  title={sidebarCollapsed ? item.label : item.description}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex items-center rounded-xl transition active:scale-[0.98] ${
                    sidebarCollapsed
                      ? 'h-10 justify-center px-0'
                      : 'h-10 gap-3 px-3'
                  } ${
                    active
                      ? 'bg-emerald-700 font-semibold text-white shadow-sm [&_svg]:text-white dark:bg-emerald-500 dark:text-emerald-950 [&_svg]:dark:text-emerald-950'
                      : 'font-medium text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                  {!sidebarCollapsed && (
                    <span className="truncate text-sm">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Bottom Sidebar Footer: Profile & Settings */}
          <div className="border-t border-slate-200/80 pt-3 dark:border-white/10">
            <Link
              href="/profile"
              title="Hồ sơ & Cài đặt"
              aria-current={isProfileActive ? 'page' : undefined}
              className={`flex items-center rounded-xl transition active:scale-[0.98] ${
                sidebarCollapsed
                  ? 'h-10 justify-center px-0'
                  : 'h-10 gap-3 px-3'
              } ${
                isProfileActive
                  ? 'border border-emerald-300 bg-emerald-50 font-semibold text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'font-medium text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              {!sidebarCollapsed && (
                <span className="truncate text-sm">Hồ sơ &amp; Cài đặt</span>
              )}
            </Link>
          </div>
        </aside>
      )}

      {/* ── Main Content Area (shifts smoothly alongside Desktop Sidebar) ── */}
      <div
        className={`relative z-10 transition-[padding-left] duration-200 ${
          showSidebar
            ? sidebarCollapsed
              ? 'lg:pl-[72px]'
              : 'lg:pl-[228px]'
            : 'lg:pl-0'
        }`}
      >
        <main
          className={`lc-main-shell mx-auto max-w-7xl px-4 py-6 sm:px-6 ${
            showMobileBottomNav ? 'pb-24 lg:pb-10' : 'pb-14 lg:pb-10'
          }`}
        >
          {children}
        </main>
      </div>

      {/* ── Mobile 5-Tab Bottom Navigation (< 1024px, h-16 + safe-area-inset-bottom, z-30) ── */}
      {showMobileBottomNav && (
        <nav
          aria-label="Điều hướng di động"
          data-no-print="true"
          className="lc-mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/85 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-slate-950/90"
        >
          <div className="grid h-16 grid-cols-5 items-center px-1">
            {NAV_ROUTE_MAP.map((item) => {
              const Icon = NAV_ICONS[item.id];
              const active = activeNavId === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl px-1 transition active:scale-[0.96] ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                      active
                        ? 'bg-emerald-100/90 dark:bg-emerald-500/20'
                        : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold leading-none">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}

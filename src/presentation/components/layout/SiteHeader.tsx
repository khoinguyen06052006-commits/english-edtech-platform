'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Atom,
  Blocks,
  BookOpen,
  CheckSquare,
  ChevronDown,
  Compass,
  Disc3,
  Ear,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Film,
  Flame,
  Gamepad2,
  Gavel,
  GitBranch,
  GraduationCap,
  Grid3X3,
  Hash,
  Headphones,
  Layers,
  Landmark,
  LayoutDashboard,
  Lightbulb,
  LogIn,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Quote,
  Radio,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Swords,
  Telescope,
  Timer,
  User as UserIcon,
  UserPlus,
  Waves,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { openCommandPalette } from '@/components/navigation/CommandPalette';
import { BackgroundStudioPopover } from '@/presentation/components/layout/BackgroundStudioPopover';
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
];

const PRACTICE_DROPDOWN_ITEMS = [
  {
    href: '/games/grammar-auction',
    label: 'Sàn Đấu Giá Ngữ Pháp ($10K)',
    desc: '58 câu Hàng Thật/Giả · 2 NPC & Đập búa gỗ',
    icon: Gavel,
  },
  {
    href: '/quest-story',
    label: 'Phiêu Lưu Text-RPG (6 Ending)',
    desc: 'London & Manhattan · HUD HP/Tự tin & Túi đồ SVG',
    icon: Compass,
  },
  {
    href: '/noun-lab',
    label: 'Máy Bung Cụm Danh Từ & Trật Tự',
    desc: 'OSASCOMP · Bẫy trạng từ · Nén ⇄ Bung Head Noun',
    icon: Layers,
  },
  {
    href: '/pa-simulator',
    label: 'Loa Sân Bay & Nhà Ga (PA)',
    desc: '22 bản tin UK/US · Bảng LED · Chuông & Tiếng ồn',
    icon: Radio,
  },
  {
    href: '/realia-lab',
    label: 'Phòng Giải Mã "Đồ Thật" (Realia)',
    desc: 'Menu · Nhãn thuốc & Giặt · Biển báo · PCM/OTE',
    icon: FileSearch,
  },
  {
    href: '/tense-map',
    label: 'Kính Viễn Vọng Dòng Thời Gian',
    desc: '19 trục SVG · So sánh đôi · Cỗ Máy Thời Gian',
    icon: Telescope,
  },
  {
    href: '/phrasal-reactor',
    label: 'Lò Phản Ứng Phrasal Verbs',
    desc: '12 gốc × 10 hạt · Nam châm đại từ & Sprint',
    icon: Atom,
  },
  {
    href: '/modifier-oops',
    label: 'Xưởng "Hiểu Nhầm Tai Hại"',
    desc: '18 lỗi Modifier SVG · Đèn sân khấu only',
    icon: Wrench,
  },
  {
    href: '/preposition-compass',
    label: 'La Bàn Giới Từ & Nhiệt Kế',
    desc: '21 không gian SVG · Thời gian & very/absolutely',
    icon: Compass,
  },
  {
    href: '/headlines',
    label: 'Giải Mã Tiêu Đề Báo (Headlinese)',
    desc: '28 tiêu đề nén báo chí · Đoán nghĩa & Biên tập viên',
    icon: Newspaper,
  },
  {
    href: '/games/trivia',
    label: 'Đố Vui "Hôm Nay Mới Biết" (40)',
    desc: '40 sự thật kỳ quặc tiếng Anh · Nhịp nhanh 15s',
    icon: Lightbulb,
  },
  {
    href: '/journal?tab=time-capsule',
    label: 'Thư Gửi Tương Lai (Time Capsule)',
    desc: 'Niêm phong dấu sáp SVG · So sánh tiến độ sau 1–12 tháng',
    icon: Mail,
  },
  {
    href: '/chat-stories',
    label: 'Truyện Tin Nhắn (Chat Stories)',
    desc: '8 truyện 2 phút · Chạm lật chuẩn mực & lưu thẻ',
    icon: MessageCircle,
  },
  {
    href: '/games/idiom-puns',
    label: 'Đuổi Hình Thành Ngữ (35)',
    desc: 'Tranh SVG nghĩa đen hài hước · Sổ Sticker',
    icon: Palette,
  },
  {
    href: '/roots',
    label: 'Gốc Từ Etymology LEGO',
    desc: '38 mảnh ghép · 46 từ thật · 12 lịch sử từ',
    icon: Blocks,
  },
  {
    href: '/subtext-lab',
    label: 'Máy Đọc Vị Mỉa Mai',
    desc: '26 tình huống UK/US · Lật mặt nạ & Quiz 10 câu',
    icon: Eye,
  },
  {
    href: '/punctuation-lab',
    label: 'Dấu Câu Đổi Mạng (SVG)',
    desc: '22 bẫy Scare Quotes, Vocative, Oxford & ;',
    icon: Quote,
  },
  {
    href: '/register-dj',
    label: 'Bàn Trộn Văn Phong DJ',
    desc: '22 bộ 3 nấc Casual ⇄ Pro ⇄ Formal C2',
    icon: Disc3,
  },
  {
    href: '/duel',
    label: 'Đối Kháng 1v1 (WebRTC)',
    desc: 'Mã phòng 4 ký tự P2P · Word Bomb & 10-Câu · Bot',
    icon: Swords,
  },
  {
    href: '/timebox',
    label: 'Học Theo Quỹ 5 / 12 / 25p',
    desc: 'Playlist cá nhân hóa · Session Rail giữ Streak',
    icon: Timer,
  },
  {
    href: '/palace',
    label: 'Lâu Đài Trí Nhớ 3D',
    desc: '8 căn phòng Three.js · Method of Loci · FSRS',
    icon: Landmark,
  },
  {
    href: '/connected-speech',
    label: 'Biến Hình Nối Âm (Morph)',
    desc: '33 câu US/UK · Trượt 0→100% nối & nuốt âm',
    icon: Waves,
  },
  {
    href: '/ipa-lab?tab=radar',
    label: 'Radar Bật Âm Cuối FFT',
    desc: 'Phổ tần 0–10 kHz dò âm xì /s,ʃ/ & âm bật /t,k,p/',
    icon: Radio,
  },
  {
    href: '/syntax-lab',
    label: 'Máy X-Quang Câu',
    desc: '24 biến đổi FLIP · Bị động · Chẻ · Đảo ngữ',
    icon: ScanLine,
  },
  {
    href: '/linter',
    label: 'Kính Lúp Lỗi Vietlish',
    desc: '130 quy tắc · Gạch chân & sửa 1 chạm',
    icon: Search,
  },
  {
    href: '/mystery',
    label: 'Trinh Thám Ngữ Pháp',
    desc: '3 vụ án Visual Novel · Soi mâu thuẫn thì',
    icon: FileSearch,
  },
  {
    href: '/games/word-rain',
    label: 'Mưa Từ Vũ Trụ',
    desc: 'Bắn laser gõ nhanh · Wave · Ôn từ trượt',
    icon: Zap,
  },
  {
    href: '/games/crossword',
    label: 'Ô Chữ Tự Động (A4)',
    desc: 'Tự xếp ô chữ từ bộ thẻ · In phiếu A4',
    icon: Grid3X3,
  },
  {
    href: '/shadow-cinema',
    label: 'Rạp Phim Shadowing',
    desc: 'Video/Audio cục bộ · SRT/VTT · Lặp A–B',
    icon: Film,
  },
  {
    href: '/beat-lab',
    label: 'Phòng Rap Từ Vựng',
    desc: 'Boom-Bap / Lo-Fi · V1-V2-V3 · Phrasal Verbs',
    icon: Music,
  },
  {
    href: '/galaxy',
    label: 'Vũ Trụ Từ Vựng (Galaxy)',
    desc: '8 chòm sao 3.404+ từ · Ôn FSRS trên Canvas',
    icon: Sparkles,
  },
  {
    href: '/drills',
    label: 'Sân Tập Phản Xạ',
    desc: 'V1-V2-V3 60s · Email · Họ từ · UK/US',
    icon: Zap,
  },
  {
    href: '/mock-exams',
    label: 'Phòng Thi Thử Chia Đôi',
    desc: '15p KET/PET/FCE/IELTS/TOEIC/VSTEP',
    icon: FileCheck2,
  },
  {
    href: '/roleplay',
    label: 'Hội Thoại Phân Nhánh',
    desc: '6 kịch bản thực chiến · UK/US',
    icon: MessageSquare,
  },
  {
    href: '/ipa-lab',
    label: 'Phòng IPA 44 Âm',
    desc: 'Minimal Pairs · Chữ câm · a/an',
    icon: Ear,
  },
  {
    href: '/numbers-lab',
    label: 'Nghe Số & Ngày Tháng',
    desc: '-teen/-ty · Tiền tệ · UK/US',
    icon: Hash,
  },
  {
    href: '/my-reader',
    label: 'Đọc Văn Bản Tự Nhập',
    desc: 'Dán bài báo, .txt / .srt · Quét CEFR',
    icon: FileText,
  },
  {
    href: '/study-room',
    label: 'Phòng Tự Học Đa Âm Thanh',
    desc: 'Mixer 6 kênh mưa/lửa/Lo-Fi · Pomodoro',
    icon: Headphones,
  },
  {
    href: '/placement-test',
    label: 'Đánh giá trình độ CEFR',
    desc: '18 câu thích ứng · Đo vốn từ',
    icon: Compass,
  },
  {
    href: '/speaking',
    label: 'Luyện Phát Âm & Nói',
    desc: 'Nhại giọng · Tongue Twisters',
    icon: Mic,
  },
  {
    href: '/journal',
    label: 'Nhật Ký Viết Ngắn',
    desc: 'Viết 3–5 câu · Dò 3 từ SM-2',
    icon: PenLine,
  },
  {
    href: '/games',
    label: 'Trung tâm Mini-Game',
    desc: 'Bắn mục tiêu · Ghép câu · Từ dễ nhầm',
    icon: Gamepad2,
  },
  {
    href: '/quizzes',
    label: 'Bài Test Từ Vựng',
    desc: 'Kiểm tra & giải thích chi tiết',
    icon: CheckSquare,
  },
  {
    href: '/review-mistakes',
    label: 'Ôn lỗi sai',
    desc: 'Chữa các từ & câu vừa sai',
    icon: RotateCcw,
  },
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
  const [practiceMenuOpen, setPracticeMenuOpen] = useState(false);
  const practiceMenuRef = useRef<HTMLDivElement | null>(null);

  // Close drawers & dropdown on route transitions
  useEffect(() => {
    setDrawerOpen(false);
    setPracticeMenuOpen(false);
  }, [pathname]);

  // Close practice dropdown on outside click or Escape
  useEffect(() => {
    if (!practiceMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        practiceMenuRef.current &&
        !practiceMenuRef.current.contains(event.target as Node)
      ) {
        setPracticeMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPracticeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [practiceMenuOpen]);

  const isNavItemActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/' || pathname?.startsWith('/dashboard');
    }
    return pathname?.startsWith(href);
  };

  const isPracticeActive = PRACTICE_DROPDOWN_ITEMS.some((item) =>
    pathname?.startsWith(item.href)
  ) || Boolean(pathname?.startsWith('/quiz')) || Boolean(pathname?.startsWith('/mistakes'));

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

          {/* Center: Single-Row Desktop Navigation (5 links + compact Luyện tập dropdown so Hồ sơ never clips) */}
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
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[13px] font-medium transition 2xl:px-3 2xl:py-2 2xl:text-sm ${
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

            {/* Compact Practice & 4-Skills Dropdown */}
            <div ref={practiceMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={practiceMenuOpen}
                aria-haspopup="menu"
                onClick={() => setPracticeMenuOpen((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[13px] font-medium transition 2xl:px-3 2xl:py-2 2xl:text-sm ${
                  isPracticeActive || practiceMenuOpen
                    ? 'border-emerald-200/80 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                <Gamepad2 className="h-4 w-4 shrink-0" />
                <span>Luyện tập</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    practiceMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {practiceMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 max-h-[76vh] w-72 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95"
                >
                  <p className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    4 Kỹ năng, Mini-Games &amp; Kiểm tra
                  </p>
                  <div className="mt-1 space-y-0.5">
                    {PRACTICE_DROPDOWN_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = pathname?.startsWith(item.href);
                      const navHref = isAuthenticated
                        ? item.href
                        : buildAuthHref('/login', item.href);
                      return (
                        <Link
                          key={item.href}
                          href={navHref}
                          role="menuitem"
                          onClick={() => setPracticeMenuOpen(false)}
                          className={`flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition ${
                            active
                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'text-slate-700 hover:bg-slate-100/90 dark:text-slate-200 dark:hover:bg-white/10'
                          }`}
                        >
                          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-300" />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold leading-snug">
                              {item.label}
                            </span>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              {item.desc}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Compact Search Trigger + Controls + Streak/Profile OR Guest Login/Register */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={openCommandPalette}
              title="Tìm kiếm siêu tốc (Ctrl+K / ⌘K)"
              aria-label="Tìm kiếm siêu tốc (Ctrl+K)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white/85 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-200"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <SnowfallToggle />
            <SurfaceModeToggle />
            <BackgroundStudioPopover />

            {isAuthenticated ? (
              <>
                <Link
                  href="/profile"
                  title="Chuỗi ngày học liên tiếp"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30"
                >
                  <Flame className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400" />
                  <span className="tabular-nums">{currentStreak} ngày</span>
                </Link>

                <Link
                  href="/profile"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-b-2 border-emerald-900 bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <UserIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Hồ sơ</span>
                </Link>
              </>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href="/login"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-slate-800/90 dark:text-slate-100"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-b-2 border-emerald-900 bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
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

              <nav className="space-y-1 overflow-y-auto">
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

                <div className="mt-3 border-t border-slate-100 pt-3 dark:border-white/10">
                  <p className="mb-1.5 px-3.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Luyện tập &amp; 4 Kỹ năng
                  </p>
                  {PRACTICE_DROPDOWN_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = pathname?.startsWith(item.href);
                    const navHref = isAuthenticated
                      ? item.href
                      : buildAuthHref('/login', item.href);
                    return (
                      <Link
                        key={item.href}
                        href={navHref}
                        onClick={() => setDrawerOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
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
                </div>
              </nav>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-white/10">
              {isAuthenticated ? (
                  <Link
                    href="/profile"
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                  >
                    <UserIcon className="h-4 w-4" strokeWidth={1.75} />
                    Trang Hồ sơ ({currentStreak} ngày)
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <Link
                      href="/login"
                      onClick={() => setDrawerOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 active:scale-[0.98] dark:border-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
                    >
                      <LogIn className="h-4 w-4" strokeWidth={1.75} />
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

'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Atom,
  Blocks,
  BookOpen,
  Brain,
  CheckSquare,
  Clock,
  Compass,
  Crosshair,
  Disc3,
  Ear,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  Film,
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
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Mic,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Puzzle,
  Quote,
  Radio,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Swords,
  Telescope,
  Timer,
  Trash2,
  User as UserIcon,
  Waves,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type {
  CommandSearchIndexResponse,
  SearchCardIndexItem,
} from '@/app/api/search/index/route';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';
import { LOCAL_AI_MINILM_MODEL_ID } from '@/lib/local-ai/local-ai-client';
import {
  getAllCachedCardVectors,
  HydratedCardVector,
} from '@/lib/local-ai/vector-cache';
import { rankByCosineSimilarity } from '@/lib/local-ai/vector-math';
import { OfflineVaultStatusPill } from '@/presentation/components/features/offline/OfflineVaultPanel';
import { HUB_ICON_MAP } from '@/presentation/components/hub/HubToolCard';
import { useHubPreferences } from '@/presentation/hooks/useHubPreferences';
import {
  HUB_CATALOG,
  getHubToolByHref,
  getHubToolById,
} from '@/shared/constants/hub-catalog';
import { buildAuthHref } from '@/shared/utils/auth-redirect';

export const COMMAND_PALETTE_OPEN_EVENT = 'linguacore:open-command-palette';
const RECENT_STORAGE_KEY = 'linguacore_command_palette_recent_v1';
const MAX_RECENT_ITEMS = 5;
const CACHE_TTL_MS = 5 * 60 * 1000;

export type PaletteItemKind =
  | 'nav'
  | 'deck'
  | 'grammar'
  | 'reading'
  | 'card';

interface PaletteItem {
  id: string;
  kind: PaletteItemKind;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  searchHaystack: string;
}

interface StoredRecentItem {
  id: string;
  kind: PaletteItemKind;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}

interface QuickNavConfig {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge: string;
  keywords: string;
  icon: typeof LayoutDashboard;
}

const QUICK_NAV_ITEMS: QuickNavConfig[] = [
  {
    id: 'nav-dashboard',
    title: 'Trang Tổng quan',
    subtitle: 'Dashboard, chuỗi Streak, Mèo đồng hành & Nhiệm vụ ngày',
    href: '/dashboard',
    badge: 'Trang chính',
    keywords: 'home dashboard tong quan trang chu streak quest fortune cookie tarot',
    icon: LayoutDashboard,
  },
  {
    id: 'nav-grammar-auction',
    title: 'Sàn Đấu Giá Ngữ Pháp ($10,000 Grammar Auction)',
    subtitle: '58 câu Hàng Thật C1/C2 & Bẫy Giả · 2 NPC Mr. Skeptic & Lady Bold · Tiếng búa gỗ',
    href: '/games/grammar-auction',
    badge: 'Mới · Đấu Giá',
    keywords: 'grammar auction san dau gia ngu phap hang that hang gia all in 10000 subjunctive inversion',
    icon: Gavel,
  },
  {
    id: 'nav-quest-story',
    title: 'Phiêu Lưu Sống Còn Text-RPG (London & Manhattan)',
    subtitle: '2 chiến dịch 10 phân cảnh · 6 Ending · HUD HP/Tự tin & Túi đồ SVG mở khóa nhánh ẩn',
    href: '/quest-story',
    badge: 'Mới · Text-RPG',
    keywords: 'quest story phieu luu song con text rpg london fog manhattan interview ending hp inventory',
    icon: Compass,
  },
  {
    id: 'nav-noun-lab',
    title: 'Máy Bung Cụm Danh Từ & Trật Tự Từ (OSASCOMP Lab)',
    subtitle: '16 bộ OSASCOMP · 20 bẫy trạng từ M–P–T/enough/still/yet · 15 cụm danh từ Nén ⇄ Bung',
    href: '/noun-lab',
    badge: 'Mới · OSASCOMP',
    keywords: 'noun lab osascomp trat tu tinh tu trat tu tu bung cum danh tu head noun five minute walk enough ago',
    icon: Layers,
  },
  {
    id: 'nav-pa-simulator',
    title: 'Loa Thông Báo Sân Bay & Nhà Ga (PA Simulator)',
    subtitle: '22 kịch bản UK & US · Bảng LED Departure Board · Chuông vang & Tiếng ồn Auto-Ducking',
    href: '/pa-simulator',
    badge: 'Mới · Loa PA',
    keywords: 'pa simulator loa thong bao san bay nha ga gate platform delayed cancelled final call heathrow jfk',
    icon: Radio,
  },
  {
    id: 'nav-realia-lab',
    title: 'Phòng Giải Mã "Đồ Thật" (Realia Lab)',
    subtitle: '17 tài liệu thực tế 4 nhóm: Menu GF/VG/Entrée · Nhãn thuốc & Tem giặt · Biển báo · PCM/OTE',
    href: '/realia-lab',
    badge: 'Mới · Đồ thật',
    keywords: 'realia lab do that menu entree gf vg medicine use by best before dry clean give way mind the gap pcm ote',
    icon: FileSearch,
  },
  {
    id: 'nav-tense-map',
    title: 'Kính Viễn Vọng Dòng Thời Gian (Tense Map & Time Machine)',
    subtitle: '19 trục thời gian SVG (12 thì + Điều kiện 0–3 & Mixed) · So sánh đôi · 6 truyện Cỗ Máy Thời Gian',
    href: '/tense-map',
    badge: 'Mới · Dòng thời gian',
    keywords: 'tense map kinh vien vong dong thoi gian 12 thi present perfect past simple conditional time machine',
    icon: Telescope,
  },
  {
    id: 'nav-phrasal-reactor',
    title: 'Lò Phản Ứng Phrasal Verbs (Reactor & Pronoun Magnet)',
    subtitle: '12 động từ gốc × 10 hạt không gian · 55 cụm · Nam châm đại từ trị lỗi pick up me',
    href: '/phrasal-reactor',
    badge: 'Mới · Phrasal Lab',
    keywords: 'phrasal verbs reactor lo phan ung put off call off pick me up pronoun magnet separable formal',
    icon: Atom,
  },
  {
    id: 'nav-modifier-oops',
    title: 'Xưởng "Hiểu Nhầm Tai Hại" (Modifiers & Only Spotlight)',
    subtitle: '18 câu Misplaced/Dangling Modifiers kèm tranh SVG · Đèn sân khấu only / even / just',
    href: '/modifier-oops',
    badge: 'Mới · Modifier SVG',
    keywords: 'modifier oops hieu nham tai hai misplaced dangling paper plates only scope shifter spotlight',
    icon: Wrench,
  },
  {
    id: 'nav-preposition-compass',
    title: 'La Bàn Giới Từ & Nhiệt Kế Tính Từ (Preposition Compass)',
    subtitle: 'Hộp cát SVG 21 giới từ · Thời gian & 24 cụm cố định · Nhiệt kế very vs absolutely & UK/US quite',
    href: '/preposition-compass',
    badge: 'Mới · Giới từ & Tính từ',
    keywords: 'preposition compass la ban gioi tu across through on time in time discuss despite very freezing absolutely quite good',
    icon: Compass,
  },
  {
    id: 'nav-headlines',
    title: 'Giải Mã Tiêu Đề Báo Chí (Headlinese Decoder)',
    subtitle: '28 tiêu đề báo Anh–Mỹ · Bẫy dịch nghĩa đen hài hước · Thử thách Biên tập viên nén chữ',
    href: '/headlines',
    badge: 'Mới · Báo chí',
    keywords: 'headlines headlinese giai ma tieu de bao chi bien tap vien rate rise pm signs vow curb axe row stall',
    icon: Newspaper,
  },
  {
    id: 'nav-trivia',
    title: 'Đố Vui "Hôm Nay Mới Biết" (40 Sự Thật Kỳ Quặc)',
    subtitle: '40 sự thật lạ về chính tả, phát âm & lịch sử Anh–Mỹ · Nhịp nhanh 15s & Lướt tự do',
    href: '/games/trivia',
    badge: 'Mới · 40 Sự Thật',
    keywords: 'trivia do vui hom nay moi biet ghoti fish palindrome pangram contronym ok sandwich robot buffalo',
    icon: Lightbulb,
  },
  {
    id: 'nav-time-capsule',
    title: 'Bức Thư Gửi Tương Lai (Time Capsule Letter)',
    subtitle: 'Niêm phong thư tiếng Anh 1–12 tháng bằng dấu sáp SVG · So sánh chỉ số khi mở khóa',
    href: '/journal?tab=time-capsule',
    badge: 'Mới · Time Capsule',
    keywords: 'time capsule buc thu gui tuong lai niem phong dau sap svg journal so sanh tien do',
    icon: Mail,
  },
  {
    id: 'nav-chat-stories',
    title: 'Truyện Kịch Tính Dạng Tin Nhắn (Chat Stories)',
    subtitle: '8 truyện ngắn 2 phút A2–C1 · Đang gõ · Chạm lật văn phong chuẩn mực & lưu Flashcard',
    href: '/chat-stories',
    badge: 'Mới · Truyện Chat',
    keywords: 'chat stories truyen tin nhan slang oops phew ugh tbh btw asap formal version flashcard',
    icon: MessageCircle,
  },
  {
    id: 'nav-idiom-puns',
    title: 'Đuổi Hình Bắt Thành Ngữ + Sổ Sticker (Idiom Puns)',
    subtitle: '35 thành ngữ vẽ SVG nghĩa đen hài hước · Mở khóa 35 Sticker & câu chuyện nguồn gốc',
    href: '/games/idiom-puns',
    badge: 'Mới · 35 Sticker',
    keywords: 'idiom puns duoi hinh bat thanh ngu sticker elephant in the room bite the bullet spill the beans',
    icon: Palette,
  },
  {
    id: 'nav-roots',
    title: 'Cỗ Máy Gốc Từ Etymology LEGO (Roots & Word History)',
    subtitle: '38 mảnh ghép Tiền tố + Gốc Latin/Hy Lạp + Hậu tố · 46 từ thật · 12 lịch sử từ thú vị',
    href: '/roots',
    badge: 'Mới · Gốc từ LEGO',
    keywords: 'roots etymology lego goc tu latin hy lap prefix suffix salary muscle disaster quarantine benevolent',
    icon: Blocks,
  },
  {
    id: 'nav-subtext-lab',
    title: 'Máy Đọc Vị Mỉa Mai & Phép Lịch Sự Ngầm (Subtext Lab)',
    subtitle: '26 tình huống UK/US · Question Tags · Negative Qs · Discourse Markers · Hedging',
    href: '/subtext-lab',
    badge: 'Mới · Ngữ dụng',
    keywords: 'subtext lab doc vi mia mai lich su ngam uk us question tags well actually mind you hedging sarcasm',
    icon: Eye,
  },
  {
    id: 'nav-punctuation-lab',
    title: 'Phòng Thử Nghiệm Dấu Câu Đổi Mạng (Punctuation Lab)',
    subtitle: '22 bẫy dấu câu kèm tranh SVG đổi cảnh · Scare Quotes · Grandma Comma · Oxford & ;',
    href: '/punctuation-lab',
    badge: 'Mới · Dấu câu',
    keywords: 'punctuation lab dau cau doi mang scare quotes fresh fish lets eat grandma oxford comma splice its',
    icon: Quote,
  },
  {
    id: 'nav-register-dj',
    title: 'Bàn Trộn Văn Phong Register DJ Mixer (Casual ⇄ Formal C2)',
    subtitle: '22 bộ biến hình 3 nấc LED · Phrasal verb → Latin · Thử thách Đúng người đúng giọng',
    href: '/register-dj',
    badge: 'Mới · Register DJ',
    keywords: 'register dj mixer ban tron van phong casual professional formal c2 email academic slang phrasal verb',
    icon: Disc3,
  },
  {
    id: 'nav-duel',
    title: 'Đấu Trường Đối Kháng 1v1 (WebRTC P2P)',
    subtitle: 'Mã phòng 4 ký tự · Word Bomb Tug-of-War · Target Range 10 câu · Bot cục bộ',
    href: '/duel',
    badge: 'Mới · 1v1 P2P',
    keywords: 'duel doi khang 1v1 webrtc p2p ma phong 4 ky tu word bomb tug of war keo co target range bot',
    icon: Swords,
  },
  {
    id: 'nav-timebox',
    title: 'Chế Độ Học Timebox 5 / 12 / 25 Phút',
    subtitle: 'Tự lắp playlist từ FSRS, lỗi sai & bài đọc chưa học · Session Rail dẫn chặng',
    href: '/timebox',
    badge: 'Mới · Timebox',
    keywords: 'timebox 5 phut 12 phut 25 phut quy thoi gian session rail pomodoro nhe nhang tap trung phan xa',
    icon: Timer,
  },
  {
    id: 'nav-palace',
    title: 'Lâu Đài Trí Nhớ 3D (Memory Palace)',
    subtitle: '8 căn phòng Three.js theo Method of Loci · Tầng 1–3 · Mini-map · Thắp sáng FSRS',
    href: '/palace',
    badge: 'Mới · 3D Palace',
    keywords: 'palace lau dai tri nho 3d threejs method of loci rotunda 8 phong tang fsrs',
    icon: Landmark,
  },
  {
    id: 'nav-connected-speech',
    title: 'Thanh Trượt Biến Hình Nối Âm (Connected Speech Morph)',
    subtitle: '33 câu bản xứ US/UK · Trượt 0–100% Linking ‿, Elision, Assimilation, Weak Forms, Flap T',
    href: '/connected-speech',
    badge: 'Mới · Nối âm',
    keywords: 'connected speech morph noi am nuot am bien am linking elision assimilation weak forms flap t wanna gonna',
    icon: Waves,
  },
  {
    id: 'nav-fft-radar',
    title: 'Cảm Biến Bật Âm Cuối FFT (Ending Sounds Radar)',
    subtitle: 'Phổ tần Web Audio 0–10 kHz · 28 từ âm xì /s,z,ʃ/ & âm tắc -ed /t,d,k,p/ · Hiệu chỉnh độ ồn',
    href: '/ipa-lab?tab=radar',
    badge: 'Mới · FFT Radar',
    keywords: 'fft burst radar am cuoi ending sounds sibilant stop ed micro pho tan 4khz 8khz',
    icon: Radio,
  },
  {
    id: 'nav-galaxy',
    title: 'Vũ Trụ Từ Vựng 2D Canvas (Galaxy)',
    subtitle: '8 chòm sao chủ đề 3.404+ từ · Zoom/Pan · Ôn thẻ FSRS ngay trên bầu trời sao',
    href: '/galaxy',
    badge: 'Mới · Vũ trụ',
    keywords: 'galaxy vu tru tu vung chom sao canvas fsrs sao troi parallax offline vault',
    icon: Sparkles,
  },
  {
    id: 'nav-shadow-cinema',
    title: 'Rạp Phim Shadowing Cục Bộ (Shadow Cinema)',
    subtitle: 'Phát video/audio cục bộ + .srt/.vtt · Lặp A–B · Tự dừng nhại · Cloze & lưu thẻ',
    href: '/shadow-cinema',
    badge: 'Mới · Shadowing',
    keywords: 'shadow cinema rap phim shadowing srt vtt mp4 mp3 phu de lap a b cloze local video',
    icon: Film,
  },
  {
    id: 'nav-beat-lab',
    title: 'Phòng Rap Từ Vựng Theo Nhịp Beat (Beat Lab)',
    subtitle: 'Boom-Bap, Chill Lo-Fi, Upbeat Bounce (80–110 BPM) · Flashcard · V1–V2–V3 · Phrasal Verbs',
    href: '/beat-lab',
    badge: 'Mới · Beat Lab',
    keywords: 'beat lab rap tu vung nhac beat boom bap lofi bpm v1 v2 v3 phrasal verbs karaoke trong am',
    icon: Music,
  },
  {
    id: 'nav-syntax-lab',
    title: 'Máy X-Quang Biến Hình Câu (Syntax Lab)',
    subtitle: '24 bộ biến đổi Active⇄Passive, Do-support, Câu chẻ & Đảo ngữ trượt FLIP',
    href: '/syntax-lab',
    badge: 'Mới · X-Quang',
    keywords: 'syntax lab may x quang bien hinh cau bi dong passive cleft dao ngu inversion flip',
    icon: ScanLine,
  },
  {
    id: 'nav-linter',
    title: 'Kính Lúp Bắt Lỗi Vietlish (Vietlish Linter)',
    subtitle: '130 quy tắc cục bộ soi dịch sát chữ, giới từ, thừa từ, mạo từ & sửa 1 chạm',
    href: '/linter',
    badge: 'Mới · Vietlish',
    keywords: 'linter kinh lup vietlish sua loi viet i very like although but depend of grammar checker',
    icon: Search,
  },
  {
    id: 'nav-mystery',
    title: 'Phòng Trinh Thám Ngữ Pháp (Grammar Mystery)',
    subtitle: '3 vụ án Visual Novel soi mâu thuẫn thì, điều kiện & Modal Deduction',
    href: '/mystery',
    badge: 'Mới · Trinh thám',
    keywords: 'mystery trinh tham ngu phap vu an visual novel tham tu detective cat past perfect modal',
    icon: FileSearch,
  },
  {
    id: 'nav-word-rain',
    title: 'Mưa Từ Vũ Trụ (Word Rain Laser)',
    subtitle: 'Gõ nhanh bắn tia laser phá cầu từ vựng · 3 mạng · Wave & Ôn từ trượt',
    href: '/games/word-rain',
    badge: 'Mới · Game',
    keywords: 'word rain mua tu vu tru laser go nhanh typing game wave combo',
    icon: Zap,
  },
  {
    id: 'nav-crossword',
    title: 'Trình Sinh Ô Chữ Tự Động (Crossword + A4)',
    subtitle: 'Tự xếp ô chữ Across/Down từ bộ thẻ bất kỳ & in phiếu giấy A4 kèm đáp án',
    href: '/games/crossword',
    badge: 'Mới · Game',
    keywords: 'crossword o chu tu dong across down in phieu a4 print worksheet',
    icon: Grid3X3,
  },
  {
    id: 'nav-drills',
    title: 'Sân Tập Phản Xạ Chuyên Sâu (Drills)',
    subtitle: 'Sprint V1-V2-V3 60s · Casual→Formal · Họ từ · Đấu cặp UK↔US',
    href: '/drills',
    badge: 'Mới · Phản xạ',
    keywords: 'drills san tap phan xa v1 v2 v3 irregular verbs formal email word family uk us',
    icon: Zap,
  },
  {
    id: 'nav-mock-exams',
    title: 'Phòng Thi Thử Chia Đôi Màn Hình (Mock Exams)',
    subtitle: 'Mini-Mock 15 phút: KET, PET, FCE, IELTS, TOEIC, VSTEP',
    href: '/mock-exams',
    badge: 'Mới · Thi thử',
    keywords: 'mock exams phong thi thu chia doi 15 phut ket pet fce ielts toeic vstep',
    icon: FileCheck2,
  },
  {
    id: 'nav-roleplay',
    title: 'Hội Thoại Phân Nhánh Thực Chiến (Roleplay)',
    subtitle: '6 kịch bản Visual Novel: Quán cà phê, Sân bay, Phỏng vấn, Tranh luận',
    href: '/roleplay',
    badge: 'Mới · Giao tiếp',
    keywords: 'roleplay hoi thoai phan nhanh visual novel london cafe san bay phong van deadline',
    icon: MessageSquare,
  },
  {
    id: 'nav-ipa-lab',
    title: 'Phòng Thí Nghiệm 44 Âm IPA (IPA Sound Lab)',
    subtitle: '44 âm IPA, 28 Minimal Pairs, Chữ câm & Phản xạ a/an',
    href: '/ipa-lab',
    badge: 'Mới · Phát âm',
    keywords: 'ipa lab 44 am phat am minimal pairs chu cam silent letters a an',
    icon: Ear,
  },
  {
    id: 'nav-numbers-lab',
    title: 'Trạm Luyện Nghe Con Số & Ngày Tháng (Numbers Lab)',
    subtitle: '6 chế độ: -teen/-ty, Tiền tệ, Phân số, SĐT, Ngày UK/US',
    href: '/numbers-lab',
    badge: 'Mới · Nghe số',
    keywords: 'numbers lab nghe so ngay thang teen ty tien te phan so dien thoai uk us',
    icon: Hash,
  },
  {
    id: 'nav-my-reader',
    title: 'Phòng Đọc Văn Bản Tự Nhập (My Reader)',
    subtitle: 'Dán bài báo, lời nhạc, tải .txt / .srt · Quét CEFR & Ngữ pháp',
    href: '/my-reader',
    badge: 'Mới · Đọc hiểu',
    keywords: 'my reader doc van ban tu nhap srt txt cefr scanner phu de phim',
    icon: FileText,
  },
  {
    id: 'nav-study-room',
    title: 'Phòng Tự Học Đa Âm Thanh (Focus Study Room)',
    subtitle: 'Mixer 6 kênh mưa/lửa/sóng/Lo-Fi · Pomodoro & Ghim Flashcard',
    href: '/study-room',
    badge: 'Mới · Tập trung',
    keywords: 'study room phong tu hoc da am thanh pomodoro mua lua song lofi brown noise',
    icon: Headphones,
  },
  {
    id: 'nav-mindmap',
    title: 'Cây Tri Thức Từ Vựng (Mindmap)',
    subtitle: 'Sơ đồ 8 nhánh lớn · 28 nhánh phụ · 114 chủ đề chuẩn',
    href: '/mindmap',
    badge: 'Từ vựng',
    keywords: 'mindmap cay tu vung so do 8 nhanh 114 chu de',
    icon: GitBranch,
  },
  {
    id: 'nav-flashcards',
    title: 'Kho Flashcards SRS (SM-2)',
    subtitle: 'Học thẻ lật 3D, Nghe gõ chính tả & Nghe thụ động',
    href: '/flashcards',
    badge: 'SM-2',
    keywords: 'flashcards decks bo the tu vung sm2 on tap nghe thu dong',
    icon: Layers,
  },
  {
    id: 'nav-reading',
    title: 'Thư viện Bài Đọc Phân Cấp A1–C2',
    subtitle: '240 bài đọc song ngữ, tra từ & Nghe điền từ Cloze',
    href: '/reading',
    badge: 'Đọc & Nghe',
    keywords: 'reading bai doc phan cap a1 a2 b1 b2 c1 c2 dictation cloze',
    icon: BookOpen,
  },
  {
    id: 'nav-grammar',
    title: 'Kho Ngữ Pháp Toàn Diện (A1–C2)',
    subtitle: '140 chủ điểm cốt lõi & chuyên sâu kèm bài tập',
    href: '/grammar',
    badge: 'Ngữ pháp',
    keywords: 'grammar ngu phap cong thuc thi cau dieu kien bi dong dao ngu gr-',
    icon: GraduationCap,
  },
  {
    id: 'nav-grammar-shorts',
    title: 'Ngữ Pháp 60 Giây (Grammar Shorts)',
    subtitle: 'Thẻ học nhanh dạng vuốt: 1 công thức · 1 ví dụ · 1 câu hỏi',
    href: '/grammar/shorts',
    badge: '60s',
    keywords: 'grammar shorts ngu phap 60 giay vuot nhanh',
    icon: Zap,
  },
  {
    id: 'nav-games',
    title: 'Trung tâm Mini-Game Ngôn Ngữ',
    subtitle: 'Bắn Mục Tiêu, Ghép Câu Tốc Độ & Từ Dễ Nhầm',
    href: '/games',
    badge: 'Mini-Game',
    keywords: 'games mini game tro choi drills luyen phan xa',
    icon: Gamepad2,
  },
  {
    id: 'nav-target-range',
    title: 'Bắn Mục Tiêu Từ Vựng (Arcade Pro)',
    subtitle: 'Chế độ 45s & Tử Thần 15s · Power-ups · Wave Boss',
    href: '/games/target-range',
    badge: 'Game',
    keywords: 'target range ban muc tieu tu than sudden death wave boss',
    icon: Crosshair,
  },
  {
    id: 'nav-sentence-builder',
    title: 'Ghép Câu Tốc Độ (Sentence Builder)',
    subtitle: 'Kéo thả cụm từ hoàn chỉnh câu đúng ngữ pháp',
    href: '/games/sentence-builder',
    badge: 'Game',
    keywords: 'sentence builder ghep cau toc do sap xep tu',
    icon: Puzzle,
  },
  {
    id: 'nav-confusable-words',
    title: 'Đấu Trường Từ Dễ Nhầm (Confusable Words)',
    subtitle: '35+ cặp IELTS/TOEIC kinh điển (affect/effect, borrow/lend...)',
    href: '/games/confusable-words',
    badge: 'Game',
    keywords: 'confusable words tu de nham affect effect ielts toeic',
    icon: Swords,
  },
  {
    id: 'nav-speaking',
    title: 'Phòng Luyện Phát Âm & Nhại Giọng',
    subtitle: 'SpeechRecognition chấm điểm từ · 20 Tongue Twisters',
    href: '/speaking',
    badge: 'Nói',
    keywords: 'speaking phat am nhai giong shadowing tongue twister',
    icon: Mic,
  },
  {
    id: 'nav-journal',
    title: 'Nhật Ký Viết Ngắn (Short Writing Journal)',
    subtitle: 'Viết 3–5 câu mỗi ngày · Dò 3 từ SM-2 tự động',
    href: '/journal',
    badge: 'Viết',
    keywords: 'journal nhat ky viet ngan writing prompt sm2',
    icon: PenLine,
  },
  {
    id: 'nav-placement',
    title: 'Kiểm Tra Trình Độ CEFR (CAT-lite)',
    subtitle: '18 câu thích ứng Từ vựng, Ngữ pháp & Nghe hiểu',
    href: '/placement-test',
    badge: 'Đầu vào',
    keywords: 'placement test danh gia trinh do kiem tra cefr cat lite von tu',
    icon: Compass,
  },
  {
    id: 'nav-quizzes',
    title: 'Bài Test Từ Vựng & Thi Thử',
    subtitle: 'Tạo đề nhanh từ kho thẻ & lời giải thích tiếng Việt',
    href: '/quizzes',
    badge: 'Kiểm tra',
    keywords: 'quiz quizzes bai test thi thu mock exams numbers lab',
    icon: CheckSquare,
  },
  {
    id: 'nav-mistakes',
    title: 'Ôn Lỗi Sai & Chẩn Đoán Điểm Yếu',
    subtitle: 'Xem lại câu sai & tự động đề xuất bài cần chữa',
    href: '/review-mistakes',
    badge: 'Ôn lỗi sai',
    keywords: 'mistakes review mistakes on loi sai chan doan diem yeu',
    icon: RotateCcw,
  },
  {
    id: 'nav-profile',
    title: 'Hồ Sơ, Heatmap 365 Ngày & Cài Đặt',
    subtitle: 'Thống kê chuỗi ngày, biểu đồ tiến độ & Mèo đồng hành',
    href: '/profile',
    badge: 'Cá nhân',
    keywords: 'profile ho so heatmap 365 ngay cai dat streak reset',
    icon: UserIcon,
  },
];

let cachedSearchIndex: CommandSearchIndexResponse | null = null;
let cachedSearchIndexAt = 0;

/**
 * Strips Vietnamese diacritics and normalizes case so both "ngữ pháp" and "ngu phap" match seamlessly.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function matchesAllTokens(haystack: string, queryTokens: string[]): boolean {
  for (let i = 0; i < queryTokens.length; i += 1) {
    if (!haystack.includes(queryTokens[i])) {
      return false;
    }
  }
  return true;
}

function loadRecentItems(): StoredRecentItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredRecentItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.href === 'string'
      )
      .slice(0, MAX_RECENT_ITEMS);
  } catch {
    return [];
  }
}

function persistRecentItem(item: StoredRecentItem): StoredRecentItem[] {
  const existing = loadRecentItems().filter((entry) => entry.href !== item.href);
  const next = [item, ...existing].slice(0, MAX_RECENT_ITEMS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

function clearRecentStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function openCommandPalette(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(COMMAND_PALETTE_OPEN_EVENT));
}

interface CommandPaletteProps {
  isAuthenticated: boolean;
}

const SECTION_META: Record<
  PaletteItemKind,
  { label: string; icon: typeof Search; accentClass: string }
> = {
  nav: {
    label: 'Điều hướng nhanh',
    icon: Compass,
    accentClass: 'text-emerald-600 dark:text-emerald-300',
  },
  deck: {
    label: 'Bộ thẻ Flashcard',
    icon: Layers,
    accentClass: 'text-sky-600 dark:text-sky-300',
  },
  grammar: {
    label: 'Chủ điểm Ngữ pháp',
    icon: GraduationCap,
    accentClass: 'text-purple-600 dark:text-purple-300',
  },
  reading: {
    label: 'Bài Đọc Phân Cấp',
    icon: BookOpen,
    accentClass: 'text-indigo-600 dark:text-indigo-300',
  },
  card: {
    label: 'Từ vựng trong kho thẻ',
    icon: Sparkles,
    accentClass: 'text-amber-600 dark:text-amber-300',
  },
};

export function CommandPalette({ isAuthenticated }: CommandPaletteProps) {
  const router = useRouter();
  const { accent, toggleAccent } = useAccentPreference();
  const {
    minilm,
    loadMiniLm,
    embedTexts,
    ensureCardsIndexed,
    cachedVectorCount,
  } = useLocalAi();
  const {
    recentIds: hubRecentIds,
    recordRecent: recordHubRecent,
    clearRecent: clearHubRecent,
  } = useHubPreferences();
  const [isOpen, setIsOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'keyword' | 'semantic'>('keyword');
  const [semanticIndexingLabel, setSemanticIndexingLabel] = useState<string | null>(
    null
  );
  const [isSemanticSearching, setIsSemanticSearching] = useState(false);
  const [semanticHits, setSemanticHits] = useState<
    Array<{ item: HydratedCardVector; score: number }>
  >([]);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoadingIndex, setIsLoadingIndex] = useState(false);
  const [isSearchingCards, setIsSearchingCards] = useState(false);
  const [indexData, setIndexData] = useState<CommandSearchIndexResponse | null>(
    () => cachedSearchIndex
  );
  const [liveCardMatches, setLiveCardMatches] = useState<SearchCardIndexItem[]>(
    []
  );
  const [recentItems, setRecentItems] = useState<StoredRecentItem[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const hasFetchedRef = useRef(false);

  // Lazy load compact search index ONLY on first open (never during initial page load)
  const ensureIndexLoaded = useCallback(async () => {
    if (!isAuthenticated) return;
    const now = Date.now();
    if (cachedSearchIndex && now - cachedSearchIndexAt < CACHE_TTL_MS) {
      setIndexData(cachedSearchIndex);
      return;
    }
    if (hasFetchedRef.current && isLoadingIndex) return;

    hasFetchedRef.current = true;
    setIsLoadingIndex(true);
    try {
      const response = await fetch('/api/search/index', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (response.ok) {
        const data = (await response.json()) as CommandSearchIndexResponse;
        cachedSearchIndex = data;
        cachedSearchIndexAt = Date.now();
        setIndexData(data);
      }
    } catch {
      // Offline / transient network error — keep Quick Nav working cleanly
    } finally {
      setIsLoadingIndex(false);
    }
  }, [isAuthenticated, isLoadingIndex]);

  const openModal = useCallback(() => {
    setRecentItems(loadRecentItems());
    setIsOpen(true);
    setSelectedIndex(0);
    void ensureIndexLoaded();
  }, [ensureIndexLoaded]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setLiveCardMatches([]);
    setSelectedIndex(0);
  }, []);

  // Global Ctrl+K / Cmd+K hotkey + custom open event from SiteHeader button
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen((prev) => {
          if (prev) {
            setQuery('');
            setLiveCardMatches([]);
            return false;
          }
          setRecentItems(loadRecentItems());
          setSelectedIndex(0);
          void ensureIndexLoaded();
          return true;
        });
      }
    };

    const handleCustomOpen = () => {
      openModal();
    };

    window.addEventListener('keydown', handleGlobalKeyDown, true);
    window.addEventListener(COMMAND_PALETTE_OPEN_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown, true);
      window.removeEventListener(COMMAND_PALETTE_OPEN_EVENT, handleCustomOpen);
    };
  }, [ensureIndexLoaded, openModal]);

  // Focus search input and expose open flag + swallow bubbling keydowns on document
  // so game/flashcard window keydown shortcuts NEVER fire while CommandPalette is open
  useEffect(() => {
    if (!isOpen) {
      delete document.documentElement.dataset.commandPaletteOpen;
      return;
    }

    document.documentElement.dataset.commandPaletteOpen = 'true';
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 15);

    const blockBubbleToWindow = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeModal();
        return;
      }
      // Allow Ctrl/Cmd+K capture listener to toggle closed; stop all other keys from reaching window game hotkeys
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') {
        event.stopPropagation();
      }
    };

    document.addEventListener('keydown', blockBubbleToWindow);
    return () => {
      window.clearTimeout(focusTimer);
      delete document.documentElement.dataset.commandPaletteOpen;
      document.removeEventListener('keydown', blockBubbleToWindow);
    };
  }, [isOpen, closeModal]);

  // Debounced live card search across entire public.cards table when typing >= 2 chars
  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLiveCardMatches([]);
      setIsSearchingCards(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingCards(true);
      try {
        const res = await fetch(
          `/api/search/index?cardsQ=${encodeURIComponent(trimmed)}`,
          {
            method: 'GET',
            credentials: 'same-origin',
            signal: controller.signal,
          }
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            cards?: SearchCardIndexItem[];
          };
          setLiveCardMatches(payload.cards ?? []);
        }
      } catch {
        // Ignore abort / network errors
      } finally {
        setIsSearchingCards(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, isAuthenticated, query]);

  // Pre-build normalized Hub Catalog + Quick Nav items (deduplicated by href)
  const quickNavPaletteItems = useMemo<PaletteItem[]>(() => {
    const byHref = new Map<string, PaletteItem>();

    for (const tool of HUB_CATALOG) {
      byHref.set(tool.href, {
        id: tool.id,
        kind: 'nav',
        title: tool.title,
        subtitle: tool.whenToUseVi,
        href: tool.href,
        badge: tool.cefrRange,
        searchHaystack: normalizeSearchText(
          `${tool.title} ${tool.whenToUseVi} ${tool.href} ${tool.cefrRange} ${tool.keywords.join(' ')}`
        ),
      });
    }

    for (const item of QUICK_NAV_ITEMS) {
      if (!byHref.has(item.href)) {
        byHref.set(item.href, {
          id: item.id,
          kind: 'nav',
          title: item.title,
          subtitle: item.subtitle,
          href: item.href,
          badge: item.badge,
          searchHaystack: normalizeSearchText(
            `${item.title} ${item.subtitle} ${item.href} ${item.keywords}`
          ),
        });
      }
    }

    return Array.from(byHref.values());
  }, []);

  const topFiveShortcuts = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'learn-flashcards',
        kind: 'nav',
        title: 'Ôn Flashcard',
        subtitle: 'Lật thẻ 3D, nghe chép chính tả & Audio Commute',
        href: '/flashcards',
        badge: 'Học',
        searchHaystack: '',
      },
      {
        id: 'learn-reading',
        kind: 'nav',
        title: 'Phòng đọc A1–C2',
        subtitle: 'Đọc hiểu song ngữ, chạm tra nghĩa từng từ',
        href: '/reading',
        badge: 'Học',
        searchHaystack: '',
      },
      {
        id: 'learn-grammar',
        kind: 'nav',
        title: 'Kho Ngữ pháp',
        subtitle: '116+ chủ điểm chuẩn CEFR & Shorts 60 giây',
        href: '/grammar',
        badge: 'Học',
        searchHaystack: '',
      },
      {
        id: 'shortcut-practice-hub',
        kind: 'nav',
        title: 'Phòng luyện tập',
        subtitle: 'Nghe đời thực, luyện nói IPA, viết & ngữ pháp động',
        href: '/practice',
        badge: 'Luyện',
        searchHaystack: '',
      },
      {
        id: 'shortcut-games-hub',
        kind: 'nav',
        title: 'Trò chơi phản xạ',
        subtitle: 'Bắn mục tiêu, Đấu giá ngữ pháp, Ô chữ & 1v1',
        href: '/games',
        badge: 'Game',
        searchHaystack: '',
      },
    ],
    []
  );

  // Build filtered sections & flattened navigable result list
  const { sections, flatItems } = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    // Empty query -> show ONLY 2 clean groups: Recent (up to 4 from Hub + Palette) & Top 5 Shortcuts
    if (tokens.length === 0) {
      const grouped: Array<{
        key: string;
        label: string;
        items: PaletteItem[];
      }> = [];

      const mergedRecent: PaletteItem[] = [];
      const seenRecentHrefs = new Set<string>();

      for (const toolId of hubRecentIds) {
        if (mergedRecent.length >= 4) break;
        const tool = getHubToolById(toolId);
        if (!tool || seenRecentHrefs.has(tool.href)) continue;
        seenRecentHrefs.add(tool.href);
        mergedRecent.push({
          id: tool.id,
          kind: 'nav',
          title: tool.title,
          subtitle: tool.whenToUseVi,
          href: tool.href,
          badge: tool.cefrRange,
          searchHaystack: '',
        });
      }

      for (const r of recentItems) {
        if (mergedRecent.length >= 4) break;
        if (seenRecentHrefs.has(r.href)) continue;
        seenRecentHrefs.add(r.href);
        mergedRecent.push({
          ...r,
          searchHaystack: '',
        });
      }

      if (mergedRecent.length > 0) {
        grouped.push({
          key: 'recent',
          label: 'Mở gần đây',
          items: mergedRecent,
        });
      }

      grouped.push({
        key: 'nav',
        label: '5 Lối tắt hay dùng nhất',
        items: topFiveShortcuts,
      });

      const flattened = grouped.flatMap((g) => g.items);
      return { sections: grouped, flatItems: flattened };
    }

    // Active search across Hub Catalog + Decks + Grammar + Reading + Vocabulary Cards
    const matchedNav = quickNavPaletteItems
      .filter((item) => matchesAllTokens(item.searchHaystack, tokens))
      .slice(0, 8);

    const matchedDecks: PaletteItem[] = (indexData?.decks ?? [])
      .filter((deck) =>
        matchesAllTokens(
          normalizeSearchText(
            `${deck.title} ${deck.topic} ${deck.slug} ${deck.cefrLevel}`
          ),
          tokens
        )
      )
      .slice(0, 7)
      .map((deck) => ({
        id: `deck-${deck.id}`,
        kind: 'deck',
        title: deck.title,
        subtitle: `${deck.topic} · ${deck.cardsCount} thẻ`,
        href: `/flashcards/${deck.id}`,
        badge: deck.cefrLevel,
        searchHaystack: '',
      }));

    const matchedGrammar: PaletteItem[] = (indexData?.grammarTopics ?? [])
      .filter((topic) =>
        matchesAllTokens(
          normalizeSearchText(
            `${topic.code} ${topic.titleVi} ${topic.titleEn} ${topic.formula} ${topic.category} ${topic.cefrLevel}`
          ),
          tokens
        )
      )
      .slice(0, 8)
      .map((topic) => ({
        id: `grammar-${topic.slug}`,
        kind: 'grammar',
        title: `${topic.code} · ${topic.titleVi}`,
        subtitle: `${topic.titleEn} · ${topic.formula}`,
        href: `/grammar/${topic.slug}`,
        badge: topic.cefrLevel,
        searchHaystack: '',
      }));

    const matchedReading: PaletteItem[] = (indexData?.readingPassages ?? [])
      .filter((passage) =>
        matchesAllTokens(
          normalizeSearchText(
            `${passage.title} ${passage.titleVi} ${passage.cefrLevel} ${passage.category}`
          ),
          tokens
        )
      )
      .slice(0, 7)
      .map((passage) => ({
        id: `reading-${passage.slug}`,
        kind: 'reading',
        title: passage.title,
        subtitle: passage.titleVi,
        href: `/reading/${passage.slug}`,
        badge: passage.cefrLevel,
        searchHaystack: '',
      }));

    // Combine cached cards + live DB matches (deduplicated by card id)
    const cardMap = new Map<string, SearchCardIndexItem>();
    for (const card of liveCardMatches) {
      cardMap.set(card.id, card);
    }
    for (const card of indexData?.cards ?? []) {
      if (!cardMap.has(card.id)) {
        const hay = normalizeSearchText(
          `${card.frontText} ${card.backText} ${card.partOfSpeech ?? ''}`
        );
        if (matchesAllTokens(hay, tokens)) {
          cardMap.set(card.id, card);
        }
      }
    }

    const matchedCards: PaletteItem[] = Array.from(cardMap.values())
      .slice(0, 8)
      .map((card) => ({
        id: `card-${card.id}`,
        kind: 'card',
        title: `${card.frontText}${card.ipa ? ` ${card.ipa}` : ''}`,
        subtitle: card.backText,
        href: `/flashcards/${card.deckId}`,
        badge: card.partOfSpeech ?? 'Từ vựng',
        searchHaystack: '',
      }));

    const grouped: Array<{
      key: string;
      label: string;
      items: PaletteItem[];
    }> = [];

    if (matchedNav.length > 0) {
      grouped.push({ key: 'nav', label: 'Điều hướng nhanh', items: matchedNav });
    }
    if (matchedCards.length > 0) {
      grouped.push({
        key: 'card',
        label: 'Từ vựng (Flashcards)',
        items: matchedCards,
      });
    }
    if (matchedDecks.length > 0) {
      grouped.push({
        key: 'deck',
        label: 'Bộ thẻ (Decks)',
        items: matchedDecks,
      });
    }
    if (matchedGrammar.length > 0) {
      grouped.push({
        key: 'grammar',
        label: 'Chủ điểm Ngữ pháp',
        items: matchedGrammar,
      });
    }
    if (matchedReading.length > 0) {
      grouped.push({
        key: 'reading',
        label: 'Bài Đọc Phân Cấp',
        items: matchedReading,
      });
    }

    if (searchMode === 'semantic' && minilm.status === 'ready') {
      const semanticItems: PaletteItem[] = semanticHits.map((hit) => ({
        id: `sem-${hit.item.cardId}`,
        kind: 'card',
        title: hit.item.frontText,
        subtitle: hit.item.backText,
        href: hit.item.deckId ? `/flashcards/${hit.item.deckId}` : '/flashcards',
        badge: `${Math.round(hit.score * 100)}% khớp`,
        searchHaystack: '',
      }));

      const semanticGrouped =
        semanticItems.length > 0
          ? [
              {
                key: 'card',
                label: `✨ Kết quả theo ý nghĩa (Top ${semanticItems.length} · MiniLM)`,
                items: semanticItems,
              },
            ]
          : [];
      return { sections: semanticGrouped, flatItems: semanticItems };
    }

    const flattened = grouped.flatMap((g) => g.items);
    return { sections: grouped, flatItems: flattened };
  }, [
    query,
    hubRecentIds,
    recentItems,
    quickNavPaletteItems,
    topFiveShortcuts,
    indexData,
    liveCardMatches,
    searchMode,
    minilm.status,
    semanticHits,
  ]);

  // Ensure MiniLM vector index is populated when learner switches into Semantic Search
  useEffect(() => {
    if (!isOpen || searchMode !== 'semantic' || minilm.status !== 'ready') return;
    let cancelled = false;

    const runSemanticLookup = async () => {
      try {
        let vectors = await getAllCachedCardVectors(LOCAL_AI_MINILM_MODEL_ID);
        if (vectors.length === 0) {
          let seedCards = indexData?.cards ?? [];
          if (seedCards.length < 40 && isAuthenticated) {
            setSemanticIndexingLabel('Đang nạp kho thẻ để lập chỉ mục vector...');
            const vaultRes = await fetch(
              '/api/offline/vault?resource=cards&offset=0&limit=350',
              { credentials: 'same-origin' }
            );
            if (vaultRes.ok) {
              const json = (await vaultRes.json()) as {
                items?: Array<{
                  id: string;
                  deckId: string;
                  frontText: string;
                  backText: string;
                  exampleSentence?: string | null;
                  partOfSpeech?: string | null;
                  ipa?: string | null;
                }>;
              };
              if (json.items && json.items.length > 0) {
                seedCards = json.items.map((c) => ({
                  id: c.id,
                  deckId: c.deckId,
                  frontText: c.frontText,
                  backText: c.backText,
                  partOfSpeech: c.partOfSpeech ?? null,
                  ipa: c.ipa ?? null,
                }));
              }
            }
          }

          if (seedCards.length > 0 && !cancelled) {
            vectors = await ensureCardsIndexed(
              seedCards.map((c) => ({
                id: c.id,
                deckId: c.deckId,
                frontText: c.frontText,
                backText: c.backText,
                partOfSpeech: c.partOfSpeech ?? null,
              })),
              (done, total) => {
                if (!cancelled) {
                  setSemanticIndexingLabel(
                    `Đang tạo vector ngữ nghĩa ${done}/${total} thẻ (lưu cache IndexedDB)...`
                  );
                }
              }
            );
          }
          if (!cancelled) setSemanticIndexingLabel(null);
        }

        const trimmed = query.trim();
        if (trimmed.length < 2 || vectors.length === 0) {
          if (!cancelled) setSemanticHits([]);
          return;
        }

        if (!cancelled) setIsSemanticSearching(true);
        const [queryVec] = await embedTexts([trimmed]);
        if (!cancelled && queryVec && queryVec.length > 0) {
          const ranked = rankByCosineSimilarity(queryVec, vectors, 10, 0.2);
          setSemanticHits(ranked);
        }
      } catch {
        if (!cancelled) setSemanticHits([]);
      } finally {
        if (!cancelled) {
          setIsSemanticSearching(false);
          setSemanticIndexingLabel(null);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void runSemanticLookup();
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    embedTexts,
    ensureCardsIndexed,
    indexData?.cards,
    isAuthenticated,
    isOpen,
    minilm.status,
    query,
    searchMode,
  ]);

  // Clamp selectedIndex whenever result list changes
  useEffect(() => {
    setSelectedIndex((prev) => {
      if (flatItems.length === 0) return 0;
      return Math.min(prev, flatItems.length - 1);
    });
  }, [flatItems.length]);

  const handleSelectItem = useCallback(
    (item: PaletteItem) => {
      const updated = persistRecentItem({
        id: item.id,
        kind: item.kind,
        title: item.title,
        subtitle: item.subtitle,
        href: item.href,
        badge: item.badge,
      });
      setRecentItems(updated);

      // Sync visit with Hub Preferences recent list when matching a Hub Catalog tool
      const matchedHubTool =
        getHubToolById(item.id) ?? getHubToolByHref(item.href);
      if (matchedHubTool) {
        recordHubRecent(matchedHubTool.id);
      }

      const destination = isAuthenticated
        ? item.href
        : buildAuthHref('/login', item.href);

      closeModal();
      router.push(destination);
    },
    [isAuthenticated, closeModal, recordHubRecent, router]
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flatItems.length > 0) {
        setSelectedIndex(
          (prev) => (prev - 1 + flatItems.length) % flatItems.length
        );
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = flatItems[selectedIndex];
      if (chosen) {
        handleSelectItem(chosen);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  };

  // Keep active item scrolled into view
  useEffect(() => {
    if (!isOpen || !listContainerRef.current) return;
    const activeEl = listContainerRef.current.querySelector<HTMLElement>(
      `[data-palette-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  if (!isOpen) {
    return null;
  }

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[9vh] sm:px-6 sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm siêu tốc toàn ứng dụng"
    >
      {/* Dimmed frosted backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={closeModal}
      />

      {/* Command Palette Container (Dark Aurora 3-tier Glass) */}
      <div className="relative z-10 flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/90">
        {/* Top Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              searchMode === 'semantic'
                ? 'Nhập mô tả ý định (VD: "từ chỉ nỗi buồn trang trọng", "work together")...'
                : 'Tìm từ vựng, bộ thẻ, ngữ pháp (GR-...), bài đọc hoặc trang...'
            }
            aria-label="Nhập từ khóa tìm kiếm"
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
          />

          {(isLoadingIndex || isSearchingCards || isSemanticSearching) && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-500" />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Xóa từ khóa"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={closeModal}
            className="hidden shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-500 transition hover:bg-slate-100 sm:inline-flex dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Esc
          </button>
        </div>

        {/* Keyword vs Local MiniLM Semantic Search Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/75 px-4 py-2 text-[11px] dark:border-white/10 dark:bg-slate-900/75">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchMode('keyword')}
              className={`rounded-lg px-2.5 py-1 font-bold transition ${
                searchMode === 'keyword'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Tìm chữ thường
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchMode('semantic');
                if (minilm.status === 'idle' || minilm.status === 'error') {
                  void loadMiniLm();
                }
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-extrabold transition ${
                searchMode === 'semantic'
                  ? 'bg-indigo-600 text-white'
                  : 'text-indigo-700 hover:bg-indigo-100/70 dark:text-indigo-300 dark:hover:bg-indigo-500/20'
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              ✨ Tìm theo ý nghĩa
              {minilm.status === 'loading' && ` (${minilm.progressPercent}%)`}
            </button>
          </div>

          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            {semanticIndexingLabel
              ? semanticIndexingLabel
              : minilm.status === 'ready'
                ? `MiniLM sẵn sàng · ${cachedVectorCount} vector`
                : minilm.status === 'loading'
                  ? `Đang tải MiniLM ${minilm.progressPercent}%...`
                  : 'Opt-in cục bộ · 0 API Key'}
          </span>
        </div>

        {/* Results Scroll Region */}
        <div
          ref={listContainerRef}
          className="flex-1 space-y-4 overflow-y-auto px-3 py-3"
        >
          {!isAuthenticated && (
            <div className="mx-1 rounded-2xl border border-amber-200/80 bg-amber-50/90 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
              Bạn chưa đăng nhập — kết quả tìm kiếm hiện ưu tiên điều hướng nhanh. Đăng nhập để tra cứu toàn bộ 3.400+ từ vựng, bài đọc và ngữ pháp.
            </div>
          )}

          {sections.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/70 px-6 py-10 text-center dark:border-white/10 dark:bg-slate-800/50">
              <Search className="h-8 w-8 text-slate-400 dark:text-slate-500" />
              <p className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                Không tìm thấy kết quả cho &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Thử tìm bằng tiếng Việt không dấu (vd: &ldquo;ngu phap&rdquo;, &ldquo;tu hoc&rdquo;, &ldquo;my reader&rdquo;) hoặc mã ngữ pháp như &ldquo;GR-B2&rdquo;.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.key} className="space-y-1">
                <div className="flex items-center justify-between px-2.5 py-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                    {section.key === 'recent' && <Clock className="h-3.5 w-3.5" />}
                    {section.label}
                  </span>

                  {section.key === 'recent' &&
                    (recentItems.length > 0 || hubRecentIds.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          clearRecentStorage();
                          clearHubRecent();
                          setRecentItems([]);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 transition hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                        Xóa lịch sử
                      </button>
                    )}
                </div>

                <div className="space-y-1">
                  {section.items.map((item) => {
                    runningIndex += 1;
                    const itemIndex = runningIndex;
                    const isActive = itemIndex === selectedIndex;
                    const meta = SECTION_META[item.kind];
                    const hubToolMatch =
                      item.kind === 'nav'
                        ? getHubToolById(item.id) ?? getHubToolByHref(item.href)
                        : undefined;
                    const navMatch =
                      item.kind === 'nav' && !hubToolMatch
                        ? QUICK_NAV_ITEMS.find((n) => n.id === item.id)
                        : null;
                    const Icon = hubToolMatch
                      ? HUB_ICON_MAP[hubToolMatch.iconName]
                      : navMatch?.icon ?? meta.icon;

                    return (
                      <button
                        key={`${section.key}-${item.id}`}
                        type="button"
                        data-palette-index={itemIndex}
                        onMouseEnter={() => setSelectedIndex(itemIndex)}
                        onClick={() => handleSelectItem(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                          isActive
                            ? 'border-emerald-300/90 bg-emerald-50/90 text-emerald-950 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100'
                            : 'border-transparent bg-transparent text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/75'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                              isActive
                                ? 'border-emerald-300 bg-emerald-100/90 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/25 dark:text-emerald-200'
                                : 'border-slate-200/80 bg-slate-50 dark:border-white/10 dark:bg-slate-800/80'
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 ${
                                isActive ? '' : meta.accentClass
                              }`}
                            />
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold leading-snug">
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.badge && (
                            <span className="hidden rounded-full border border-slate-200/80 bg-slate-100/90 px-2 py-0.5 text-[10px] font-bold text-slate-600 sm:inline-flex dark:border-white/10 dark:bg-slate-800/90 dark:text-slate-300">
                              {item.badge}
                            </span>
                          )}
                          <ArrowRight
                            className={`h-4 w-4 transition ${
                              isActive
                                ? 'translate-x-0.5 text-emerald-600 dark:text-emerald-300'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-4 py-2.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
                ↑↓
              </kbd>
              Di chuyển
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
                Enter
              </kbd>
              Mở ngay
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
                Esc
              </kbd>
              Đóng
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OfflineVaultStatusPill />
            <button
              type="button"
              onClick={toggleAccent}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-extrabold text-slate-700 transition hover:border-indigo-300 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
            >
              Giọng: {accent === 'en-GB' ? '🇬🇧 UK (en-GB)' : '🇺🇸 US (en-US)'}
            </button>
            <span className="hidden font-semibold text-emerald-600 sm:inline dark:text-emerald-300">
              Ctrl+K · Không dấu
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

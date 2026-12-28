export type HubId = 'learn' | 'practice' | 'games' | 'explore';

export type HubAccentTone = 'emerald' | 'sky' | 'indigo' | 'amber' | 'rose';

export type HubIconName =
  | 'Atom'
  | 'Award'
  | 'Blocks'
  | 'BookOpen'
  | 'CheckSquare'
  | 'Compass'
  | 'Crosshair'
  | 'Disc3'
  | 'Ear'
  | 'Eye'
  | 'FileCheck2'
  | 'FileSearch'
  | 'FileText'
  | 'Film'
  | 'Gamepad2'
  | 'Gavel'
  | 'GitBranch'
  | 'Globe'
  | 'GraduationCap'
  | 'Grid3X3'
  | 'Hash'
  | 'Headphones'
  | 'Landmark'
  | 'Layers'
  | 'Lightbulb'
  | 'MessageCircle'
  | 'MessageSquare'
  | 'Mic'
  | 'Music'
  | 'Newspaper'
  | 'Palette'
  | 'PenLine'
  | 'Puzzle'
  | 'Quote'
  | 'Radio'
  | 'RotateCcw'
  | 'ScanLine'
  | 'Search'
  | 'Sparkles'
  | 'Sprout'
  | 'Swords'
  | 'Target'
  | 'Telescope'
  | 'Timer'
  | 'Users'
  | 'Waves'
  | 'Wrench'
  | 'Zap';

export interface HubToolItem {
  id: string;
  hub: HubId;
  category: string;
  subGroup?: 'dynamic-grammar';
  title: string;
  whenToUseVi: string;
  href: string;
  iconName: HubIconName;
  accentTone: HubAccentTone;
  cefrRange: string;
  estimatedMinutes: number;
  keywords: readonly string[];
}

export function normalizeVietnameseSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Single Zero-404 registry of every real feature route across all 4 Hubs:
 * /learn, /practice, /games, and /explore.
 */
export const HUB_CATALOG: ReadonlyArray<HubToolItem> = [
  // ───────────────────────────────────────────────────────────────────────────
  // HUB 1: /learn — Lộ Trình Học (Cốt lõi · Đánh giá)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'learn-mindmap',
    hub: 'learn',
    category: 'core',
    title: 'Cây Từ Vựng Mindmap',
    whenToUseVi: 'Khi muốn học từ theo 8 nhánh chủ đề lớn và 114 bộ từ chuẩn CEFR.',
    href: '/mindmap',
    iconName: 'GitBranch',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 10,
    keywords: ['cay tu vung', 'mindmap', 'chu de', 'tu vung', 'vocabulary'],
  },
  {
    id: 'learn-flashcards',
    hub: 'learn',
    category: 'core',
    title: 'Flashcards & Audio Commute',
    whenToUseVi: 'Khi ôn lật thẻ 3D, nghe chép chính tả hoặc nghe thụ động rảnh tay.',
    href: '/flashcards',
    iconName: 'Layers',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 8,
    keywords: ['flashcard', 'bo the', 'on tap', 'audio commute', 'dictation', 'sm2', 'fsrs'],
  },
  {
    id: 'learn-reading',
    hub: 'learn',
    category: 'core',
    title: 'Bài Đọc A1–C2 & Dictation',
    whenToUseVi: 'Khi luyện đọc hiểu song ngữ, chạm tra nghĩa từng từ và điền khuyết nghe.',
    href: '/reading',
    iconName: 'BookOpen',
    accentTone: 'sky',
    cefrRange: 'A1–C2',
    estimatedMinutes: 10,
    keywords: ['bai doc', 'reading', 'doc hieu', 'song ngu', 'dictation'],
  },
  {
    id: 'learn-grammar',
    hub: 'learn',
    category: 'core',
    title: 'Kho Ngữ Pháp 116+ Chủ Điểm',
    whenToUseVi: 'Khi cần học bài bản công thức, lỗi hay sai và bài tập ngữ pháp từ A1–C2.',
    href: '/grammar',
    iconName: 'GraduationCap',
    accentTone: 'indigo',
    cefrRange: 'A1–C2',
    estimatedMinutes: 12,
    keywords: ['ngu phap', 'grammar', 'cong thuc', 'chu diem', 'GR-'],
  },
  {
    id: 'learn-grammar-shorts',
    hub: 'learn',
    category: 'core',
    title: 'Grammar Shorts 60 Giây',
    whenToUseVi: 'Khi chỉ có 1–2 phút và muốn nắm nhanh 1 điểm ngữ pháp kèm câu hỏi nhỏ.',
    href: '/grammar/shorts',
    iconName: 'Zap',
    accentTone: 'indigo',
    cefrRange: 'A1–C2',
    estimatedMinutes: 3,
    keywords: ['grammar shorts', 'ngu phap nhanh', '60 giay', 'on nhanh'],
  },
  {
    id: 'learn-quiz',
    hub: 'learn',
    category: 'assessment',
    title: 'Tạo Đề Kiểm Tra Từ Vựng',
    whenToUseVi: 'Khi muốn kiểm tra độ thuộc từ của 1 bộ thẻ với 4 dạng câu hỏi và giải thích.',
    href: '/quiz',
    iconName: 'CheckSquare',
    accentTone: 'amber',
    cefrRange: 'A1–C2',
    estimatedMinutes: 10,
    keywords: ['quiz', 'bai test', 'kiem tra', 'trac nghiem', 'dien tu'],
  },
  {
    id: 'learn-review-mistakes',
    hub: 'learn',
    category: 'assessment',
    title: 'Ôn Lỗi Sai Trọng Tâm',
    whenToUseVi: 'Khi muốn chữa dứt điểm các từ và câu vừa làm sai cùng phân tích điểm yếu.',
    href: '/review-mistakes',
    iconName: 'RotateCcw',
    accentTone: 'rose',
    cefrRange: 'A1–C2',
    estimatedMinutes: 5,
    keywords: ['loi sai', 'mistakes', 'review mistakes', 'chua bai', 'diem yeu'],
  },
  {
    id: 'learn-placement',
    hub: 'learn',
    category: 'assessment',
    title: 'Kiểm Tra Trình Độ 3 Phút',
    whenToUseVi: 'Khi mới bắt đầu hoặc muốn đo lại bậc CEFR A1–C2 để nhận lộ trình đề xuất.',
    href: '/placement-test',
    iconName: 'Compass',
    accentTone: 'amber',
    cefrRange: 'A1–C2',
    estimatedMinutes: 4,
    keywords: ['placement', 'kiem tra trinh do', 'cefr', 'test dau vao'],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // HUB 2: /practice — Thực Hành Theo Nhu Cầu
  // Categories: real-listening | speaking | reading-writing | grammar-fixes | exam-prep
  // ───────────────────────────────────────────────────────────────────────────
  // 2A. Nghe đời thực (real-listening)
  {
    id: 'practice-numbers-lab',
    hub: 'practice',
    category: 'real-listening',
    title: 'Trạm Nghe Số & Ngày Tháng',
    whenToUseVi: 'Khi hay nhầm 13/30, giá tiền, ngày tháng năm và số điện thoại tốc độ nhanh.',
    href: '/numbers-lab',
    iconName: 'Hash',
    accentTone: 'sky',
    cefrRange: 'A1–B2',
    estimatedMinutes: 6,
    keywords: ['nghe so', 'numbers', 'ngay thang', 'teen ty', 'tien te', 'listening'],
  },
  {
    id: 'practice-pa-simulator',
    hub: 'practice',
    category: 'real-listening',
    title: 'Loa Sân Bay & Nhà Ga (PA)',
    whenToUseVi: 'Khi luyện nghe thông báo đổi cổng bay, giờ tàu có tiếng vang và tạp âm sảnh.',
    href: '/pa-simulator',
    iconName: 'Radio',
    accentTone: 'sky',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['loa san bay', 'nha ga', 'pa simulator', 'thong bao', 'nghe doi thuc'],
  },
  {
    id: 'practice-shadow-cinema',
    hub: 'practice',
    category: 'real-listening',
    title: 'Rạp Phim Shadowing Cục Bộ',
    whenToUseVi: 'Khi muốn nhại giọng theo video/audio + phụ đề .srt/.vtt có sẵn trên máy bạn.',
    href: '/shadow-cinema',
    iconName: 'Film',
    accentTone: 'sky',
    cefrRange: 'A2–C2',
    estimatedMinutes: 15,
    keywords: ['shadowing', 'phim', 'srt', 'vtt', 'video', 'phu de', 'cinema'],
  },
  {
    id: 'practice-connected-speech',
    hub: 'practice',
    category: 'real-listening',
    title: 'Biến Hình Nối Âm (Morph)',
    whenToUseVi: 'Khi nghe người bản xứ nói nhanh bị "nuốt chữ" và muốn soi cách nối âm UK/US.',
    href: '/connected-speech',
    iconName: 'Waves',
    accentTone: 'sky',
    cefrRange: 'A2–C1',
    estimatedMinutes: 7,
    keywords: ['noi am', 'nuot am', 'connected speech', 'morph', 'gonna', 'wanna'],
  },
  {
    id: 'practice-accent-atlas',
    hub: 'practice',
    category: 'real-listening',
    title: 'Bản Đồ Giọng Tiếng Anh Thế Giới',
    whenToUseVi: 'Khám phá 6 vùng giọng Anh, Mỹ, Úc, Ireland, Ấn Độ, Canada và đoán vùng miền qua từ địa phương.',
    href: '/accent-atlas',
    iconName: 'Globe',
    accentTone: 'sky',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['accent atlas', 'ban do giong', 'anh my uc', 'ireland', 'an do', 'canada', 'slang'],
  },

  // 2B. Luyện nói (speaking)
  {
    id: 'practice-speaking',
    hub: 'practice',
    category: 'speaking',
    title: 'Luyện Phát Âm & Nhịp Ngữ Điệu',
    whenToUseVi: 'Khi luyện nhại câu, câu xoắn lưỡi và xem biểu đồ trọng âm lên xuống tự nhiên.',
    href: '/speaking',
    iconName: 'Mic',
    accentTone: 'emerald',
    cefrRange: 'A1–C1',
    estimatedMinutes: 8,
    keywords: ['speaking', 'luyen noi', 'phat am', 'ngu dieu', 'tongue twister'],
  },
  {
    id: 'practice-ipa-lab',
    hub: 'practice',
    category: 'speaking',
    title: 'Phòng 44 Âm IPA & Radar Âm Cuối',
    whenToUseVi: 'Khi muốn chuẩn hóa từng âm IPA, phân biệt Minimal Pairs và luyện bật âm cuối.',
    href: '/ipa-lab',
    iconName: 'Ear',
    accentTone: 'emerald',
    cefrRange: 'A1–B2',
    estimatedMinutes: 8,
    keywords: ['ipa', '44 am', 'minimal pairs', 'am cuoi', 'radar', 'chu cam'],
  },
  {
    id: 'practice-roleplay',
    hub: 'practice',
    category: 'speaking',
    title: 'Hội Thoại Phân Nhánh Thực Chiến',
    whenToUseVi: 'Khi thực hành phản xạ đối đáp ở sân bay, khách sạn, quán cà phê và phỏng vấn.',
    href: '/roleplay',
    iconName: 'MessageSquare',
    accentTone: 'emerald',
    cefrRange: 'A1–B2',
    estimatedMinutes: 8,
    keywords: ['hoi thoai', 'roleplay', 'giao tiep', 'san bay', 'phong van'],
  },
  {
    id: 'practice-interview-sim',
    hub: 'practice',
    category: 'speaking',
    title: 'Phòng Tập Phỏng Vấn & Pitch 60s',
    whenToUseVi: 'Khi luyện trả lời 28 câu phỏng vấn theo khung STAR 60–120s kèm cảm biến WPM & từ đệm.',
    href: '/interview-sim',
    iconName: 'Mic',
    accentTone: 'emerald',
    cefrRange: 'B1–C1',
    estimatedMinutes: 8,
    keywords: ['phong van', 'interview', 'star', 'elevator pitch', 'wpm', 'filler word', 'thuyet trinh'],
  },

  // 2C. Đọc & Viết (reading-writing)
  {
    id: 'practice-my-reader',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Đọc Văn Bản Tự Nhập (My Reader)',
    whenToUseVi: 'Khi muốn dán bài báo, email hoặc file .txt/.srt của riêng bạn để quét CEFR.',
    href: '/my-reader',
    iconName: 'FileText',
    accentTone: 'indigo',
    cefrRange: 'A2–C2',
    estimatedMinutes: 10,
    keywords: ['my reader', 'tu nhap', 'dan van ban', 'bai bao', 'quet cefr'],
  },
  {
    id: 'practice-journal',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Nhật Ký Viết Ngắn & Time Capsule',
    whenToUseVi: 'Khi luyện viết 3–5 câu mỗi ngày lồng ghép từ đang học và gửi thư cho tương lai.',
    href: '/journal',
    iconName: 'PenLine',
    accentTone: 'indigo',
    cefrRange: 'A2–C1',
    estimatedMinutes: 7,
    keywords: ['nhat ky', 'journal', 'luyen viet', 'writing', 'time capsule'],
  },
  {
    id: 'practice-essay-studio',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Xưởng Viết Luận & IELTS Writing',
    whenToUseVi: 'Khi luyện viết Task 1 biểu đồ & Task 2 học thuật có soi AWL, TTR, Stance và Vietlish.',
    href: '/essay-studio',
    iconName: 'FileCheck2',
    accentTone: 'emerald',
    cefrRange: 'B1–C1',
    estimatedMinutes: 25,
    keywords: ['ielts writing', 'essay', 'viet luan', 'task 1', 'task 2', 'awl', 'hedging'],
  },
  {
    id: 'practice-email-clinic',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Phòng Khám Email Công Sở',
    whenToUseVi: 'Khi cần viết email công sở khéo léo, đo 2 trục Thẳng thắn ↔ Khéo léo và sửa lỗi gắt/slang.',
    href: '/email-clinic',
    iconName: 'FileText',
    accentTone: 'sky',
    cefrRange: 'B1–C1',
    estimatedMinutes: 8,
    keywords: ['email', 'cong so', 'business email', 'lich su', 'follow up', 'nhac deadline'],
  },
  {
    id: 'practice-linter',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Kính Lúp Bắt Lỗi Vietlish',
    whenToUseVi: 'Khi viết tiếng Anh hay dịch từng chữ từ tiếng Việt và cần sửa tự nhiên 1 chạm.',
    href: '/linter',
    iconName: 'Search',
    accentTone: 'rose',
    cefrRange: 'A2–C1',
    estimatedMinutes: 6,
    keywords: ['vietlish', 'linter', 'sua loi viet', 'dien dat tu nhien'],
  },
  {
    id: 'practice-headlines',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Giải Mã Tiêu Đề Báo (Headlinese)',
    whenToUseVi: 'Khi đọc báo BBC/Reuters thấy tiêu đề rút gọn lạ mắt và muốn hiểu đúng bản chất.',
    href: '/headlines',
    iconName: 'Newspaper',
    accentTone: 'indigo',
    cefrRange: 'B1–C2',
    estimatedMinutes: 6,
    keywords: ['tieu de bao', 'headlines', 'headlinese', 'doc bao', 'tin tuc'],
  },
  {
    id: 'practice-realia-lab',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Phòng Giải Mã "Đồ Thật" (Realia)',
    whenToUseVi: 'Khi luyện đọc thực đơn, nhãn thuốc, biển báo, ký hiệu giặt ủi và tin tuyển dụng.',
    href: '/realia-lab',
    iconName: 'FileSearch',
    accentTone: 'sky',
    cefrRange: 'A2–B2',
    estimatedMinutes: 7,
    keywords: ['realia', 'do that', 'menu', 'nhan thuoc', 'bien bao'],
  },
  {
    id: 'practice-register-dj',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Bàn Trộn Văn Phong (Register DJ)',
    whenToUseVi: 'Khi cần chuyển 1 ý giữa 3 mức Thân mật ⇄ Công sở ⇄ Trang trọng học thuật.',
    href: '/register-dj',
    iconName: 'Disc3',
    accentTone: 'indigo',
    cefrRange: 'B1–C2',
    estimatedMinutes: 6,
    keywords: ['van phong', 'register', 'formal', 'casual', 'email cong so'],
  },
  {
    id: 'practice-subtext-lab',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Máy Đọc Vị Mỉa Mai & Ẩn Ý',
    whenToUseVi: 'Khi muốn nhận ra phép lịch sự ngầm và câu nói mỉa mai kiểu Anh–Anh & Anh–Mỹ.',
    href: '/subtext-lab',
    iconName: 'Eye',
    accentTone: 'amber',
    cefrRange: 'B2–C2',
    estimatedMinutes: 7,
    keywords: ['mia mai', 'subtext', 'an y', 'lich su ngam', 'sarcasm'],
  },
  {
    id: 'practice-punctuation-lab',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Dấu Câu Đổi Nghĩa',
    whenToUseVi: 'Khi muốn tránh hiểu nhầm do thiếu dấu phẩy, chấm phẩy hoặc dùng sai ngoặc kép.',
    href: '/punctuation-lab',
    iconName: 'Quote',
    accentTone: 'amber',
    cefrRange: 'B1–C1',
    estimatedMinutes: 5,
    keywords: ['dau cau', 'punctuation', 'dau phay', 'oxford comma', 'scare quotes'],
  },
  {
    id: 'practice-drills',
    hub: 'practice',
    category: 'reading-writing',
    title: 'Sân Tập Phản Xạ (V1–V2–V3 & Email)',
    whenToUseVi: 'Khi cần rèn tốc độ 60s động từ bất quy tắc, họ từ và khung câu email công việc.',
    href: '/drills',
    iconName: 'Zap',
    accentTone: 'emerald',
    cefrRange: 'A2–B2',
    estimatedMinutes: 5,
    keywords: ['drills', 'phan xa', 'bat quy tac', 'v1 v2 v3', 'ho tu', 'email'],
  },

  // 2D. Trị lỗi ngữ pháp — subGroup: 'dynamic-grammar' (Ngữ pháp động)
  {
    id: 'practice-syntax-lab',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Máy X-Quang Câu (Syntax Lab)',
    whenToUseVi: 'Nhìn khối câu trượt trực quan khi đổi chủ động ⇄ bị động, câu chẻ và đảo ngữ.',
    href: '/syntax-lab',
    iconName: 'ScanLine',
    accentTone: 'indigo',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['syntax', 'x-quang', 'bi dong', 'dao ngu', 'cau che', 'bien hinh cau'],
  },
  {
    id: 'practice-tense-map',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Dòng Thời Gian 12 Thì (Tense Map)',
    whenToUseVi: 'Phân biệt sắc thái 12 thì tiếng Anh bằng trục thời gian và so sánh cặp dễ nhầm.',
    href: '/tense-map',
    iconName: 'Telescope',
    accentTone: 'indigo',
    cefrRange: 'A1–C1',
    estimatedMinutes: 8,
    keywords: ['tense map', '12 thi', 'dong thoi gian', 'present perfect', 'past simple'],
  },
  {
    id: 'practice-phrasal-reactor',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Lò Phản Ứng Phrasal Verbs',
    whenToUseVi: 'Ghép 12 động từ gốc với giới từ và kiểm tra quy tắc tách vị trí đại từ.',
    href: '/phrasal-reactor',
    iconName: 'Atom',
    accentTone: 'emerald',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['phrasal verbs', 'cum dong tu', 'phrasal reactor', 'get', 'take', 'put'],
  },
  {
    id: 'practice-modifier-oops',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Xưởng "Hiểu Nhầm Tai Hại" (Modifier Oops)',
    whenToUseVi: 'Sửa lỗi bổ ngữ đặt sai vị trí gây cười và trượt chữ "only" xem nghĩa đổi ra sao.',
    href: '/modifier-oops',
    iconName: 'Wrench',
    accentTone: 'rose',
    cefrRange: 'B1–C1',
    estimatedMinutes: 6,
    keywords: ['modifier', 'bo ngu', 'only', 'hieu nham', 'dangling modifier'],
  },
  {
    id: 'practice-preposition-compass',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'La Bàn Giới Từ & Nhiệt Kế Tính Từ',
    whenToUseVi: 'Hộp cát không gian in/on/at và thang đo khi nào dùng very hay absolutely.',
    href: '/preposition-compass',
    iconName: 'Compass',
    accentTone: 'sky',
    cefrRange: 'A1–B2',
    estimatedMinutes: 7,
    keywords: ['gioi tu', 'preposition', 'in on at', 'nhiet ke tinh tu', 'very absolutely'],
  },
  {
    id: 'practice-noun-lab',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Máy Bung Cụm Danh Từ (Noun Lab)',
    whenToUseVi: 'Làm chủ trật tự tính từ OSASCOMP, bẫy trạng từ và gỡ cụm danh từ dài học thuật.',
    href: '/noun-lab',
    iconName: 'Layers',
    accentTone: 'indigo',
    cefrRange: 'B1–C2',
    estimatedMinutes: 7,
    keywords: ['noun lab', 'cum danh tu', 'osascomp', 'trat tu tu', 'head noun'],
  },
  {
    id: 'practice-verb-patterns',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Mê Cung To-V hay V-ing',
    whenToUseVi: 'Bật công tắc 2 chiều xem 8 động từ đổi hẳn nghĩa, sửa bẫy Vietlish và thể truyền khiến.',
    href: '/verb-patterns',
    iconName: 'GitBranch',
    accentTone: 'emerald',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['verb patterns', 'to v', 'v ing', 'gerund', 'infinitive', 'causative', 'remember stop try'],
  },
  {
    id: 'practice-reported-studio',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Trạm Câu Gián Tiếp (Reported Speech)',
    whenToUseVi: 'Lùi thì màu hóa từng từ, giữ trật tự câu hỏi gián tiếp và nâng cấp chữ "said" bằng 28 động từ đắt giá.',
    href: '/reported-studio',
    iconName: 'MessageSquare',
    accentTone: 'indigo',
    cefrRange: 'A2–C1',
    estimatedMinutes: 8,
    keywords: ['reported speech', 'cau gian tiep', 'backshift', 'lui thi', 'reporting verbs', 'said'],
  },
  {
    id: 'practice-what-if-lab',
    hub: 'practice',
    category: 'grammar-fixes',
    subGroup: 'dynamic-grammar',
    title: 'Đa Vũ Trụ Điều Kiện & Nuối Tiếc',
    whenToUseVi: 'So sánh Thực tại vs Giả định cho 6 loại câu If, bật đảo ngữ C1–C2 và phân biệt needn’t have done.',
    href: '/what-if-lab',
    iconName: 'Sparkles',
    accentTone: 'amber',
    cefrRange: 'A2–C2',
    estimatedMinutes: 8,
    keywords: ['conditional', 'cau dieu kien', 'if', 'mixed conditional', 'dao ngu', 'wish', 'neednt have'],
  },

  // 2E. Ôn thi (exam-prep)
  {
    id: 'practice-mock-exams',
    hub: 'practice',
    category: 'exam-prep',
    title: 'Phòng Thi Thử Chia Đôi Màn Hình',
    whenToUseVi: 'Khi luyện nhịp làm đề 15 phút theo giao diện KET/PET/FCE/IELTS/TOEIC/VSTEP.',
    href: '/mock-exams',
    iconName: 'FileCheck2',
    accentTone: 'amber',
    cefrRange: 'A2–C1',
    estimatedMinutes: 15,
    keywords: ['thi thu', 'mock exam', 'ielts', 'toeic', 'vstep', 'ket', 'pet', 'fce'],
  },
  {
    id: 'practice-timebox',
    hub: 'practice',
    category: 'exam-prep',
    title: 'Học Theo Quỹ Thời Gian (5/12/25p)',
    whenToUseVi: 'Khi bận rộn và cần tự ghép chuỗi bài ôn gọn vừa khít đúng số phút bạn có.',
    href: '/timebox',
    iconName: 'Timer',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 12,
    keywords: ['timebox', 'quy thoi gian', '5 phut', '12 phut', '25 phut', 'playlist'],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // HUB 3: /games — Trò Chơi Ngôn Ngữ
  // Categories: reflex | strategy-trivia | story
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'game-target-range',
    hub: 'games',
    category: 'reflex',
    title: 'Bắn Mục Tiêu Từ Vựng',
    whenToUseVi: 'Ôn từ nhanh 45s/câu hoặc chế độ Tử Thần 15s kèm vật phẩm và nhạc nền thích ứng.',
    href: '/games/target-range',
    iconName: 'Crosshair',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 5,
    keywords: ['ban muc tieu', 'target range', 'phan xa', 'sudden death', 'combo'],
  },
  {
    id: 'game-word-rain',
    hub: 'games',
    category: 'reflex',
    title: 'Mưa Từ Vũ Trụ (Word Rain)',
    whenToUseVi: 'Gõ nhanh chính tả tiếng Anh để bắn tia laser chặn các từ đang rơi theo làn sóng.',
    href: '/games/word-rain',
    iconName: 'Zap',
    accentTone: 'sky',
    cefrRange: 'A1–C1',
    estimatedMinutes: 5,
    keywords: ['mua tu', 'word rain', 'go nhanh', 'chinh ta', 'laser'],
  },
  {
    id: 'game-sentence-builder',
    hub: 'games',
    category: 'reflex',
    title: 'Ghép Câu Siêu Tốc',
    whenToUseVi: 'Sắp xếp các mảnh từ thành câu tiếng Anh đúng trật tự ngữ pháp dưới áp lực thời gian.',
    href: '/games/sentence-builder',
    iconName: 'Puzzle',
    accentTone: 'indigo',
    cefrRange: 'A1–B2',
    estimatedMinutes: 5,
    keywords: ['ghep cau', 'sentence builder', 'trat tu cau', 'sap xep'],
  },
  {
    id: 'game-confusable-words',
    hub: 'games',
    category: 'reflex',
    title: 'Cặp Từ Dễ Nhầm Lẫn',
    whenToUseVi: 'Phân biệt nhanh các cặp từ hay sai như affect/effect, borrow/lend, say/tell.',
    href: '/games/confusable-words',
    iconName: 'Sparkles',
    accentTone: 'amber',
    cefrRange: 'A2–C1',
    estimatedMinutes: 4,
    keywords: ['tu de nham', 'confusable words', 'affect effect', 'borrow lend'],
  },
  {
    id: 'game-duel',
    hub: 'games',
    category: 'reflex',
    title: 'Đối Kháng 1v1 Ngang Hàng',
    whenToUseVi: 'Tạo mã phòng 4 ký tự đấu trực tiếp với bạn bè hoặc đấu tập cùng Bot phản xạ.',
    href: '/duel',
    iconName: 'Swords',
    accentTone: 'rose',
    cefrRange: 'A2–C1',
    estimatedMinutes: 6,
    keywords: ['doi khang', 'duel', '1v1', 'word bomb', 'p2p', 'webrtc'],
  },
  {
    id: 'game-grammar-auction',
    hub: 'games',
    category: 'strategy-trivia',
    title: 'Sàn Đấu Giá Ngữ Pháp ($10K)',
    whenToUseVi: 'Đặt cược nhận diện 58 câu Hàng Thật chuẩn xác và Hàng Giả dính bẫy kinh điển.',
    href: '/games/grammar-auction',
    iconName: 'Gavel',
    accentTone: 'amber',
    cefrRange: 'B1–C2',
    estimatedMinutes: 8,
    keywords: ['dau gia', 'grammar auction', 'bay ngu phap', 'dat cuoc'],
  },
  {
    id: 'game-party-quiz',
    hub: 'games',
    category: 'strategy-trivia',
    title: 'Phòng Chơi Nhóm Party Quiz (3–12 Người)',
    whenToUseVi: 'Tạo mã phòng 4 ký tự thi trắc nghiệm tốc độ kiểu Kahoot cùng bạn bè hoặc 3 Bot luyện tập.',
    href: '/party-quiz',
    iconName: 'Users',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 6,
    keywords: ['party quiz', 'kahoot', 'choi nhom', 'phong choi', 'realtime', 'multiplayer', 'bot'],
  },
  {
    id: 'game-crossword',
    hub: 'games',
    category: 'strategy-trivia',
    title: 'Ô Chữ Từ Vựng Tự Động (A4)',
    whenToUseVi: 'Tự xếp ô chữ từ bộ thẻ bạn chọn và hỗ trợ in ra giấy A4 gọn đẹp.',
    href: '/games/crossword',
    iconName: 'Grid3X3',
    accentTone: 'indigo',
    cefrRange: 'A1–C1',
    estimatedMinutes: 8,
    keywords: ['o chu', 'crossword', 'in a4', 'giai o chu'],
  },
  {
    id: 'game-idiom-puns',
    hub: 'games',
    category: 'strategy-trivia',
    title: 'Đuổi Hình Bắt Thành Ngữ',
    whenToUseVi: 'Đoán 35 thành ngữ tiếng Anh qua tranh nghĩa đen hài hước và sưu tầm Sổ Sticker.',
    href: '/games/idiom-puns',
    iconName: 'Palette',
    accentTone: 'rose',
    cefrRange: 'B1–C1',
    estimatedMinutes: 6,
    keywords: ['duoi hinh', 'thanh ngu', 'idiom', 'sticker'],
  },
  {
    id: 'game-trivia',
    hub: 'games',
    category: 'strategy-trivia',
    title: 'Đố Vui "Hôm Nay Mới Biết"',
    whenToUseVi: 'Thử sức với 40 sự thật kỳ quặc về nguồn gốc từ vựng và văn hóa tiếng Anh.',
    href: '/games/trivia',
    iconName: 'Lightbulb',
    accentTone: 'amber',
    cefrRange: 'A2–C1',
    estimatedMinutes: 5,
    keywords: ['do vui', 'trivia', 'su that ky quac', 'fun facts'],
  },
  {
    id: 'game-mystery',
    hub: 'games',
    category: 'story',
    title: 'Trinh Thám Ngữ Pháp (3 Vụ Án)',
    whenToUseVi: 'Nhập vai thám tử soi mâu thuẫn thì và lời khai tiếng Anh để tìm thủ phạm.',
    href: '/mystery',
    iconName: 'FileSearch',
    accentTone: 'indigo',
    cefrRange: 'B1–C1',
    estimatedMinutes: 10,
    keywords: ['trinh tham', 'mystery', 'vu an', 'tham tu', 'visual novel'],
  },
  {
    id: 'game-quest-story',
    hub: 'games',
    category: 'story',
    title: 'Phiêu Lưu Sống Còn Text-RPG',
    whenToUseVi: 'Sinh tồn qua 6 kết cục tại London & Manhattan bằng cách chọn câu tiếng Anh đúng.',
    href: '/quest-story',
    iconName: 'Compass',
    accentTone: 'emerald',
    cefrRange: 'A2–B2',
    estimatedMinutes: 12,
    keywords: ['phieu luu', 'quest story', 'rpg', 'text rpg', 'london', 'manhattan'],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // HUB 4: /explore — Không Gian & Tiện Ích
  // Categories: spaces | culture-utilities
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'explore-galaxy',
    hub: 'explore',
    category: 'spaces',
    title: 'Vũ Trụ Từ Vựng (Galaxy)',
    whenToUseVi: 'Du hành qua 8 chòm sao từ vựng trên bầu trời sao tương tác và ôn thẻ trực tiếp.',
    href: '/galaxy',
    iconName: 'Sparkles',
    accentTone: 'indigo',
    cefrRange: 'A1–C2',
    estimatedMinutes: 8,
    keywords: ['vu tru', 'galaxy', 'chom sao', 'tu vung'],
  },
  {
    id: 'explore-palace',
    hub: 'explore',
    category: 'spaces',
    title: 'Lâu Đài Trí Nhớ 3D',
    whenToUseVi: 'Ghi nhớ từ vựng bằng phương pháp gắn vị trí trong 8 căn phòng 3D trực quan.',
    href: '/palace',
    iconName: 'Landmark',
    accentTone: 'indigo',
    cefrRange: 'A2–C2',
    estimatedMinutes: 10,
    keywords: ['lau dai', 'memory palace', '3d', 'method of loci'],
  },
  {
    id: 'explore-study-room',
    hub: 'explore',
    category: 'spaces',
    title: 'Phòng Tự Học Đa Âm Thanh',
    whenToUseVi: 'Trộn 6 kênh mưa rơi, lửa trại, quán cà phê, Lo-Fi và đồng hồ Pomodoro xuyên trang.',
    href: '/study-room',
    iconName: 'Headphones',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 25,
    keywords: ['phong tu hoc', 'study room', 'pomodoro', 'am thanh nen', 'lofi', 'mua roi'],
  },
  {
    id: 'explore-beat-lab',
    hub: 'explore',
    category: 'culture-utilities',
    title: 'Phòng Rap Từ Vựng (Beat Lab)',
    whenToUseVi: 'Đọc nối nhịp động từ bất quy tắc và phrasal verbs trên nền beat Boom-Bap/Lo-Fi.',
    href: '/beat-lab',
    iconName: 'Music',
    accentTone: 'amber',
    cefrRange: 'A2–B2',
    estimatedMinutes: 6,
    keywords: ['rap', 'beat lab', 'nhhip dieu', 'boom bap', 'lofi'],
  },
  {
    id: 'explore-chat-stories',
    hub: 'explore',
    category: 'culture-utilities',
    title: 'Truyện Kịch Tính Dạng Tin Nhắn',
    whenToUseVi: 'Đọc 8 mẩu truyện 2 phút kiểu tin nhắn đời thường, chạm lật câu chuẩn và lưu từ.',
    href: '/chat-stories',
    iconName: 'MessageCircle',
    accentTone: 'sky',
    cefrRange: 'A2–C1',
    estimatedMinutes: 5,
    keywords: ['truyen tin nhan', 'chat stories', 'doc giai tri', 'hoi thoai'],
  },
  {
    id: 'explore-roots',
    hub: 'explore',
    category: 'culture-utilities',
    title: 'Cỗ Máy Gốc Từ (Etymology LEGO)',
    whenToUseVi: 'Ghép tiền tố, gốc từ Latin/Hy Lạp và hậu tố để tự suy nghĩa hàng chục từ học thuật.',
    href: '/roots',
    iconName: 'Blocks',
    accentTone: 'rose',
    cefrRange: 'B1–C2',
    estimatedMinutes: 8,
    keywords: ['goc tu', 'roots', 'etymology', 'lego', 'tien to', 'hau to'],
  },
  {
    id: 'explore-cat-garden',
    hub: 'explore',
    category: 'culture-utilities',
    title: 'Khu Vườn Tiến Hóa Mèo Đồng Hành',
    whenToUseVi: 'Nuôi Mèo tiến hóa từ A1 lên C2 và đổi Cá Thưởng từ tiến độ học để trang trí căn phòng.',
    href: '/cat-garden',
    iconName: 'Sprout',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 4,
    keywords: ['cat garden', 'khu vuon meo', 'meo dong hanh', 'ca thuong', 'trang tri phong'],
  },
  {
    id: 'explore-weekly-wrapped',
    hub: 'explore',
    category: 'culture-utilities',
    title: 'Tổng Kết Tuần PNG & Hồ Sơ',
    whenToUseVi: 'Xuất thẻ thành tích tuần dạng ảnh PNG, tải phiếu Anki/A4 và xem biểu đồ 365 ngày.',
    href: '/profile',
    iconName: 'Award',
    accentTone: 'emerald',
    cefrRange: 'A1–C2',
    estimatedMinutes: 3,
    keywords: ['tong ket tuan', 'weekly wrapped', 'png', 'ho so', 'heatmap', 'anki'],
  },
];

export function getHubTools(hub: HubId): HubToolItem[] {
  return HUB_CATALOG.filter((item) => item.hub === hub);
}

export function getHubToolById(id: string): HubToolItem | undefined {
  return HUB_CATALOG.find((item) => item.id === id);
}

export function getHubToolByHref(href: string): HubToolItem | undefined {
  return HUB_CATALOG.find((item) => item.href === href);
}

export function searchHubCatalog(query: string, hub?: HubId): HubToolItem[] {
  const normalized = normalizeVietnameseSearch(query);
  const pool = hub ? getHubTools(hub) : HUB_CATALOG;
  if (!normalized) return [...pool];
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return pool.filter((item) => {
    const haystack = normalizeVietnameseSearch(
      `${item.title} ${item.whenToUseVi} ${item.href} ${item.cefrRange} ${item.keywords.join(' ')}`
    );
    return tokens.every((tok) => haystack.includes(tok));
  });
}

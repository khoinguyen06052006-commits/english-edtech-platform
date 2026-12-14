export type MonthlyMotif =
  | 'minimal'
  | 'fireworks'
  | 'sakura'
  | 'summer'
  | 'autumn'
  | 'halloween'
  | 'harvest'
  | 'winter';

export type ThemePreferenceMode =
  | 'auto'
  | 'minimal'
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12;

export interface MonthlyMeshPalette {
  baseGradient: string;
  orbTopLeft: string;
  orbTopRight: string;
  orbBottomCenter: string;
  headerBorderClass: string;
}

export interface MonthlyThemeConfig {
  id: string;
  month: number | null;
  shortLabel: string;
  seasonName: string;
  seasonBadge: string;
  greeting: string;
  motif: MonthlyMotif;
  emoji: string;
  bannerBgClass: string;
  bannerBorderClass: string;
  badgeClass: string;
  accentTextClass: string;
  pillClass: string;
  ctaClass: string;
  featuredTitle: string;
  featuredSubtitle: string;
  recommendedKeywords: string[];
  meshPalette: MonthlyMeshPalette;
}

const SPRING_TET_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #FFF1F2 0%, #FFFBEB 52%, #ECFDF5 100%)',
  orbTopLeft: 'rgba(251, 113, 133, 0.22)',
  orbTopRight: 'rgba(251, 191, 36, 0.22)',
  orbBottomCenter: 'rgba(52, 211, 153, 0.16)',
  headerBorderClass: 'border-rose-200/70 dark:border-emerald-400/20',
};

const SPRING_BLOOM_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 50%, #FFFDF8 100%)',
  orbTopLeft: 'rgba(74, 222, 128, 0.22)',
  orbTopRight: 'rgba(45, 212, 191, 0.2)',
  orbBottomCenter: 'rgba(244, 114, 182, 0.14)',
  headerBorderClass: 'border-emerald-200/75 dark:border-emerald-400/20',
};

const SUMMER_OCEAN_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #ECFEFF 0%, #E0F2FE 52%, #F0FDF4 100%)',
  orbTopLeft: 'rgba(34, 211, 238, 0.24)',
  orbTopRight: 'rgba(56, 189, 248, 0.24)',
  orbBottomCenter: 'rgba(251, 191, 36, 0.14)',
  headerBorderClass: 'border-cyan-200/75 dark:border-cyan-400/20',
};

const AUTUMN_AMBER_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 48%, #FFF7ED 100%)',
  orbTopLeft: 'rgba(245, 158, 11, 0.22)',
  orbTopRight: 'rgba(251, 146, 60, 0.2)',
  orbBottomCenter: 'rgba(253, 224, 71, 0.18)',
  headerBorderClass: 'border-amber-200/75 dark:border-amber-400/20',
};

const WINTER_XMAS_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #EAF4FF 0%, #ECFDF5 52%, #F3F0FF 100%)',
  orbTopLeft: 'rgba(56, 189, 248, 0.24)',
  orbTopRight: 'rgba(16, 185, 129, 0.22)',
  orbBottomCenter: 'rgba(167, 139, 250, 0.2)',
  headerBorderClass: 'border-sky-200/75 dark:border-emerald-400/20',
};

const MINIMAL_MESH: MonthlyMeshPalette = {
  baseGradient: 'linear-gradient(135deg, #FAF9F7 0%, #F8FAFC 55%, #F0FDF4 100%)',
  orbTopLeft: 'rgba(16, 185, 129, 0.08)',
  orbTopRight: 'rgba(56, 189, 248, 0.08)',
  orbBottomCenter: 'rgba(245, 158, 11, 0.06)',
  headerBorderClass: 'border-slate-200/80 dark:border-white/10',
};

export const MINIMAL_THEME: MonthlyThemeConfig = {
  id: 'minimal',
  month: null,
  shortLabel: 'Tối giản mặc định',
  seasonName: 'Tập trung tối giản',
  seasonBadge: '✨ Chế độ tập trung',
  greeting: 'Không gian học tập tối giản giúp bạn tập trung tối đa vào từ vựng.',
  motif: 'minimal',
  emoji: '✨',
  bannerBgClass: 'bg-white dark:bg-slate-900/65',
  bannerBorderClass: 'border-slate-200/90 dark:border-white/10',
  badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
  accentTextClass: 'text-emerald-600 dark:text-emerald-300',
  pillClass:
    'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800',
  ctaClass: 'border-emerald-700 bg-emerald-500 hover:bg-emerald-600',
  featuredTitle: 'Bộ từ vựng gợi ý cho bạn',
  featuredSubtitle: 'Chọn một bộ thẻ cốt lõi để duy trì nhịp ôn tập đều đặn.',
  recommendedKeywords: ['core', 'daily', 'business', 'ielts'],
  meshPalette: MINIMAL_MESH,
};

export const MONTHLY_THEMES: Record<number, MonthlyThemeConfig> = {
  1: {
    id: 'month-1',
    month: 1,
    shortLabel: 'Tháng 1 · Khởi đầu Tết',
    seasonName: 'Tết & Khởi đầu mới',
    seasonBadge: '🧧 Tháng 1 · Khởi đầu rực rỡ',
    greeting: 'Năm mới mục tiêu mới — mở lì xì từ vựng mỗi ngày để bứt phá!',
    motif: 'fireworks',
    emoji: '🧧',
    bannerBgClass:
      'bg-gradient-to-br from-rose-50/90 via-amber-50/70 to-white dark:from-rose-950/50 dark:via-amber-950/35 dark:to-slate-900/80',
    bannerBorderClass: 'border-rose-200/80 dark:border-rose-400/25',
    badgeClass: 'bg-rose-100/90 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    accentTextClass: 'text-rose-600 dark:text-rose-300',
    pillClass:
      'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30',
    ctaClass: 'border-rose-700 bg-rose-500 hover:bg-rose-600',
    featuredTitle: 'Lì xì từ vựng đầu năm',
    featuredSubtitle: 'Khởi động nhẹ nhàng với từ vựng cốt lõi và giao tiếp hằng ngày.',
    recommendedKeywords: ['core', 'daily', 'giao tiếp', 'cơ bản'],
    meshPalette: SPRING_TET_MESH,
  },
  2: {
    id: 'month-2',
    month: 2,
    shortLabel: 'Tháng 2 · Sắc Xuân & Lì xì',
    seasonName: 'Tết & Khởi đầu mới',
    seasonBadge: '🎆 Tháng 2 · Sắc Xuân rộn ràng',
    greeting: 'Giữ vững Streak đầu xuân, tích lũy vốn từ vững chắc cho cả năm!',
    motif: 'fireworks',
    emoji: '🎆',
    bannerBgClass:
      'bg-gradient-to-br from-amber-50/90 via-rose-50/60 to-white dark:from-amber-950/45 dark:via-rose-950/35 dark:to-slate-900/80',
    bannerBorderClass: 'border-amber-200/90 dark:border-amber-400/25',
    badgeClass: 'bg-amber-100/90 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
    accentTextClass: 'text-rose-600 dark:text-rose-300',
    pillClass:
      'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30',
    ctaClass: 'border-rose-700 bg-rose-500 hover:bg-rose-600',
    featuredTitle: 'Chủ đề nổi bật tháng 2',
    featuredSubtitle: 'Cụm động từ và giao tiếp tự nhiên để mở rộng phản xạ đầu năm.',
    recommendedKeywords: ['phrasal', 'daily', 'core', 'giao tiếp'],
    meshPalette: SPRING_TET_MESH,
  },
  3: {
    id: 'month-3',
    month: 3,
    shortLabel: 'Tháng 3 · Mùa Xuân Anh Đào',
    seasonName: 'Mùa Xuân & Hoa Anh Đào',
    seasonBadge: '🌸 Tháng 3 · Mùa Xuân tươi mới',
    greeting: 'Năng lượng mùa xuân tràn đầy — mỗi thẻ từ mới là một mầm xanh kiến thức!',
    motif: 'sakura',
    emoji: '🌸',
    bannerBgClass:
      'bg-gradient-to-br from-pink-50/85 via-emerald-50/45 to-white dark:from-pink-950/45 dark:via-emerald-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-pink-200/80 dark:border-pink-400/25',
    badgeClass: 'bg-pink-100/90 text-pink-800 dark:bg-pink-500/20 dark:text-pink-200',
    accentTextClass: 'text-pink-600 dark:text-pink-300',
    pillClass:
      'border-pink-200 bg-pink-50 text-pink-800 hover:bg-pink-100 dark:border-pink-400/40 dark:bg-pink-500/20 dark:text-pink-200 dark:hover:bg-pink-500/30',
    ctaClass: 'border-pink-700 bg-pink-500 hover:bg-pink-600',
    featuredTitle: 'Chủ đề nổi bật tháng 3',
    featuredSubtitle: 'Từ vựng giao tiếp đời sống và nền tảng học thuật nhẹ nhàng.',
    recommendedKeywords: ['daily', 'academic', 'ielts', 'core'],
    meshPalette: SPRING_BLOOM_MESH,
  },
  4: {
    id: 'month-4',
    month: 4,
    shortLabel: 'Tháng 4 · Xuân Xanh & Anh Đào',
    seasonName: 'Mùa Xuân & Hoa Anh Đào',
    seasonBadge: '🌱 Tháng 4 · Nở hoa tri thức',
    greeting: 'Hoa anh đào khẽ rơi, còn vốn từ vựng của bạn thì ngày càng nở rộ!',
    motif: 'sakura',
    emoji: '🌱',
    bannerBgClass:
      'bg-gradient-to-br from-emerald-50/75 via-pink-50/60 to-white dark:from-emerald-950/45 dark:via-pink-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-emerald-200/80 dark:border-emerald-400/25',
    badgeClass: 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    accentTextClass: 'text-emerald-600 dark:text-emerald-300',
    pillClass:
      'border-pink-200 bg-pink-50 text-pink-800 hover:bg-pink-100 dark:border-pink-400/40 dark:bg-pink-500/20 dark:text-pink-200 dark:hover:bg-pink-500/30',
    ctaClass: 'border-emerald-700 bg-emerald-500 hover:bg-emerald-600',
    featuredTitle: 'Chủ đề nổi bật tháng 4',
    featuredSubtitle: 'Tăng tốc từ vựng IELTS & Giao tiếp công sở trước mùa hè.',
    recommendedKeywords: ['ielts', 'business', 'academic', 'phrasal'],
    meshPalette: SPRING_BLOOM_MESH,
  },
  5: {
    id: 'month-5',
    month: 5,
    shortLabel: 'Tháng 5 · Chớm Hè Năng Động',
    seasonName: 'Mùa Hè & Du lịch',
    seasonBadge: '🌊 Tháng 5 · Summer Adventure',
    greeting: 'Chào hè rực rỡ — sẵn sàng bộ từ vựng cho những chuyến đi và trải nghiệm mới!',
    motif: 'summer',
    emoji: '🌊',
    bannerBgClass:
      'bg-gradient-to-br from-sky-50/90 via-amber-50/50 to-white dark:from-sky-950/50 dark:via-indigo-950/35 dark:to-slate-900/80',
    bannerBorderClass: 'border-sky-200/90 dark:border-sky-400/25',
    badgeClass: 'bg-sky-100/90 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
    accentTextClass: 'text-sky-600 dark:text-sky-300',
    pillClass:
      'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30',
    ctaClass: 'border-sky-700 bg-sky-500 hover:bg-sky-600',
    featuredTitle: 'Chủ đề nổi bật tháng 5',
    featuredSubtitle: 'Tiếng Anh Du lịch, Sân bay và Giao tiếp thực tế mùa hè.',
    recommendedKeywords: ['travel', 'du lịch', 'hospitality', 'daily'],
    meshPalette: SPRING_BLOOM_MESH,
  },
  6: {
    id: 'month-6',
    month: 6,
    shortLabel: 'Tháng 6 · Hè & Du Lịch',
    seasonName: 'Mùa Hè & Du lịch',
    seasonBadge: '☀️ Tháng 6 · Summer Adventure',
    greeting: 'Nắng hè rực rỡ, giữ nhịp 15 phút Flashcard mỗi ngày trước khi lên đường!',
    motif: 'summer',
    emoji: '☀️',
    bannerBgClass:
      'bg-gradient-to-br from-cyan-50/85 via-orange-50/55 to-white dark:from-cyan-950/50 dark:via-slate-900/75 dark:to-slate-900/80',
    bannerBorderClass: 'border-cyan-200/90 dark:border-cyan-400/25',
    badgeClass: 'bg-orange-100/90 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200',
    accentTextClass: 'text-sky-600 dark:text-sky-300',
    pillClass:
      'border-cyan-200 bg-cyan-50 text-cyan-900 hover:bg-cyan-100 dark:border-cyan-400/40 dark:bg-cyan-500/20 dark:text-cyan-200 dark:hover:bg-cyan-500/30',
    ctaClass: 'border-sky-700 bg-sky-500 hover:bg-sky-600',
    featuredTitle: 'Chủ đề nổi bật tháng 6',
    featuredSubtitle: 'Từ vựng Du lịch & Sân bay giúp bạn tự tin giao tiếp khắp nơi.',
    recommendedKeywords: ['travel', 'du lịch', 'hospitality', 'giao tiếp'],
    meshPalette: SUMMER_OCEAN_MESH,
  },
  7: {
    id: 'month-7',
    month: 7,
    shortLabel: 'Tháng 7 · Biển Xanh & Khám Phá',
    seasonName: 'Mùa Hè & Du lịch',
    seasonBadge: '🏖️ Tháng 7 · Summer Adventure',
    greeting: 'Mùa khám phá thế giới — học tiếng Anh để đi xa hơn mỗi ngày!',
    motif: 'summer',
    emoji: '🏖️',
    bannerBgClass:
      'bg-gradient-to-br from-sky-50/90 via-cyan-50/60 to-white dark:from-sky-950/50 dark:via-cyan-950/35 dark:to-slate-900/80',
    bannerBorderClass: 'border-sky-200/90 dark:border-sky-400/25',
    badgeClass: 'bg-sky-100/90 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200',
    accentTextClass: 'text-sky-600 dark:text-sky-300',
    pillClass:
      'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30',
    ctaClass: 'border-sky-700 bg-sky-500 hover:bg-sky-600',
    featuredTitle: 'Chủ đề nổi bật tháng 7',
    featuredSubtitle: 'Khám phá từ vựng Du lịch & Phản xạ giao tiếp tự nhiên.',
    recommendedKeywords: ['travel', 'du lịch', 'phrasal', 'daily'],
    meshPalette: SUMMER_OCEAN_MESH,
  },
  8: {
    id: 'month-8',
    month: 8,
    shortLabel: 'Tháng 8 · Thu Sang Tựu Trường',
    seasonName: 'Mùa Thu & Tựu trường',
    seasonBadge: '🍂 Tháng 8 · Cozy Autumn Study',
    greeting: 'Mùa tựu trường đến rồi — pha một tách trà ấm và ôn tập thật sâu nhé!',
    motif: 'autumn',
    emoji: '🍂',
    bannerBgClass:
      'bg-gradient-to-br from-amber-50/90 via-orange-50/55 to-white dark:from-amber-950/45 dark:via-orange-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-amber-200/90 dark:border-amber-400/25',
    badgeClass: 'bg-amber-100/90 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    pillClass:
      'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30',
    ctaClass: 'border-amber-700 bg-amber-600 hover:bg-amber-700',
    featuredTitle: 'Chủ đề nổi bật tháng 8',
    featuredSubtitle: 'Từ vựng Học thuật IELTS & Ngữ pháp chuẩn bị cho học kỳ mới.',
    recommendedKeywords: ['academic', 'ielts', 'core', 'vocabulary'],
    meshPalette: SUMMER_OCEAN_MESH,
  },
  9: {
    id: 'month-9',
    month: 9,
    shortLabel: 'Tháng 9 · Thu Vàng Tập Trung',
    seasonName: 'Mùa Thu & Tựu trường',
    seasonBadge: '🍁 Tháng 9 · Cozy Autumn Study',
    greeting: 'Không khí thu dịu nhẹ — thời điểm vàng để bứt tốc IELTS & TOEIC!',
    motif: 'autumn',
    emoji: '🍁',
    bannerBgClass:
      'bg-gradient-to-br from-orange-50/85 via-amber-50/65 to-white dark:from-orange-950/45 dark:via-amber-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-orange-200/80 dark:border-orange-400/25',
    badgeClass: 'bg-orange-100/90 text-orange-900 dark:bg-orange-500/20 dark:text-orange-200',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    pillClass:
      'border-orange-200 bg-orange-50 text-orange-900 hover:bg-orange-100 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30',
    ctaClass: 'border-amber-700 bg-amber-600 hover:bg-amber-700',
    featuredTitle: 'Chủ đề nổi bật tháng 9',
    featuredSubtitle: 'Tập trung từ vựng Học thuật & TOEIC Business.',
    recommendedKeywords: ['ielts', 'toeic', 'academic', 'business'],
    meshPalette: AUTUMN_AMBER_MESH,
  },
  10: {
    id: 'month-10',
    month: 10,
    shortLabel: 'Tháng 10 · Halloween Bí Ẩn',
    seasonName: 'Halloween',
    seasonBadge: '🎃 Tháng 10 · Spooky Vocab Night',
    greeting: 'Đừng để từ vựng C1/C2 làm bạn "hú vía" — chinh phục ngay đêm nay!',
    motif: 'halloween',
    emoji: '🎃',
    bannerBgClass:
      'bg-gradient-to-br from-orange-50/85 via-violet-50/75 to-white dark:from-purple-950/50 dark:via-orange-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-violet-200/80 dark:border-purple-400/25',
    badgeClass: 'bg-violet-100/90 text-violet-900 dark:bg-purple-500/20 dark:text-purple-200',
    accentTextClass: 'text-violet-700 dark:text-purple-300',
    pillClass:
      'border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30',
    ctaClass: 'border-violet-700 bg-violet-600 hover:bg-violet-700',
    featuredTitle: 'Chủ đề nổi bật tháng 10',
    featuredSubtitle: 'Thử thách những từ vựng nâng cao & thành ngữ thú vị.',
    recommendedKeywords: ['c1', 'c2', 'ielts', 'phrasal'],
    meshPalette: AUTUMN_AMBER_MESH,
  },
  11: {
    id: 'month-11',
    month: 11,
    shortLabel: 'Tháng 11 · Tri Ân & Mùa Gặt',
    seasonName: 'Tri ân & Mùa Gặt',
    seasonBadge: '🌾 Tháng 11 · Gratitude & Focus',
    greeting: 'Mùa gặt thành quả — mỗi từ bạn thuộc hôm nay là hạt giống cho tương lai!',
    motif: 'harvest',
    emoji: '🌾',
    bannerBgClass:
      'bg-gradient-to-br from-yellow-50/85 via-orange-50/60 to-white dark:from-amber-950/45 dark:via-orange-950/30 dark:to-slate-900/80',
    bannerBorderClass: 'border-amber-300/80 dark:border-amber-400/25',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    pillClass:
      'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30',
    ctaClass: 'border-amber-700 bg-amber-600 hover:bg-amber-700',
    featuredTitle: 'Chủ đề nổi bật tháng 11',
    featuredSubtitle: 'Tổng ôn từ vựng Công sở, Hợp đồng & Tài chính TOEIC.',
    recommendedKeywords: ['business', 'toeic', 'tài chính', 'công sở'],
    meshPalette: AUTUMN_AMBER_MESH,
  },
  12: {
    id: 'month-12',
    month: 12,
    shortLabel: 'Tháng 12 · Giáng Sinh & Tổng Kết',
    seasonName: 'Giáng Sinh & Tổng kết Năm',
    seasonBadge: '🎄 Tháng 12 · Giáng Sinh & Tổng kết',
    greeting: 'Tuyết rơi nhẹ ngoài hiên — cùng tổng kết một năm học thật trọn vẹn nhé!',
    motif: 'winter',
    emoji: '🎄',
    bannerBgClass:
      'bg-gradient-to-br from-emerald-50/90 via-rose-50/45 to-sky-50/50 dark:from-emerald-950/45 dark:via-slate-900/75 dark:to-sky-950/45',
    bannerBorderClass: 'border-emerald-200/90 dark:border-emerald-400/25',
    badgeClass: 'bg-emerald-100/90 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
    pillClass:
      'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30',
    ctaClass: 'border-emerald-700 bg-emerald-600 hover:bg-emerald-700',
    featuredTitle: 'Chủ đề nổi bật tháng 12',
    featuredSubtitle: 'Giao tiếp cuối năm, Phrasal Verbs & Bộ thẻ tổng kết kiến thức.',
    recommendedKeywords: ['giao tiếp', 'daily', 'business', 'core'],
    meshPalette: WINTER_XMAS_MESH,
  },
};

export function getCurrentSystemMonth(): number {
  return new Date().getMonth() + 1;
}

export function resolveMonthlyTheme(mode: ThemePreferenceMode): MonthlyThemeConfig {
  if (mode === 'minimal') return MINIMAL_THEME;
  const targetMonth = mode === 'auto' ? getCurrentSystemMonth() : mode;
  return MONTHLY_THEMES[targetMonth] ?? MONTHLY_THEMES[12]!;
}

export type BackgroundWorldId =
  | 'aurora-ribbons'
  | 'starfield-parallax'
  | 'rainy-window'
  | 'floating-glow'
  | 'constellation-mesh'
  | 'zen-matte';

export type CircadianSlot = 'dawn' | 'day' | 'dusk' | 'night';
export type ParticleDensity = 'low' | 'medium' | 'high';
export type GlassOpacityLevel = 'sheer' | 'balanced' | 'solid';

export type MonthlyParticleKind =
  | 'tet-petals' // Tháng 1–2: Hoa mai vàng / cánh đào & bụi vàng
  | 'sakura' // Tháng 3–4: Cánh hoa anh đào hồng phấn xoay nghiêng
  | 'sun-bubbles' // Tháng 5–7: Bụi nắng / bọt biển ánh sáng
  | 'autumn-leaves' // Tháng 8–9: Lá phong thu cam–đỏ chao liệng
  | 'halloween-fireflies' // Tháng 10: Đom đóm cam & sương thấp nhẹ
  | 'amber-motes' // Tháng 11: Hạt nắng hổ phách dịu ấm
  | 'winter-snow' // Tháng 12: Tuyết rơi 3 lớp xa–gần + xanh băng/ngọc lục bảo
  | 'minimal-dust'; // Chế độ tối giản

export interface BackgroundWorldMeta {
  id: BackgroundWorldId;
  nameVi: string;
  shortDescVi: string;
  previewDarkGradient: string;
  previewLightGradient: string;
  darkSkyGradient: string;
  lightSkyGradient: string;
  ribbonColorsDark: [string, string, string];
  ribbonColorsLight: [string, string, string];
}

export interface CircadianPalette {
  slot: CircadianSlot;
  labelVi: string;
  rangeVi: string;
  darkOverlay: string;
  lightOverlay: string;
  horizonGlow: string;
}

export interface MonthlyParticleProfile {
  kind: MonthlyParticleKind;
  labelVi: string;
  colorsLight: string[];
  colorsDark: string[];
  baseSpeed: number;
  driftX: number;
  riseUp?: boolean;
}

export const BACKGROUND_WORLDS: Record<BackgroundWorldId, BackgroundWorldMeta> = {
  'aurora-ribbons': {
    id: 'aurora-ribbons',
    nameVi: 'Cực Quang Bắc Cực',
    shortDescVi: 'Rèm tia sáng cực quang trên rừng thông tuyết & hồ băng',
    previewDarkGradient:
      'linear-gradient(135deg, #071224 0%, #064e3b 48%, #312e81 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #e0f2fe 0%, #d1fae5 50%, #ede9fe 100%)',
    darkSkyGradient:
      'radial-gradient(ellipse 90% 60% at 15% 12%, rgba(16, 185, 129, 0.24), transparent 62%), radial-gradient(ellipse 80% 55% at 85% 16%, rgba(99, 102, 241, 0.25), transparent 64%), radial-gradient(ellipse 70% 50% at 50% 96%, rgba(6, 182, 212, 0.18), transparent 65%), #0B1120',
    lightSkyGradient:
      'radial-gradient(ellipse 85% 55% at 18% 12%, rgba(52, 211, 153, 0.2), transparent 62%), radial-gradient(ellipse 80% 55% at 86% 18%, rgba(129, 140, 248, 0.18), transparent 64%), linear-gradient(135deg, #f0f9ff 0%, #ecfdf5 52%, #f5f3ff 100%)',
    ribbonColorsDark: [
      'rgba(16, 185, 129, 0.34)',
      'rgba(56, 189, 248, 0.30)',
      'rgba(139, 92, 246, 0.32)',
    ],
    ribbonColorsLight: [
      'rgba(16, 185, 129, 0.18)',
      'rgba(56, 189, 248, 0.18)',
      'rgba(167, 139, 250, 0.17)',
    ],
  },
  'starfield-parallax': {
    id: 'starfield-parallax',
    nameVi: 'Đài Thiên Văn',
    shortDescVi: 'Dải Ngân Hà theo nhiệt độ màu sao · Biển mây đỉnh núi ban ngày',
    previewDarkGradient:
      'linear-gradient(135deg, #020617 0%, #0f172a 55%, #1e1b4b 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #eef2ff 0%, #e0f2fe 55%, #f8fafc 100%)',
    darkSkyGradient:
      'radial-gradient(ellipse 95% 65% at 50% 18%, rgba(56, 189, 248, 0.16), transparent 62%), radial-gradient(ellipse 75% 50% at 82% 84%, rgba(129, 140, 248, 0.2), transparent 65%), #070D1B',
    lightSkyGradient:
      'radial-gradient(ellipse 90% 60% at 50% 15%, rgba(147, 197, 253, 0.22), transparent 64%), linear-gradient(180deg, #eff6ff 0%, #f8fafc 60%, #eef2ff 100%)',
    ribbonColorsDark: [
      'rgba(56, 189, 248, 0.2)',
      'rgba(129, 140, 248, 0.2)',
      'rgba(192, 132, 252, 0.16)',
    ],
    ribbonColorsLight: [
      'rgba(96, 165, 250, 0.14)',
      'rgba(129, 140, 248, 0.14)',
      'rgba(192, 132, 252, 0.12)',
    ],
  },
  'rainy-window': {
    id: 'rainy-window',
    nameVi: 'Mưa Trên Kính Mờ',
    shortDescVi: 'Giọt nước vật lý khúc xạ ánh sáng trượt ngoằn ngoèo trên kính',
    previewDarkGradient:
      'linear-gradient(135deg, #0f172a 0%, #1e293b 52%, #451a03 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #e2e8f0 0%, #f1f5f9 55%, #fef3c7 100%)',
    darkSkyGradient:
      'radial-gradient(circle at 20% 78%, rgba(245, 158, 11, 0.22), transparent 44%), radial-gradient(circle at 80% 24%, rgba(56, 189, 248, 0.18), transparent 48%), radial-gradient(circle at 62% 82%, rgba(251, 146, 60, 0.16), transparent 42%), #0C1322',
    lightSkyGradient:
      'radial-gradient(circle at 20% 78%, rgba(251, 191, 36, 0.2), transparent 46%), radial-gradient(circle at 80% 22%, rgba(125, 211, 252, 0.22), transparent 50%), linear-gradient(160deg, #f1f5f9 0%, #e2e8f0 52%, #fef9ee 100%)',
    ribbonColorsDark: [
      'rgba(245, 158, 11, 0.18)',
      'rgba(56, 189, 248, 0.15)',
      'rgba(148, 163, 184, 0.14)',
    ],
    ribbonColorsLight: [
      'rgba(245, 158, 11, 0.12)',
      'rgba(56, 189, 248, 0.12)',
      'rgba(148, 163, 184, 0.1)',
    ],
  },
  'floating-glow': {
    id: 'floating-glow',
    nameVi: 'Rừng Nắng & Đom Đóm',
    shortDescVi: 'Đom đóm phát sáng nhịp sinh học đêm · Tia nắng xuyên tán lá ngày',
    previewDarkGradient:
      'linear-gradient(135deg, #06181c 0%, #0f2d2e 50%, #2e1065 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #fffbeb 0%, #ecfdf5 52%, #eff6ff 100%)',
    darkSkyGradient:
      'radial-gradient(ellipse 80% 55% at 22% 85%, rgba(251, 191, 36, 0.18), transparent 60%), radial-gradient(ellipse 80% 55% at 78% 18%, rgba(52, 211, 153, 0.22), transparent 60%), #0A1320',
    lightSkyGradient:
      'radial-gradient(ellipse 80% 55% at 20% 15%, rgba(253, 224, 71, 0.22), transparent 60%), radial-gradient(ellipse 80% 55% at 85% 22%, rgba(52, 211, 153, 0.18), transparent 62%), linear-gradient(135deg, #fffdf6 0%, #f0fdf4 52%, #eff6ff 100%)',
    ribbonColorsDark: [
      'rgba(251, 191, 36, 0.2)',
      'rgba(52, 211, 153, 0.22)',
      'rgba(167, 139, 250, 0.18)',
    ],
    ribbonColorsLight: [
      'rgba(251, 191, 36, 0.14)',
      'rgba(52, 211, 153, 0.14)',
      'rgba(96, 165, 250, 0.12)',
    ],
  },
  'constellation-mesh': {
    id: 'constellation-mesh',
    nameVi: 'Quỹ Đạo Tri Thức',
    shortDescVi: 'Đường cong Trái Đất từ quỹ đạo & tia sáng vệ tinh nối theo chuột',
    previewDarkGradient:
      'linear-gradient(135deg, #090d1f 0%, #172554 55%, #064e3b 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #f0f9ff 0%, #e0e7ff 55%, #ecfdf5 100%)',
    darkSkyGradient:
      'radial-gradient(ellipse 85% 60% at 20% 20%, rgba(99, 102, 241, 0.24), transparent 62%), radial-gradient(ellipse 75% 55% at 82% 80%, rgba(20, 184, 166, 0.2), transparent 62%), #080F1E',
    lightSkyGradient:
      'radial-gradient(ellipse 85% 60% at 20% 18%, rgba(99, 102, 241, 0.14), transparent 62%), radial-gradient(ellipse 75% 55% at 80% 82%, rgba(20, 184, 166, 0.14), transparent 62%), linear-gradient(135deg, #f8fafc 0%, #eef2ff 54%, #f0fdfa 100%)',
    ribbonColorsDark: [
      'rgba(99, 102, 241, 0.2)',
      'rgba(20, 184, 166, 0.2)',
      'rgba(56, 189, 248, 0.16)',
    ],
    ribbonColorsLight: [
      'rgba(99, 102, 241, 0.12)',
      'rgba(20, 184, 166, 0.12)',
      'rgba(56, 189, 248, 0.1)',
    ],
  },
  'zen-matte': {
    id: 'zen-matte',
    nameVi: 'Bàn Học Bên Cửa Sổ',
    shortDescVi: 'Tắt hoàn toàn hạt bay · Chỉ giữ bóng nắng nghiêng khẽ đung đưa',
    previewDarkGradient:
      'linear-gradient(135deg, #0d1321 0%, #141b2d 55%, #0b1120 100%)',
    previewLightGradient:
      'linear-gradient(135deg, #faf8f5 0%, #f5f2eb 55%, #f8fafc 100%)',
    darkSkyGradient:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(148, 163, 184, 0.08), transparent 62%), #0B1120',
    lightSkyGradient:
      'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(217, 119, 6, 0.05), transparent 62%), linear-gradient(180deg, #fbf9f5 0%, #f6f3ec 100%)',
    ribbonColorsDark: ['transparent', 'transparent', 'transparent'],
    ribbonColorsLight: ['transparent', 'transparent', 'transparent'],
  },
};

export const BACKGROUND_WORLD_LIST: BackgroundWorldMeta[] = [
  BACKGROUND_WORLDS['aurora-ribbons'],
  BACKGROUND_WORLDS['starfield-parallax'],
  BACKGROUND_WORLDS['rainy-window'],
  BACKGROUND_WORLDS['floating-glow'],
  BACKGROUND_WORLDS['constellation-mesh'],
  BACKGROUND_WORLDS['zen-matte'],
];

export const CIRCADIAN_PALETTES: Record<CircadianSlot, CircadianPalette> = {
  dawn: {
    slot: 'dawn',
    labelVi: 'Bình minh',
    rangeVi: '05:00 – 09:00',
    darkOverlay:
      'radial-gradient(ellipse 90% 55% at 50% 100%, rgba(251, 113, 133, 0.22), transparent 65%), radial-gradient(ellipse 70% 45% at 75% 85%, rgba(251, 191, 36, 0.16), transparent 60%)',
    lightOverlay:
      'radial-gradient(ellipse 90% 55% at 50% 95%, rgba(251, 113, 133, 0.18), transparent 66%), radial-gradient(ellipse 75% 50% at 20% 15%, rgba(253, 224, 71, 0.18), transparent 62%)',
    horizonGlow: '#fb7185',
  },
  day: {
    slot: 'day',
    labelVi: 'Ban ngày',
    rangeVi: '09:00 – 16:30',
    darkOverlay:
      'radial-gradient(ellipse 85% 55% at 50% 10%, rgba(56, 189, 248, 0.18), transparent 62%), radial-gradient(ellipse 75% 45% at 20% 85%, rgba(16, 185, 129, 0.16), transparent 62%)',
    lightOverlay:
      'radial-gradient(ellipse 85% 55% at 50% 10%, rgba(56, 189, 248, 0.16), transparent 64%), radial-gradient(ellipse 70% 45% at 85% 80%, rgba(52, 211, 153, 0.14), transparent 64%)',
    horizonGlow: '#34d399',
  },
  dusk: {
    slot: 'dusk',
    labelVi: 'Hoàng hôn (Golden Hour)',
    rangeVi: '16:30 – 19:00',
    darkOverlay:
      'radial-gradient(ellipse 90% 55% at 50% 100%, rgba(245, 158, 11, 0.24), transparent 65%), radial-gradient(ellipse 75% 50% at 25% 20%, rgba(168, 85, 247, 0.2), transparent 62%)',
    lightOverlay:
      'radial-gradient(ellipse 90% 55% at 50% 95%, rgba(245, 158, 11, 0.22), transparent 66%), radial-gradient(ellipse 75% 50% at 80% 18%, rgba(192, 132, 252, 0.18), transparent 64%)',
    horizonGlow: '#f59e0b',
  },
  night: {
    slot: 'night',
    labelVi: 'Đêm sâu dịu mắt',
    rangeVi: '19:00 – 05:00',
    darkOverlay:
      'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(30, 58, 138, 0.24), transparent 66%), radial-gradient(ellipse 70% 45% at 80% 95%, rgba(16, 185, 129, 0.14), transparent 62%)',
    lightOverlay:
      'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(99, 102, 241, 0.14), transparent 64%), radial-gradient(ellipse 75% 45% at 25% 95%, rgba(56, 189, 248, 0.12), transparent 64%)',
    horizonGlow: '#38bdf8',
  },
};

export function getCurrentCircadianSlot(date: Date = new Date()): CircadianSlot {
  const hours = date.getHours() + date.getMinutes() / 60;
  if (hours >= 5 && hours < 9) return 'dawn';
  if (hours >= 9 && hours < 16.5) return 'day';
  if (hours >= 16.5 && hours < 19) return 'dusk';
  return 'night';
}

export function getMonthlyParticleProfile(
  month: number | null
): MonthlyParticleProfile {
  if (month === null) {
    return {
      kind: 'minimal-dust',
      labelVi: 'Bụi sáng tối giản',
      colorsLight: ['#94a3b8', '#34d399', '#38bdf8'],
      colorsDark: ['#cbd5e1', '#6ee7b7', '#7dd3fc'],
      baseSpeed: 0.35,
      driftX: 0.18,
    };
  }
  if (month === 1 || month === 2) {
    return {
      kind: 'tet-petals',
      labelVi: 'Hoa mai vàng & cánh đào',
      colorsLight: ['#f59e0b', '#fb7185', '#facc15', '#fda4af'],
      colorsDark: ['#fde047', '#fda4af', '#fbbf24', '#f472b6'],
      baseSpeed: 0.72,
      driftX: 0.45,
    };
  }
  if (month === 3 || month === 4) {
    return {
      kind: 'sakura',
      labelVi: 'Cánh hoa anh đào hồng phấn',
      colorsLight: ['#f472b6', '#fbcfe8', '#fda4af', '#f9a8d4'],
      colorsDark: ['#fbcfe8', '#f9a8d4', '#fda4af', '#ffffff'],
      baseSpeed: 0.78,
      driftX: 0.65,
    };
  }
  if (month >= 5 && month <= 7) {
    return {
      kind: 'sun-bubbles',
      labelVi: 'Bụi nắng & bọt biển lấp lánh',
      colorsLight: ['#06b6d4', '#38bdf8', '#fbbf24', '#34d399'],
      colorsDark: ['#67e8f9', '#7dd3fc', '#fde047', '#6ee7b7'],
      baseSpeed: 0.55,
      driftX: 0.25,
      riseUp: true,
    };
  }
  if (month === 8 || month === 9) {
    return {
      kind: 'autumn-leaves',
      labelVi: 'Lá phong thu cam–đỏ chao liệng',
      colorsLight: ['#ea580c', '#d97706', '#dc2626', '#f59e0b'],
      colorsDark: ['#fb923c', '#fbbf24', '#f87171', '#f59e0b'],
      baseSpeed: 0.86,
      driftX: 0.72,
    };
  }
  if (month === 10) {
    return {
      kind: 'halloween-fireflies',
      labelVi: 'Đom đóm cam & sương thấp nhẹ',
      colorsLight: ['#f97316', '#a855f7', '#fbbf24'],
      colorsDark: ['#fb923c', '#c084fc', '#fde047'],
      baseSpeed: 0.48,
      driftX: 0.35,
      riseUp: true,
    };
  }
  if (month === 11) {
    return {
      kind: 'amber-motes',
      labelVi: 'Hạt nắng hổ phách dịu ấm',
      colorsLight: ['#d97706', '#f59e0b', '#fbbf24', '#fed7aa'],
      colorsDark: ['#fbbf24', '#fde68a', '#fb923c', '#fef3c7'],
      baseSpeed: 0.44,
      driftX: 0.24,
      riseUp: true,
    };
  }
  // Month 12: Winter snow 3-tier depth
  return {
    kind: 'winter-snow',
    labelVi: 'Tuyết rơi 3 lớp xa–gần',
    colorsLight: ['#7dd3fc', '#38bdf8', '#bae6fd', '#ffffff'],
    colorsDark: ['#ffffff', '#e0f2fe', '#a7f3d0', '#bae6fd'],
    baseSpeed: 0.92,
    driftX: 0.36,
  };
}

import { CEFRLevel, formatPartOfSpeechLabel } from '@/core/entities/flashcard.entity';

export interface WeaknessBarItem {
  id: string;
  dimension: 'pos' | 'level' | 'grammar';
  label: string;
  count: number;
  sharePercent: number;
  ctaLabel: string;
  ctaHref: string;
}

export interface WeaknessDiagnosticReport {
  totalMistakeSignals: number;
  topWeaknesses: WeaknessBarItem[];
  primaryRecommendation: {
    title: string;
    description: string;
    ctaLabel: string;
    ctaHref: string;
  } | null;
}

export interface RawWeaknessSignals {
  partOfSpeechCounts: Record<string, number>;
  levelCounts: Record<string, number>;
  grammarTopicCounts: Record<string, number>;
}

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function buildPosRecommendation(pos: string): { label: string; href: string } {
  const norm = pos.toLowerCase();
  if (
    norm === 'preposition' ||
    norm === 'adverb' ||
    norm === 'conjunction' ||
    norm === 'phrasal_verb' ||
    norm === 'collocation' ||
    norm === 'idiom'
  ) {
    return {
      label: 'Luyện nhánh Loại từ & Cụm từ →',
      href: '/mindmap?branch=grammar-idioms',
    };
  }
  return {
    label: 'Luyện bù bằng Bắn Mục Tiêu →',
    href: '/games/target-range',
  };
}

export function buildWeaknessDiagnosticReport(
  signals: RawWeaknessSignals
): WeaknessDiagnosticReport {
  const rawItems: Array<{
    id: string;
    dimension: 'pos' | 'level' | 'grammar';
    label: string;
    count: number;
    ctaLabel: string;
    ctaHref: string;
  }> = [];

  Object.entries(signals.partOfSpeechCounts).forEach(([pos, count]) => {
    if (count <= 0) return;
    const rec = buildPosRecommendation(pos);
    rawItems.push({
      id: `pos:${pos}`,
      dimension: 'pos',
      label: `Loại từ: ${formatPartOfSpeechLabel(pos)}`,
      count,
      ctaLabel: rec.label,
      ctaHref: rec.href,
    });
  });

  Object.entries(signals.levelCounts).forEach(([lvl, count]) => {
    if (count <= 0) return;
    const upper = lvl.toUpperCase() as CEFRLevel;
    const safeLevel = VALID_LEVELS.includes(upper) ? upper : 'B1';
    rawItems.push({
      id: `lvl:${safeLevel}`,
      dimension: 'level',
      label: `Cấp độ ${safeLevel}`,
      count,
      ctaLabel: `Đọc bài bậc ${safeLevel} →`,
      ctaHref: `/reading?level=${safeLevel}`,
    });
  });

  Object.entries(signals.grammarTopicCounts).forEach(([topic, count]) => {
    if (count <= 0 || !topic.trim()) return;
    rawItems.push({
      id: `gr:${topic}`,
      dimension: 'grammar',
      label: `Ngữ pháp: ${topic}`,
      count,
      ctaLabel: 'Luyện Ngữ pháp ngay →',
      ctaHref: `/grammar?search=${encodeURIComponent(topic)}`,
    });
  });

  rawItems.sort((a, b) => b.count - a.count);

  const totalMistakeSignals = rawItems.reduce((sum, item) => sum + item.count, 0);
  const topSlice = rawItems.slice(0, 5);
  const maxCount = topSlice[0]?.count ?? 1;

  const topWeaknesses: WeaknessBarItem[] = topSlice.map((item) => ({
    ...item,
    sharePercent: Math.max(12, Math.round((item.count / maxCount) * 100)),
  }));

  const first = topWeaknesses[0] ?? null;
  const primaryRecommendation = first
    ? {
        title: `Lỗ hổng lớn nhất: ${first.label}`,
        description: `Phát hiện ${first.count} lượt nhầm gần đây thuộc nhóm này. Tập trung vá đúng mảng này sẽ giúp tăng điểm nhanh nhất.`,
        ctaLabel: first.ctaLabel,
        ctaHref: first.ctaHref,
      }
    : null;

  return {
    totalMistakeSignals,
    topWeaknesses,
    primaryRecommendation,
  };
}

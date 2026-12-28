export type SpeechPaceZone = 'too-slow' | 'steady' | 'ideal' | 'too-fast';

export interface FillerHighlightMatch {
  filler: string;
  start: number;
  end: number;
}

export interface FillerCountItem {
  filler: string;
  count: number;
}

export interface InterviewSpeechAnalysis {
  wordCount: number;
  durationSeconds: number;
  wpm: number;
  paceZone: SpeechPaceZone;
  paceLabelVi: string;
  paceTipVi: string;
  fillerMatches: FillerHighlightMatch[];
  fillerCounts: FillerCountItem[];
  totalFillers: number;
  fillerRatioPercent: number;
}

const FILLER_PHRASES: readonly string[] = [
  'you know',
  'sort of',
  'kind of',
  'i mean',
  'basically',
  'actually',
  'literally',
  'like',
  'umm',
  'um',
  'uhh',
  'uh',
  'err',
  'er',
  'ah',
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const FILLER_MASTER_RE = new RegExp(
  `\\b(?:${FILLER_PHRASES.map(escapeRegex).join('|')})\\b`,
  'gi'
);

/**
 * Computes WPM pace zone and Filler-Word Radar highlights completely locally.
 */
export function analyzeInterviewSpeech(
  transcript: string,
  durationSeconds: number
): InterviewSpeechAnalysis {
  const safeDuration = Math.max(1, Math.round(durationSeconds));
  const trimmed = transcript.trim();

  if (!trimmed) {
    return {
      wordCount: 0,
      durationSeconds: safeDuration,
      wpm: 0,
      paceZone: 'too-slow',
      paceLabelVi: 'Chưa có transcript',
      paceTipVi:
        'Bật micro khi nói hoặc dán lời thoại của bạn vào ô bên dưới để đo tốc độ WPM và từ đệm.',
      fillerMatches: [],
      fillerCounts: [],
      totalFillers: 0,
      fillerRatioPercent: 0,
    };
  }

  const words = trimmed.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? [];
  const wordCount = words.length;
  const wpm = Math.round((wordCount / safeDuration) * 60);

  let paceZone: SpeechPaceZone;
  let paceLabelVi: string;
  let paceTipVi: string;

  if (wpm < 110) {
    paceZone = 'too-slow';
    paceLabelVi = 'Hơi chậm (< 110 WPM)';
    paceTipVi =
      'Nhịp nói hơi rời rạc — thử rút ngắn quãng ngập ngừng giữa các ý STAR và nối cụm từ mượt hơn.';
  } else if (wpm < 130) {
    paceZone = 'steady';
    paceLabelVi = 'Khá rõ ràng (110–129 WPM)';
    paceTipVi =
      'Rất dễ nghe! Tăng nhẹ nhịp thêm một chút về vùng 130–160 WPM sẽ tạo cảm giác tự tin, linh hoạt hơn.';
  } else if (wpm <= 160) {
    paceZone = 'ideal';
    paceLabelVi = 'Vùng vàng tự nhiên (130–160 WPM)';
    paceTipVi =
      'Tốc độ nói lý tưởng cho phỏng vấn & thuyết trình quốc tế — vừa tự nhiên vừa đủ khoảng thở nhấn ý.';
  } else if (wpm <= 175) {
    paceZone = 'steady';
    paceLabelVi = 'Khá nhanh (161–175 WPM)';
    paceTipVi =
      'Năng lượng tốt! Nhớ ngắt nghỉ 0.5 giây trước các con số kết quả (Result) để giám khảo kịp ghi nhận.';
  } else {
    paceZone = 'too-fast';
    paceLabelVi = 'Hơi nhanh (> 175 WPM)';
    paceTipVi =
      'Bạn đang nói hơi dồn dập — chủ động hít sâu và chậm lại ở câu mở đầu cùng câu chốt kết quả.';
  }

  const fillerMatches: FillerHighlightMatch[] = [];
  const countMap = new Map<string, number>();

  FILLER_MASTER_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = FILLER_MASTER_RE.exec(transcript)) !== null) {
    const raw = match[0];
    const normalized = raw.toLowerCase().replace(/^umm$/, 'um').replace(/^uhh$/, 'uh').replace(/^err$/, 'er');
    fillerMatches.push({
      filler: normalized,
      start: match.index,
      end: match.index + raw.length,
    });
    countMap.set(normalized, (countMap.get(normalized) ?? 0) + 1);
  }

  const fillerCounts: FillerCountItem[] = Array.from(countMap.entries())
    .map(([filler, count]) => ({ filler, count }))
    .sort((a, b) => b.count - a.count);

  const totalFillers = fillerMatches.length;
  const fillerRatioPercent =
    wordCount > 0 ? Number(((totalFillers / wordCount) * 100).toFixed(1)) : 0;

  return {
    wordCount,
    durationSeconds: safeDuration,
    wpm,
    paceZone,
    paceLabelVi,
    paceTipVi,
    fillerMatches,
    fillerCounts,
    totalFillers,
    fillerRatioPercent,
  };
}

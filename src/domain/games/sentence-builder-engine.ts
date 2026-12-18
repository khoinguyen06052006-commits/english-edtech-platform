export interface SentenceChallengeSource {
  id: string;
  english: string;
  vietnamese: string;
  sourceLabel: string;
  cefrLevel?: string | null;
}

export interface SentenceChunk {
  id: string;
  text: string;
  originalIndex: number;
}

export interface BuiltSentenceQuestion {
  id: string;
  englishSentence: string;
  vietnameseMeaning: string;
  sourceLabel: string;
  cefrLevel: string;
  orderedChunks: SentenceChunk[];
  shuffledChunks: SentenceChunk[];
}

export const CURATED_SENTENCE_FALLBACKS: SentenceChallengeSource[] = [
  {
    id: 'sb-cur-1',
    english: 'Consistent daily practice gradually builds lasting confidence in English speaking.',
    vietnamese: 'Việc luyện tập đều đặn mỗi ngày dần xây dựng sự tự tin bền vững khi nói tiếng Anh.',
    sourceLabel: 'Hệ thống Luyện Câu',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-2',
    english: 'Although the deadline was tight, our team delivered an outstanding presentation.',
    vietnamese: 'Mặc dù hạn chót rất gấp, nhóm chúng tôi vẫn thực hiện một bài thuyết trình xuất sắc.',
    sourceLabel: 'Tiếng Anh Công Sở',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-3',
    english: 'Reading graded stories in context helps learners remember vocabulary far longer.',
    vietnamese: 'Đọc truyện phân cấp theo ngữ cảnh giúp người học nhớ từ vựng lâu hơn nhiều.',
    sourceLabel: 'Phương pháp Đọc Hiểu',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-4',
    english: 'Please let me know if you need any additional information before tomorrow.',
    vietnamese: 'Vui lòng cho tôi biết nếu bạn cần thêm bất kỳ thông tin nào trước ngày mai.',
    sourceLabel: 'Email Giao Tiếp',
    cefrLevel: 'A2',
  },
  {
    id: 'sb-cur-5',
    english: 'We usually meet at the quiet cafe near the central library.',
    vietnamese: 'Chúng tôi thường gặp nhau ở quán cà phê yên tĩnh gần thư viện trung tâm.',
    sourceLabel: 'Giao Tiếp Hàng Ngày',
    cefrLevel: 'A2',
  },
  {
    id: 'sb-cur-6',
    english: 'Modern renewable energy systems reduce carbon emissions across growing cities.',
    vietnamese: 'Các hệ thống năng lượng tái tạo hiện đại giúp giảm khí thải carbon tại các thành phố đang phát triển.',
    sourceLabel: 'IELTS Môi Trường',
    cefrLevel: 'B2',
  },
  {
    id: 'sb-cur-7',
    english: 'Take a deep breath and focus on each clear step ahead.',
    vietnamese: 'Hãy hít một hơi thật sâu và tập trung vào từng bước rõ ràng phía trước.',
    sourceLabel: 'Cảm Hứng Học Tập',
    cefrLevel: 'A2',
  },
  {
    id: 'sb-cur-8',
    english: 'Early preparation significantly reduces unnecessary stress right before important exams.',
    vietnamese: 'Sự chuẩn bị sớm giúp giảm đáng kể căng thẳng không cần thiết ngay trước các kỳ thi quan trọng.',
    sourceLabel: 'IELTS Học Thuật',
    cefrLevel: 'B2',
  },
  {
    id: 'sb-cur-9',
    english: 'Would you mind turning down the music while I finish this report?',
    vietnamese: 'Bạn có phiền vặn nhỏ nhạc xuống trong lúc tôi hoàn thành bản báo cáo này không?',
    sourceLabel: 'Giao Tiếp Lịch Sự',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-10',
    english: 'Careful planning allows startups to adapt smoothly when market trends shift.',
    vietnamese: 'Việc lập kế hoạch cẩn thận cho phép các công ty khởi nghiệp thích nghi mượt mà khi xu hướng thị trường thay đổi.',
    sourceLabel: 'TOEIC Kinh Doanh',
    cefrLevel: 'B2',
  },
  {
    id: 'sb-cur-11',
    english: 'She decided to invest more time in listening to natural podcasts.',
    vietnamese: 'Cô ấy quyết định đầu tư thêm thời gian vào việc nghe các podcast tự nhiên.',
    sourceLabel: 'Thói Quen Tốt',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-12',
    english: 'Every small milestone brings you noticeably closer to fluent communication.',
    vietnamese: 'Mỗi cột mốc nhỏ đều đưa bạn đến gần hơn rõ rệt với khả năng giao tiếp trôi chảy.',
    sourceLabel: 'Lộ Trình Ngôn Ngữ',
    cefrLevel: 'B1',
  },
  {
    id: 'sb-cur-13',
    english: 'Could you recommend a reliable hotel close to the main train station?',
    vietnamese: 'Bạn có thể gợi ý một khách sạn đáng tin cậy gần ga tàu chính không?',
    sourceLabel: 'Du Lịch & Sân Bay',
    cefrLevel: 'A2',
  },
  {
    id: 'sb-cur-14',
    english: 'Effective collaboration depends on transparent feedback and mutual respect among colleagues.',
    vietnamese: 'Sự hợp tác hiệu quả phụ thuộc vào phản hồi minh bạch và sự tôn trọng lẫn nhau giữa các đồng nghiệp.',
    sourceLabel: 'Văn Hóa Công Sở',
    cefrLevel: 'B2',
  },
  {
    id: 'sb-cur-15',
    english: 'We should arrive at the airport two hours before international departure.',
    vietnamese: 'Chúng ta nên có mặt tại sân bay hai tiếng trước giờ khởi hành quốc tế.',
    sourceLabel: 'Du Lịch Quốc Tế',
    cefrLevel: 'A2',
  },
];

function shuffleWithGuarantee<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  // Ensure order differs from initial if length >= 2
  if (copy.length >= 2) {
    let same = true;
    for (let i = 0; i < copy.length; i += 1) {
      if (copy[i] !== items[i]) {
        same = false;
        break;
      }
    }
    if (same) {
      const first = copy[0];
      copy[0] = copy[copy.length - 1];
      copy[copy.length - 1] = first;
    }
  }
  return copy;
}

/**
 * Splits a clean English sentence into 4-10 natural punctuation-preserving chunks.
 * Returns null if the sentence has fewer than 4 words so every challenge stays rich.
 */
export function splitSentenceIntoChunks(
  sentence: string,
  questionId: string
): SentenceChunk[] | null {
  const cleaned = sentence.trim().replace(/\s+/g, ' ');
  const tokens = cleaned.split(' ').filter(Boolean);
  if (tokens.length < 4 || tokens.length > 26) {
    return null;
  }

  let targetChunkCount = tokens.length;
  if (tokens.length > 10) {
    targetChunkCount = Math.min(10, Math.max(6, Math.ceil(tokens.length / 2)));
  } else if (tokens.length >= 8) {
    targetChunkCount = 7;
  }

  targetChunkCount = Math.max(4, Math.min(10, targetChunkCount));

  const baseSize = Math.floor(tokens.length / targetChunkCount);
  const remainder = tokens.length % targetChunkCount;

  const chunks: SentenceChunk[] = [];
  let cursor = 0;
  for (let i = 0; i < targetChunkCount; i += 1) {
    const groupSize = baseSize + (i < remainder ? 1 : 0);
    const slice = tokens.slice(cursor, cursor + groupSize);
    cursor += groupSize;
    if (slice.length > 0) {
      chunks.push({
        id: `${questionId}-c-${i}`,
        text: slice.join(' '),
        originalIndex: chunks.length,
      });
    }
  }

  return chunks.length >= 4 && chunks.length <= 10 ? chunks : null;
}

export function normalizeSentenceComparison(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function gradeSentenceChunks(
  selectedChunks: SentenceChunk[],
  originalSentence: string
): boolean {
  const built = selectedChunks.map((c) => c.text).join(' ');
  return (
    normalizeSentenceComparison(built) ===
    normalizeSentenceComparison(originalSentence)
  );
}

export function buildSentenceQuestions(
  pool: SentenceChallengeSource[],
  count: number,
  rng: () => number = Math.random
): BuiltSentenceQuestion[] {
  const combined = [...pool, ...CURATED_SENTENCE_FALLBACKS];
  const seenEnglish = new Set<string>();
  const validCandidates: BuiltSentenceQuestion[] = [];

  const shuffledPool = shuffleWithGuarantee(combined, rng);

  for (let i = 0; i < shuffledPool.length; i += 1) {
    const item = shuffledPool[i];
    const cleanEn = item.english.trim().replace(/\s+/g, ' ');
    const cleanVi = item.vietnamese.trim();
    if (!cleanEn || !cleanVi) continue;

    const normKey = cleanEn.toLowerCase();
    if (seenEnglish.has(normKey)) continue;

    const qId = `sbq-${i}-${cleanEn.length}`;
    const orderedChunks = splitSentenceIntoChunks(cleanEn, qId);
    if (!orderedChunks) continue;

    seenEnglish.add(normKey);
    validCandidates.push({
      id: qId,
      englishSentence: cleanEn,
      vietnameseMeaning: cleanVi,
      sourceLabel: item.sourceLabel || 'Kho câu song ngữ',
      cefrLevel: item.cefrLevel || 'B1',
      orderedChunks,
      shuffledChunks: shuffleWithGuarantee(orderedChunks, rng),
    });

    if (validCandidates.length >= count) {
      break;
    }
  }

  return validCandidates;
}

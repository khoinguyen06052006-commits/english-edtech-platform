import {
  lintVietlishText,
  VietlishLintReport,
} from '@/domain/writing/vietlish-rules';

export type EmailToneZone = 'golden' | 'too-harsh' | 'too-vague' | 'passive';

export interface EmailToneClassification {
  zone: EmailToneZone;
  labelVi: string;
  descriptionVi: string;
}

export interface EmailDiagnosticIssue {
  id: string;
  severity: 'high' | 'medium';
  category: 'subject' | 'structure' | 'slang' | 'harsh-tone';
  messageVi: string;
  suggestionVi: string;
}

export interface EmailDiagnosisReport {
  score: number;
  issues: EmailDiagnosticIssue[];
  vietlishReport: VietlishLintReport;
  hasGreeting: boolean;
  hasSignOff: boolean;
  subjectOk: boolean;
}

const SLANG_RULES: Array<{ re: RegExp; label: string; fix: string }> = [
  { re: /\b(?:plz|pls)\b/gi, label: 'plz / pls', fix: 'please / could you please' },
  { re: /\b(?:thx|tks|ty)\b/gi, label: 'thx / tks', fix: 'thank you / many thanks' },
  { re: /\b(?:u|ur)\b/gi, label: 'u / ur', fix: 'you / your' },
  { re: /\b(?:btw|fyi|lol|omg)\b/gi, label: 'btw / lol / omg', fix: 'diễn đạt đầy đủ trang trọng hơn' },
  { re: /\b(?:gonna|wanna|gotta)\b/gi, label: 'gonna / wanna / gotta', fix: 'going to / would like to / need to' },
  { re: /!{2,}/g, label: 'nhiều dấu chấm than (!!)', fix: 'dùng tối đa 1 dấu chấm than hoặc dấu chấm' },
];

const HARSH_TONE_RULES: Array<{ re: RegExp; label: string; fix: string }> = [
  {
    re: /\byou\s+must\b/gi,
    label: 'you must',
    fix: 'could you please / we kindly ask that you',
  },
  {
    re: /\bas\s+per\s+my\s+last\s+email\b/gi,
    label: 'as per my last email',
    fix: 'following up on my previous note / for easy reference',
  },
  {
    re: /\bwhy\s+(?:didn't|did\s+not|haven't)\s+you\b/gi,
    label: "why didn't you...",
    fix: 'could you share a quick update on...',
  },
  {
    re: /\byou\s+failed\s+to\b/gi,
    label: 'you failed to',
    fix: 'it looks like X is still pending / we noticed X was missed',
  },
  {
    re: /\bdo\s+this\s+(?:now|asap|immediately)\b/gi,
    label: 'do this now / ASAP',
    fix: 'would it be possible to complete this by [time]?',
  },
  {
    re: /\bi\s+need\s+you\s+to\s+immediately\b/gi,
    label: 'I need you to immediately',
    fix: 'this is time-sensitive — could we prioritize this today?',
  },
];

const VAGUE_SUBJECTS = new Set([
  'hi',
  'hello',
  'hey',
  'update',
  'urgent',
  'question',
  'help',
  'meeting',
  'email',
  'fyi',
]);

export function classifyEmailToneZone(
  directness: number,
  diplomacy: number
): EmailToneClassification {
  if (directness >= 58 && directness <= 88 && diplomacy >= 66) {
    return {
      zone: 'golden',
      labelVi: 'Vùng vàng công sở (Rõ ràng & Tinh tế)',
      descriptionVi:
        'Bức email nêu thẳng mục tiêu, mốc thời gian rõ ràng nhưng vẫn giữ thái độ hợp tác và tôn trọng người đọc.',
    };
  }
  if (diplomacy < 50 && directness >= 60) {
    return {
      zone: 'too-harsh',
      labelVi: 'Quá gay gắt / Ra lệnh',
      descriptionVi:
        'Email có nguy cơ khiến người nhận cảm thấy bị trách móc hoặc áp đặt. Hãy thêm ngữ cảnh tích cực và chuyển mệnh lệnh sang câu đề nghị.',
    };
  }
  if (directness < 50 && diplomacy >= 60) {
    return {
      zone: 'too-vague',
      labelVi: 'Quá vòng vo / Thiếu trọng tâm',
      descriptionVi:
        'Lịch sự nhưng người nhận phải đoán xem bạn cần họ làm gì và khi nào xong. Hãy chốt rõ hành động mong muốn (CTA) + mốc thời gian.',
    };
  }
  return {
    zone: 'passive',
    labelVi: 'Chưa cân bằng (Cần rõ ý & lịch sự hơn)',
    descriptionVi:
      'Email vừa thiếu thông tin hành động cụ thể vừa chưa tạo được thiện cảm chuyên nghiệp.',
  };
}

export function diagnoseBusinessEmail(
  subject: string,
  body: string
): EmailDiagnosisReport {
  const issues: EmailDiagnosticIssue[] = [];
  const trimmedSubject = subject.trim();
  const trimmedBody = body.trim();
  const vietlishReport = lintVietlishText(body);

  // 1. Subject clarity
  const subjectWords = trimmedSubject.split(/\s+/).filter(Boolean);
  const subjectOk =
    trimmedSubject.length >= 8 &&
    subjectWords.length >= 2 &&
    !VAGUE_SUBJECTS.has(trimmedSubject.toLowerCase());

  if (!trimmedSubject) {
    issues.push({
      id: 'subj-empty',
      severity: 'high',
      category: 'subject',
      messageVi: 'Thiếu dòng Tiêu đề (Subject).',
      suggestionVi:
        'Viết tiêu đề ngắn gọn 5–9 từ nêu rõ chủ đề & hành động, ví dụ: "Action Needed: Q3 Report Review by Thu 3 PM".',
    });
  } else if (!subjectOk) {
    issues.push({
      id: 'subj-vague',
      severity: 'medium',
      category: 'subject',
      messageVi: `Tiêu đề "${trimmedSubject}" quá chung chung hoặc quá ngắn.`,
      suggestionVi:
        'Thêm tên dự án hoặc mốc thời gian cụ thể để người nhận nhận diện ngay độ ưu tiên.',
    });
  }

  // 2. Greeting & Sign-off
  const hasGreeting = /^(?:hi|hello|dear|good\s+(?:morning|afternoon|evening))\b/im.test(
    trimmedBody
  );
  const hasSignOff =
    /\b(?:best\s+regards|kind\s+regards|warm\s+regards|sincerely|best|many\s+thanks|thanks\s+again|cheers|regards)\s*,?/im.test(
      trimmedBody
    );

  if (trimmedBody && !hasGreeting) {
    issues.push({
      id: 'struct-no-greeting',
      severity: 'medium',
      category: 'structure',
      messageVi: 'Email chưa có lời chào mở đầu (Hi [Tên], / Dear [Tên],).',
      suggestionVi:
        'Thêm lời chào ngắn phù hợp mối quan hệ (Hi Linh, cho đồng nghiệp hoặc Dear Ms. Taylor, cho đối tác mới).',
    });
  }

  if (trimmedBody && !hasSignOff) {
    issues.push({
      id: 'struct-no-signoff',
      severity: 'medium',
      category: 'structure',
      messageVi: 'Email thiếu lời chào kết thư chuyên nghiệp.',
      suggestionVi:
        'Kết bằng "Best regards," / "Kind regards," / "Many thanks," kèm tên của bạn.',
    });
  }

  // 3. Slang / chat abbreviations
  const combined = `${trimmedSubject}\n${trimmedBody}`;
  for (const rule of SLANG_RULES) {
    if (rule.re.test(combined)) {
      issues.push({
        id: `slang-${rule.label}`,
        severity: 'high',
        category: 'slang',
        messageVi: `Phát hiện ngôn ngữ chat/viết tắt không trang trọng (${rule.label}).`,
        suggestionVi: `Nên thay bằng "${rule.fix}" trong email công sở.`,
      });
    }
  }

  // 4. Harsh tone phrases
  for (const rule of HARSH_TONE_RULES) {
    if (rule.re.test(trimmedBody)) {
      issues.push({
        id: `harsh-${rule.label}`,
        severity: 'high',
        category: 'harsh-tone',
        messageVi: `Cụm từ "${rule.label}" nghe khá gắt hoặc mang sắc thái ra lệnh/trách móc.`,
        suggestionVi: `Chuyển sang cách nói khéo léo hơn: "${rule.fix}".`,
      });
    }
  }

  let score = 100;
  for (const issue of issues) {
    score -= issue.severity === 'high' ? 16 : 9;
  }
  score -= Math.min(20, vietlishReport.totalIssues * 5);
  if (!trimmedBody) score = 0;

  return {
    score: Math.max(0, Math.min(100, score)),
    issues,
    vietlishReport,
    hasGreeting,
    hasSignOff,
    subjectOk,
  };
}

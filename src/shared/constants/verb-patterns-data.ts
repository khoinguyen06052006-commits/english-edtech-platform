export type VerbPatternMode = 'toV' | 'vIng';

export interface VerbPatternSide {
  formula: string;
  sentenceEn: string;
  meaningVi: string;
  timelineLabelVi: string;
  step1Title: string;
  step1Sub: string;
  step2Title: string;
  step2Sub: string;
  nowPosition: 'left' | 'middle' | 'right';
  flowKind: 'forward' | 'memory' | 'stop-goal' | 'stop-habit' | 'passive';
  nuanceVi: string;
}

export interface MeaningShiftVerbPair {
  id: string;
  verb: string;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1';
  shortTagVi: string;
  toV: VerbPatternSide;
  vIng: VerbPatternSide;
}

export interface VietnameseVerbTrap {
  id: string;
  wrongEn: string;
  rightEn: string;
  ruleGroup: 'V-ing only' | 'To-V only' | 'to là giới từ (+ V-ing)' | 'Cấu trúc + O + to-V';
  explanationVi: string;
}

export interface CausativePairItem {
  id: string;
  labelVi: string;
  diySentenceEn: string;
  diyMeaningVi: string;
  causativeSentenceEn: string;
  causativeMeaningVi: string;
  formula: string;
  noteVi: string;
}

export interface CausativeSpecialRule {
  id: string;
  title: string;
  formula: string;
  exampleEn: string;
  wrongEn?: string;
  meaningVi: string;
  tipVi: string;
}

export interface VerbPatternQuizQuestion {
  id: string;
  tag: string;
  promptEn: string;
  contextVi: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  explanationVi: string;
}

export const MEANING_SHIFT_VERBS: readonly MeaningShiftVerbPair[] = [
  {
    id: 'vp-remember',
    verb: 'remember',
    cefrLevel: 'B1',
    shortTagVi: 'Nhớ phải làm vs Nhớ đã làm',
    toV: {
      formula: 'remember + to-V',
      sentenceEn: 'Remember to lock the door before you leave.',
      meaningVi: 'Nhớ khóa cửa trước khi rời đi nhé (việc chưa làm).',
      timelineLabelVi: 'Nhớ trước (Hiện tại) → Rồi mới làm (Tương lai)',
      step1Title: '1. Nhớ ra nhiệm vụ',
      step1Sub: 'Bây giờ',
      step2Title: '2. Khóa cửa',
      step2Sub: 'Ngay sau đó',
      nowPosition: 'left',
      flowKind: 'forward',
      nuanceVi: 'Dùng để nhắc nhở một bổn phận/việc cần làm ở phía trước.',
    },
    vIng: {
      formula: 'remember + V-ing',
      sentenceEn: 'I clearly remember locking the door this morning.',
      meaningVi: 'Tôi nhớ rõ sáng nay mình đã khóa cửa rồi (ký ức quá khứ).',
      timelineLabelVi: 'Đã làm từ trước (Quá khứ) → Giờ hồi tưởng lại',
      step1Title: '1. Đã khóa cửa',
      step1Sub: 'Sáng nay (Quá khứ)',
      step2Title: '2. Nhớ lại trong đầu',
      step2Sub: 'Bây giờ',
      nowPosition: 'right',
      flowKind: 'memory',
      nuanceVi: 'Hành động V-ing xảy ra TRƯỚC, rồi sau đó bạn mới nhớ lại ký ức đó.',
    },
  },
  {
    id: 'vp-forget',
    verb: 'forget',
    cefrLevel: 'B1',
    shortTagVi: 'Quên không làm vs Quên ký ức đã trải qua',
    toV: {
      formula: 'forget + to-V',
      sentenceEn: 'He forgot to call the client before noon.',
      meaningVi: 'Anh ấy đã quên gọi điện cho khách hàng trước trưa (cuối cùng không gọi).',
      timelineLabelVi: 'Quên mất nhiệm vụ → Hành động không xảy ra',
      step1Title: '1. Quên béng mất',
      step1Sub: 'Trước hạn chót',
      step2Title: '2. Cuộc gọi bị bỏ lỡ',
      step2Sub: 'Không xảy ra',
      nowPosition: 'left',
      flowKind: 'forward',
      nuanceVi: 'Thường dùng khi quên thực hiện một việc cần làm.',
    },
    vIng: {
      formula: 'forget + V-ing',
      sentenceEn: "I'll never forget meeting her in Kyoto.",
      meaningVi: 'Tôi sẽ không bao giờ quên kỷ niệm lần gặp cô ấy ở Kyoto.',
      timelineLabelVi: 'Kỷ niệm đã xảy ra → Không bao giờ phai mờ',
      step1Title: '1. Đã gặp ở Kyoto',
      step1Sub: 'Kỷ niệm quá khứ',
      step2Title: '2. Lưu giữ mãi',
      step2Sub: 'Hiện tại & tương lai',
      nowPosition: 'right',
      flowKind: 'memory',
      nuanceVi: 'Hay đi kèm "never forget + V-ing" để nói về một trải nghiệm đáng nhớ đã qua.',
    },
  },
  {
    id: 'vp-stop',
    verb: 'stop',
    cefrLevel: 'B1',
    shortTagVi: 'Dừng lại ĐỂ làm gì vs Bỏ hẳn việc đang làm',
    toV: {
      formula: 'stop + to-V',
      sentenceEn: 'We stopped to buy gas on the way to Da Lat.',
      meaningVi: 'Chúng tôi dừng xe lại ĐỂ đổ xăng trên đường đi Đà Lạt.',
      timelineLabelVi: 'Tạm ngưng việc A (lái xe) → Chuyển sang làm việc B (đổ xăng)',
      step1Title: '1. Tạm dừng lái xe',
      step1Sub: 'Ngưng việc cũ',
      step2Title: '2. Đổ xăng',
      step2Sub: 'Mục đích mới (to-V)',
      nowPosition: 'middle',
      flowKind: 'stop-goal',
      nuanceVi: '"to-V" chỉ MỤC ĐÍCH của việc dừng lại (= in order to buy gas).',
    },
    vIng: {
      formula: 'stop + V-ing',
      sentenceEn: 'He stopped smoking three years ago.',
      meaningVi: 'Anh ấy đã bỏ hẳn thuốc lá cách đây 3 năm.',
      timelineLabelVi: 'Đang duy trì thói quen → Chấm dứt hoàn toàn hành động đó',
      step1Title: '1. Thói quen hút thuốc',
      step1Sub: 'Trước đây',
      step2Title: '2. Chấm dứt hẳn',
      step2Sub: 'Từ 3 năm trước',
      nowPosition: 'right',
      flowKind: 'stop-habit',
      nuanceVi: 'V-ing chính là hành động bị CHẤM DỨT / NGỪNG LẠI.',
    },
  },
  {
    id: 'vp-try',
    verb: 'try',
    cefrLevel: 'B1',
    shortTagVi: 'Cố gắng hết sức vs Thử một cách mới xem sao',
    toV: {
      formula: 'try + to-V',
      sentenceEn: 'I tried to open the jar, but the lid was stuck.',
      meaningVi: 'Tôi đã cố hết sức vặn mở chiếc lọ nhưng nắp bị kẹt cứng.',
      timelineLabelVi: 'Dồn nỗ lực vào mục tiêu khó (có thể thất bại)',
      step1Title: '1. Dùng hết sức lực',
      step1Sub: 'Nỗ lực (Effort)',
      step2Title: '2. Mở nắp lọ khó',
      step2Sub: 'Mục tiêu gian nan',
      nowPosition: 'middle',
      flowKind: 'forward',
      nuanceVi: 'Nhấn mạnh SỰ CỐ GẮNG (make an effort) với một việc khó khăn.',
    },
    vIng: {
      formula: 'try + V-ing',
      sentenceEn: 'Try restarting the computer if the app freezes.',
      meaningVi: 'Thử khởi động lại máy tính xem sao nếu ứng dụng bị đơ.',
      timelineLabelVi: 'Thử nghiệm 1 mẹo/giải pháp xem có hiệu quả không',
      step1Title: '1. Gặp vấn đề',
      step1Sub: 'App bị đơ',
      step2Title: '2. Thử giải pháp',
      step2Sub: 'Experiment (V-ing)',
      nowPosition: 'middle',
      flowKind: 'stop-goal',
      nuanceVi: 'Nhấn mạnh THỬ NGHIỆM một phương án (experiment) để xem kết quả ra sao.',
    },
  },
  {
    id: 'vp-regret',
    verb: 'regret',
    cefrLevel: 'B2',
    shortTagVi: 'Rất tiếc phải báo tin vs Hối hận vì đã làm',
    toV: {
      formula: 'regret + to-V',
      sentenceEn: 'We regret to inform you that your flight has been canceled.',
      meaningVi: 'Chúng tôi rất lấy làm tiếc phải thông báo rằng chuyến bay của quý khách đã bị hủy.',
      timelineLabelVi: 'Lấy làm tiếc ngay lúc sắp nói ra tin xấu (Trang trọng)',
      step1Title: '1. Bày tỏ sự lấy làm tiếc',
      step1Sub: 'Ngay lúc này',
      step2Title: '2. Thông báo tin xấu',
      step2Sub: 'inform / tell / say',
      nowPosition: 'left',
      flowKind: 'forward',
      nuanceVi: 'Gần như chỉ đi với các động từ báo tin (inform, announce, tell, say) trong thư trang trọng.',
    },
    vIng: {
      formula: 'regret + V-ing',
      sentenceEn: 'I regret selling the house too early.',
      meaningVi: 'Tôi hối hận vì đã bán căn nhà quá sớm.',
      timelineLabelVi: 'Đã lỡ làm trong quá khứ → Bây giờ thấy hối tiếc',
      step1Title: '1. Đã bán nhà sớm',
      step1Sub: 'Quyết định quá khứ',
      step2Title: '2. Cảm thấy hối hận',
      step2Sub: 'Hiện tại',
      nowPosition: 'right',
      flowKind: 'memory',
      nuanceVi: 'Diễn tả sự ân hận về một việc đã trót làm trong quá khứ.',
    },
  },
  {
    id: 'vp-go-on',
    verb: 'go on',
    cefrLevel: 'B2',
    shortTagVi: 'Chuyển sang giai đoạn mới vs Tiếp tục mãi 1 việc',
    toV: {
      formula: 'go on + to-V',
      sentenceEn: 'After law school, she went on to become a federal judge.',
      meaningVi: 'Sau trường luật, cô ấy tiếp bước trở thành một thẩm phán liên bang.',
      timelineLabelVi: 'Xong chặng 1 → Chuyển sang chặng/hành động MỚI',
      step1Title: '1. Tốt nghiệp trường luật',
      step1Sub: 'Giai đoạn 1',
      step2Title: '2. Trở thành thẩm phán',
      step2Sub: 'Bước ngoặt mới',
      nowPosition: 'middle',
      flowKind: 'forward',
      nuanceVi: 'Chỉ sự chuyển tiếp sang một hoạt động hoặc cột mốc MỚI sau khi xong việc trước.',
    },
    vIng: {
      formula: 'go on + V-ing',
      sentenceEn: 'He went on talking even after everyone stopped listening.',
      meaningVi: 'Anh ấy cứ tiếp tục nói mãi dù mọi người đã ngừng nghe.',
      timelineLabelVi: 'Tiếp diễn liên tục CÙNG MỘT hành động đó',
      step1Title: '1. Đang nói',
      step1Sub: 'Hành động A',
      step2Title: '2. Vẫn tiếp tục nói',
      step2Sub: 'Không đổi việc',
      nowPosition: 'middle',
      flowKind: 'stop-habit',
      nuanceVi: 'Tương đương "keep + V-ing" — làm tiếp chính hành động đang diễn ra.',
    },
  },
  {
    id: 'vp-mean',
    verb: 'mean',
    cefrLevel: 'B2',
    shortTagVi: 'Có ý định làm gì vs Đồng nghĩa với / Kéo theo',
    toV: {
      formula: 'mean + to-V',
      sentenceEn: 'I meant to call you last night, but my phone died.',
      meaningVi: 'Tối qua tôi định gọi cho bạn, nhưng điện thoại hết pin.',
      timelineLabelVi: 'Có chủ ý / dự định thực hiện một việc (= intend to)',
      step1Title: '1. Có ý định gọi',
      step1Sub: 'Intention',
      step2Title: '2. Gọi điện',
      step2Sub: 'Mục tiêu dự định',
      nowPosition: 'left',
      flowKind: 'forward',
      nuanceVi: 'Nghĩa là "có ý định" (= intend to). Phủ định: "I didn\'t mean to hurt you."',
    },
    vIng: {
      formula: 'mean + V-ing',
      sentenceEn: 'Success in a new language means practicing a little every day.',
      meaningVi: 'Thành công với một ngoại ngữ đồng nghĩa với việc luyện tập một chút mỗi ngày.',
      timelineLabelVi: 'Việc A đồng nghĩa / kéo theo hệ quả tất yếu là việc B',
      step1Title: '1. Mục tiêu thành công',
      step1Sub: 'Điều kiện A',
      step2Title: '2. Kéo theo luyện mỗi ngày',
      step2Sub: 'Hệ quả tất yếu (involve)',
      nowPosition: 'middle',
      flowKind: 'stop-goal',
      nuanceVi: 'Nghĩa là "đồng nghĩa với / đòi hỏi phải" (= involve / result in).',
    },
  },
  {
    id: 'vp-need',
    verb: 'need',
    cefrLevel: 'B2',
    shortTagVi: 'Chủ động cần làm vs Bị động cần được làm',
    toV: {
      formula: 'need + to-V (Chủ động)',
      sentenceEn: 'I need to wash the car before Sunday.',
      meaningVi: 'Tôi cần phải rửa chiếc xe trước Chủ nhật (Tôi tự làm).',
      timelineLabelVi: 'Chủ ngữ là NGƯỜI tự thực hiện hành động',
      step1Title: '1. Chủ ngữ "I" (Người)',
      step1Sub: 'Chủ động',
      step2Title: '2. Rửa xe (wash)',
      step2Sub: 'Hành động chủ động',
      nowPosition: 'left',
      flowKind: 'forward',
      nuanceVi: 'Chủ ngữ là người/tác nhân thực hiện hành động → dùng "need + to-V".',
    },
    vIng: {
      formula: 'need + V-ing (Nghĩa bị động)',
      sentenceEn: 'The car needs washing after our muddy road trip.',
      meaningVi: 'Chiếc xe cần được rửa sau chuyến đi đường lầy lội (= needs to be washed).',
      timelineLabelVi: 'Chủ ngữ là VẬT nhận tác động (= needs to be + V3)',
      step1Title: '1. Chủ ngữ "The car" (Vật)',
      step1Sub: 'Đối tượng chịu tác động',
      step2Title: '2. Cần ĐƯỢC rửa',
      step2Sub: '= needs to be washed',
      nowPosition: 'middle',
      flowKind: 'passive',
      nuanceVi: 'Cấu trúc cực kỳ tự nhiên! "S (vật) + need + V-ing" mang nghĩa BỊ ĐỘNG tương đương "need to be V3".',
    },
  },
];

export const VIETNAMESE_VERB_TRAPS: readonly VietnameseVerbTrap[] = [
  {
    id: 'trap-enjoy',
    wrongEn: 'I enjoy to swim on weekends.',
    rightEn: 'I enjoy swimming on weekends.',
    ruleGroup: 'V-ing only',
    explanationVi: '"enjoy" LUÔN đi với V-ing (không bao giờ dùng enjoy + to-V).',
  },
  {
    id: 'trap-suggest',
    wrongEn: 'She suggested me to go by train.',
    rightEn: 'She suggested going by train. / She suggested (that) I go by train.',
    ruleGroup: 'V-ing only',
    explanationVi: 'Lỗi kinh điển! Tuyệt đối KHÔNG viết "suggest + O + to-V". Hãy dùng "suggest + V-ing" hoặc "suggest that + S + V(nguyên thể)".',
  },
  {
    id: 'trap-look-forward',
    wrongEn: 'I look forward to hear from you soon.',
    rightEn: 'I look forward to hearing from you soon.',
    ruleGroup: 'to là giới từ (+ V-ing)',
    explanationVi: 'Chữ "to" trong "look forward to" là GIỚI TỪ (không phải to-V), nên phía sau bắt buộc là V-ing hoặc Danh từ!',
  },
  {
    id: 'trap-used-to',
    wrongEn: 'I am used to get up at 6 AM now.',
    rightEn: 'I am used to getting up at 6 AM now. (≠ I used to get up at 6 AM.)',
    ruleGroup: 'to là giới từ (+ V-ing)',
    explanationVi: '"used to + V0" = đã từng làm trong quá khứ (giờ bỏ); còn "be/get used to + V-ing" = quen với việc gì.',
  },
  {
    id: 'trap-worth',
    wrongEn: 'Hoi An is definitely worth to visit.',
    rightEn: 'Hoi An is definitely worth visiting.',
    ruleGroup: 'V-ing only',
    explanationVi: 'Tính từ "worth" luôn đi trực tiếp với V-ing ("worth visiting / worth reading"), không dùng "to-V".',
  },
  {
    id: 'trap-avoid',
    wrongEn: 'He avoided to answer my question.',
    rightEn: 'He avoided answering my question.',
    ruleGroup: 'V-ing only',
    explanationVi: 'Nhóm động từ tránh né/trì hoãn (avoid, postpone, delay, risk, deny, mind) luôn đi với V-ing.',
  },
  {
    id: 'trap-want-that',
    wrongEn: 'I want that you come to my party.',
    rightEn: 'I want you to come to my party.',
    ruleGroup: 'Cấu trúc + O + to-V',
    explanationVi: 'Dịch sát từ "muốn rằng bạn..."! Tiếng Anh dùng "want + O + to-V", không dùng "want that...".',
  },
];

export const VERB_PATTERN_REFERENCE_GROUPS: ReadonlyArray<{
  title: string;
  formula: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'sky';
  verbs: string[];
}> = [
  {
    title: 'Luôn đi với V-ing',
    formula: 'V + V-ing',
    tone: 'emerald',
    verbs: [
      'enjoy', 'avoid', 'mind', 'finish', 'suggest', 'recommend', 'consider',
      'keep', 'practice', 'deny', 'admit', 'postpone', 'risk', 'miss', 'worth',
    ],
  },
  {
    title: 'Luôn đi với to-V',
    formula: 'V + to-V',
    tone: 'indigo',
    verbs: [
      'decide', 'plan', 'hope', 'expect', 'promise', 'refuse', 'offer',
      'afford', 'manage', 'fail', 'pretend', 'agree', 'seem', 'tend', 'hesitate',
    ],
  },
  {
    title: '"to" là Giới từ (+ V-ing)',
    formula: '... to + V-ing',
    tone: 'amber',
    verbs: [
      'look forward to', 'be used to', 'get used to', 'object to',
      'be accustomed to', 'be committed to', 'be dedicated to', 'confess to',
    ],
  },
  {
    title: 'Động từ nguyên thể không "to"',
    formula: 'V + O + V0',
    tone: 'sky',
    verbs: [
      'make + O + V0', 'let + O + V0', 'have + O (người) + V0',
      'help + O + (to) V0', 'had better + V0', 'would rather + V0',
    ],
  },
];

export const CAUSATIVE_PAIRS: readonly CausativePairItem[] = [
  {
    id: 'caus-hair',
    labelVi: 'Cắt tóc (Tự cắt vs Ra tiệm cắt)',
    diySentenceEn: 'I cut my hair last night.',
    diyMeaningVi: 'Tối qua tôi TỰ cầm kéo cắt tóc cho mình.',
    causativeSentenceEn: 'I had my hair cut yesterday.',
    causativeMeaningVi: 'Hôm qua tôi đi tiệm (nhờ/thuê thợ) cắt tóc.',
    formula: 'have / get + Object (vật) + V3/ed',
    noteVi: 'Nếu nói "I cut my hair" với người bản xứ, họ sẽ tưởng bạn tự đứng trước gương cắt lấy!',
  },
  {
    id: 'caus-laptop',
    labelVi: 'Sửa laptop (Tự tháo sửa vs Mang ra tiệm)',
    diySentenceEn: 'She repaired her laptop over the weekend.',
    diyMeaningVi: 'Cuối tuần cô ấy TỰ sửa chiếc laptop của mình.',
    causativeSentenceEn: 'She got her laptop repaired at the service center.',
    causativeMeaningVi: 'Cô ấy mang laptop ra trung tâm bảo hành để thợ sửa.',
    formula: 'get + Object (vật) + V3/ed (thân mật, tự nhiên)',
    noteVi: '"get something done" rất hay dùng trong giao tiếp hàng ngày, đồng nghĩa với "have something done".',
  },
  {
    id: 'caus-passport',
    labelVi: 'Chụp ảnh hộ chiếu (Tự chụp vs Thuê studio)',
    diySentenceEn: 'We took our passport photos at home.',
    diyMeaningVi: 'Chúng tôi TỰ chụp ảnh hộ chiếu ở nhà.',
    causativeSentenceEn: 'We had our passport photos taken at a studio.',
    causativeMeaningVi: 'Chúng tôi ra tiệm chụp ảnh hộ chiếu.',
    formula: 'have + Object + V3/ed',
    noteVi: 'Cấu trúc này cũng dùng cho sự cố không mong muốn: "He had his wallet stolen on the bus."',
  },
];

export const CAUSATIVE_SPECIAL_RULES: readonly CausativeSpecialRule[] = [
  {
    id: 'spec-make-let',
    title: 'make / let / have + O (người) + V0',
    formula: 'make / let / have + O + V0 (KHÔNG có "to")',
    exampleEn: 'They made me sign the NDA before entering. / My boss let me leave early.',
    wrongEn: 'They made me to sign the NDA.',
    meaningVi: 'Họ bắt tôi ký thỏa thuận bảo mật. / Sếp cho phép tôi về sớm.',
    tipVi: 'Lưu ý đảo sang Bị động thì "be made" PHẢI thêm "to": "I was made to sign the NDA."',
  },
  {
    id: 'spec-help',
    title: 'help + O + (to) V0',
    formula: 'help + (O) + V0  HOẶC  to-V',
    exampleEn: 'This checklist helped me organize (hoặc to organize) my essay.',
    meaningVi: 'Bảng kiểm này giúp tôi sắp xếp bài luận gọn gàng hơn.',
    tipVi: 'Cả hai dạng có "to" và không "to" đều chuẩn; Anh–Mỹ hiện đại thường bỏ "to" cho gọn.',
  },
  {
    id: 'spec-perfect-gerund',
    title: 'Perfect Gerund & Perfect Infinitive (Nhấn mạnh đã xảy ra TRƯỚC)',
    formula: 'having + V3  |  to have + V3',
    exampleEn: 'He denied having seen the email. / She seems to have forgotten our meeting.',
    meaningVi: 'Anh ấy phủ nhận việc đã từng thấy email đó. / Có vẻ cô ấy đã quên cuộc họp rồi.',
    tipVi: 'Dùng ở bậc B2–C1 khi muốn nhấn mạnh hành động phía sau đã xảy ra TRƯỚC động từ chính.',
  },
];

export const VERB_PATTERNS_QUIZ: readonly VerbPatternQuizQuestion[] = [
  {
    id: 'vpq-1',
    tag: 'Meaning Shift',
    promptEn: 'Please remember ___ the lights before you leave the office.',
    contextVi: 'Nhắc đồng nghiệp một việc cần làm sắp tới.',
    options: [
      { id: 'a', label: 'turning off' },
      { id: 'b', label: 'to turn off' },
      { id: 'c', label: 'turn off' },
    ],
    correctId: 'b',
    explanationVi: 'Nhớ ĐỂ LÀM một nhiệm vụ phía trước → dùng "remember + to-V" ("remember to turn off").',
  },
  {
    id: 'vpq-2',
    tag: 'Meaning Shift',
    promptEn: 'On the drive to Hue, we stopped ___ a quick cup of coffee.',
    contextVi: 'Tạm dừng lái xe để ghé mua cà phê.',
    options: [
      { id: 'a', label: 'to grab' },
      { id: 'b', label: 'grabbing' },
      { id: 'c', label: 'grab' },
    ],
    correctId: 'a',
    explanationVi: 'Dừng việc A (lái xe) ĐỂ làm việc B (mua cà phê) → "stop + to-V".',
  },
  {
    id: 'vpq-3',
    tag: 'Meaning Shift',
    promptEn: 'My bicycle brakes are squeaking — the bike really needs ___.',
    contextVi: 'Chiếc xe (vật) cần ĐƯỢC sửa chữa.',
    options: [
      { id: 'a', label: 'to repair' },
      { id: 'b', label: 'repairing' },
      { id: 'c', label: 'repair' },
    ],
    correctId: 'b',
    explanationVi: 'Chủ ngữ là VẬT ("the bike") mang nghĩa bị động → "need + V-ing" (= needs to be repaired).',
  },
  {
    id: 'vpq-4',
    tag: 'Bẫy Vietlish',
    promptEn: 'I really look forward to ___ your feedback next Monday.',
    contextVi: 'Câu kết email công sở chuẩn.',
    options: [
      { id: 'a', label: 'receive' },
      { id: 'b', label: 'receiving' },
      { id: 'c', label: 'received' },
    ],
    correctId: 'b',
    explanationVi: '"to" trong "look forward to" là giới từ → bắt buộc đi với V-ing ("receiving").',
  },
  {
    id: 'vpq-5',
    tag: 'Bẫy Vietlish',
    promptEn: 'Our team lead suggested ___ the presentation to 10 slides.',
    contextVi: 'Tránh bẫy "suggested us to shorten".',
    options: [
      { id: 'a', label: 'us to shorten' },
      { id: 'b', label: 'to shorten' },
      { id: 'c', label: 'shortening' },
    ],
    correctId: 'c',
    explanationVi: '"suggest" không đi với "O + to-V"; phải dùng "suggest + V-ing" ("suggested shortening").',
  },
  {
    id: 'vpq-6',
    tag: 'Thể truyền khiến',
    promptEn: 'I did not fix the screen myself — I ___ at a local shop.',
    contextVi: 'Thuê thợ ngoài sửa màn hình điện thoại.',
    options: [
      { id: 'a', label: 'repaired my phone' },
      { id: 'b', label: 'had my phone repaired' },
      { id: 'c', label: 'had repaired my phone' },
    ],
    correctId: 'b',
    explanationVi: 'Nhờ/thuê người khác làm → "have + Object + V3/ed" ("had my phone repaired").',
  },
  {
    id: 'vpq-7',
    tag: 'Bare Infinitive',
    promptEn: 'The security guard made every visitor ___ in at the front desk.',
    contextVi: 'Cấu trúc "make + O + V0".',
    options: [
      { id: 'a', label: 'to sign' },
      { id: 'b', label: 'signing' },
      { id: 'c', label: 'sign' },
    ],
    correctId: 'c',
    explanationVi: '"make + O + V0" ở câu chủ động KHÔNG dùng "to" ("made every visitor sign").',
  },
  {
    id: 'vpq-8',
    tag: 'Meaning Shift',
    promptEn: 'If the Wi-Fi keeps dropping, try ___ the router for 30 seconds.',
    contextVi: 'Thử nghiệm một mẹo khắc phục xem có hiệu quả không.',
    options: [
      { id: 'a', label: 'unplugging' },
      { id: 'b', label: 'to unplug' },
      { id: 'c', label: 'unplug' },
    ],
    correctId: 'a',
    explanationVi: 'Thử một giải pháp/mẹo xem có tác dụng không → "try + V-ing" ("try unplugging").',
  },
  {
    id: 'vpq-9',
    tag: 'Bẫy Vietlish',
    promptEn: 'After two months in London, Minh finally got used to ___ on the left.',
    contextVi: 'Dần quen với việc lái xe bên trái.',
    options: [
      { id: 'a', label: 'drive' },
      { id: 'b', label: 'driving' },
      { id: 'c', label: 'drove' },
    ],
    correctId: 'b',
    explanationVi: '"get/be used to + V-ing" = dần quen với việc gì ("got used to driving").',
  },
  {
    id: 'vpq-10',
    tag: 'Meaning Shift',
    promptEn: 'We regret ___ you that all seats for the workshop are now full.',
    contextVi: 'Thông báo trang trọng rất tiếc phải báo tin.',
    options: [
      { id: 'a', label: 'informing' },
      { id: 'b', label: 'to inform' },
      { id: 'c', label: 'having informed' },
    ],
    correctId: 'b',
    explanationVi: 'Bày tỏ lấy làm tiếc khi sắp báo tin xấu → "regret + to inform/tell/announce".',
  },
  {
    id: 'vpq-11',
    tag: 'Bẫy Vietlish',
    promptEn: 'That documentary about ocean ecosystems is definitely worth ___.',
    contextVi: 'Cấu trúc "be worth + V-ing".',
    options: [
      { id: 'a', label: 'watching' },
      { id: 'b', label: 'to watch' },
      { id: 'c', label: 'watch' },
    ],
    correctId: 'a',
    explanationVi: 'Tính từ "worth" luôn đi trực tiếp với V-ing ("worth watching").',
  },
  {
    id: 'vpq-12',
    tag: 'Perfect Infinitive',
    promptEn: 'She is usually punctual — she seems ___ about today’s call.',
    contextVi: 'Có vẻ cô ấy đã quên mất cuộc gọi rồi (hành động quên xảy ra trước).',
    options: [
      { id: 'a', label: 'forgetting' },
      { id: 'b', label: 'to have forgotten' },
      { id: 'c', label: 'having forgotten' },
    ],
    correctId: 'b',
    explanationVi: '"seem + to have + V3" nhấn mạnh việc quên đã xảy ra trước thời điểm nói.',
  },
];

export type ConditionalTimeTag = 'QUÁ KHỨ' | 'HIỆN TẠI' | 'TƯƠNG LAI' | 'MỌI LÚC';

export interface ConditionalUniverseItem {
  id: string;
  shortName: string;
  titleVi: string;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1';
  formula: string;
  invertedFormula: string | null;
  invertedLeadWord: 'Should' | 'Were' | 'Had' | null;
  standardSentenceEn: string;
  invertedSentenceEn: string | null;
  meaningVi: string;
  conditionTime: ConditionalTimeTag;
  resultTime: ConditionalTimeTag;
  realityConditionVi: string;
  realityResultVi: string;
  whatIfConditionVi: string;
  whatIfResultVi: string;
  avoidTrapVi: string;
}

export interface WishSubjunctiveItem {
  id: string;
  title: string;
  formula: string;
  exampleEn: string;
  wrongEn?: string;
  meaningVi: string;
  nuanceVi: string;
}

export interface NeedntComparisonItem {
  mode: 'neednt-have' | 'didnt-need';
  formula: string;
  badgeVi: string;
  didActionHappen: boolean;
  sentenceEn: string;
  meaningVi: string;
  storyVi: string;
}

export interface WhatIfQuizQuestion {
  id: string;
  tag: string;
  promptEn: string;
  contextVi: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  explanationVi: string;
}

export const CONDITIONAL_UNIVERSES: readonly ConditionalUniverseItem[] = [
  {
    id: 'cond-0',
    shortName: 'Loại 0',
    titleVi: 'Điều kiện Loại 0 — Sự thật luôn đúng',
    cefrLevel: 'A2',
    formula: 'If + Present Simple, Present Simple',
    invertedFormula: null,
    invertedLeadWord: null,
    standardSentenceEn: 'If you heat ice to 0°C, it melts.',
    invertedSentenceEn: null,
    meaningVi: 'Nếu bạn đun đá tới 0°C, nó sẽ tan chảy (quy luật tự nhiên).',
    conditionTime: 'MỌI LÚC',
    resultTime: 'MỌI LÚC',
    realityConditionVi: 'Đun đá tới 0°C',
    realityResultVi: 'Đá luôn tan chảy (100% đúng)',
    whatIfConditionVi: 'Mọi lần đun đá (quy luật)',
    whatIfResultVi: 'Kết quả tất yếu không đổi',
    avoidTrapVi: 'Loại 0 không dùng đảo ngữ trang trọng; có thể thay "If" bằng "When" mà không đổi nghĩa.',
  },
  {
    id: 'cond-1',
    shortName: 'Loại 1',
    titleVi: 'Điều kiện Loại 1 — Có thể xảy ra ở tương lai',
    cefrLevel: 'B1',
    formula: 'If + Present Simple, will / can / may + V0',
    invertedFormula: 'Should + S + V0, main clause',
    invertedLeadWord: 'Should',
    standardSentenceEn: 'If you require further assistance, please contact our team.',
    invertedSentenceEn: 'Should you require further assistance, please contact our team.',
    meaningVi: 'Nếu quý khách cần hỗ trợ thêm, vui lòng liên hệ đội ngũ của chúng tôi.',
    conditionTime: 'TƯƠNG LAI',
    resultTime: 'TƯƠNG LAI',
    realityConditionVi: 'Chưa biết có cần hỗ trợ không',
    realityResultVi: 'Có khả năng thật ở tương lai',
    whatIfConditionVi: 'Nếu phát sinh nhu cầu hỗ trợ',
    whatIfResultVi: 'Liên hệ đội ngũ ngay',
    avoidTrapVi: 'TRỊ LỖI KINH ĐIỂN: Tuyệt đối KHÔNG viết "If I will see him" — mệnh đề If dùng Hiện tại đơn ("If I see him").',
  },
  {
    id: 'cond-2',
    shortName: 'Loại 2',
    titleVi: 'Điều kiện Loại 2 — Giả định trái hiện tại',
    cefrLevel: 'B1',
    formula: 'If + Past Simple / were, would / could + V0',
    invertedFormula: 'Were + S + (to-V / adj / noun), would + V0',
    invertedLeadWord: 'Were',
    standardSentenceEn: 'If I were rich, I would fund a free library in my hometown.',
    invertedSentenceEn: 'Were I rich, I would fund a free library in my hometown.',
    meaningVi: 'Nếu bây giờ tôi giàu, tôi sẽ tài trợ một thư viện miễn phí ở quê nhà.',
    conditionTime: 'HIỆN TẠI',
    resultTime: 'HIỆN TẠI',
    realityConditionVi: 'Hiện tại tôi chưa giàu',
    realityResultVi: 'Chưa thể tự tài trợ thư viện',
    whatIfConditionVi: 'Giá như bây giờ tôi giàu',
    whatIfResultVi: 'Sẽ xây thư viện miễn phí ngay',
    avoidTrapVi: 'Trong văn chuẩn & đảo ngữ, dùng "Were" cho mọi ngôi ("Were I / Were she"), không đảo "Was I".',
  },
  {
    id: 'cond-3',
    shortName: 'Loại 3',
    titleVi: 'Điều kiện Loại 3 — Giả định trái quá khứ',
    cefrLevel: 'B2',
    formula: 'If + had + V3, would have + V3',
    invertedFormula: 'Had + S + V3, would have + V3',
    invertedLeadWord: 'Had',
    standardSentenceEn: 'If we had known about the traffic jam, we would have taken the train.',
    invertedSentenceEn: 'Had we known about the traffic jam, we would have taken the train.',
    meaningVi: 'Nếu lúc đó chúng tôi biết có kẹt xe, chúng tôi đã đi tàu rồi.',
    conditionTime: 'QUÁ KHỨ',
    resultTime: 'QUÁ KHỨ',
    realityConditionVi: 'Lúc đó không biết kẹt xe',
    realityResultVi: 'Đã lái xe và bị tắc đường',
    whatIfConditionVi: 'Giá như lúc đó đã biết trước',
    whatIfResultVi: 'Đã chọn đi tàu cho kịp giờ',
    avoidTrapVi: 'TRỊ LỖI KINH ĐIỂN: Tuyệt đối KHÔNG viết "If we would have known" — mệnh đề If chỉ dùng "had + V3"!',
  },
  {
    id: 'cond-mixed-a',
    shortName: 'Hỗn hợp 3 → 2',
    titleVi: 'Hỗn hợp A — Quá khứ giả định → Kết quả HIỆN TẠI',
    cefrLevel: 'C1',
    formula: 'If + had + V3 (Quá khứ), would + V0 + now (Hiện tại)',
    invertedFormula: 'Had + S + V3, would + V0 + now',
    invertedLeadWord: 'Had',
    standardSentenceEn: 'If I had studied medicine, I would be a doctor now.',
    invertedSentenceEn: 'Had I studied medicine, I would be a doctor now.',
    meaningVi: 'Nếu năm xưa tôi học ngành y, thì BÂY GIỜ tôi đã là bác sĩ rồi.',
    conditionTime: 'QUÁ KHỨ',
    resultTime: 'HIỆN TẠI',
    realityConditionVi: 'Trước đây không học ngành y',
    realityResultVi: 'Hiện tại không phải bác sĩ',
    whatIfConditionVi: 'Giá như năm xưa đã học y (Loại 3)',
    whatIfResultVi: 'Bây giờ đang là bác sĩ (Loại 2)',
    avoidTrapVi: 'Nhìn chữ "now / today" ở vế sau: kết quả đang ở HIỆN TẠI nên dùng "would be", không dùng "would have been".',
  },
  {
    id: 'cond-mixed-b',
    shortName: 'Hỗn hợp 2 → 3',
    titleVi: 'Hỗn hợp B — Tính cách HIỆN TẠI → Kết quả QUÁ KHỨ',
    cefrLevel: 'C1',
    formula: 'If + Past Simple / were (Bản chất hiện tại), would have + V3 (Quá khứ)',
    invertedFormula: 'Were + S + not + adj, would have + V3',
    invertedLeadWord: 'Were',
    standardSentenceEn: "If I weren't so shy, I would have spoken to her at the party.",
    invertedSentenceEn: 'Were I not so shy, I would have spoken to her at the party.',
    meaningVi: 'Nếu tôi không phải người hay ngại như vậy, tôi đã bắt chuyện với cô ấy ở bữa tiệc hôm đó rồi.',
    conditionTime: 'HIỆN TẠI',
    resultTime: 'QUÁ KHỨ',
    realityConditionVi: 'Bản tính tôi vốn hay ngại',
    realityResultVi: 'Hôm tiệc đã không dám bắt chuyện',
    whatIfConditionVi: 'Nếu bản tính không ngại (Loại 2)',
    whatIfResultVi: 'Hôm đó đã nói chuyện rồi (Loại 3)',
    avoidTrapVi: 'Khi đảo ngữ phủ định, đặt "not" SAU chủ ngữ: "Were I not..." (KHÔNG viết "Weren\'t I...").',
  },
];

export const NEEDNT_VS_DIDNT_NEED: readonly NeedntComparisonItem[] = [
  {
    mode: 'neednt-have',
    formula: "needn't have + V3",
    badgeVi: 'ĐÃ LỠ LÀM rồi (nhưng hóa ra không cần)',
    didActionHappen: true,
    sentenceEn: "You needn't have brought an umbrella — the rain stopped an hour ago.",
    meaningVi: 'Bạn đã mang ô theo rồi, nhưng thực ra không cần thiết (mưa tạnh từ 1 tiếng trước).',
    storyVi: 'Hành động ĐÃ XẢY RA (cầm ô tới nơi) → sau đó mới biết là thừa công.',
  },
  {
    mode: 'didnt-need',
    formula: "didn't need to + V0",
    badgeVi: 'KHÔNG CẦN nên ĐÃ KHÔNG LÀM',
    didActionHappen: false,
    sentenceEn: "I didn't need to wake up early today because it's a public holiday.",
    meaningVi: 'Hôm nay là ngày lễ nên tôi không cần dậy sớm (và tôi đã ngủ nướng thật!).',
    storyVi: 'Biết trước là không cần thiết → nên thường ĐÃ KHÔNG thực hiện hành động đó.',
  },
];

export const WISH_AND_SUBJUNCTIVE_CARDS: readonly WishSubjunctiveItem[] = [
  {
    id: 'ws-present',
    title: 'I wish / If only + Past Simple / were (Ước trái hiện tại)',
    formula: 'I wish / If only + S + V2 / were',
    exampleEn: 'I wish I spoke Japanese fluently. / If only I were closer to my family.',
    wrongEn: 'I wish I can speak Japanese fluently.',
    meaningVi: 'Ước gì hiện tại tôi nói tiếng Nhật trôi chảy.',
    nuanceVi: 'Ước cho hiện tại luôn lùi 1 thì về Quá khứ đơn (can → could, am/is → were).',
  },
  {
    id: 'ws-past',
    title: 'I wish / If only + Past Perfect (Nuối tiếc quá khứ)',
    formula: 'I wish / If only + S + had + V3',
    exampleEn: 'If only I had backed up my thesis before my laptop crashed!',
    wrongEn: 'I wish I backed up my thesis yesterday.',
    meaningVi: 'Giá như hôm qua tôi đã sao lưu luận văn trước khi máy hỏng!',
    nuanceVi: 'Tiếc việc đã qua trong quá khứ bắt buộc dùng "had + V3".',
  },
  {
    id: 'ws-would-could',
    title: 'I wish + would (Phàn nàn người khác) vs I wish I could (Bản thân)',
    formula: 'wish + O (khác chủ ngữ) + would  |  wish + I + could',
    exampleEn: 'I wish my neighbor would stop drilling at 7 AM. / I wish I could travel more.',
    wrongEn: 'I wish I would travel more.',
    meaningVi: 'Ước gì hàng xóm đừng khoan lúc 7h sáng nữa. / Ước gì tôi có thể đi du lịch nhiều hơn.',
    nuanceVi: 'KHÔNG dùng "I wish I would..." cho chính bản thân mình — hãy dùng "I wish I could...".',
  },
  {
    id: 'ws-would-rather',
    title: 'would rather & had better & it’s (high) time',
    formula: "had better + V0 | would rather + V0 / S + V2 | it's high time + S + V2",
    exampleEn: "You had better leave now. / It's high time we upgraded the server.",
    wrongEn: "You had better to leave now. / It's high time we upgrade the server.",
    meaningVi: 'Bạn nên đi ngay đi kẻo trễ. / Đã quá đến lúc chúng ta nâng cấp máy chủ rồi.',
    nuanceVi: '"had better" KHÔNG có "to"; còn "It\'s (high/about) time + S + V2" mang sắc thái nhắc việc đã hơi muộn.',
  },
  {
    id: 'ws-unless-evenif',
    title: 'Unless (Tránh phủ định kép) & Even if vs Even though',
    formula: 'Unless = If ... not  |  Even if (giả định) ≠ Even though (sự thật)',
    exampleEn: "You won't pass unless you practice. / Even if it rains tomorrow, we'll go. (≠ Even though it is raining now...)",
    wrongEn: "Unless he didn't study, he wouldn't fail.",
    meaningVi: 'Bạn sẽ không đậu trừ khi bạn luyện tập. / Kể cả ngày mai có mưa (chưa chắc mưa), ta vẫn đi.',
    nuanceVi: '"Unless" bản thân đã mang nghĩa phủ định nên tránh ghép thêm "not" gây rối; "Even though" dùng cho sự thật ĐANG/ĐÃ xảy ra.',
  },
];

export const WHAT_IF_QUIZ: readonly WhatIfQuizQuestion[] = [
  {
    id: 'wiq-1',
    tag: 'Bẫy If + would',
    promptEn: 'If I ___ about the deadline change, I would have submitted early.',
    contextVi: 'Điều kiện Loại 3 (trái quá khứ).',
    options: [
      { id: 'a', label: 'would have known' },
      { id: 'b', label: 'had known' },
      { id: 'c', label: 'knew' },
    ],
    correctId: 'b',
    explanationVi: 'Tuyệt đối không dùng "would have" trong mệnh đề If — Loại 3 dùng "If + had + V3".',
  },
  {
    id: 'wiq-2',
    tag: 'Mixed Conditional 3 → 2',
    promptEn: 'If she had accepted that scholarship in 2022, she ___ in London now.',
    contextVi: 'Hành động quá khứ ảnh hưởng đến kết quả HIỆN TẠI ("now").',
    options: [
      { id: 'a', label: 'would live' },
      { id: 'b', label: 'would have lived' },
      { id: 'c', label: 'lived' },
    ],
    correctId: 'a',
    explanationVi: 'Kết quả đang ở hiện tại ("now") → vế sau dùng "would + V0" ("would live").',
  },
  {
    id: 'wiq-3',
    tag: 'Đảo ngữ Loại 3',
    promptEn: '___ earlier, we would not have missed the opening keynote.',
    contextVi: 'Đảo ngữ trang trọng bỏ chữ "If".',
    options: [
      { id: 'a', label: 'Had we left' },
      { id: 'b', label: 'Did we leave' },
      { id: 'c', label: 'Would we have left' },
    ],
    correctId: 'a',
    explanationVi: 'Đảo ngữ Loại 3: "If we had left" → "Had we left".',
  },
  {
    id: 'wiq-4',
    tag: "Needn't have vs Didn't need to",
    promptEn: 'Why did you buy so many snacks? You ___ — we already have plenty!',
    contextVi: 'Người kia ĐÃ LỠ MUA rồi nhưng hóa ra không cần.',
    options: [
      { id: 'a', label: "didn't need to buy" },
      { id: 'b', label: "needn't have bought" },
      { id: 'c', label: "needn't buy" },
    ],
    correctId: 'b',
    explanationVi: 'Việc mua snack ĐÃ XẢY RA nhưng hóa ra thừa → dùng "needn\'t have + V3".',
  },
  {
    id: 'wiq-5',
    tag: 'Đảo ngữ Loại 1',
    promptEn: '___ any technical issues arise during checkout, please call support.',
    contextVi: 'Đảo ngữ Loại 1 trang trọng trong email/tài liệu.',
    options: [
      { id: 'a', label: 'Should' },
      { id: 'b', label: 'Were' },
      { id: 'c', label: 'Had' },
    ],
    correctId: 'a',
    explanationVi: 'Đảo ngữ Điều kiện Loại 1 dùng "Should + S + V0".',
  },
  {
    id: 'wiq-6',
    tag: 'Bẫy I wish + would',
    promptEn: 'I love Spain — I wish I ___ speak Spanish fluently.',
    contextVi: 'Chủ ngữ 2 vế giống nhau ("I ... I").',
    options: [
      { id: 'a', label: 'would' },
      { id: 'b', label: 'could' },
      { id: 'c', label: 'can' },
    ],
    correctId: 'b',
    explanationVi: 'Không dùng "I wish I would" cho chính bản thân mình → dùng "I wish I could".',
  },
  {
    id: 'wiq-7',
    tag: 'Had better',
    promptEn: 'The storm is getting closer — we had better ___ indoors now.',
    contextVi: 'Cấu trúc "had better" không đi với "to".',
    options: [
      { id: 'a', label: 'to stay' },
      { id: 'b', label: 'stay' },
      { id: 'c', label: 'staying' },
    ],
    correctId: 'b',
    explanationVi: '"had better + V0" (nguyên thể không "to") → "had better stay".',
  },
  {
    id: 'wiq-8',
    tag: "It's high time",
    promptEn: "Our website is five years old — it's high time we ___ the design.",
    contextVi: 'Cấu trúc giả định nhấn mạnh việc đáng lẽ phải làm rồi.',
    options: [
      { id: 'a', label: 'refreshed' },
      { id: 'b', label: 'refresh' },
      { id: 'c', label: 'will refresh' },
    ],
    correctId: 'a',
    explanationVi: '"It\'s (high) time + S + Past Simple" → "it\'s high time we refreshed".',
  },
  {
    id: 'wiq-9',
    tag: 'Bẫy If + will',
    promptEn: 'If it ___ tomorrow morning, we will move the workshop indoors.',
    contextVi: 'Điều kiện Loại 1 (tương lai có thật).',
    options: [
      { id: 'a', label: 'will rain' },
      { id: 'b', label: 'rains' },
      { id: 'c', label: 'would rain' },
    ],
    correctId: 'b',
    explanationVi: 'Mệnh đề If của Loại 1 dùng Hiện tại đơn ("If it rains"), KHÔNG dùng "will".',
  },
  {
    id: 'wiq-10',
    tag: 'Even if vs Even though',
    promptEn: '___ she was exhausted after the flight, she still joined the dinner.',
    contextVi: 'Sự thật ĐÃ XẢY RA (cô ấy thực sự đã rất mệt).',
    options: [
      { id: 'a', label: 'Even if' },
      { id: 'b', label: 'Even though' },
      { id: 'c', label: 'Unless' },
    ],
    correctId: 'b',
    explanationVi: 'Tình huống là sự thật đã xảy ra → dùng "Even though" (= mặc dù); "Even if" dùng cho giả định.',
  },
  {
    id: 'wiq-11',
    tag: 'Đảo ngữ phủ định Loại 2',
    promptEn: '___ so afraid of heights, I would have climbed the observation tower.',
    contextVi: 'Đảo ngữ Hỗn hợp 2 → 3 dạng phủ định.',
    options: [
      { id: 'a', label: "Weren't I" },
      { id: 'b', label: 'Were I not' },
      { id: 'c', label: 'Had I not' },
    ],
    correctId: 'b',
    explanationVi: 'Khi đảo ngữ phủ định, KHÔNG viết tắt "Weren\'t I" — chuẩn là "Were I not".',
  },
  {
    id: 'wiq-12',
    tag: 'Unless',
    promptEn: 'You cannot access the member hub ___ you sign in first.',
    contextVi: 'Tránh phủ định kép với "unless".',
    options: [
      { id: 'a', label: 'unless' },
      { id: 'b', label: "unless you don't" },
      { id: 'c', label: 'if' },
    ],
    correctId: 'a',
    explanationVi: '"unless" đã mang nghĩa "trừ khi / nếu không", nên dùng mệnh đề khẳng định phía sau: "unless you sign in".',
  },
];

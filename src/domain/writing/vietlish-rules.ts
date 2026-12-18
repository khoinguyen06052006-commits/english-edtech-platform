export type VietlishCategory =
  | 'word-choice'
  | 'redundancy'
  | 'prepositions'
  | 'verb-forms'
  | 'articles-agreement'
  | 'punctuation';

export type VietlishSeverityColor = 'grammar' | 'vietlish' | 'punctuation';

export interface VietlishRule {
  id: string;
  category: VietlishCategory;
  pattern: string;
  flags: string;
  messageVi: string;
  /** Replacement string (supports regex capture groups like $1, $2) */
  suggestion: string;
  exampleFix: string;
}

export interface VietlishMatch {
  matchId: string;
  ruleId: string;
  category: VietlishCategory;
  severityColor: VietlishSeverityColor;
  start: number;
  end: number;
  matchedText: string;
  replacementText: string;
  messageVi: string;
  exampleFix: string;
}

export interface VietlishLintReport {
  matches: VietlishMatch[];
  countsByCategory: Record<VietlishCategory, number>;
  totalIssues: number;
}

export interface VietlishSampleParagraph {
  id: string;
  titleVi: string;
  level: string;
  text: string;
}

export const VIETLISH_CATEGORY_META: Record<
  VietlishCategory,
  {
    labelVi: string;
    severityColor: VietlishSeverityColor;
    underlineClass: string;
    badgeClass: string;
  }
> = {
  'word-choice': {
    labelVi: 'Dịch sát chữ (Vietlish)',
    severityColor: 'vietlish',
    underlineClass:
      'decoration-amber-500 bg-amber-100/80 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  redundancy: {
    labelVi: 'Thừa từ / Lặp liên từ',
    severityColor: 'vietlish',
    underlineClass:
      'decoration-orange-500 bg-orange-100/80 text-orange-950 dark:bg-orange-500/20 dark:text-orange-100',
    badgeClass:
      'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200',
  },
  prepositions: {
    labelVi: 'Sai giới từ',
    severityColor: 'vietlish',
    underlineClass:
      'decoration-amber-600 bg-amber-100/80 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  'verb-forms': {
    labelVi: 'Sai dạng động từ / Thì',
    severityColor: 'grammar',
    underlineClass:
      'decoration-rose-500 bg-rose-100/80 text-rose-950 dark:bg-rose-500/20 dark:text-rose-100',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
  },
  'articles-agreement': {
    labelVi: 'Mạo từ / Số ít–nhiều',
    severityColor: 'grammar',
    underlineClass:
      'decoration-rose-500 bg-rose-100/80 text-rose-950 dark:bg-rose-500/20 dark:text-rose-100',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
  },
  punctuation: {
    labelVi: 'Dấu câu & Chính tả',
    severityColor: 'punctuation',
    underlineClass:
      'decoration-purple-500 bg-purple-100/80 text-purple-950 dark:bg-purple-500/20 dark:text-purple-100',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200',
  },
};

/**
 * 130 curated, ReDoS-safe local Vietlish & ESL writing rules across 6 categories.
 */
export const VIETLISH_RULES: VietlishRule[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. WORD-CHOICE / LITERAL TRANSLATION (26 rules)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'wc-very-like',
    category: 'word-choice',
    pattern: '\\b(I|we|they|you)\\s+very\\s+(like|love|enjoy|hate|want|miss)\\b',
    flags: 'gi',
    messageVi: 'Không đặt "very" trực tiếp trước động từ thường như tiếng Việt ("rất thích"). Hãy dùng "really" hoặc đặt "very much" ở cuối câu.',
    suggestion: '$1 really $2',
    exampleFix: 'I very like music → I really like music / I like music very much',
  },
  {
    id: 'wc-very-likes-3sg',
    category: 'word-choice',
    pattern: '\\b(he|she|it)\\s+very\\s+(likes|loves|enjoys|hates|wants|misses)\\b',
    flags: 'gi',
    messageVi: 'Không đặt "very" trước động từ. Hãy thay bằng "really".',
    suggestion: '$1 really $2',
    exampleFix: 'She very likes coffee → She really likes coffee',
  },
  {
    id: 'wc-open-light',
    category: 'word-choice',
    pattern: '\\bopen\\s+(the\\s+)?(lights?|tv|television|computer|laptop|phone|air conditioner|fan|radio)\\b',
    flags: 'gi',
    messageVi: 'Với thiết bị điện/đèn, tiếng Anh dùng "turn on / switch on" thay vì dịch sát "mở đèn" (open).',
    suggestion: 'turn on $1$2',
    exampleFix: 'open the light → turn on the light',
  },
  {
    id: 'wc-close-light',
    category: 'word-choice',
    pattern: '\\bclose\\s+(the\\s+)?(lights?|tv|television|computer|laptop|phone|air conditioner|fan|radio)\\b',
    flags: 'gi',
    messageVi: 'Với thiết bị điện/đèn, hãy dùng "turn off / switch off" thay vì "close" ("đóng/tắt đèn").',
    suggestion: 'turn off $1$2',
    exampleFix: 'close the light → turn off the light',
  },
  {
    id: 'wc-have-many-people',
    category: 'word-choice',
    pattern: '(^|[.!?]\\s+)have\\s+(many|a lot of|some|several|few|no)\\s+(people|students|cars|shops|problems|things)\\b',
    flags: 'gim',
    messageVi: 'Không mở đầu câu bằng "Have..." để nói "Có...". Tiếng Anh bắt buộc dùng "There are...".',
    suggestion: '$1There are $2 $3',
    exampleFix: 'Have many people here → There are many people here',
  },
  {
    id: 'wc-take-photo',
    category: 'word-choice',
    pattern: '\\b(take|took|taking)\\s+photo\\b',
    flags: 'gi',
    messageVi: '"Photo" là danh từ đếm được số ít nên cần mạo từ "a" hoặc dạng số nhiều "photos".',
    suggestion: '$1 a photo',
    exampleFix: 'take photo → take a photo / take photos',
  },
  {
    id: 'wc-big-rain',
    category: 'word-choice',
    pattern: '\\bbig\\s+(rain|snow|wind|storm|traffic)\\b',
    flags: 'gi',
    messageVi: 'Cụm từ tự nhiên với mưa/tuyết/giao thông là "heavy rain/traffic" (hoặc "strong wind"), không dùng "big".',
    suggestion: 'heavy $1',
    exampleFix: 'big rain → heavy rain',
  },
  {
    id: 'wc-play-phone',
    category: 'word-choice',
    pattern: '\\b(play|playing|played)\\s+(the\\s+|my\\s+|his\\s+|her\\s+)?(phone|smartphone|computer|laptop|internet)\\b',
    flags: 'gi',
    messageVi: 'Người bản xứ nói "use the phone" / "be on the phone" (không nói "play phone" như "chơi điện thoại").',
    suggestion: 'use $2$3',
    exampleFix: 'play phone → use the phone / scroll on the phone',
  },
  {
    id: 'wc-same-with',
    category: 'word-choice',
    pattern: '\\bthe\\s+same\\s+with\\b',
    flags: 'gi',
    messageVi: 'Cấu trúc chuẩn là "the same as" (không dùng "same with" dịch từ "giống với").',
    suggestion: 'the same as',
    exampleFix: 'the same with me → the same as me',
  },
  {
    id: 'wc-married-with',
    category: 'word-choice',
    pattern: '\\bmarried\\s+with\\b',
    flags: 'gi',
    messageVi: 'Dùng "married to someone" (kết hôn với ai), không dùng "married with".',
    suggestion: 'married to',
    exampleFix: 'married with a doctor → married to a doctor',
  },
  {
    id: 'wc-know-clearly',
    category: 'word-choice',
    pattern: '\\bknow\\s+clearly\\b',
    flags: 'gi',
    messageVi: 'Dịch sát từ "biết rõ". Tự nhiên hơn nên dùng "know well" hoặc "understand clearly".',
    suggestion: 'know well',
    exampleFix: 'know clearly → know well / understand clearly',
  },
  {
    id: 'wc-speak-very-good',
    category: 'word-choice',
    pattern: '\\b(speak|speaks|spoke|play|plays|played|cook|cooks|cooked|sing|sings|sang|write|writes|wrote)\\s+([a-z]+\\s+)?(very\\s+)?good\\b',
    flags: 'gi',
    messageVi: '"Good" là tính từ; để bổ nghĩa cho động từ thường (speak, play, write...) cần dùng trạng từ "well"!',
    suggestion: '$1 $2$3well',
    exampleFix: 'speak English very good → speak English very well',
  },
  {
    id: 'wc-make-homework',
    category: 'word-choice',
    pattern: '\\b(make|makes|made|making)\\s+(my\\s+|your\\s+|his\\s+|her\\s+|our\\s+|their\\s+|the\\s+)?homework\\b',
    flags: 'gi',
    messageVi: 'Collocation chuẩn là "do homework" (làm bài tập về nhà), không dùng "make".',
    suggestion: 'do $2homework',
    exampleFix: 'make my homework → do my homework',
  },
  {
    id: 'wc-do-mistake',
    category: 'word-choice',
    pattern: '\\b(do|does|did|doing)\\s+(a\\s+)?(mistake|mistakes|decision|decisions|effort)\\b',
    flags: 'gi',
    messageVi: 'Với mistake/decision/effort phải dùng "make" thay vì "do".',
    suggestion: 'make $2$3',
    exampleFix: 'do a mistake → make a mistake',
  },
  {
    id: 'wc-go-by-walk',
    category: 'word-choice',
    pattern: '\\bby\\s+walk(ing)?\\b',
    flags: 'gi',
    messageVi: 'Không nói "by walk". Hãy dùng "on foot" hoặc động từ "walk".',
    suggestion: 'on foot',
    exampleFix: 'go to school by walk → go to school on foot',
  },
  {
    id: 'wc-my-age-is',
    category: 'word-choice',
    pattern: '\\bmy\\s+age\\s+is\\s+(\\d{1,3})\\b',
    flags: 'gi',
    messageVi: 'Nói tuổi tự nhiên bằng "I am [số] years old" thay vì "My age is...".',
    suggestion: 'I am $1 years old',
    exampleFix: 'My age is 20 → I am 20 years old',
  },
  {
    id: 'wc-drink-medicine',
    category: 'word-choice',
    pattern: '\\b(drink|drank|drinking|eat|ate|eating)\\s+(some\\s+|my\\s+|the\\s+)?medicine\\b',
    flags: 'gi',
    messageVi: 'Uống thuốc trong tiếng Anh là "take medicine", không dùng "drink/eat medicine".',
    suggestion: 'take $2medicine',
    exampleFix: 'drink medicine → take medicine',
  },
  {
    id: 'wc-cheap-price',
    category: 'word-choice',
    pattern: '\\b(cheap|expensive)\\s+price\\b',
    flags: 'gi',
    messageVi: 'Giá cả đi với "low / reasonable / high price" (còn món đồ mới đi với cheap/expensive).',
    suggestion: 'reasonable price',
    exampleFix: 'cheap price → low/reasonable price',
  },
  {
    id: 'wc-go-to-home',
    category: 'word-choice',
    pattern: '\\b(go|went|going|come|came|coming|return|returned|arrive|arrived)\\s+to\\s+home\\b',
    flags: 'gi',
    messageVi: '"Home" là trạng từ chỉ hướng nên không dùng giới từ "to" phía trước.',
    suggestion: '$1 home',
    exampleFix: 'go to home → go home',
  },
  {
    id: 'wc-borrow-me',
    category: 'word-choice',
    pattern: '\\bborrow\\s+(me|him|her|us|them)\\b',
    flags: 'gi',
    messageVi: '"Borrow" là đi mượn; muốn nói "cho ai mượn" phải dùng "lend + người"!',
    suggestion: 'lend $1',
    exampleFix: 'Can you borrow me a pen? → Can you lend me a pen?',
  },
  {
    id: 'wc-say-me',
    category: 'word-choice',
    pattern: '\\b(say|says|said)\\s+(me|him|her|us|them)\\b',
    flags: 'gi',
    messageVi: 'Động từ "say" không đi trực tiếp với tân ngữ chỉ người. Dùng "tell + người" hoặc "say to + người".',
    suggestion: 'tell $2',
    exampleFix: 'He said me the truth → He told me the truth',
  },
  {
    id: 'wc-tell-to-me',
    category: 'word-choice',
    pattern: '\\b(tell|tells|told)\\s+to\\s+(me|him|her|us|them|you)\\b',
    flags: 'gi',
    messageVi: 'Động từ "tell" đi thẳng với tân ngữ chỉ người, không cần giới từ "to".',
    suggestion: '$1 $2',
    exampleFix: 'told to me → told me',
  },
  {
    id: 'wc-win-someone',
    category: 'word-choice',
    pattern: '\\b(win|won)\\s+(him|her|them|us|the other team|our opponent)\\b',
    flags: 'gi',
    messageVi: 'Dùng "beat + đối thủ" (đánh bại ai), còn "win" đi với trận đấu/giải thưởng (win the match/prize).',
    suggestion: 'beat $2',
    exampleFix: 'We won them → We beat them',
  },
  {
    id: 'wc-learn-hardly',
    category: 'word-choice',
    pattern: '\\b(work|works|worked|working|study|studies|studied|studying|try|tries|tried)\\s+hardly\\b',
    flags: 'gi',
    messageVi: '"Hardly" có nghĩa là "hầu như KHÔNG"! Muốn nói "chăm chỉ" phải dùng trạng từ "hard".',
    suggestion: '$1 hard',
    exampleFix: 'study hardly → study hard',
  },
  {
    id: 'wc-have-a-rest-wrong',
    category: 'word-choice',
    pattern: '\\bmake\\s+a\\s+photo\\b',
    flags: 'gi',
    messageVi: 'Chụp ảnh dùng "take a photo", không dùng "make a photo".',
    suggestion: 'take a photo',
    exampleFix: 'make a photo → take a photo',
  },
  {
    id: 'wc-see-movie-home',
    category: 'word-choice',
    pattern: '\\b(see|saw)\\s+TV\\b',
    flags: 'gi',
    messageVi: 'Xem tivi dùng "watch TV" thay vì "see TV".',
    suggestion: 'watch TV',
    exampleFix: 'see TV → watch TV',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. REDUNDANCY & DOUBLE CONJUNCTIONS (22 rules)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'red-although-but',
    category: 'redundancy',
    pattern: '\\b(although|though|even though)\\s+([^.!?]{2,85}),?\\s+but\\b',
    flags: 'gi',
    messageVi: 'Lỗi cực phổ biến ở người Việt ("Mặc dù... nhưng..."): trong tiếng Anh KHÔNG dùng cả "although" và "but" trong cùng một câu!',
    suggestion: '$1 $2,',
    exampleFix: 'Although it rained, but I went out → Although it rained, I went out',
  },
  {
    id: 'red-because-so',
    category: 'redundancy',
    pattern: '\\b(because|since)\\s+([^.!?]{2,85}),?\\s+so\\b',
    flags: 'gi',
    messageVi: 'Không dùng đồng thời cả "because" và "so" ("Vì... nên...") trong cùng một câu — chỉ giữ lại một liên từ.',
    suggestion: '$1 $2,',
    exampleFix: 'Because I was tired, so I slept → Because I was tired, I slept',
  },
  {
    id: 'red-despite-of',
    category: 'redundancy',
    pattern: '\\bdespite\\s+of\\b',
    flags: 'gi',
    messageVi: '"Despite" không bao giờ đi kèm "of" (chỉ có "in spite of" hoặc "despite").',
    suggestion: 'despite',
    exampleFix: 'despite of the rain → despite the rain',
  },
  {
    id: 'red-discuss-about',
    category: 'redundancy',
    pattern: '\\b(discuss|discusses|discussed|discussing)\\s+about\\b',
    flags: 'gi',
    messageVi: '"Discuss" đã bao hàm nghĩa "thảo luận về" nên không thêm "about" phía sau.',
    suggestion: '$1',
    exampleFix: 'discuss about the plan → discuss the plan',
  },
  {
    id: 'red-mention-about',
    category: 'redundancy',
    pattern: '\\b(mention|mentions|mentioned|mentioning)\\s+about\\b',
    flags: 'gi',
    messageVi: '"Mention" là ngoại động từ trực tiếp, không đi kèm "about".',
    suggestion: '$1',
    exampleFix: 'mention about this issue → mention this issue',
  },
  {
    id: 'red-enter-into',
    category: 'redundancy',
    pattern: '\\b(enter|enters|entered|entering)\\s+into\\s+(the\\s+|a\\s+|my\\s+)?(room|house|building|office|class|classroom|hall)\\b',
    flags: 'gi',
    messageVi: 'Khi nói bước vào không gian vật lý, dùng "enter + nơi chốn" (không thừa "into").',
    suggestion: '$1 $2$3',
    exampleFix: 'enter into the room → enter the room',
  },
  {
    id: 'red-return-back',
    category: 'redundancy',
    pattern: '\\b(return|returns|returned|returning)\\s+back\\b',
    flags: 'gi',
    messageVi: '"Return" đã có nghĩa "quay trở lại", thừa chữ "back".',
    suggestion: '$1',
    exampleFix: 'return back home → return home',
  },
  {
    id: 'red-repeat-again',
    category: 'redundancy',
    pattern: '\\b(repeat|repeats|repeated|repeating)\\s+again\\b',
    flags: 'gi',
    messageVi: '"Repeat" đã mang nghĩa "lặp lại", bỏ từ thừa "again".',
    suggestion: '$1',
    exampleFix: 'repeat again → repeat',
  },
  {
    id: 'red-more-better',
    category: 'redundancy',
    pattern: '\\bmore\\s+(better|worse|bigger|smaller|faster|slower|easier|harder|cheaper|older|younger|higher|lower)\\b',
    flags: 'gi',
    messageVi: 'Lỗi so sánh kép! Không đặt "more" trước tính từ đã ở dạng so sánh hơn.',
    suggestion: '$1',
    exampleFix: 'more better → better / much better',
  },
  {
    id: 'red-most-superlative',
    category: 'redundancy',
    pattern: '\\bmost\\s+(best|worst|happiest|biggest|smallest|fastest|easiest|hardest|cheapest|oldest)\\b',
    flags: 'gi',
    messageVi: 'Lỗi so sánh nhất kép! Bỏ "most" trước tính từ đã có đuôi -est / best / worst.',
    suggestion: '$1',
    exampleFix: 'the most happiest → the happiest',
  },
  {
    id: 'red-can-able',
    category: 'redundancy',
    pattern: '\\b(can|could)\\s+able\\s+to\\b',
    flags: 'gi',
    messageVi: 'Thừa ý khả năng! Chỉ dùng "can + V1" hoặc "be able to + V1".',
    suggestion: '$1',
    exampleFix: 'I can able to swim → I can swim / I am able to swim',
  },
  {
    id: 'red-must-to',
    category: 'redundancy',
    pattern: '\\b(must|should|can|could|may|might|will|would)\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Sau động từ khuyết thiếu (must, should, can, will...) dùng trực tiếp động từ nguyên mẫu KHÔNG "to".',
    suggestion: '$1 $2',
    exampleFix: 'must to go → must go',
  },
  {
    id: 'red-neednt-to',
    category: 'redundancy',
    pattern: "\\bneedn't\\s+to\\b",
    flags: 'gi',
    messageVi: '"Needn\'t" là trợ động từ khuyết thiếu nên không dùng "to" phía sau (hoặc dùng "don\'t need to").',
    suggestion: "needn't",
    exampleFix: "needn't to worry → needn't worry",
  },
  {
    id: 'red-reply-back',
    category: 'redundancy',
    pattern: '\\b(reply|replied|replying)\\s+back\\b',
    flags: 'gi',
    messageVi: '"Reply" đã có nghĩa "trả lời lại", không cần thêm "back".',
    suggestion: '$1',
    exampleFix: 'reply back soon → reply soon',
  },
  {
    id: 'red-revert-back',
    category: 'redundancy',
    pattern: '\\brevert\\s+back\\b',
    flags: 'gi',
    messageVi: '"Revert" đã mang nghĩa "quay trở lại", lược bỏ "back".',
    suggestion: 'revert',
    exampleFix: 'revert back to you → get back to you / revert to',
  },
  {
    id: 'red-join-together',
    category: 'redundancy',
    pattern: '\\b(collaborate|cooperate|merge|combine)\\s+together\\b',
    flags: 'gi',
    messageVi: 'Động từ đã bao hàm ý "cùng nhau", có thể lược bỏ từ thừa "together" để câu gọn học thuật hơn.',
    suggestion: '$1',
    exampleFix: 'collaborate together → collaborate',
  },
  {
    id: 'red-free-gift',
    category: 'redundancy',
    pattern: '\\bfree\\s+gift\\b',
    flags: 'gi',
    messageVi: '"Gift" (quà tặng) vốn đã miễn phí, dùng gọn là "gift".',
    suggestion: 'gift',
    exampleFix: 'free gift → gift',
  },
  {
    id: 'red-past-history',
    category: 'redundancy',
    pattern: '\\bpast\\s+history\\b',
    flags: 'gi',
    messageVi: '"History" vốn thuộc về quá khứ, không cần lặp chữ "past".',
    suggestion: 'history',
    exampleFix: 'past history → history',
  },
  {
    id: 'red-advance-planning',
    category: 'redundancy',
    pattern: '\\badvance\\s+planning\\b',
    flags: 'gi',
    messageVi: '"Planning" vốn là lập kế hoạch trước, có thể rút gọn thành "planning".',
    suggestion: 'planning',
    exampleFix: 'advance planning → planning',
  },
  {
    id: 'red-basic-fundamentals',
    category: 'redundancy',
    pattern: '\\bbasic\\s+fundamentals\\b',
    flags: 'gi',
    messageVi: '"Fundamentals" đã mang nghĩa nền tảng cơ bản, bỏ "basic".',
    suggestion: 'fundamentals',
    exampleFix: 'basic fundamentals → fundamentals',
  },
  {
    id: 'red-each-and-every',
    category: 'redundancy',
    pattern: '\\bin\\s+my\\s+personal\\s+opinion,\\s+I\\s+think\\b',
    flags: 'gi',
    messageVi: 'Lặp ý quan điểm cá nhân! Chỉ cần dùng "In my opinion," hoặc "I think".',
    suggestion: 'In my opinion,',
    exampleFix: 'In my personal opinion, I think → In my opinion,',
  },
  {
    id: 'red-reason-because',
    category: 'redundancy',
    pattern: '\\bthe\\s+reason\\s+(why\\s+)?is\\s+because\\b',
    flags: 'gi',
    messageVi: 'Chuẩn văn phong học thuật dùng "the reason is that..." thay vì lặp "is because".',
    suggestion: 'the reason is that',
    exampleFix: 'The reason is because → The reason is that',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. PREPOSITION ERRORS (24 rules)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'prep-depend-of',
    category: 'prepositions',
    pattern: '\\b(depend|depends|depended|depending)\\s+(of|in|to)\\b',
    flags: 'gi',
    messageVi: '"Depend" luôn đi với giới từ "on" (depend on / upon).',
    suggestion: '$1 on',
    exampleFix: 'depend of the weather → depend on the weather',
  },
  {
    id: 'prep-listen-music',
    category: 'prepositions',
    pattern: '\\b(listen|listens|listened|listening)\\s+(music|podcasts?|songs?|radio|me|him|her|them|us|the teacher)\\b',
    flags: 'gi',
    messageVi: 'Động từ "listen" bắt buộc có giới từ "to" trước tân ngữ (listen to music).',
    suggestion: '$1 to $2',
    exampleFix: 'listen music → listen to music',
  },
  {
    id: 'prep-wait-me',
    category: 'prepositions',
    pattern: '\\b(wait|waits|waited|waiting)\\s+(me|him|her|us|them|you|the bus|the train)\\b',
    flags: 'gi',
    messageVi: '"Wait" cần giới từ "for" trước người hoặc vật được chờ (wait for me).',
    suggestion: '$1 for $2',
    exampleFix: 'wait me → wait for me',
  },
  {
    id: 'prep-good-in',
    category: 'prepositions',
    pattern: '\\b(good|bad|excellent|terrible)\\s+in\\s+(English|math|maths|speaking|writing|listening|reading|cooking|sports|singing)\\b',
    flags: 'gi',
    messageVi: 'Nói giỏi/kém môn học hay kỹ năng phải dùng "good/bad at", không dùng "in".',
    suggestion: '$1 at $2',
    exampleFix: 'good in English → good at English',
  },
  {
    id: 'prep-interested-on',
    category: 'prepositions',
    pattern: '\\binterested\\s+(on|about|for|at)\\b',
    flags: 'gi',
    messageVi: 'Tính từ "interested" đi chuẩn với giới từ "in" (interested in).',
    suggestion: 'interested in',
    exampleFix: 'interested on technology → interested in technology',
  },
  {
    id: 'prep-different-with',
    category: 'prepositions',
    pattern: '\\bdifferent\\s+with\\b',
    flags: 'gi',
    messageVi: 'Dùng "different from" (khác với), tránh dịch sát "different with".',
    suggestion: 'different from',
    exampleFix: 'different with mine → different from mine',
  },
  {
    id: 'prep-in-weekday',
    category: 'prepositions',
    pattern: '\\b(in|at)\\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\\b',
    flags: 'gi',
    messageVi: 'Trước các thứ trong tuần BẮT BUỘC dùng giới từ "on" (on Monday).',
    suggestion: 'on $2',
    exampleFix: 'in Monday → on Monday',
  },
  {
    id: 'prep-at-morning',
    category: 'prepositions',
    pattern: '\\b(at|on)\\s+the\\s+(morning|afternoon|evening)\\b',
    flags: 'gi',
    messageVi: 'Với buổi trong ngày (the morning/afternoon/evening) dùng "in" (chỉ "at night").',
    suggestion: 'in the $2',
    exampleFix: 'at the morning → in the morning',
  },
  {
    id: 'prep-on-year',
    category: 'prepositions',
    pattern: '\\b(on|at)\\s+(19\\d{2}|20\\d{2})\\b',
    flags: 'gi',
    messageVi: 'Trước năm (VD: 2026) dùng giới từ "in", không dùng "on" hay "at".',
    suggestion: 'in $2',
    exampleFix: 'on 2026 → in 2026',
  },
  {
    id: 'prep-arrive-to',
    category: 'prepositions',
    pattern: '\\b(arrive|arrives|arrived|arriving)\\s+to\\b',
    flags: 'gi',
    messageVi: '"Arrive" không đi với "to"! Dùng "arrive in" (thành phố/quốc gia) hoặc "arrive at" (địa điểm cụ thể).',
    suggestion: '$1 at',
    exampleFix: 'arrive to the airport → arrive at the airport',
  },
  {
    id: 'prep-congratulate-for',
    category: 'prepositions',
    pattern: '\\bcongratulate\\s+([a-z]+)\\s+for\\b',
    flags: 'gi',
    messageVi: 'Cấu trúc chuẩn là "congratulate someone on something".',
    suggestion: 'congratulate $1 on',
    exampleFix: 'congratulate you for winning → congratulate you on winning',
  },
  {
    id: 'prep-explain-me',
    category: 'prepositions',
    pattern: '\\b(explain|explains|explained|explaining)\\s+(me|him|her|us|them)\\b',
    flags: 'gi',
    messageVi: '"Explain" không nhận tân ngữ người trực tiếp! Phải dùng "explain to + người" hoặc "explain [something] to [someone]".',
    suggestion: '$1 to $2',
    exampleFix: 'explain me this rule → explain this rule to me',
  },
  {
    id: 'prep-consist-in',
    category: 'prepositions',
    pattern: '\\b(consist|consists|consisted)\\s+(with|from|by)\\b',
    flags: 'gi',
    messageVi: '"Consist" (bao gồm) đi với giới từ "of".',
    suggestion: '$1 of',
    exampleFix: 'consist with 3 parts → consist of 3 parts',
  },
  {
    id: 'prep-afraid-from',
    category: 'prepositions',
    pattern: '\\bafraid\\s+(from|with|about)\\b',
    flags: 'gi',
    messageVi: 'Tính từ "afraid" đi với "of" (afraid of).',
    suggestion: 'afraid of',
    exampleFix: 'afraid from spiders → afraid of spiders',
  },
  {
    id: 'prep-proud-for',
    category: 'prepositions',
    pattern: '\\bproud\\s+(for|about|with)\\b',
    flags: 'gi',
    messageVi: '"Proud" (tự hào) luôn đi với "of" (proud of).',
    suggestion: 'proud of',
    exampleFix: 'proud for my team → proud of my team',
  },
  {
    id: 'prep-focus-in',
    category: 'prepositions',
    pattern: '\\b(focus|focuses|focused|focusing)\\s+(in|at|about)\\b',
    flags: 'gi',
    messageVi: '"Focus" (tập trung) đi chuẩn với giới từ "on".',
    suggestion: '$1 on',
    exampleFix: 'focus in my work → focus on my work',
  },
  {
    id: 'prep-participate-on',
    category: 'prepositions',
    pattern: '\\b(participate|participates|participated|participating)\\s+(on|at|to)\\b',
    flags: 'gi',
    messageVi: '"Participate" (tham gia) luôn đi với giới từ "in".',
    suggestion: '$1 in',
    exampleFix: 'participate on the event → participate in the event',
  },
  {
    id: 'prep-belong-with',
    category: 'prepositions',
    pattern: '\\b(belong|belongs|belonged)\\s+(with|for|of)\\s+(me|him|her|us|them|you)\\b',
    flags: 'gi',
    messageVi: 'Sở hữu dùng "belong to + người".',
    suggestion: '$1 to $3',
    exampleFix: 'belong with me → belong to me',
  },
  {
    id: 'prep-apologize-about',
    category: 'prepositions',
    pattern: '\\b(apologize|apologizes|apologized)\\s+about\\b',
    flags: 'gi',
    messageVi: 'Xin lỗi về điều gì dùng "apologize for + N/V-ing".',
    suggestion: '$1 for',
    exampleFix: 'apologize about the delay → apologize for the delay',
  },
  {
    id: 'prep-complain-for',
    category: 'prepositions',
    pattern: '\\b(complain|complains|complained)\\s+for\\b',
    flags: 'gi',
    messageVi: 'Phàn nàn về điều gì dùng "complain about".',
    suggestion: '$1 about',
    exampleFix: 'complain for the noise → complain about the noise',
  },
  {
    id: 'prep-accuse-for',
    category: 'prepositions',
    pattern: '\\baccused\\s+([a-z]+)\\s+for\\b',
    flags: 'gi',
    messageVi: 'Cấu trúc chuẩn là "accuse someone of something".',
    suggestion: 'accused $1 of',
    exampleFix: 'accused him for lying → accused him of lying',
  },
  {
    id: 'prep-angry-on',
    category: 'prepositions',
    pattern: '\\bangry\\s+on\\b',
    flags: 'gi',
    messageVi: 'Tức giận với ai dùng "angry with / at someone".',
    suggestion: 'angry with',
    exampleFix: 'angry on me → angry with me',
  },
  {
    id: 'prep-look-for-missing',
    category: 'prepositions',
    pattern: '\\b(reply|replied)\\s+(my|your|his|her|the)\\s+(email|message|letter)\\b',
    flags: 'gi',
    messageVi: '"Reply" cần giới từ "to" (reply to an email), còn "answer" thì không cần "to".',
    suggestion: '$1 to $2 $3',
    exampleFix: 'reply my email → reply to my email',
  },
  {
    id: 'prep-in-night',
    category: 'prepositions',
    pattern: '\\bin\\s+night\\b',
    flags: 'gi',
    messageVi: 'Với "night" không có "the", luôn dùng "at night".',
    suggestion: 'at night',
    exampleFix: 'in night → at night',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. VERB FORMS & TENSES (24 rules)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'vf-am-agree',
    category: 'verb-forms',
    pattern: '\\b(I\\s+am|I\'m|you\\s+are|we\\s+are|they\\s+are|he\\s+is|she\\s+is)\\s+(agree|disagree|belong|depend|consist)\\b',
    flags: 'gi',
    messageVi: '"Agree / disagree / belong / depend" là ĐỘNG TỪ THƯỜNG, không dùng "to be" (am/is/are) ở trước!',
    suggestion: '$2',
    exampleFix: 'I am agree → I agree',
  },
  {
    id: 'vf-she-dont',
    category: 'verb-forms',
    pattern: "\\b(he|she|it)\\s+don't\\b",
    flags: 'gi',
    messageVi: 'Ngôi thứ 3 số ít (he/she/it) phải dùng trợ động từ "doesn\'t", không dùng "don\'t".',
    suggestion: "$1 doesn't",
    exampleFix: "She don't like tea → She doesn't like tea",
  },
  {
    id: 'vf-didnt-went',
    category: 'verb-forms',
    pattern: "\\b(didn't|did\\s+not)\\s+(went|saw|ate|had|came|did|made|knew|took|gave|got|bought|wrote|spoke|broke|found|left|sent|told|felt|kept|ran)\\b",
    flags: 'gi',
    messageVi: 'Sau "didn\'t / did not", động từ chính PHẢI trở về nguyên mẫu V1 (không chia V2 nữa)!',
    suggestion: '$1 go',
    exampleFix: "didn't went → didn't go (trả về nguyên mẫu V1)",
  },
  {
    id: 'vf-didnt-ed',
    category: 'verb-forms',
    pattern: "\\b(didn't|did\\s+not)\\s+(played|worked|studied|visited|watched|finished|liked|wanted|needed|started|called|helped)\\b",
    flags: 'gi',
    messageVi: 'Sau "didn\'t / did not" động từ phải ở dạng nguyên mẫu (bỏ đuôi -ed)!',
    suggestion: '$1 [V1]',
    exampleFix: "didn't finished → didn't finish",
  },
  {
    id: 'vf-pres-perf-yesterday',
    category: 'verb-forms',
    pattern: '\\b(have|has)\\s+(seen|met|visited|finished|bought|done|gone|been|written|made|sent)\\s+([^.!?]{0,35})\\b(yesterday|last\\s+night|last\\s+week|last\\s+year|ago)\\b',
    flags: 'gi',
    messageVi: 'Có mốc quá khứ xác định (yesterday, last week, ago...) thì KHÔNG dùng Hiện tại hoàn thành (have/has V3) — hãy dùng Quá khứ đơn (V2)!',
    suggestion: '$2 $3$4',
    exampleFix: 'I have seen him yesterday → I saw him yesterday',
  },
  {
    id: 'vf-look-forward-to-v1',
    category: 'verb-forms',
    pattern: '\\blook(ing)?\\s+forward\\s+to\\s+(meet|see|hear|work|visit|receive|talk|join|get)\\b',
    flags: 'gi',
    messageVi: 'Trong "look forward to", chữ "to" là GIỚI TỪ nên theo sau PHẢI là V-ing (meeting, hearing, seeing...).',
    suggestion: 'look$1 forward to $2ing',
    exampleFix: 'look forward to meet you → look forward to meeting you',
  },
  {
    id: 'vf-enjoy-to-v',
    category: 'verb-forms',
    pattern: '\\b(enjoy|enjoys|enjoyed|enjoying)\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Động từ "enjoy" luôn theo sau bởi V-ing, không dùng "to + V".',
    suggestion: '$1 $2ing',
    exampleFix: 'enjoy to read → enjoy reading',
  },
  {
    id: 'vf-avoid-to-v',
    category: 'verb-forms',
    pattern: '\\b(avoid|avoids|avoided|finish|finished|mind|keep|practice|practiced|recommend|recommended)\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Động từ này luôn đi với danh động từ V-ing (không dùng "to + V1").',
    suggestion: '$1 $2ing',
    exampleFix: 'avoid to eat late → avoid eating late',
  },
  {
    id: 'vf-suggest-me-to',
    category: 'verb-forms',
    pattern: '\\b(suggest|suggests|suggested)\\s+(me|him|her|us|them|you)\\s+to\\b',
    flags: 'gi',
    messageVi: '"Suggest" KHÔNG có cấu trúc "suggest someone to do". Hãy dùng "suggest that [S] should..." hoặc "suggest + V-ing".',
    suggestion: '$1 that $2 should',
    exampleFix: 'suggest me to read → suggest that I should read',
  },
  {
    id: 'vf-want-that-you',
    category: 'verb-forms',
    pattern: '\\bwant\\s+that\\s+(you|he|she|they|we|I)\\b',
    flags: 'gi',
    messageVi: 'Tiếng Anh không nói "want that + S". Dùng "want + tân ngữ + to V" (want you to...).',
    suggestion: 'want $1 to',
    exampleFix: 'I want that you come → I want you to come',
  },
  {
    id: 'vf-used-to-ving',
    category: 'verb-forms',
    pattern: '\\b(I|you|we|they|he|she)\\s+used\\s+to\\s+(going|eating|working|living|playing|studying|drinking|smoking)\\b',
    flags: 'gi',
    messageVi: 'Phân biệt rõ: "used to + V1" (đã từng làm gì) vs "be used to + V-ing" (quen với việc gì).',
    suggestion: '$1 am/was used to $2',
    exampleFix: 'I used to going early → I used to go early / I am used to going early',
  },
  {
    id: 'vf-if-i-will',
    category: 'verb-forms',
    pattern: '\\bif\\s+(I|you|he|she|it|we|they)\\s+will\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Trong mệnh đề điều kiện "If" (câu điều kiện loại 1), dùng Hiện tại đơn thay vì "will".',
    suggestion: 'if $1 $2',
    exampleFix: 'If I will have time → If I have time',
  },
  {
    id: 'vf-make-me-to',
    category: 'verb-forms',
    pattern: '\\b(make|makes|made|let|lets)\\s+(me|him|her|us|them|you)\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Cấu trúc sai khiến "make / let + O + V1" KHÔNG dùng "to" trước động từ.',
    suggestion: '$1 $2 $3',
    exampleFix: 'make me to laugh → make me laugh',
  },
  {
    id: 'vf-has-went',
    category: 'verb-forms',
    pattern: '\\b(have|has|had)\\s+(went|saw|ate|came|did|knew|took|gave|wrote|spoke|broke|ran)\\b',
    flags: 'gi',
    messageVi: 'Sau "have / has / had" phải dùng phân từ 2 (V3: gone, seen, eaten, written...), không dùng V2!',
    suggestion: '$1 [V3]',
    exampleFix: 'has went → has gone',
  },
  {
    id: 'vf-was-happened',
    category: 'verb-forms',
    pattern: '\\b(was|were|is|are)\\s+(happened|occurred|appeared|disappeared|arrived|died)\\b',
    flags: 'gi',
    messageVi: '"Happen / occur / appear / arrive" là NỘI ĐỘNG TỪ nên KHÔNG bao giờ chia dạng bị động (was happened)!',
    suggestion: '$2',
    exampleFix: 'The accident was happened → The accident happened',
  },
  {
    id: 'vf-does-v-s',
    category: 'verb-forms',
    pattern: "\\b(doesn't|does\\s+not)\\s+(likes|wants|needs|works|lives|speaks|plays|knows|has|goes|makes)\\b",
    flags: 'gi',
    messageVi: 'Sau "doesn\'t / does not", động từ chính trả về nguyên mẫu không thêm -s/-es.',
    suggestion: '$1 [V1]',
    exampleFix: "doesn't likes → doesn't like",
  },
  {
    id: 'vf-give-up-to',
    category: 'verb-forms',
    pattern: '\\bgive\\s+up\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: '"Give up" đi với V-ing (give up smoking/trying).',
    suggestion: 'give up $1ing',
    exampleFix: 'give up to smoke → give up smoking',
  },
  {
    id: 'vf-am-live',
    category: 'verb-forms',
    pattern: "\\b(I\\s+am|I'm)\\s+(live|work|study|like|love|want|have|go)\\b",
    flags: 'gi',
    messageVi: 'Không đặt "am" trước động từ thường nguyên mẫu! Dùng "I live/work..." hoặc Hiện tại tiếp diễn "I am living/working...".',
    suggestion: 'I $2',
    exampleFix: 'I am live in Hanoi → I live in Hanoi',
  },
  {
    id: 'vf-there-have',
    category: 'verb-forms',
    pattern: '\\bthere\\s+(have|has)\\b',
    flags: 'gi',
    messageVi: 'Không ghép "There have/has" như tiếng Việt! Dùng "There is" (số ít) hoặc "There are" (số nhiều).',
    suggestion: 'there are',
    exampleFix: 'There have many cafes → There are many cafes',
  },
  {
    id: 'vf-for-to-v',
    category: 'verb-forms',
    pattern: '\\bfor\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Chỉ mục đích dùng "to + V1" (hoặc "in order to + V1"), không ghép "for to".',
    suggestion: 'to $1',
    exampleFix: 'for to learn → to learn',
  },
  {
    id: 'vf-used-to-no-d',
    category: 'verb-forms',
    pattern: '\\b(I|he|she|we|they|you)\\s+use\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Diễn tả thói quen quá khứ phải viết có "-d": "used to + V1" (chỉ bỏ -d sau didn\'t).',
    suggestion: '$1 used to $2',
    exampleFix: 'I use to live there → I used to live there',
  },
  {
    id: 'vf-worth-to-v',
    category: 'verb-forms',
    pattern: '\\bworth\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Cấu trúc đúng là "be worth + V-ing" (worth visiting / worth reading).',
    suggestion: 'worth $1ing',
    exampleFix: 'worth to visit → worth visiting',
  },
  {
    id: 'vf-stop-try-gerund',
    category: 'verb-forms',
    pattern: '\\bcan\'t\\s+help\\s+to\\s+([a-z]{2,})\\b',
    flags: 'gi',
    messageVi: 'Cụm "can\'t help" (không nhịn được) luôn đi với V-ing.',
    suggestion: "can't help $1ing",
    exampleFix: "can't help to laugh → can't help laughing",
  },
  {
    id: 'vf-be-interesting-person',
    category: 'verb-forms',
    pattern: '\\b(I\\s+am|I\'m|he\\s+is|she\\s+is|we\\s+are|they\\s+are)\\s+(interesting|boring|exciting|tiring)\\s+(in|about|with|by)\\b',
    flags: 'gi',
    messageVi: 'Cảm xúc của NGƯỜI dùng tính từ đuôi "-ed" (interested, bored, excited, tired), còn đuôi "-ing" dùng cho tính chất sự vật!',
    suggestion: '$1 interested $3',
    exampleFix: 'I am interesting in art → I am interested in art',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. ARTICLES, AGREEMENT & QUANTIFIERS (22 rules)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'art-an-university',
    category: 'articles-agreement',
    pattern: '\\ban\\s+(university|uniform|user|useful|unique|unit|European|one-way|union)\\b',
    flags: 'gi',
    messageVi: 'Từ này mở đầu bằng âm phụ âm /j/ hoặc /w/ nên PHẢI dùng mạo từ "a" (không dùng "an").',
    suggestion: 'a $1',
    exampleFix: 'an university → a university',
  },
  {
    id: 'art-a-hour',
    category: 'articles-agreement',
    pattern: '\\ba\\s+(hour|hours|honest|honor|honour|heir|herb)\\b',
    flags: 'gi',
    messageVi: 'Chữ "h" ở đầu từ này là ÂM CÂM → bắt đầu bằng nguyên âm nên phải dùng "an"!',
    suggestion: 'an $1',
    exampleFix: 'a hour → an hour / an honest person',
  },
  {
    id: 'art-a-mba',
    category: 'articles-agreement',
    pattern: '\\ba\\s+(MBA|MRI|FAQ|HTML|SMS|NGO|MP3|HR|IT)\\b',
    flags: 'g',
    messageVi: 'Chữ viết tắt này đọc mở đầu bằng âm nguyên âm (/em/, /ef/, /eɪtʃ/, /aɪ/) → dùng mạo từ "an"!',
    suggestion: 'an $1',
    exampleFix: 'a MBA → an MBA',
  },
  {
    id: 'art-much-countable',
    category: 'articles-agreement',
    pattern: '\\bmuch\\s+(people|students|friends|books|cars|times|questions|mistakes|words|ideas|days|years)\\b',
    flags: 'gi',
    messageVi: 'Danh từ đếm được số nhiều đi với "many" (không dùng "much").',
    suggestion: 'many $1',
    exampleFix: 'much people → many people',
  },
  {
    id: 'art-many-uncountable',
    category: 'articles-agreement',
    pattern: '\\bmany\\s+(information|advice|equipment|furniture|homework|money|water|time|work|knowledge|luggage|traffic|research)\\b',
    flags: 'gi',
    messageVi: 'Danh từ KHÔNG ĐẾM ĐƯỢC đi với "much / a lot of", không dùng "many".',
    suggestion: 'much $1',
    exampleFix: 'many homework → much homework / a lot of homework',
  },
  {
    id: 'art-informations',
    category: 'articles-agreement',
    pattern: '\\binformations\\b',
    flags: 'gi',
    messageVi: '"Information" là danh từ không đếm được — KHÔNG thêm "-s" (dùng "information" hoặc "pieces of information").',
    suggestion: 'information',
    exampleFix: 'many informations → much information',
  },
  {
    id: 'art-advices',
    category: 'articles-agreement',
    pattern: '\\badvices\\b',
    flags: 'gi',
    messageVi: '"Advice" là danh từ không đếm được — KHÔNG thêm "-s" (dùng "advice" hoặc "a piece of advice").',
    suggestion: 'advice',
    exampleFix: 'some advices → some advice',
  },
  {
    id: 'art-equipments',
    category: 'articles-agreement',
    pattern: '\\bequipments\\b',
    flags: 'gi',
    messageVi: '"Equipment" không đếm được, không thêm "-s".',
    suggestion: 'equipment',
    exampleFix: 'modern equipments → modern equipment',
  },
  {
    id: 'art-furnitures',
    category: 'articles-agreement',
    pattern: '\\bfurnitures\\b',
    flags: 'gi',
    messageVi: '"Furniture" không đếm được, không thêm "-s".',
    suggestion: 'furniture',
    exampleFix: 'new furnitures → new furniture',
  },
  {
    id: 'art-homeworks',
    category: 'articles-agreement',
    pattern: '\\bhomeworks\\b',
    flags: 'gi',
    messageVi: '"Homework" là danh từ không đếm được, không thêm "-s".',
    suggestion: 'homework',
    exampleFix: 'a lot of homeworks → a lot of homework',
  },
  {
    id: 'art-knowledges',
    category: 'articles-agreement',
    pattern: '\\bknowledges\\b',
    flags: 'gi',
    messageVi: '"Knowledge" không đếm được trong tiếng Anh chuẩn, không thêm "-s".',
    suggestion: 'knowledge',
    exampleFix: 'new knowledges → new knowledge',
  },
  {
    id: 'art-luggages',
    category: 'articles-agreement',
    pattern: '\\b(luggages|baggages)\\b',
    flags: 'gi',
    messageVi: '"Luggage / baggage" là danh từ không đếm được, không thêm "-s".',
    suggestion: 'luggage',
    exampleFix: 'heavy luggages → heavy luggage',
  },
  {
    id: 'art-staffs',
    category: 'articles-agreement',
    pattern: '\\bstaffs\\b',
    flags: 'gi',
    messageVi: '"Staff" (đội ngũ nhân viên) là danh từ tập hợp — dùng "staff" hoặc "staff members", không viết "staffs".',
    suggestion: 'staff members',
    exampleFix: 'many staffs → many staff members',
  },
  {
    id: 'art-every-plural',
    category: 'articles-agreement',
    pattern: '\\bevery\\s+(students|people|friends|days|weeks|months|years|persons|teachers|children)\\b',
    flags: 'gi',
    messageVi: 'Sau "every" luôn là danh từ SỐ ÍT (every student, every day).',
    suggestion: 'all $1',
    exampleFix: 'every students → every student / all students',
  },
  {
    id: 'art-one-of-singular',
    category: 'articles-agreement',
    pattern: '\\bone\\s+of\\s+(my|the|his|her|our|their)\\s+(friend|student|teacher|book|hobby|dream|reason|problem|goal|favorite|best)\\b(?!\\s+[a-z]+s\\b)',
    flags: 'gi',
    messageVi: 'Sau "one of the / my..." danh từ chính PHẢI ở SỐ NHIỀU ("một trong những...").',
    suggestion: 'one of $1 $2s',
    exampleFix: 'one of my friend → one of my friends',
  },
  {
    id: 'art-a-advice',
    category: 'articles-agreement',
    pattern: '\\ban?\\s+(advice|information|homework|equipment|furniture|luggage|weather)\\b',
    flags: 'gi',
    messageVi: 'Không đặt mạo từ "a / an" trực tiếp trước danh từ không đếm được.',
    suggestion: 'some $1',
    exampleFix: 'an advice → a piece of advice / some advice',
  },
  {
    id: 'art-peoples',
    category: 'articles-agreement',
    pattern: '\\b(many|some|several|few|all|most)\\s+peoples\\b',
    flags: 'gi',
    messageVi: '"People" vốn đã là số nhiều của "person", không thêm "-s" (trừ nghĩa "các dân tộc").',
    suggestion: '$1 people',
    exampleFix: 'many peoples → many people',
  },
  {
    id: 'art-childrens',
    category: 'articles-agreement',
    pattern: '\\b(childrens|mens|womens|persons)\\b',
    flags: 'gi',
    messageVi: '"Children / men / women" đã là số nhiều bất quy tắc, không thêm "-s".',
    suggestion: 'children',
    exampleFix: 'childrens → children',
  },
  {
    id: 'art-there-is-plural',
    category: 'articles-agreement',
    pattern: '\\bthere\\s+is\\s+(many|several|two|three|four|five|lots of|a lot of|some)\\s+([a-z]+s)\\b',
    flags: 'gi',
    messageVi: 'Danh từ phía sau là SỐ NHIỀU nên phải dùng "There are", không dùng "There is".',
    suggestion: 'there are $1 $2',
    exampleFix: 'There is many books → There are many books',
  },
  {
    id: 'art-another-plural',
    category: 'articles-agreement',
    pattern: '\\banother\\s+(people|students|friends|things|books|ways|days|reasons|options)\\b',
    flags: 'gi',
    messageVi: '"Another" chỉ đi với danh từ số ít; với số nhiều phải dùng "other".',
    suggestion: 'other $1',
    exampleFix: 'another people → other people',
  },
  {
    id: 'art-less-countable',
    category: 'articles-agreement',
    pattern: '\\bless\\s+(people|students|friends|mistakes|cars|books|problems|questions)\\b',
    flags: 'gi',
    messageVi: 'Trong văn viết chuẩn (IELTS/TOEIC), dùng "fewer" trước danh từ đếm được số nhiều thay vì "less".',
    suggestion: 'fewer $1',
    exampleFix: 'less mistakes → fewer mistakes',
  },
  {
    id: 'art-this-plural',
    category: 'articles-agreement',
    pattern: '\\b(this|that)\\s+(people|students|friends|books|days|problems|reasons|ideas)\\b',
    flags: 'gi',
    messageVi: 'Danh từ số nhiều cần dùng chỉ định từ số nhiều "these / those".',
    suggestion: 'these $2',
    exampleFix: 'this reasons → these reasons',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. PUNCTUATION & MECHANICS (14 rules) -> Total 130 rules!
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'punc-lowercase-i',
    category: 'punctuation',
    pattern: '(^|[\\s(\'".,;!?])i(?=[\\s.,;!?\'"\\)]|$)',
    flags: 'g',
    messageVi: 'Đại từ nhân xưng "I" (tôi) luôn phải viết HOA trong mọi vị trí của câu.',
    suggestion: '$1I',
    exampleFix: 'today i learned → today I learned',
  },
  {
    id: 'punc-space-before',
    category: 'punctuation',
    pattern: '\\s+([,.?!;:])',
    flags: 'g',
    messageVi: 'Không đặt khoảng trắng dư trước dấu câu (, . ? ! ; :).',
    suggestion: '$1',
    exampleFix: 'hello , world ! → hello, world!',
  },
  {
    id: 'punc-missing-space-after',
    category: 'punctuation',
    pattern: '([,;?!])([A-Za-z])',
    flags: 'g',
    messageVi: 'Thiếu dấu cách (space) ngay sau dấu câu.',
    suggestion: '$1 $2',
    exampleFix: 'Hello,my friend → Hello, my friend',
  },
  {
    id: 'punc-double-space',
    category: 'punctuation',
    pattern: '[ ]{2,}',
    flags: 'g',
    messageVi: 'Dư nhiều khoảng trắng liên tiếp giữa các từ.',
    suggestion: ' ',
    exampleFix: 'I  like  English → I like English',
  },
  {
    id: 'punc-lowercase-after-period',
    category: 'punctuation',
    pattern: '([.!?]\\s+)([a-z])',
    flags: 'g',
    messageVi: 'Sau dấu kết thúc câu (. ! ?) chữ cái đầu câu tiếp theo cần viết hoa.',
    suggestion: '$1[HOA]',
    exampleFix: 'It rained. i stayed home → It rained. I stayed home',
  },
  {
    id: 'punc-double-comma',
    category: 'punctuation',
    pattern: ',{2,}',
    flags: 'g',
    messageVi: 'Lặp dấu phẩy liên tiếp.',
    suggestion: ',',
    exampleFix: 'However,, I think → However, I think',
  },
  {
    id: 'punc-comma-splice-simple',
    category: 'punctuation',
    pattern: '\\b(is|was|are|were|like|love|went|have|had|think|study|work)\\s+[a-z]{2,15},\\s+(I|he|she|we|they|it)\\s+(am|is|are|was|were|have|had|will|can|should|went|did|think|want|like|love)\\b',
    flags: 'g',
    messageVi: 'Có dấu hiệu nối 2 mệnh đề độc lập bằng dấu phẩy (Comma Splice). Hãy tách bằng dấu chấm (.), chấm phẩy (;) hoặc thêm liên từ (and/but/so).',
    suggestion: '$1 ..., and $2 $3',
    exampleFix: 'I was tired, I went to bed → I was tired, so I went to bed',
  },
  {
    id: 'punc-missing-apostrophe-dont',
    category: 'punctuation',
    pattern: '\\b(dont|cant|wont|doesnt|didnt|isnt|arent|wasnt|werent|havent|hasnt)\\b',
    flags: 'gi',
    messageVi: 'Thiếu dấu nháy đơn (\') trong dạng viết tắt phủ định.',
    suggestion: "don't",
    exampleFix: "dont / cant → don't / can't",
  },
  {
    id: 'punc-missing-apostrophe-im',
    category: 'punctuation',
    pattern: '\\b(im|ive|youre|theyre|were)\\s+(going|happy|ready|studying|working|tired|sure|glad|very|not)\\b',
    flags: 'gi',
    messageVi: 'Thiếu dấu nháy đơn (\') trong dạng rút gọn (I\'m / I\'ve / you\'re / they\'re).',
    suggestion: "I'm $2",
    exampleFix: "im ready → I'm ready",
  },
  {
    id: 'punc-question-missing-mark',
    category: 'punctuation',
    pattern: '(^|[.!?]\\s+)(Do you|Does she|Does he|Did you|Are you|Is it|Can you|Could you|Have you|What is|Where is|Why did|How do)\\s+[^?!.]{4,70}\\.',
    flags: 'gm',
    messageVi: 'Câu mở đầu dạng nghi vấn nhưng lại kết thúc bằng dấu chấm (.) thay vì dấu hỏi chấm (?).',
    suggestion: '$1$2 ...?',
    exampleFix: 'Do you like coffee. → Do you like coffee?',
  },
  {
    id: 'punc-repeated-excl',
    category: 'punctuation',
    pattern: '!{3,}',
    flags: 'g',
    messageVi: 'Trong văn viết chuyên nghiệp/học thuật nên tránh lặp quá nhiều dấu chấm than (!!!).',
    suggestion: '!',
    exampleFix: 'Great news!!! → Great news!',
  },
  {
    id: 'punc-lowercase-start',
    category: 'punctuation',
    pattern: '^([a-z])(?=[a-zA-Z]{2,})',
    flags: '',
    messageVi: 'Chữ cái đầu tiên của đoạn văn nên được viết hoa.',
    suggestion: '[HOA]',
    exampleFix: 'today I practiced → Today I practiced',
  },
  {
    id: 'punc-etc-double-dot',
    category: 'punctuation',
    pattern: '\\betc\\.\\.',
    flags: 'gi',
    messageVi: '"etc." ở cuối câu chỉ cần một dấu chấm duy nhất.',
    suggestion: 'etc.',
    exampleFix: 'books, pens, etc.. → books, pens, etc.',
  },
  {
    id: 'punc-missing-space-period',
    category: 'punctuation',
    pattern: '([a-z]{2,})\\.([A-Z][a-z]{2,})',
    flags: 'g',
    messageVi: 'Thiếu dấu cách sau dấu chấm kết thúc câu.',
    suggestion: '$1. $2',
    exampleFix: 'I study.She works → I study. She works',
  },
];

const APOSTROPHE_FIX_MAP: Record<string, string> = {
  dont: "don't",
  cant: "can't",
  wont: "won't",
  doesnt: "doesn't",
  didnt: "didn't",
  isnt: "isn't",
  arent: "aren't",
  wasnt: "wasn't",
  werent: "weren't",
  havent: "haven't",
  hasnt: "hasn't",
};

const PAST_TO_BASE_MAP: Record<string, string> = {
  went: 'go',
  saw: 'see',
  ate: 'eat',
  had: 'have',
  came: 'come',
  did: 'do',
  made: 'make',
  knew: 'know',
  took: 'take',
  gave: 'give',
  got: 'get',
  bought: 'buy',
  wrote: 'write',
  spoke: 'speak',
  broke: 'break',
  found: 'find',
  left: 'leave',
  sent: 'send',
  told: 'tell',
  felt: 'feel',
  kept: 'keep',
  ran: 'run',
};

const PAST_TO_V3_MAP: Record<string, string> = {
  went: 'gone',
  saw: 'seen',
  ate: 'eaten',
  came: 'come',
  did: 'done',
  knew: 'known',
  took: 'taken',
  gave: 'given',
  wrote: 'written',
  spoke: 'spoken',
  broke: 'broken',
  ran: 'run',
};

function computeSmartReplacement(
  rule: VietlishRule,
  matchedText: string,
  regex: RegExp
): string {
  // Handle special dynamic transformations cleanly for 1-click fixes
  if (rule.id === 'punc-lowercase-after-period') {
    return matchedText.replace(/([.!?]\s+)([a-z])/, (_, p1: string, p2: string) => `${p1}${p2.toUpperCase()}`);
  }
  if (rule.id === 'punc-lowercase-start') {
    return matchedText.toUpperCase();
  }
  if (rule.id === 'punc-missing-apostrophe-dont') {
    const fixed = APOSTROPHE_FIX_MAP[matchedText.toLowerCase()];
    if (fixed) {
      return matchedText[0] === matchedText[0]?.toUpperCase()
        ? fixed[0]!.toUpperCase() + fixed.slice(1)
        : fixed;
    }
  }
  if (rule.id === 'vf-didnt-went') {
    return matchedText.replace(
      /\b(went|saw|ate|had|came|did|made|knew|took|gave|got|bought|wrote|spoke|broke|found|left|sent|told|felt|kept|ran)\b/i,
      (v) => PAST_TO_BASE_MAP[v.toLowerCase()] ?? v
    );
  }
  if (rule.id === 'vf-didnt-ed') {
    return matchedText.replace(/ed$/i, '').replace(/studi$/i, 'study');
  }
  if (rule.id === 'vf-has-went') {
    return matchedText.replace(
      /\b(went|saw|ate|came|did|knew|took|gave|wrote|spoke|broke|ran)\b/i,
      (v) => PAST_TO_V3_MAP[v.toLowerCase()] ?? v
    );
  }
  if (rule.id === 'vf-does-v-s') {
    return matchedText.replace(
      /\b(likes|wants|needs|works|lives|speaks|plays|knows|has|goes|makes)\b/i,
      (v) => {
        const lower = v.toLowerCase();
        if (lower === 'has') return 'have';
        if (lower === 'goes') return 'go';
        return lower.slice(0, -1);
      }
    );
  }
  if (rule.id === 'punc-question-missing-mark') {
    return matchedText.replace(/\.$/, '?');
  }
  if (rule.id === 'vf-am-agree') {
    return matchedText.replace(
      /\b(I\s+am|I'm|you\s+are|we\s+are|they\s+are|he\s+is|she\s+is)\s+(agree|disagree|belong|depend|consist)\b/i,
      (_, subjBe: string, verb: string) => {
        const s = subjBe.split(/[\s']/)[0] ?? 'I';
        const is3sg = /^(he|she)$/i.test(s);
        return `${s} ${is3sg ? `${verb}s` : verb}`;
      }
    );
  }
  if (rule.id === 'punc-comma-splice-simple') {
    return matchedText.replace(/,\s+/, ', and ');
  }

  const singleRegex = new RegExp(rule.pattern, rule.flags.replace('g', ''));
  return matchedText.replace(singleRegex, rule.suggestion);
}

/**
 * Runs all 130 local Vietlish rules on `text` and returns non-overlapping matches sorted by offset.
 */
export function lintVietlishText(text: string): VietlishLintReport {
  const countsByCategory: Record<VietlishCategory, number> = {
    'word-choice': 0,
    redundancy: 0,
    prepositions: 0,
    'verb-forms': 0,
    'articles-agreement': 0,
    punctuation: 0,
  };

  if (!text.trim()) {
    return { matches: [], countsByCategory, totalIssues: 0 };
  }

  const rawMatches: VietlishMatch[] = [];

  for (const rule of VIETLISH_RULES) {
    const flags = rule.flags.includes('g') ? rule.flags : `${rule.flags}g`;
    const regex = new RegExp(rule.pattern, flags);
    let m: RegExpExecArray | null;
    let safety = 0;

    while ((m = regex.exec(text)) !== null && safety < 200) {
      safety += 1;
      const matchedText = m[0];
      if (!matchedText) {
        regex.lastIndex += 1;
        continue;
      }

      const start = m.index;
      const end = start + matchedText.length;
      const replacementText = computeSmartReplacement(rule, matchedText, regex);

      // Skip no-op matches
      if (replacementText === matchedText) continue;

      const catMeta = VIETLISH_CATEGORY_META[rule.category];
      rawMatches.push({
        matchId: `${rule.id}@${start}`,
        ruleId: rule.id,
        category: rule.category,
        severityColor: catMeta.severityColor,
        start,
        end,
        matchedText,
        replacementText,
        messageVi: rule.messageVi,
        exampleFix: rule.exampleFix,
      });
    }
  }

  // Sort by start offset ascending, then longest match first to resolve overlaps cleanly
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  const accepted: VietlishMatch[] = [];
  let cursor = -1;
  for (const candidate of rawMatches) {
    if (candidate.start >= cursor) {
      accepted.push(candidate);
      countsByCategory[candidate.category] += 1;
      cursor = candidate.end;
    }
  }

  return {
    matches: accepted,
    countsByCategory,
    totalIssues: accepted.length,
  };
}

export function applyVietlishFix(text: string, match: VietlishMatch): string {
  if (match.start < 0 || match.end > text.length) return text;
  return (
    text.slice(0, match.start) +
    match.replacementText +
    text.slice(match.end)
  );
}

export function applyAllVietlishFixes(
  text: string,
  matches: readonly VietlishMatch[]
): string {
  const orderedDesc = [...matches].sort((a, b) => b.start - a.start);
  let next = text;
  for (const m of orderedDesc) {
    next = applyVietlishFix(next, m);
  }
  return next;
}

export const VIETLISH_SAMPLE_PARAGRAPHS: VietlishSampleParagraph[] = [
  {
    id: 'sample-daily',
    titleVi: 'Mẫu 1: Nhật ký cuối tuần (Rất hay gặp A2–B1)',
    level: 'A2–B1',
    text: "although it was big rain in Monday, but i still went to an university to meet one of my friend. I very like listen music when I make my homework , and my sister she don't like stay at home. We didn't went to the cafe because we had many homeworks, so we decided to open the light and study hardly.",
  },
  {
    id: 'sample-office',
    titleVi: 'Mẫu 2: Email công sở & Cuộc họp (TOEIC / Business)',
    level: 'B1–B2',
    text: 'Dear Manager, I am agree with your plan and I look forward to meet the clients on 2026. Yesterday, we discussed about many informations and returned back to the office at the morning. Please explain me the schedule again, because I have seen the new staffs yesterday and they must to reply my email soon.',
  },
  {
    id: 'sample-ielts',
    titleVi: 'Mẫu 3: Đoạn văn nghị luận (IELTS Writing B2)',
    level: 'B2',
    text: 'In my personal opinion, I think technology is more better today despite of some problems. Have many people who are interested on social media and play phone every days. However, if I will have a hour each morning, I enjoy to read books to gain new knowledges and make less mistakes.',
  },
];

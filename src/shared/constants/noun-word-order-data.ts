export type OsascompTag =
  | 'Opinion'
  | 'Size'
  | 'Age'
  | 'Shape'
  | 'Color'
  | 'Origin'
  | 'Material'
  | 'Purpose';

export interface OsascompTile {
  word: string;
  tag: OsascompTag;
}

export interface OsascompPuzzle {
  id: string;
  determiner: string;
  noun: string;
  meaningVi: string;
  tiles: OsascompTile[]; // Stored in exact canonical OSASCOMP order
  commaNoteVi?: string;
}

export interface WordOrderTrapItem {
  id: string;
  ruleCategory:
    | 'V-O Integrity'
    | 'Place before Time'
    | 'Manner-Place-Time'
    | 'Mid-Position Adverb'
    | 'Enough / Ago'
    | 'Still / Yet / Already'
    | 'Also / Too / As Well'
    | 'Split Infinitive';
  wrongSentence: string;
  correctSentence: string;
  options: [string, string, string];
  explanationVi: string;
}

export interface NounPhraseUnpackItem {
  id: string;
  compactPhrase: string;
  headNoun: string;
  compactTokens: Array<{ text: string; isHead?: boolean }>;
  unpackedProse: string;
  meaningVi: string;
  grammarTipVi: string;
  isNumericSingularTrap?: boolean;
}

export const OSASCOMP_TAG_META: Record<
  OsascompTag,
  { order: number; labelVi: string; badgeClass: string }
> = {
  Opinion: {
    order: 1,
    labelVi: '1. Ý kiến',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
  Size: {
    order: 2,
    labelVi: '2. Kích cỡ',
    badgeClass:
      'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-400/50 dark:bg-orange-500/20 dark:text-orange-200',
  },
  Age: {
    order: 3,
    labelVi: '3. Tuổi tác',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  Shape: {
    order: 4,
    labelVi: '4. Hình dáng',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  Color: {
    order: 5,
    labelVi: '5. Màu sắc',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
  },
  Origin: {
    order: 6,
    labelVi: '6. Xuất xứ',
    badgeClass:
      'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  Material: {
    order: 7,
    labelVi: '7. Chất liệu',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
  Purpose: {
    order: 8,
    labelVi: '8. Mục đích',
    badgeClass:
      'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-400/50 dark:bg-fuchsia-500/20 dark:text-fuchsia-200',
  },
};

export const OSASCOMP_PUZZLES: OsascompPuzzle[] = [
  {
    id: 'os-01',
    determiner: 'a',
    noun: 'table',
    meaningVi: 'một chiếc bàn gỗ cũ tuyệt đẹp',
    tiles: [
      { word: 'beautiful', tag: 'Opinion' },
      { word: 'old', tag: 'Age' },
      { word: 'wooden', tag: 'Material' },
    ],
    commaNoteVi: 'Khác nhóm OSASCOMP nên KHÔNG cần dấu phẩy giữa "beautiful old wooden".',
  },
  {
    id: 'os-02',
    determiner: 'a',
    noun: 'balloon',
    meaningVi: 'một quả bóng bay màu đỏ to',
    tiles: [
      { word: 'big', tag: 'Size' },
      { word: 'red', tag: 'Color' },
    ],
  },
  {
    id: 'os-03',
    determiner: 'a',
    noun: 'saddle',
    meaningVi: 'chiếc yên cưỡi ngựa bằng da Tây Ban Nha màu nâu tròn cũ to tuyệt đẹp',
    tiles: [
      { word: 'lovely', tag: 'Opinion' },
      { word: 'big', tag: 'Size' },
      { word: 'old', tag: 'Age' },
      { word: 'round', tag: 'Shape' },
      { word: 'brown', tag: 'Color' },
      { word: 'Spanish', tag: 'Origin' },
      { word: 'leather', tag: 'Material' },
      { word: 'riding', tag: 'Purpose' },
    ],
    commaNoteVi: 'Cụm "đủ cả 8 bậc OSASCOMP" huyền thoại trong giáo trình ngôn ngữ học!',
  },
  {
    id: 'os-04',
    determiner: 'an',
    noun: 'knife',
    meaningVi: 'con dao làm bếp bằng thép Đức màu đen mới nhỏ đắt tiền',
    tiles: [
      { word: 'expensive', tag: 'Opinion' },
      { word: 'small', tag: 'Size' },
      { word: 'new', tag: 'Age' },
      { word: 'black', tag: 'Color' },
      { word: 'German', tag: 'Origin' },
      { word: 'steel', tag: 'Material' },
      { word: 'kitchen', tag: 'Purpose' },
    ],
  },
  {
    id: 'os-05',
    determiner: 'a',
    noun: 'box',
    meaningVi: 'một chiếc hộp gỗ nhỏ',
    tiles: [
      { word: 'small', tag: 'Size' },
      { word: 'wooden', tag: 'Material' },
    ],
    commaNoteVi: 'Khác loại (Size + Material) → KHÔNG phẩy: "a small wooden box" (khác "a cold, wet, miserable day" cùng loại phải có phẩy!).',
  },
  {
    id: 'os-06',
    determiner: 'a',
    noun: 'vase',
    meaningVi: 'một chiếc bình gốm cổ màu xanh của Nhật',
    tiles: [
      { word: 'delicate', tag: 'Opinion' },
      { word: 'antique', tag: 'Age' },
      { word: 'blue', tag: 'Color' },
      { word: 'Japanese', tag: 'Origin' },
      { word: 'ceramic', tag: 'Material' },
    ],
  },
  {
    id: 'os-07',
    determiner: 'a',
    noun: 'dress',
    meaningVi: 'một chiếc váy lụa màu xanh ngọc dài thanh lịch',
    tiles: [
      { word: 'elegant', tag: 'Opinion' },
      { word: 'long', tag: 'Size' },
      { word: 'emerald', tag: 'Color' },
      { word: 'silk', tag: 'Material' },
    ],
  },
  {
    id: 'os-08',
    determiner: 'two',
    noun: 'shoes',
    meaningVi: 'hai chiếc giày chạy bộ màu trắng mới nhẹ nhàng',
    tiles: [
      { word: 'comfortable', tag: 'Opinion' },
      { word: 'new', tag: 'Age' },
      { word: 'white', tag: 'Color' },
      { word: 'running', tag: 'Purpose' },
    ],
  },
  {
    id: 'os-09',
    determiner: 'a',
    noun: 'mirror',
    meaningVi: 'một chiếc gương bầu dục viền bạc cổ điển của Pháp',
    tiles: [
      { word: 'gorgeous', tag: 'Opinion' },
      { word: 'oval', tag: 'Shape' },
      { word: 'French', tag: 'Origin' },
      { word: 'silver', tag: 'Material' },
    ],
  },
  {
    id: 'os-10',
    determiner: 'a',
    noun: 'bag',
    meaningVi: 'một chiếc túi ngủ dày hình chữ nhật màu xanh lá',
    tiles: [
      { word: 'cozy', tag: 'Opinion' },
      { word: 'rectangular', tag: 'Shape' },
      { word: 'green', tag: 'Color' },
      { word: 'sleeping', tag: 'Purpose' },
    ],
  },
  {
    id: 'os-11',
    determiner: 'a',
    noun: 'cottage',
    meaningVi: 'một ngôi nhà đá nhỏ cổ kính quyến rũ kiểu Anh',
    tiles: [
      { word: 'charming', tag: 'Opinion' },
      { word: 'tiny', tag: 'Size' },
      { word: 'old', tag: 'Age' },
      { word: 'English', tag: 'Origin' },
      { word: 'stone', tag: 'Material' },
    ],
  },
  {
    id: 'os-12',
    determiner: 'a',
    noun: 'carpet',
    meaningVi: 'một tấm thảm len vuông màu đỏ rực của Ba Tư',
    tiles: [
      { word: 'stunning', tag: 'Opinion' },
      { word: 'square', tag: 'Shape' },
      { word: 'crimson', tag: 'Color' },
      { word: 'Persian', tag: 'Origin' },
      { word: 'wool', tag: 'Material' },
    ],
  },
  {
    id: 'os-13',
    determiner: 'an',
    noun: 'watch',
    meaningVi: 'một chiếc đồng hồ vàng mỏng hiện đại của Thụy Sĩ',
    tiles: [
      { word: 'sleek', tag: 'Opinion' },
      { word: 'modern', tag: 'Age' },
      { word: 'slim', tag: 'Shape' },
      { word: 'Swiss', tag: 'Origin' },
      { word: 'gold', tag: 'Material' },
    ],
  },
  {
    id: 'os-14',
    determiner: 'a',
    noun: 'pan',
    meaningVi: 'một chiếc chảo rán gang tròn nặng màu đen',
    tiles: [
      { word: 'heavy', tag: 'Opinion' },
      { word: 'round', tag: 'Shape' },
      { word: 'black', tag: 'Color' },
      { word: 'iron', tag: 'Material' },
      { word: 'frying', tag: 'Purpose' },
    ],
  },
  {
    id: 'os-15',
    determiner: 'a',
    noun: 'mug',
    meaningVi: 'một chiếc cốc uống cà phê bằng sứ màu vàng mới lớn',
    tiles: [
      { word: 'cheerful', tag: 'Opinion' },
      { word: 'large', tag: 'Size' },
      { word: 'new', tag: 'Age' },
      { word: 'yellow', tag: 'Color' },
      { word: 'ceramic', tag: 'Material' },
      { word: 'coffee', tag: 'Purpose' },
    ],
  },
  {
    id: 'os-16',
    determiner: 'a',
    noun: 'jacket',
    meaningVi: 'một chiếc áo khoác leo núi vải cotton màu xám rộng thoải mái',
    tiles: [
      { word: 'practical', tag: 'Opinion' },
      { word: 'loose', tag: 'Size' },
      { word: 'grey', tag: 'Color' },
      { word: 'cotton', tag: 'Material' },
      { word: 'hiking', tag: 'Purpose' },
    ],
  },
];

export const WORD_ORDER_TRAPS: WordOrderTrapItem[] = [
  {
    id: 'wo-01',
    ruleCategory: 'V-O Integrity',
    wrongSentence: 'I like very much football.',
    correctSentence: 'I like football very much.',
    options: [
      'I like football very much.',
      'I like very much football.',
      'Very much I like football.',
    ],
    explanationVi:
      'KHÔNG BAO GIỜ tách Động từ (like) và Tân ngữ (football) bằng "very much" — đẩy "very much" ra cuối câu!',
  },
  {
    id: 'wo-02',
    ruleCategory: 'V-O Integrity',
    wrongSentence: 'She speaks fluently three languages.',
    correctSentence: 'She speaks three languages fluently.',
    options: [
      'She speaks three languages fluently.',
      'She speaks fluently three languages.',
      'She three languages fluently speaks.',
    ],
    explanationVi:
      'Giữ dính liền Động từ + Tân ngữ ("speaks three languages"), đặt trạng từ cách thức ("fluently") ra sau tân ngữ.',
  },
  {
    id: 'wo-03',
    ruleCategory: 'Place before Time',
    wrongSentence: 'We went last year to Paris.',
    correctSentence: 'We went to Paris last year.',
    options: [
      'We went to Paris last year.',
      'We went last year to Paris.',
      'We to Paris went last year.',
    ],
    explanationVi:
      'Quy tắc vàng: Nơi chốn ĐỨNG TRƯỚC Thời gian ("to Paris" trước "last year")!',
  },
  {
    id: 'wo-04',
    ruleCategory: 'Place before Time',
    wrongSentence: 'They arrived at 8 p.m. at the airport.',
    correctSentence: 'They arrived at the airport at 8 p.m.',
    options: [
      'They arrived at the airport at 8 p.m.',
      'They arrived at 8 p.m. at the airport.',
      'They at the airport arrived at 8 p.m.',
    ],
    explanationVi:
      'Place ("at the airport") luôn đứng trước Time ("at 8 p.m.").',
  },
  {
    id: 'wo-05',
    ruleCategory: 'Manner-Place-Time',
    wrongSentence: 'She sang last night at the concert beautifully.',
    correctSentence: 'She sang beautifully at the concert last night.',
    options: [
      'She sang beautifully at the concert last night.',
      'She sang last night at the concert beautifully.',
      'She sang at the concert last night beautifully.',
    ],
    explanationVi:
      'Trật tự chuẩn M–P–T: Manner (beautifully) → Place (at the concert) → Time (last night)!',
  },
  {
    id: 'wo-06',
    ruleCategory: 'Manner-Place-Time',
    wrongSentence: 'He worked all afternoon in the library quietly.',
    correctSentence: 'He worked quietly in the library all afternoon.',
    options: [
      'He worked quietly in the library all afternoon.',
      'He worked all afternoon in the library quietly.',
      'He worked in the library all afternoon quietly.',
    ],
    explanationVi:
      'Chuẩn M–P–T: quietly (Manner) → in the library (Place) → all afternoon (Time).',
  },
  {
    id: 'wo-07',
    ruleCategory: 'Mid-Position Adverb',
    wrongSentence: 'He arrives always ten minutes early.',
    correctSentence: 'He always arrives ten minutes early.',
    options: [
      'He always arrives ten minutes early.',
      'He arrives always ten minutes early.',
      'He ten minutes always arrives early.',
    ],
    explanationVi:
      'Trạng từ tần suất ("always, never, often") đứng TRƯỚC động từ thường ("always arrives").',
  },
  {
    id: 'wo-08',
    ruleCategory: 'Mid-Position Adverb',
    wrongSentence: 'She always is cheerful on Monday mornings.',
    correctSentence: 'She is always cheerful on Monday mornings.',
    options: [
      'She is always cheerful on Monday mornings.',
      'She always is cheerful on Monday mornings.',
      'She is cheerful always on Monday mornings.',
    ],
    explanationVi:
      'Với động từ "to be", trạng từ tần suất đứng SAU "is / am / are" ("is always")!',
  },
  {
    id: 'wo-09',
    ruleCategory: 'Mid-Position Adverb',
    wrongSentence: "It won't probably rain this evening.",
    correctSentence: "It probably won't rain this evening.",
    options: [
      "It probably won't rain this evening.",
      "It won't probably rain this evening.",
      "It won't rain probably this evening.",
    ],
    explanationVi:
      'Bẫy tinh vi! Với phủ định rút gọn ("won’t / didn’t / can’t"), "probably" đứng TRƯỚC trợ động từ phủ định ("probably won’t")!',
  },
  {
    id: 'wo-10',
    ruleCategory: 'Mid-Position Adverb',
    wrongSentence: 'I have never been to Scotland before... wait: I never have been.',
    correctSentence: 'I have never been to Scotland before.',
    options: [
      'I have never been to Scotland before.',
      'I have been never to Scotland before.',
      'I been have never to Scotland before.',
    ],
    explanationVi:
      'Khi có trợ động từ ("have / will / can"), trạng từ tần suất kẹp GIỮA trợ động từ đầu tiên và động từ chính ("have never been").',
  },
  {
    id: 'wo-11',
    ruleCategory: 'Enough / Ago',
    wrongSentence: 'Your essay is enough good to pass the exam.',
    correctSentence: 'Your essay is good enough to pass the exam.',
    options: [
      'Your essay is good enough to pass the exam.',
      'Your essay is enough good to pass the exam.',
      'Your essay enough is good to pass the exam.',
    ],
    explanationVi:
      '"Enough" đứng SAU tính từ/trạng từ ("good enough", "fast enough")!',
  },
  {
    id: 'wo-12',
    ruleCategory: 'Enough / Ago',
    wrongSentence: 'We do not have time enough for another round.',
    correctSentence: 'We do not have enough time for another round.',
    options: [
      'We do not have enough time for another round.',
      'We do not have time enough for another round.',
      'We enough do not have time for another round.',
    ],
    explanationVi:
      'Ngược với tính từ, "enough" đứng TRƯỚC danh từ ("enough time", "enough chairs")!',
  },
  {
    id: 'wo-13',
    ruleCategory: 'Enough / Ago',
    wrongSentence: 'They moved to Melbourne ago three years.',
    correctSentence: 'They moved to Melbourne three years ago.',
    options: [
      'They moved to Melbourne three years ago.',
      'They moved to Melbourne ago three years.',
      'Ago three years they moved to Melbourne.',
    ],
    explanationVi:
      '"Ago" LUÔN đứng sau cụm khoảng thời gian ("three years ago") và đi với Quá khứ đơn.',
  },
  {
    id: 'wo-14',
    ruleCategory: 'Still / Yet / Already',
    wrongSentence: 'Have you yet finished reading that novel?',
    correctSentence: 'Have you finished reading that novel yet?',
    options: [
      'Have you finished reading that novel yet?',
      'Have you yet finished reading that novel?',
      'Yet have you finished reading that novel?',
    ],
    explanationVi:
      '"Yet" trong câu hỏi và câu phủ định thường đứng CUỐI CÂU ("...finished yet?").',
  },
  {
    id: 'wo-15',
    ruleCategory: 'Still / Yet / Already',
    wrongSentence: 'She works still at the downtown museum.',
    correctSentence: 'She still works at the downtown museum.',
    options: [
      'She still works at the downtown museum.',
      'She works still at the downtown museum.',
      'Still she at the museum works.',
    ],
    explanationVi:
      '"Still" đứng vị trí giữa câu: trước động từ thường ("still works"), sau to be ("is still here").',
  },
  {
    id: 'wo-16',
    ruleCategory: 'Still / Yet / Already',
    wrongSentence: 'Thanks, I have eaten already lunch.',
    correctSentence: 'Thanks, I have already eaten lunch.',
    options: [
      'Thanks, I have already eaten lunch.',
      'Thanks, I have eaten already lunch.',
      'Thanks, already I eaten have lunch.',
    ],
    explanationVi:
      '"Already" kẹp giữa trợ động từ và phân từ ("have already eaten") hoặc đặt hẳn cuối câu, không tách V và O!',
  },
  {
    id: 'wo-17',
    ruleCategory: 'Also / Too / As Well',
    wrongSentence: 'She speaks Japanese and she speaks Korean also.',
    correctSentence: 'She speaks Japanese and she also speaks Korean.',
    options: [
      'She speaks Japanese and she also speaks Korean.',
      'She speaks Japanese and she speaks also Korean.',
      'She speaks Japanese and also speaks she Korean.',
    ],
    explanationVi:
      '"Also" đứng ở vị trí giữa câu (trước động từ thường: "also speaks"), còn "too / as well" đặt ở cuối câu!',
  },
  {
    id: 'wo-18',
    ruleCategory: 'Also / Too / As Well',
    wrongSentence: 'I too am learning French — wait, choose the most natural end position:',
    correctSentence: 'I am learning French as well.',
    options: [
      'I am learning French as well.',
      'I am as well learning French.',
      'As well I am learning French.',
    ],
    explanationVi:
      '"As well" và "too" tự nhiên nhất khi đặt ở cuối câu ("...French as well" / "...French, too").',
  },
  {
    id: 'wo-19',
    ruleCategory: 'Split Infinitive',
    wrongSentence: 'She decided to reduce her hours gradually... (làm rõ giảm TỪ TỪ chứ không phải quyết định từ từ!)',
    correctSentence: 'She decided to gradually reduce her hours.',
    options: [
      'She decided to gradually reduce her hours.',
      'She gradually decided to reduce her hours.',
      'She decided gradually to reduce her hours.',
    ],
    explanationVi:
      'Split Infinitive hiện đại rất hữu ích! "gradually decided" nghĩa là do dự quyết định từ từ, còn "to gradually reduce" chốt rõ là GIẢM GIỜ LÀM TỪ TỪ!',
  },
  {
    id: 'wo-20',
    ruleCategory: 'Split Infinitive',
    wrongSentence: 'We aim to more than double our solar capacity... (tránh mơ hồ với "aim")',
    correctSentence: 'We aim to more than double our solar output by 2028.',
    options: [
      'We aim to more than double our solar output by 2028.',
      'We more than aim to double our solar output by 2028.',
      'We aim more than to double our solar output by 2028.',
    ],
    explanationVi:
      'Đưa "more than" vào giữa "to ... double" là cách duy nhất diễn tả chính xác "tăng hơn gấp đôi" mà không làm méo nghĩa động từ "aim"!',
  },
];

export const NOUN_PHRASE_UNPACKERS: NounPhraseUnpackItem[] = [
  {
    id: 'np-01',
    compactPhrase: 'a customer complaint handling procedure',
    headNoun: 'procedure',
    compactTokens: [
      { text: 'a' },
      { text: 'customer' },
      { text: 'complaint' },
      { text: 'handling' },
      { text: 'procedure', isHead: true },
    ],
    unpackedProse: 'a procedure for handling complaints from customers',
    meaningVi: 'một quy trình xử lý khiếu nại từ khách hàng',
    grammarTipVi:
      'Mẹo đọc ngược từ phải sang trái: bắt đầu từ Head Noun cuối cùng ("procedure" = quy trình) rồi gỡ từng lớp bổ nghĩa!',
  },
  {
    id: 'np-02',
    compactPhrase: 'the two new customer complaint forms',
    headNoun: 'forms',
    compactTokens: [
      { text: 'the' },
      { text: 'two' },
      { text: 'new' },
      { text: 'customer' },
      { text: 'complaint' },
      { text: 'forms', isHead: true },
    ],
    unpackedProse: 'the two new forms used for recording complaints from customers',
    meaningVi: 'hai biểu mẫu khiếu nại khách hàng mới',
    grammarTipVi:
      'Chỉ duy nhất Head Noun cuối cùng ("forms") chia số nhiều — các danh từ bổ nghĩa đứng trước ("customer", "complaint") giữ số ít!',
  },
  {
    id: 'np-03',
    compactPhrase: 'a five-minute walk',
    headNoun: 'walk',
    compactTokens: [
      { text: 'a' },
      { text: 'five-minute' },
      { text: 'walk', isHead: true },
    ],
    unpackedProse: 'a walk that takes five minutes',
    meaningVi: 'một quãng đi bộ kéo dài năm phút',
    grammarTipVi:
      'QUY TẮC VÀNG: Khi ghép số với danh từ làm tính từ trước danh từ chính, bỏ "-s" ("five-minute", KHÔNG nói "five-minutes walk"!).',
    isNumericSingularTrap: true,
  },
  {
    id: 'np-04',
    compactPhrase: 'a three-bedroom seaside apartment',
    headNoun: 'apartment',
    compactTokens: [
      { text: 'a' },
      { text: 'three-bedroom' },
      { text: 'seaside' },
      { text: 'apartment', isHead: true },
    ],
    unpackedProse: 'an apartment by the sea that has three bedrooms',
    meaningVi: 'một căn hộ ven biển có ba phòng ngủ',
    grammarTipVi:
      'Tính từ ghép có số giữ nguyên số ít: "three-bedroom" (không thêm -s)!',
    isNumericSingularTrap: true,
  },
  {
    id: 'np-05',
    compactPhrase: 'an emergency flood relief fund',
    headNoun: 'fund',
    compactTokens: [
      { text: 'an' },
      { text: 'emergency' },
      { text: 'flood' },
      { text: 'relief' },
      { text: 'fund', isHead: true },
    ],
    unpackedProse: 'an emergency fund created for relief after floods',
    meaningVi: 'một quỹ cứu trợ lũ lụt khẩn cấp',
    grammarTipVi:
      'Bắt đầu từ "fund" (quỹ) → quỹ cứu trợ (relief) → cứu trợ lũ lụt (flood) → khẩn cấp (emergency).',
  },
  {
    id: 'np-06',
    compactPhrase: 'a two-week language immersion program',
    headNoun: 'program',
    compactTokens: [
      { text: 'a' },
      { text: 'two-week' },
      { text: 'language' },
      { text: 'immersion' },
      { text: 'program', isHead: true },
    ],
    unpackedProse: 'a program lasting two weeks for full immersion in a language',
    meaningVi: 'một chương trình đắm mình ngôn ngữ kéo dài hai tuần',
    grammarTipVi:
      '"two-week" giữ số ít; Head Noun là "program".',
    isNumericSingularTrap: true,
  },
  {
    id: 'np-07',
    compactPhrase: 'global climate policy reform talks',
    headNoun: 'talks',
    compactTokens: [
      { text: 'global' },
      { text: 'climate' },
      { text: 'policy' },
      { text: 'reform' },
      { text: 'talks', isHead: true },
    ],
    unpackedProse: 'talks aimed at the reform of global policy on climate',
    meaningVi: 'các cuộc đàm phán cải cách chính sách khí hậu toàn cầu',
    grammarTipVi:
      'Rất phổ biến trên báo The Economist / BBC — đọc từ "talks" (đàm phán) lùi dần về đầu!',
  },
  {
    id: 'np-08',
    compactPhrase: 'our annual employee satisfaction survey',
    headNoun: 'survey',
    compactTokens: [
      { text: 'our' },
      { text: 'annual' },
      { text: 'employee' },
      { text: 'satisfaction' },
      { text: 'survey', isHead: true },
    ],
    unpackedProse: 'our annual survey measuring the satisfaction of employees',
    meaningVi: 'cuộc khảo sát mức độ hài lòng nhân viên thường niên của chúng ta',
    grammarTipVi:
      'Danh từ "employee" đứng làm bổ nghĩa nên không thêm -s dù đo nhiều nhân viên.',
  },
  {
    id: 'np-09',
    compactPhrase: 'a ten-year-old oak tree',
    headNoun: 'tree',
    compactTokens: [
      { text: 'a' },
      { text: 'ten-year-old' },
      { text: 'oak' },
      { text: 'tree', isHead: true },
    ],
    unpackedProse: 'an oak tree that is ten years old',
    meaningVi: 'một cây sồi mười năm tuổi',
    grammarTipVi:
      'Có gạch nối đứng trước danh từ → "ten-year-old" (số ít); đứng sau "is" → "ten years old" (số nhiều)!',
    isNumericSingularTrap: true,
  },
  {
    id: 'np-10',
    compactPhrase: 'the evening rush-hour train schedule',
    headNoun: 'schedule',
    compactTokens: [
      { text: 'the' },
      { text: 'evening' },
      { text: 'rush-hour' },
      { text: 'train' },
      { text: 'schedule', isHead: true },
    ],
    unpackedProse: 'the schedule for trains running during the evening rush hour',
    meaningVi: 'lịch chạy tàu vào giờ cao điểm buổi tối',
    grammarTipVi:
      'Head Noun là "schedule" (lịch trình), toàn bộ 3 cụm trước đó thu hẹp dần đối tượng.',
  },
  {
    id: 'np-11',
    compactPhrase: 'a low-cost solar panel installation kit',
    headNoun: 'kit',
    compactTokens: [
      { text: 'a' },
      { text: 'low-cost' },
      { text: 'solar' },
      { text: 'panel' },
      { text: 'installation' },
      { text: 'kit', isHead: true },
    ],
    unpackedProse: 'a low-cost kit for the installation of solar panels',
    meaningVi: 'một bộ dụng cụ lắp đặt pin mặt trời chi phí thấp',
    grammarTipVi:
      'Trong văn kỹ thuật, danh từ "panel" ở giữa giữ số ít dù lắp nhiều tấm pin.',
  },
  {
    id: 'np-12',
    compactPhrase: 'an online password recovery verification code',
    headNoun: 'code',
    compactTokens: [
      { text: 'an' },
      { text: 'online' },
      { text: 'password' },
      { text: 'recovery' },
      { text: 'verification' },
      { text: 'code', isHead: true },
    ],
    unpackedProse: 'a code for online verification during password recovery',
    meaningVi: 'một mã xác minh trực tuyến để khôi phục mật khẩu',
    grammarTipVi:
      'Bắt nguồn từ "code" (mã) → mã xác minh → khôi phục mật khẩu → trực tuyến.',
  },
  {
    id: 'np-13',
    compactPhrase: 'a 24-hour airport shuttle bus service',
    headNoun: 'service',
    compactTokens: [
      { text: 'a' },
      { text: '24-hour' },
      { text: 'airport' },
      { text: 'shuttle' },
      { text: 'bus' },
      { text: 'service', isHead: true },
    ],
    unpackedProse: 'a shuttle bus service to the airport operating for 24 hours a day',
    meaningVi: 'dịch vụ xe buýt trung chuyển sân bay hoạt động 24 giờ',
    grammarTipVi:
      '"24-hour" không có -s vì đứng làm tính từ ghép trước danh từ!',
    isNumericSingularTrap: true,
  },
  {
    id: 'np-14',
    compactPhrase: 'winter road safety awareness campaign',
    headNoun: 'campaign',
    compactTokens: [
      { text: 'winter' },
      { text: 'road' },
      { text: 'safety' },
      { text: 'awareness' },
      { text: 'campaign', isHead: true },
    ],
    unpackedProse: 'a campaign to raise awareness of road safety during winter',
    meaningVi: 'chiến dịch nâng cao nhận thức an toàn giao thông mùa đông',
    grammarTipVi:
      'Đọc lùi từ "campaign" (chiến dịch) để không bao giờ bị rối giữa 5 danh từ liên tiếp.',
  },
  {
    id: 'np-15',
    compactPhrase: 'a five-star boutique heritage hotel',
    headNoun: 'hotel',
    compactTokens: [
      { text: 'a' },
      { text: 'five-star' },
      { text: 'boutique' },
      { text: 'heritage' },
      { text: 'hotel', isHead: true },
    ],
    unpackedProse: 'a boutique hotel in a heritage building rated five stars',
    meaningVi: 'một khách sạn di sản boutique đạt chuẩn năm sao',
    grammarTipVi:
      '"five-star" luôn bỏ "-s" khi đứng trước danh từ "hotel"!',
    isNumericSingularTrap: true,
  },
];

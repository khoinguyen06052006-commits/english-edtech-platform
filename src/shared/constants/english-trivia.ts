export type TriviaCategory =
  | 'spelling_pronunciation'
  | 'rules_nuances'
  | 'history_us_uk';

export interface EnglishTriviaItem {
  id: string;
  category: TriviaCategory;
  questionVi: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  ahaFactVi: string;
  exampleEn: string;
}

export const TRIVIA_CATEGORY_META: Record<
  TriviaCategory,
  { labelVi: string; emoji: string; badgeClass: string }
> = {
  spelling_pronunciation: {
    labelVi: 'Chính tả & Phát âm',
    emoji: '🔤',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200 border-sky-200 dark:border-sky-400/40',
  },
  rules_nuances: {
    labelVi: 'Sắc thái & Quy tắc lạ',
    emoji: '🧠',
    badgeClass:
      'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200 border-purple-200 dark:border-purple-400/40',
  },
  history_us_uk: {
    labelVi: 'Lịch sử & Anh–Mỹ',
    emoji: '🏛️',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 border-amber-200 dark:border-amber-400/40',
  },
};

export const ENGLISH_TRIVIA_ITEMS: EnglishTriviaItem[] = [
  // === GROUP 1: SPELLING & PRONUNCIATION (14 items) ===
  {
    id: 'tr-01',
    category: 'spelling_pronunciation',
    questionVi:
      'Theo trò đùa nổi tiếng về sự bất quy tắc của chính tả tiếng Anh, từ tự tạo "ghoti" có thể đọc giống hệt từ nào?',
    options: ['goat', 'fish', 'ghost', 'coffee'],
    correctIndex: 1,
    ahaFactVi:
      'Đọc y hệt "fish": "gh" đọc /f/ như trong "enough", "o" đọc /ɪ/ như trong "women", và "ti" đọc /ʃ/ như trong "nation"!',
    exampleEn: 'If gh sounds like f in enough, then ghoti could spell fish!',
  },
  {
    id: 'tr-02',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ "queue" (hàng chờ) có bao nhiêu chữ cái câm ở phía sau chữ Q mà bỏ đi cách đọc vẫn y nguyên?',
    options: ['1 chữ cái', '2 chữ cái', '3 chữ cái', '4 chữ cái'],
    correctIndex: 3,
    ahaFactVi:
      'Cả 4 chữ "u-e-u-e" phía sau đều câm — dân mạng hay đùa rằng chúng chỉ đang đứng xếp hàng chờ tới lượt phát âm!',
    exampleEn: 'Please join the queue at the ticket counter.',
  },
  {
    id: 'tr-03',
    category: 'spelling_pronunciation',
    questionVi:
      'Những từ đọc xuôi hay đọc ngược đều giống nhau như "racecar", "madam", "level" được gọi là gì?',
    options: ['Anagram', 'Palindrome', 'Homophone', 'Acronym'],
    correctIndex: 1,
    ahaFactVi:
      'Palindrome (từ/câu đối xứng) bắt nguồn từ tiếng Hy Lạp "palindromos" nghĩa là "chạy ngược trở lại".',
    exampleEn: 'Madam, in Eden, I am Adam is a famous palindrome.',
  },
  {
    id: 'tr-04',
    category: 'spelling_pronunciation',
    questionVi:
      'Câu kinh điển "The quick brown fox jumps over the lazy dog" đặc biệt ở điểm nào?',
    options: [
      'Không có chữ cái nào lặp lại',
      'Chứa đủ cả 26 chữ cái bảng chữ cái tiếng Anh',
      'Mọi từ đều có đúng 1 âm tiết',
      'Đọc ngược từ cuối lên đầu vẫn có nghĩa',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Đây là một "pangram" (câu toàn mẫu tự) nổi tiếng nhất, dùng để thử phông chữ và bàn phím máy đánh chữ từ năm 1885.',
    exampleEn: 'The quick brown fox jumps over the lazy dog.',
  },
  {
    id: 'tr-05',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ tiếng Anh thông dụng dài nhất (15 chữ cái) mà KHÔNG lặp lại bất kỳ chữ cái nào là từ nào?',
    options: ['international', 'uncopyrightable', 'misunderstanding', 'acknowledgement'],
    correctIndex: 1,
    ahaFactVi:
      '"Uncopyrightable" (không thể đăng ký bản quyền) có đúng 15 chữ cái hoàn toàn khác nhau — gọi là một "isogram"!',
    exampleEn: 'Simple facts and short titles are generally uncopyrightable.',
  },
  {
    id: 'tr-06',
    category: 'spelling_pronunciation',
    questionVi:
      'Chữ cái nào xuất hiện với tần suất CAO NHẤT trong văn bản tiếng Anh thông thường?',
    options: ['A', 'T', 'E', 'S'],
    correctIndex: 2,
    ahaFactVi:
      'Chữ "E" chiếm tới khoảng 11–12% tổng số chữ cái trong tiếng Anh! Tác giả Ernest Wright thậm chí từng viết tiểu thuyết 50.000 từ "Gadsby" không dùng 1 chữ E nào.',
    exampleEn: 'The letter E appears more often than any other letter in English.',
  },
  {
    id: 'tr-07',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ nào dài tới 9 chữ cái nhưng chỉ có DUY NHẤT 1 nguyên âm và đọc chỉ vỏn vẹn 1 âm tiết?',
    options: ['strengths', 'beautiful', 'chocolate', 'different'],
    correctIndex: 0,
    ahaFactVi:
      '"Strengths" (/streŋθs/) có 8 phụ âm vây quanh duy nhất chữ "e" và chỉ đọc đúng 1 âm tiết duy nhất!',
    exampleEn: 'Knowing your personal strengths helps you succeed in interviews.',
  },
  {
    id: 'tr-08',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ tiếng Anh thông dụng nào có tận 3 cặp chữ cái kép đứng LIỀN NHAU liên tiếp?',
    options: ['committee', 'bookkeeper', 'balloonist', 'millennium'],
    correctIndex: 1,
    ahaFactVi:
      '"Bookkeeper" (nhân viên kế toán sổ sách) có bộ ba "oo - kk - ee" đứng sát nhau không hề cách quãng!',
    exampleEn: 'Our small bakery hired a reliable bookkeeper last spring.',
  },
  {
    id: 'tr-09',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ "colonel" (đại tá) nổi tiếng gây bối rối vì cách phát âm của nó giống hệt từ nào?',
    options: ['colonial', 'kernel', 'column', 'coral'],
    correctIndex: 1,
    ahaFactVi:
      'Đọc là /ˈkɜːr.nəl/ giống hệt "kernel" (hạt nhân)! Tiếng Anh mượn cách viết có chữ L từ Pháp nhưng lại giữ cách đọc có chữ R từ tiếng Tây Ban Nha/Pháp cổ "coronel".',
    exampleEn: 'The retired colonel shared stories about his travels.',
  },
  {
    id: 'tr-10',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ tiếng Anh nào KHÔNG chứa bất kỳ chữ cái nào trong bộ 5 nguyên âm cổ điển (A, E, I, O, U)?',
    options: ['rhythms', 'theatre', 'whistle', 'whisper'],
    correctIndex: 0,
    ahaFactVi:
      '"Rhythms" (nhịp điệu) dài 7 chữ cái hoàn toàn vắng mặt A, E, I, O, U — chữ "y" đóng vai trò nguyên âm bán phần /ɪ/!',
    exampleEn: 'The drummer practiced complex jazz rhythms all afternoon.',
  },
  {
    id: 'tr-11',
    category: 'spelling_pronunciation',
    questionVi:
      'Trong tiếng Anh chuẩn, từ nào là từ duy nhất thông dụng kết thúc bằng cụm chữ "-mt"?',
    options: ['attempt', 'dreamt', 'prompt', 'exempt'],
    correctIndex: 1,
    ahaFactVi:
      '"Dreamt" (và biến thể "undreamt") là những từ duy nhất trong tiếng Anh chuẩn kết thúc trực tiếp bằng "-mt" mà không có chữ "p" xen giữa!',
    exampleEn: 'She dreamt of visiting Kyoto during cherry blossom season.',
  },
  {
    id: 'tr-12',
    category: 'spelling_pronunciation',
    questionVi:
      'Cụm 4 chữ cái "-ough" trong tiếng Anh có thể phát âm theo bao nhiêu cách khác nhau (như tough, though, through, thought, bough...)?',
    options: ['Chỉ 2 cách', 'Đúng 3 cách', 'Tối đa 4 cách', 'Ít nhất 8–9 cách'],
    correctIndex: 3,
    ahaFactVi:
      'Tới 9 cách đọc khác nhau! Ví dụ: tough (/ʌf/), though (/oʊ/), through (/uː/), thought (/ɔː/), bough (/aʊ/), cough (/ɒf/), thorough (/ə/), hiccough (/ʌp/)!',
    exampleEn: 'Though the cough was tough, she walked through the rough storm.',
  },
  {
    id: 'tr-13',
    category: 'spelling_pronunciation',
    questionVi:
      'Từ nào sau đây nổi tiếng là GẦN NHƯ KHÔNG CÓ từ tiếng Anh chuẩn nào vần hoàn toàn (perfect rhyme) với nó?',
    options: ['yellow', 'orange', 'garden', 'window'],
    correctIndex: 1,
    ahaFactVi:
      '"Orange", "silver", "purple" và "month" là bộ tứ nổi tiếng gần như vô đối không có vần chuẩn hoàn hảo nào trong từ điển phổ thông (trừ từ siêu hiếm như "sporange").',
    exampleEn: 'Poets often joke that almost nothing rhymes with orange.',
  },
  {
    id: 'tr-14',
    category: 'spelling_pronunciation',
    questionVi:
      'Trên bàn phím QWERTY chuẩn, từ dài 12 chữ cái "stewardesses" (nữ tiếp viên) có điểm gì cực lạ?',
    options: [
      'Gõ hoàn toàn bằng tay trái',
      'Gõ hoàn toàn bằng tay phải',
      'Chỉ dùng duy nhất hàng phím trên cùng',
      'Phải bấm luân phiên trái-phải từng chữ',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Toàn bộ 12 chữ cái của "stewardesses" đều nằm bên nửa tay trái của bàn phím QWERTY! (Còn "lollipop" gõ hoàn toàn bằng tay phải).',
    exampleEn: 'The flight stewardesses welcomed every passenger warmly.',
  },

  // === GROUP 2: RULES & NUANCES (13 items) ===
  {
    id: 'tr-15',
    category: 'rules_nuances',
    questionVi:
      'Sự khác biệt chuẩn xác giữa hai ký hiệu viết tắt gốc Latin "e.g." và "i.e." là gì?',
    options: [
      'Cả hai giống hệt nhau, dùng thay thế được mọi lúc',
      'e.g. = "ví dụ như", còn i.e. = "tức là / nói cách khác"',
      'e.g. = "tức là", còn i.e. = "ví dụ như"',
      'e.g. dùng cho Anh-Anh, i.e. dùng cho Anh-Mỹ',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Mẹo nhớ siêu dễ: e.g. (exempli gratia) nhớ là "Example Given" (ví dụ như); i.e. (id est) nhớ là "In Essence / In other words" (tức là).',
    exampleEn: 'Bring warm clothes, e.g. a scarf, because it is freezing, i.e. below zero.',
  },
  {
    id: 'tr-16',
    category: 'rules_nuances',
    questionVi:
      'Sách ngữ pháp dạy "love" là động từ trạng thái (stative verb) không chia V-ing, vậy tại sao khẩu hiệu "I’m lovin’ it" vẫn tự nhiên?',
    options: [
      'Vì nó hoàn toàn sai ngữ pháp do lỗi đánh máy',
      'Dùng V-ing với stative verb để nhấn mạnh cảm xúc đang tận hưởng tức thời, sống động',
      'Vì "love" đổi sang danh từ trong câu đó',
      'Vì tiếng Anh Mỹ không có quy tắc stative verb',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Người bản xứ cố ý chia tiếp diễn ("I’m loving this song!", "You’re being silly") để tạo cảm giác sống động, diễn ra ngay khoảnh khắc hiện tại!',
    exampleEn: 'I am loving the cozy vibe of this new coffee shop.',
  },
  {
    id: 'tr-17',
    category: 'rules_nuances',
    questionVi:
      'Những từ "hai mặt" tự mang HAI NGHĨA TRÁI NGƯỢC NHAU như "sanction" (phê chuẩn ↔ trừng phạt) hay "dust" (phủi bụi ↔ rắc bột lên) được gọi là gì?',
    options: ['Contronyms (Auto-antonyms)', 'Portmanteaus', 'Eponyms', 'Onomatopoeia'],
    correctIndex: 0,
    ahaFactVi:
      'Contronym (hay Janus word — theo tên vị thần hai mặt La Mã): "overlook" vừa là "trông nom giám sát", vừa là "bỏ sót không để ý"!',
    exampleEn: 'The committee can sanction a plan or impose a sanction against it.',
  },
  {
    id: 'tr-18',
    category: 'rules_nuances',
    questionVi:
      'Tại sao người bản xứ thấy "a big old red wooden box" nghe tự nhiên, còn "a wooden red old big box" lại chói tai dù không ai dạy họ quy tắc?',
    options: [
      'Vì từ ngắn luôn phải đứng trước từ dài',
      'Vì tiếng Anh có trật tự tính từ ẩn OSASCOMP (Ý kiến–Kích cỡ–Tuổi–Hình dáng–Màu–Xuất xứ–Chất liệu–Mục đích)',
      'Vì tính từ phải xếp theo thứ tự bảng chữ cái A–Z',
      'Vì màu sắc luôn phải đứng ở đầu cụm danh từ',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Trật tự OSASCOMP (Opinion → Size → Age → Shape → Color → Origin → Material → Purpose) ăn sâu vào trực giác bản xứ — phá vỡ nó nghe lập tức kỳ lạ!',
    exampleEn: 'She found a lovely small old round blue French wooden music box.',
  },
  {
    id: 'tr-19',
    category: 'rules_nuances',
    questionVi:
      'Đại từ "they" dùng cho SỐ ÍT (không xác định giới tính, VD: "Someone left their umbrella") bắt đầu xuất hiện trong tiếng Anh từ bao giờ?',
    options: [
      'Mới xuất hiện từ năm 2010 trên mạng xã hội',
      'Từ thập niên 1970 ở Mỹ',
      'Từ thế kỷ 14 (năm 1375), thậm chí trước cả "you" số ít!',
      'Từ năm 1995 khi có internet',
    ],
    correctIndex: 2,
    ahaFactVi:
      'Singular "they" xuất hiện từ năm 1375 và được cả Geoffrey Chaucer, William Shakespeare lẫn Jane Austen sử dụng cực tự nhiên!',
    exampleEn: 'If anyone calls while I am out, please ask them to leave a message.',
  },
  {
    id: 'tr-20',
    category: 'rules_nuances',
    questionVi:
      'Theo từ điển Oxford, từ ngắn 3 chữ cái nào từng giữ kỷ lục có NHIỀU NGHĨA NHẤT trong tiếng Anh (hơn 400–600 nghĩa khác nhau)?',
    options: ['cat', 'run / set', 'sun', 'pen'],
    correctIndex: 1,
    ahaFactVi:
      '"Set" giữ kỷ lục suốt thế kỷ 20 (430 nghĩa), nhưng sang thế kỷ 21 "run" đã vượt lên với hơn 645 nghĩa nhờ công nghệ ("run an app", "run a startup")!',
    exampleEn: 'We need to set a schedule before we run the final software test.',
  },
  {
    id: 'tr-21',
    category: 'rules_nuances',
    questionVi:
      'Mẹo siêu nhanh để không bao giờ nhầm giữa "who" và "whom" là thay bằng cặp từ nào?',
    options: [
      'Thay bằng he/she (= who) hoặc him/her (= whom)',
      'Đếm số từ trong câu: chẵn dùng who, lẻ dùng whom',
      'Câu hỏi luôn dùng whom, câu kể luôn dùng who',
      'Chỉ dùng whom khi nói về người lớn tuổi',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Cả "whom" và "him" đều kết thúc bằng chữ "m"! Thử trả lời câu hỏi: nếu trả lời là "him" (tân ngữ) → dùng "whom"; nếu là "he" (chủ ngữ) → dùng "who".',
    exampleEn: 'Whom did you invite? I invited him to the dinner.',
  },
  {
    id: 'tr-22',
    category: 'rules_nuances',
    questionVi:
      'Khi phân biệt "fewer" và "less" trong văn viết chuẩn, quy tắc cốt lõi là gì?',
    options: [
      'Fewer dùng cho đồ vật, less dùng cho con người',
      'Fewer dùng cho danh từ đếm được số nhiều, less dùng cho danh từ không đếm được',
      'Less dùng cho số lớn hơn 10, fewer cho số nhỏ hơn 10',
      'Fewer chỉ dùng trong quá khứ',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Nói chuẩn là "fewer mistakes" (đếm được) và "less sugar / less time" (không đếm được) — dù biển siêu thị hay viết gọn "10 items or less"!',
    exampleEn: 'With fewer distractions, you need less time to finish your homework.',
  },
  {
    id: 'tr-23',
    category: 'rules_nuances',
    questionVi:
      'Từ "literally" vốn nghĩa là "theo đúng nghĩa đen", nhưng ngày nay từ điển Oxford & Merriam-Webster phải thêm nghĩa mới nào?',
    options: [
      'Nghĩa là "chậm rãi"',
      'Nghĩa cường điệu (nhấn mạnh cảm xúc, không phải nghĩa đen thật)',
      'Nghĩa là "thuộc về văn học cổ điển"',
      'Nghĩa là "hoàn toàn sai sự thật"',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Từ Charles Dickens và Mark Twain đã dùng "literally" để nhấn mạnh ("I literally died laughing") — biến nó thành một contronym hiện đại!',
    exampleEn: 'Wait — did he literally mean that, or was he just exaggerating?',
  },
  {
    id: 'tr-24',
    category: 'rules_nuances',
    questionVi:
      'Tại sao quần dài ("trousers / pants"), kéo ("scissors") và kính mắt ("glasses") luôn chia động từ số nhiều?',
    options: [
      'Vì chúng gồm hai phần đối xứng ghép thành một cặp (pluralia tantum)',
      'Vì người xưa thường mua hai cái cùng lúc',
      'Do lỗi in ấn trong từ điển thế kỷ 19',
      'Vì các từ kết thúc bằng chữ S không có dạng số ít',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Gọi là "pluralia tantum": quần có 2 ống, kéo có 2 lưỡi, kính có 2 tròng — muốn đếm 1 chiếc phải nói "a pair of scissors"!',
    exampleEn: 'My favorite scissors are missing; have you seen this pair?',
  },
  {
    id: 'tr-25',
    category: 'rules_nuances',
    questionVi:
      'Mẹo nhớ dễ nhất để không nhầm cặp từ "affect" và "effect" là chữ viết tắt RAVEN. Nghĩa là gì?',
    options: [
      'Affect thường là Động từ (Verb), Effect thường là Danh từ (Noun)',
      'Affect dùng ở Anh, Effect dùng ở Mỹ',
      'Affect mang nghĩa tích cực, Effect mang nghĩa tiêu cực',
      'Affect chỉ dùng trong khoa học, Effect dùng trong nghệ thuật',
    ],
    correctIndex: 0,
    ahaFactVi:
      'RAVEN = Remember: Affect is a Verb, Effect is a Noun! ("Sleep affects your memory" vs "Sleep has a huge effect on memory").',
    exampleEn: 'Good sleep deeply affects focus and has a positive effect on memory.',
  },
  {
    id: 'tr-26',
    category: 'rules_nuances',
    questionVi:
      'Câu tiếng Anh hoàn toàn đúng ngữ pháp NGẮN NHẤT có thể viết chỉ gồm 2 chữ cái là câu nào?',
    options: ['No.', 'Go!', 'Ok.', 'Hi!'],
    correctIndex: 1,
    ahaFactVi:
      '"Go!" là một câu mệnh lệnh trọn vẹn có chủ ngữ ẩn "(You)" và vị ngữ "go"! Nếu tính cả chủ ngữ hiện rõ thì "I am." (3 chữ cái) là ngắn nhất.',
    exampleEn: 'Ready, set, go! That two-letter word is a complete sentence.',
  },
  {
    id: 'tr-27',
    category: 'rules_nuances',
    questionVi:
      'Trong từ điển tiếng Anh có khái niệm "portmanteau" (từ ghép trộn). Cặp từ nào tạo ra từ "brunch" và "smog"?',
    options: [
      'bread + crunch; small + dog',
      'breakfast + lunch; smoke + fog',
      'bright + sun; smooth + log',
      'brown + bunch; smart + blog',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Tác giả "Alice ở xứ sở thần tiên" Lewis Carroll đặt tên khái niệm "portmanteau" (chiếc vali hai ngăn gập lại làm một) — giống podcast (iPod + broadcast) và motel (motor + hotel)!',
    exampleEn: 'Let us meet for brunch on Sunday once the morning smog clears.',
  },

  // === GROUP 3: HISTORY & US vs UK (13 items) ===
  {
    id: 'tr-28',
    category: 'history_us_uk',
    questionVi:
      'Ai là người chủ trương bỏ chữ "u" trong "colour / honour / flavour" và đổi "-re" thành "-er" để tạo nên chính tả tiếng Anh-Mỹ?',
    options: [
      'William Shakespeare',
      'Noah Webster (tác giả từ điển Mỹ năm 1828)',
      'Benjamin Franklin',
      'Samuel Johnson',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Noah Webster muốn nước Mỹ độc lập có bộ chính tả đơn giản, sát phát âm hơn (color, center, defense) — ông thậm chí từng muốn sửa "women" thành "wimmen" nhưng bất thành!',
    exampleEn: 'Noah Webster simplified British colour into American color in his dictionary.',
  },
  {
    id: 'tr-29',
    category: 'history_us_uk',
    questionVi:
      'Chữ "OK" phổ biến nhất hành tinh thực ra bắt nguồn từ trò đùa viết sai chính tả nào tại Boston năm 1839?',
    options: [
      'Viết tắt của "Open Key"',
      'Viết tắt của "Oll Korrect" (trò đùa viết sai từ "All Correct")',
      'Tên viết tắt của ông chủ bưu điện Oliver King',
      'Ký hiệu đếm số lượng hàng hóa "Zero Killed"',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Năm 1839, báo Boston Morning Post rộ mốt viết tắt cố tình sai chính tả như "O.K." = "Oll Korrect"! Sau đó chiến dịch tranh cử của Martin Van Buren ("Old Kinderhook") giúp nó bùng nổ toàn cầu.',
    exampleEn: 'The global word OK started as a playful 1839 joke for oll korrect.',
  },
  {
    id: 'tr-30',
    category: 'history_us_uk',
    questionVi:
      'Món bánh "sandwich" được đặt tên theo một bá tước người Anh thế kỷ 18 vì lý do hài hước nào?',
    options: [
      'Ông phát hiện ra công thức bánh trên bãi cát biển',
      'Ông muốn kẹp thịt giữa hai lát bánh mì để vừa chơi bài vừa ăn không bị bẩn tay',
      'Đó là món ăn duy nhất đầu bếp hoàng gia biết làm',
      'Ông đặt tên theo chiếc thuyền yêu thích của mình',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Bá tước thứ 4 xứ Sandwich (John Montagu) mê đánh bài tới mức không chịu rời bàn ăn cơm, nên sai kẹp thịt bò vào 2 lát bánh mì — bạn bè thấy tiện liền gọi "the same as Sandwich"!',
    exampleEn: 'The Earl of Sandwich wanted a quick meal he could hold in one hand.',
  },
  {
    id: 'tr-31',
    category: 'history_us_uk',
    questionVi:
      'Từ "robot" không phải gốc Anh hay Latin — nó đến từ ngôn ngữ nào và mang nghĩa gốc là gì?',
    options: [
      'Tiếng Nhật — nghĩa là "người sắt"',
      'Tiếng Séc ("robota") — nghĩa là "lao động cưỡng bức / việc nặng"',
      'Tiếng Đức — nghĩa là "bánh răng tự động"',
      'Tiếng Hy Lạp — nghĩa là "trí tuệ đồng"',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Nhà văn Séc Karel Čapek (theo gợi ý của anh trai Josef) lần đầu đưa từ "robot" vào vở kịch khoa học viễn tưởng R.U.R. năm 1920!',
    exampleEn: 'The word robot entered English from a famous 1920 Czech play.',
  },
  {
    id: 'tr-32',
    category: 'history_us_uk',
    questionVi:
      'Câu kỳ quặc "Buffalo buffalo Buffalo buffalo buffalo buffalo Buffalo buffalo." lại HOÀN TOÀN ĐÚNG ngữ pháp vì từ "buffalo" đóng tới 3 vai trò nào?',
    options: [
      'Tính từ, trạng từ, giới từ',
      'Tên thành phố Buffalo (Mỹ), con trâu (danh từ) và động từ "bắt nạt/làm bối rối"',
      'Số đếm, liên từ và thán từ',
      'Ba thì khác nhau của cùng một động từ',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Dịch ra nghĩa thật: "Những con trâu ở thành phố Buffalo — mà bị những con trâu khác ở Buffalo bắt nạt — lại đi bắt nạt những con trâu ở Buffalo khác!"',
    exampleEn: 'Buffalo buffalo Buffalo buffalo buffalo buffalo Buffalo buffalo.',
  },
  {
    id: 'tr-33',
    category: 'history_us_uk',
    questionVi:
      'Lời chào tạm biệt "goodbye" thực chất là dạng nói nhanh rút gọn qua hàng trăm năm của câu chúc cổ nào?',
    options: [
      'Good day to buy',
      'God be with ye (Chúa ở bên bạn)',
      'Go out by evening',
      'Good journey by sea',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Từ "God be with ye" viết tắt thành "Godbwye" vào cuối thế kỷ 16, rồi biến âm chữ "God" thành "Good" giống "Good morning / Good night"!',
    exampleEn: 'Saying goodbye originally meant wishing God be with you.',
  },
  {
    id: 'tr-34',
    category: 'history_us_uk',
    questionVi:
      'Từ "nice" (tốt bụng, dễ thương) vào thế kỷ 14 từng mang nghĩa gốc HOÀN TOÀN NGƯỢC LẠI là gì?',
    options: [
      'Giàu có và quyền quý',
      'Khờ khạo, ngốc nghếch hoặc thiếu hiểu biết',
      'Nóng tính và hung dữ',
      'Cao lớn và khỏe mạnh',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Gốc Latin "nescius" = không biết gì! Qua 600 năm, "nice" biến nghĩa dần từ ngốc nghếch → cầu kỳ → tinh tế → dễ thương (hiện tượng nâng nghĩa "amelioration")!',
    exampleEn: 'Centuries ago, calling someone nice was actually an insult.',
  },
  {
    id: 'tr-35',
    category: 'history_us_uk',
    questionVi:
      'Ngược lại với "nice", từ "awful" (kinh khủng) xưa kia mang nghĩa đẹp đẽ nào giống từ "awesome"?',
    options: [
      'Tràn đầy sự tôn kính, uy nghiêm (full of awe)',
      'Ngọt ngào như mật ong',
      'Nhanh nhẹn và hoạt bát',
      'Gọn gàng và sạch sẽ',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Ban đầu "awful" = "full of awe" (đáng kính sợ, hùng vĩ)! Sau này "awesome" giữ nghĩa tích cực còn "awful" trượt sang nghĩa tiêu cực (pejoration).',
    exampleEn: 'Both awesome and awful grew from the exact same root word awe.',
  },
  {
    id: 'tr-36',
    category: 'history_us_uk',
    questionVi:
      'Tại sao trong tiếng Anh con vật sống ngoài đồng gọi là "cow / pig / sheep", nhưng lên bàn ăn lại gọi là "beef / pork / mutton"?',
    options: [
      'Do cuộc chinh phạt của người Norman nói tiếng Pháp năm 1066',
      'Để đầu bếp không nói tên con vật cho thực khách khỏi sợ',
      'Do người Mỹ tự đặt tên thịt khác với người Anh',
      'Vì quy định đặt tên thực phẩm của thời đại công nghiệp',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Sau năm 1066, nông dân Anglo-Saxon chăn nuôi (gọi cow, pig, sheep), còn quý tộc Norman nói tiếng Pháp thưởng thức trên bàn tiệc (boeuf → beef, porc → pork, mouton → mutton)!',
    exampleEn: 'Farmers raised cows and pigs while nobles dined on beef and pork.',
  },
  {
    id: 'tr-37',
    category: 'history_us_uk',
    questionVi:
      'Nhiều người tưởng từ "soccer" (bóng đá) là do người Mỹ bịa ra, nhưng thực chất nó được sáng tạo tại đâu?',
    options: [
      'Tại Đại học Oxford (nước Anh) thập niên 1880',
      'Tại World Cup 1930 ở Uruguay',
      'Tại một xưởng giày ở New York năm 1950',
      'Tại Úc vào thế kỷ 20',
    ],
    correctIndex: 0,
    ahaFactVi:
      'Sinh viên Oxford xưa thích thêm đuôi "-er" vào từ viết tắt: "Rugby" thành "rugger", còn "Association Football" rút "assoc" thành "soccer"! Người Anh dùng nó suốt cả thế kỷ trước khi quay lại chuộng "football".',
    exampleEn: 'Surprisingly, the nickname soccer was coined by British university students.',
  },
  {
    id: 'tr-38',
    category: 'history_us_uk',
    questionVi:
      'Từ "clue" (manh mối trinh thám) bắt nguồn từ đồ vật cụ thể nào trong thần thoại Hy Lạp?',
    options: [
      'Chiếc kính lúp bằng thủy tinh',
      'Cuộn chỉ (clew) giúp Theseus tìm đường thoát khỏi mê cung Minotaur',
      'Chiếc la bàn cổ của thủy thủ',
      'Chiếc chìa khóa đồng mở cổng thành',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Công chúa Ariadne đưa cho Theseus một "clew" (cuộn chỉ) để rải dọc đường trong mê cung — từ đó "clue" mang nghĩa bóng là "manh mối dẫn tới lời giải"!',
    exampleEn: 'The detective followed every tiny clue to escape the maze of lies.',
  },
  {
    id: 'tr-39',
    category: 'history_us_uk',
    questionVi:
      'Từ "checkmate" (chiếu hết trong cờ vua) bắt nguồn từ cụm tiếng Ba Tư cổ "shāh māt", nghĩa sát nhất là gì?',
    options: [
      'Người bạn kiểm tra bàn cờ',
      'Nhà vua đã bất lực / không còn đường thoát',
      'Chiếc vương miện rơi xuống đất',
      'Quân hậu giành chiến thắng',
    ],
    correctIndex: 1,
    ahaFactVi:
      'Tiếng Ba Tư "shāh" = nhà vua (tạo ra từ "chess" & "check"), còn "māt" = bị phục kích/bất lực — truyền qua Ả Rập, Pháp cổ rồi vào tiếng Anh thành "checkmate"!',
    exampleEn: 'With one clever knight move, she announced checkmate in four turns.',
  },
  {
    id: 'tr-40',
    category: 'history_us_uk',
    questionVi:
      'William Shakespeare đã góp công sáng tạo hoặc ghi nhận lần đầu khoảng bao nhiêu từ tiếng Anh (như eyeball, lonely, bedroom, generous)?',
    options: [
      'Khoảng 50 từ',
      'Khoảng 200 từ',
      'Hơn 1.700 từ và hàng loạt thành ngữ thông dụng',
      'Chưa tới 10 từ vì ông chỉ dùng từ có sẵn',
    ],
    correctIndex: 2,
    ahaFactVi:
      'Hơn 1.700 từ tiếng Anh hiện đại — từ "eyeball", "bedroom", "lonely" đến cụm "break the ice" và "heart of gold" — đều xuất hiện lần đầu trong các vở kịch của Shakespeare!',
    exampleEn: 'Every time you say bedroom or break the ice, you are quoting Shakespeare.',
  },
];

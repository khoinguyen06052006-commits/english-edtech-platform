export type PunctuationCategory =
  | 'scare-quotes'
  | 'vocative-comma'
  | 'relative-oxford'
  | 'mechanics-quotes';

export type PunctuationArtScene =
  | 'fresh-fish'
  | 'eat-grandma'
  | 'cooking-family'
  | 'luxury-hotel'
  | 'panda-leaves'
  | 'sister-hue'
  | 'oxford-dancers'
  | 'baby-seals'
  | 'woman-man'
  | 'shouted-stop'
  | 'indirect-question'
  | 'its-cat'
  | 'comma-splice'
  | 'brother-doctor'
  | 'overtime-staff'
  | 'clean-kitchen'
  | 'nested-quotes'
  | 'ps-and-qs'
  | 'eat-kids'
  | 'em-dash-twist'
  | 'let-him-go'
  | 'twenty-dollar';

export interface PunctuationVersion {
  labelVi: string;
  sentence: string;
  /** Spoken script with natural pause punctuation for Web Speech rhythm */
  spokenScript: string;
  meaningVi: string;
  moodBadge: string;
  isSafeOrCorrect: boolean;
}

export interface PunctuationTokenSlot {
  text: string;
  /** Optional punctuation shown when toggle is ON (version B / toggled) vs OFF (version A) */
  markOff?: string;
  markOn?: string;
  /** Wrap the token itself (e.g. scare quotes `'fresh'`) when toggle is ON */
  wrapOn?: [string, string];
  wrapOff?: [string, string];
  interactive?: boolean;
}

export interface PunctuationTrap {
  id: string;
  category: PunctuationCategory;
  titleVi: string;
  artScene: PunctuationArtScene;
  markSymbol: string;
  /** Interactive token slots so user can click right between words to toggle punctuation */
  slots: PunctuationTokenSlot[];
  versionOff: PunctuationVersion;
  versionOn: PunctuationVersion;
  /** Which version ('off' | 'on') is the grammatically intended / safe answer for the 10-question challenge */
  correctToggleState: 'off' | 'on';
  challengeGoalVi: string;
  explanationVi: string;
}

export const PUNCTUATION_CATEGORY_META: Record<
  PunctuationCategory,
  { labelVi: string; shortLabel: string; emoji: string; badgeClass: string }
> = {
  'scare-quotes': {
    labelVi: 'Nháy đơn mỉa mai (Scare Quotes)',
    shortLabel: 'Scare Quotes',
    emoji: '🤨',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  'vocative-comma': {
    labelVi: 'Dấu phẩy cứu mạng (Vocative Comma)',
    shortLabel: 'Dấu phẩy gọi tên',
    emoji: '🆘',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
  'relative-oxford': {
    labelVi: 'Oxford Comma & Mệnh đề quan hệ',
    shortLabel: 'Oxford & MĐQH',
    emoji: '🧩',
    badgeClass:
      'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
  'mechanics-quotes': {
    labelVi: 'Chấm phẩy (;), Trích dẫn & Bẫy dấu',
    shortLabel: 'Chấm phẩy & Trích dẫn',
    emoji: '✍️',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
};

export const PUNCTUATION_TRAPS: PunctuationTrap[] = [
  // =========================================================================
  // 1. SCARE QUOTES (4 bộ)
  // =========================================================================
  {
    id: 'pt-fresh-fish',
    category: 'scare-quotes',
    titleVi: 'Cá tươi thật vs Cá "tươi" khả nghi',
    artScene: 'fresh-fish',
    markSymbol: "' '",
    slots: [
      { text: 'We' },
      { text: 'sell' },
      { text: 'fresh', wrapOn: ["'", "'"], interactive: true },
      { text: 'fish.' },
    ],
    versionOff: {
      labelVi: 'Không dấu nháy (Tươi thật)',
      sentence: 'We sell fresh fish.',
      spokenScript: 'We sell fresh fish.',
      meaningVi: 'Chúng tôi bán cá tươi ngon thực sự.',
      moodBadge: '✨ Tươi ngon chuẩn chỉnh',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: "Thêm nháy đơn ('fresh')",
      sentence: "We sell 'fresh' fish.",
      spokenScript: 'We sell, so-called fresh, fish.',
      meaningVi: 'Chúng tôi bán cá gọi là "tươi" (nhưng thực ra ươn rồi, nghe cực khả nghi!).',
      moodBadge: '🐟 Khả nghi / Mỉa mai',
      isSafeOrCorrect: false,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Viết biển quảng cáo cá tươi thật mà KHÔNG khiến khách nghi ngờ chất lượng.',
    explanationVi:
      'Dấu ngoặc đơn/kép bao quanh một tính từ khen ngợi ("Scare quotes") biến nó thành lời mỉa mai: "tự nhận là tươi". Đừng bao giờ dùng ngoặc kép để nhấn mạnh trên biển hiệu!',
  },
  {
    id: 'pt-luxury-hotel',
    category: 'scare-quotes',
    titleVi: 'Khách sạn sang trọng vs "Sang trọng" mất nước nóng',
    artScene: 'luxury-hotel',
    markSymbol: "' '",
    slots: [
      { text: 'Their' },
      { text: 'luxury', wrapOn: ["'", "'"], interactive: true },
      { text: 'hotel' },
      { text: 'had' },
      { text: 'no' },
      { text: 'hot' },
      { text: 'water.' },
    ],
    versionOff: {
      labelVi: 'Không dấu nháy',
      sentence: 'Their luxury hotel had no hot water.',
      spokenScript: 'Their luxury hotel had no hot water.',
      meaningVi: 'Khách sạn hạng sang của họ bị mất nước nóng (kể lại trung tính).',
      moodBadge: '🏨 Tường thuật trung tính',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: "Bật Scare Quotes ('luxury')",
      sentence: "Their 'luxury' hotel had no hot water.",
      spokenScript: 'Their, luxury, hotel had no hot water.',
      meaningVi: 'Cái khách sạn tự xưng là "sang chảnh" của họ còn chẳng có nổi nước nóng! (Cà khịa đúng chuẩn)',
      moodBadge: '🥶 Mỉa mai sắc bén',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Bật dấu nháy mỉa mai để châm biếm một khách sạn quảng cáo "luxury" nhưng thiếu tiện nghi cơ bản.',
    explanationVi:
      'Khi muốn mỉa mai lời quảng cáo phóng đại của ai đó, đặt Scare Quotes quanh từ "luxury" giúp người đọc hiểu ngay đó chỉ là lời tự phong.',
  },
  {
    id: 'pt-clean-kitchen',
    category: 'scare-quotes',
    titleVi: 'Căn bếp sạch sẽ vs Căn bếp "sạch"',
    artScene: 'clean-kitchen',
    markSymbol: "' '",
    slots: [
      { text: 'Please' },
      { text: 'leave' },
      { text: 'a' },
      { text: 'clean', wrapOn: ["'", "'"], interactive: true },
      { text: 'kitchen.' },
    ],
    versionOff: {
      labelVi: 'Không dấu nháy (Đúng chuẩn)',
      sentence: 'Please leave a clean kitchen.',
      spokenScript: 'Please leave a clean kitchen.',
      meaningVi: 'Vui lòng giữ căn bếp sạch sẽ sau khi dùng.',
      moodBadge: '🫧 Nội quy văn minh',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: "Thêm nháy đơn ('clean')",
      sentence: "Please leave a 'clean' kitchen.",
      spokenScript: 'Please leave a, clean, kitchen.',
      meaningVi: 'Làm ơn để lại căn bếp "sạch" (nghe như căn bếp vốn đã bẩn sẵn rồi!).',
      moodBadge: '🧽 Nghe mỉa mai',
      isSafeOrCorrect: false,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Viết bảng nhắc giữ vệ sinh bếp văn phòng lịch sự, không gây cảm giác châm biếm.',
    explanationVi:
      'Nhiều người hay nhầm ngoặc kép là cách in đậm chữ, nhưng trong tiếng Anh nó biến từ "clean" thành hàm ý nghi ngờ độ sạch thực tế.',
  },
  {
    id: 'pt-brother-doctor',
    category: 'scare-quotes',
    titleVi: 'Bác sĩ thật vs "Bác sĩ" tự phong',
    artScene: 'brother-doctor',
    markSymbol: "' '",
    slots: [
      { text: 'My' },
      { text: 'cousin' },
      { text: 'is' },
      { text: 'a' },
      { text: 'doctor', wrapOn: ["'", "'"], interactive: true },
      { text: 'who' },
      { text: 'gives' },
      { text: 'advice.' },
    ],
    versionOff: {
      labelVi: 'Không dấu nháy',
      sentence: 'My cousin is a doctor who gives advice.',
      spokenScript: 'My cousin is a doctor who gives advice.',
      meaningVi: 'Anh họ tôi là một bác sĩ thực thụ hay cho lời khuyên.',
      moodBadge: '🩺 Bác sĩ thật',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: "Bật nháy đơn ('doctor')",
      sentence: "My cousin is a 'doctor' who gives advice.",
      spokenScript: 'My cousin is a, doctor, who gives advice.',
      meaningVi: 'Anh họ tôi là "bác sĩ Google" tự phong rất thích phán bệnh!',
      moodBadge: '🔍 Bác sĩ tự phong',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Dùng dấu nháy để ám chỉ anh họ chỉ là "bác sĩ Google" chứ không có bằng y khoa thật.',
    explanationVi:
      'Đặt scare quotes quanh chức danh ("doctor", "expert") thể hiện sự hài hước châm biếm rằng người đó không thực sự có chuyên môn.',
  },

  // =========================================================================
  // 2. VOCATIVE COMMA (5 bộ)
  // =========================================================================
  {
    id: 'pt-eat-grandma',
    category: 'vocative-comma',
    titleVi: 'Mời bà ngoại ăn cơm vs ...Ăn thịt bà ngoại!',
    artScene: 'eat-grandma',
    markSymbol: ',',
    slots: [
      { text: "Let's" },
      { text: 'eat', markOn: ',', interactive: true },
      { text: 'Grandma!' },
    ],
    versionOff: {
      labelVi: 'Bỏ dấu phẩy (Nguy hiểm!)',
      sentence: "Let's eat Grandma!",
      spokenScript: "Let's eat Grandma!",
      meaningVi: 'Nào chúng ta cùng... ăn thịt bà ngoại thôi! 😱',
      moodBadge: '😱 Nguy hiểm tính mạng!',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Đặt dấu phẩy (, Grandma!)',
      sentence: "Let's eat, Grandma!",
      spokenScript: "Let's eat, Grandma!",
      meaningVi: 'Bà ngoại ơi, mời bà vào ăn cơm thôi nào! 🍲',
      moodBadge: '💖 Dấu phẩy cứu mạng!',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Đặt dấu phẩy đúng chỗ để mời bà ngoại ăn cơm (cứu bà ngoại!).',
    explanationVi:
      'Dấu phẩy hô ngữ (Vocative Comma) bắt buộc phải tách riêng tên người đang được gọi ("Grandma", "Mom", "John") khỏi động từ để tránh biến họ thành tân ngữ trực tiếp.',
  },
  {
    id: 'pt-cooking-family',
    category: 'vocative-comma',
    titleVi: 'Yêu nấu ăn, gia đình và cún cưng vs Nấu cả gia đình!',
    artScene: 'cooking-family',
    markSymbol: ',',
    slots: [
      { text: 'I' },
      { text: 'love' },
      { text: 'cooking', markOn: ',', interactive: true },
      { text: 'my' },
      { text: 'family', markOn: ',', interactive: true },
      { text: 'and' },
      { text: 'my' },
      { text: 'dog.' },
    ],
    versionOff: {
      labelVi: 'Thiếu dấu phẩy liệt kê',
      sentence: 'I love cooking my family and my dog.',
      spokenScript: 'I love cooking my family and my dog.',
      meaningVi: 'Tôi thích... cho gia đình và chú cún vào nồi nấu! 😱',
      moodBadge: '🍳 Kinh dị ngoài ý muốn',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Đủ dấu phẩy liệt kê',
      sentence: 'I love cooking, my family, and my dog.',
      spokenScript: 'I love cooking, my family, and my dog.',
      meaningVi: 'Tôi yêu 3 điều: việc nấu ăn, gia đình và chú cún cưng. 🐾',
      moodBadge: '🏡 Ấm áp yêu thương',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Đặt dấu phẩy liệt kê để thể hiện 3 sở thích riêng biệt: nấu ăn, gia đình và chú cún.',
    explanationVi:
      'Không có dấu phẩy sau "cooking", cụm "my family and my dog" lập tức trở thành đối tượng bị nấu. Dấu phẩy tách rõ từng hạng mục danh sách!',
  },
  {
    id: 'pt-eat-kids',
    category: 'vocative-comma',
    titleVi: 'Gọi lũ trẻ ăn tối vs Bữa tối là... lũ trẻ',
    artScene: 'eat-kids',
    markSymbol: ',',
    slots: [
      { text: 'Time' },
      { text: 'to' },
      { text: 'eat', markOn: ',', interactive: true },
      { text: 'kids!' },
    ],
    versionOff: {
      labelVi: 'Thiếu dấu phẩy',
      sentence: 'Time to eat kids!',
      spokenScript: 'Time to eat kids!',
      meaningVi: 'Đến giờ... ăn thịt bọn trẻ rồi! 😱',
      moodBadge: '🚨 Nhầm tai hại',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Có dấu phẩy gọi tên',
      sentence: 'Time to eat, kids!',
      spokenScript: 'Time to eat, kids!',
      meaningVi: 'Các con ơi, đến giờ ăn cơm rồi!',
      moodBadge: '🍽️ Chuẩn tiếng Anh',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Đặt dấu phẩy hô ngữ để gọi các bạn nhỏ vào bàn ăn.',
    explanationVi:
      'Bất cứ khi nào gọi trực tiếp đối tượng nghe ở cuối câu ("kids", "everyone", "guys"), luôn cần dấu phẩy đứng ngay trước tên gọi đó.',
  },
  {
    id: 'pt-baby-seals',
    category: 'vocative-comma',
    titleVi: 'Bảo vệ hải cẩu con vs Hải cẩu con ngừng đi bar!',
    artScene: 'baby-seals',
    markSymbol: ',',
    slots: [
      { text: 'Stop' },
      { text: 'clubbing', markOn: ',', interactive: true },
      { text: 'baby' },
      { text: 'seals!' },
    ],
    versionOff: {
      labelVi: 'Không dấu phẩy (Bảo vệ động vật)',
      sentence: 'Stop clubbing baby seals!',
      spokenScript: 'Stop clubbing baby seals!',
      meaningVi: 'Hãy ngừng đánh đập những chú hải cẩu con!',
      moodBadge: '🦭 Bảo vệ thiên nhiên',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: 'Thêm dấu phẩy (Hải cẩu đi club!)',
      sentence: 'Stop clubbing, baby seals!',
      spokenScript: 'Stop clubbing, baby seals!',
      meaningVi: 'Này mấy chú hải cẩu con, bớt đi quẩy hộp đêm (clubbing) lại đi nhé! 🪩',
      moodBadge: '🪩 Hải cẩu đi quẩy!',
      isSafeOrCorrect: false,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Bỏ dấu phẩy sai để câu mang đúng nghĩa kêu gọi bảo vệ hải cẩu con.',
    explanationVi:
      'Thêm dấu phẩy sau "clubbing" biến "baby seals" thành người đang bị nhắc nhở... đừng đi hộp đêm nữa!',
  },
  {
    id: 'pt-let-him-go',
    category: 'vocative-comma',
    titleVi: 'Thả tự do vs Xử phạt — 1 dấu phẩy quyết định số phận',
    artScene: 'let-him-go',
    markSymbol: ',',
    slots: [
      { text: 'Pardon' },
      { text: 'impossible', markOff: ',', interactive: true },
      { text: 'to', markOn: '' },
      { text: 'be' },
      { text: 'forgiven.' },
    ],
    versionOff: {
      labelVi: 'Phẩy sau "impossible"',
      sentence: 'Pardon impossible, to be forgiven.',
      spokenScript: 'Pardon impossible, to be forgiven.',
      meaningVi: 'Không thể tha thứ — kết án giữ nguyên!',
      moodBadge: '⚖️ Không được tha',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Phẩy sau "Pardon"',
      sentence: 'Pardon, impossible to be punished!',
      spokenScript: 'Pardon, impossible to be punished!',
      meaningVi: 'Ân xá ngay! Không thể trừng phạt người vô tội!',
      moodBadge: '🕊️ Được ân xá!',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Chuyển vị trí dấu phẩy để mang nghĩa ân xá ("Pardon, ...").',
    explanationVi:
      'Điển tích nổi tiếng trong lịch sử ngôn ngữ ("Pardon impossible, to be sent to Siberia" vs "Pardon, impossible to be sent..."): chỉ dịch dấu phẩy đi 1 từ là đảo ngược 180 độ ý nghĩa.',
  },

  // =========================================================================
  // 3. OXFORD COMMA & RELATIVE CLAUSES (6 bộ)
  // =========================================================================
  {
    id: 'pt-sister-hue',
    category: 'relative-oxford',
    titleVi: 'Tôi có 1 chị gái duy nhất vs Nhiều chị gái',
    artScene: 'sister-hue',
    markSymbol: ', ... ,',
    slots: [
      { text: 'My' },
      { text: 'sister', markOn: ',', interactive: true },
      { text: 'who' },
      { text: 'lives' },
      { text: 'in' },
      { text: 'Hue', markOn: ',', interactive: true },
      { text: 'is' },
      { text: 'a' },
      { text: 'doctor.' },
    ],
    versionOff: {
      labelVi: 'Không dấu phẩy (Mệnh đề xác định)',
      sentence: 'My sister who lives in Hue is a doctor.',
      spokenScript: 'My sister who lives in Hue is a doctor.',
      meaningVi: 'Tôi có NHIỀU chị/em gái — và người sống ở Huế là bác sĩ.',
      moodBadge: '👩‍👩‍👧 Nhiều chị em gái',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Có 2 dấu phẩy (Mệnh đề không xác định)',
      sentence: 'My sister, who lives in Hue, is a doctor.',
      spokenScript: 'My sister, who lives in Hue, is a doctor.',
      meaningVi: 'Tôi chỉ có MỘT chị/em gái duy nhất (thêm thông tin phụ: chị ấy sống ở Huế).',
      moodBadge: '👩 Chỉ có 1 chị gái',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Đặt cặp dấu phẩy mệnh đề quan hệ không xác định để diễn đạt bạn chỉ có 1 chị gái duy nhất.',
    explanationVi:
      'Mệnh đề quan hệ nằm giữa 2 dấu phẩy chỉ là thông tin bổ sung (người nghe đã biết rõ chủ thể duy nhất). Bỏ dấu phẩy nghĩa là bạn đang lọc ra 1 người trong số nhiều chị em.',
  },
  {
    id: 'pt-oxford-dancers',
    category: 'relative-oxford',
    titleVi: 'Oxford Comma: Mời vũ công, JFK và Stalin!',
    artScene: 'oxford-dancers',
    markSymbol: ',',
    slots: [
      { text: 'We' },
      { text: 'invited' },
      { text: 'the' },
      { text: 'dancers,' },
      { text: 'JFK', markOn: ',', interactive: true },
      { text: 'and' },
      { text: 'Stalin.' },
    ],
    versionOff: {
      labelVi: 'Thiếu Oxford Comma',
      sentence: 'We invited the dancers, JFK and Stalin.',
      spokenScript: 'We invited the dancers, JFK and Stalin.',
      meaningVi: 'Nghe như JFK và Stalin chính là... 2 vũ công được mời tới nhảy! 💃',
      moodBadge: '🕺 Hiểu nhầm cực hài',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Có Oxford Comma (, and)',
      sentence: 'We invited the dancers, JFK, and Stalin.',
      spokenScript: 'We invited the dancers, JFK, and Stalin.',
      meaningVi: 'Rõ ràng 3 nhóm khách mời độc lập: nhóm vũ công, JFK, và Stalin.',
      moodBadge: '✅ Rõ ràng 3 nhóm',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Bật Oxford Comma trước "and" để tách rõ nhóm vũ công khỏi JFK và Stalin.',
    explanationVi:
      'Oxford Comma (dấu phẩy trước "and" ở cuối danh sách 3+ mục) cực kỳ hữu ích khi cụm đứng sau có thể bị hiểu nhầm là đồng vị giải thích cho danh từ trước.',
  },
  {
    id: 'pt-panda-leaves',
    category: 'relative-oxford',
    titleVi: 'Gấu trúc ăn măng lá vs Gấu trúc... rút súng bắn rồi bỏ đi!',
    artScene: 'panda-leaves',
    markSymbol: ',',
    slots: [
      { text: 'A' },
      { text: 'panda' },
      { text: 'eats', markOn: ',', interactive: true },
      { text: 'shoots', markOn: ',', interactive: true },
      { text: 'and' },
      { text: 'leaves.' },
    ],
    versionOff: {
      labelVi: 'Không dấu phẩy (Bách khoa tự nhiên)',
      sentence: 'A panda eats shoots and leaves.',
      spokenScript: 'A panda eats shoots and leaves.',
      meaningVi: 'Gấu trúc ăn chồi măng (shoots) và lá cây (leaves). 🎋',
      moodBadge: '🐼 Gấu trúc hiền lành',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: 'Thêm dấu phẩy (Phim hành động!)',
      sentence: 'A panda eats, shoots, and leaves.',
      spokenScript: 'A panda eats, shoots, and leaves.',
      meaningVi: 'Gấu trúc ăn xong, rút súng bắn (shoots) rồi bỏ đi (leaves)! 🕶️',
      moodBadge: '🎬 Gấu trúc hành động!',
      isSafeOrCorrect: false,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Bỏ dấu phẩy thừa để câu mô tả đúng chế độ ăn tự nhiên của gấu trúc.',
    explanationVi:
      'Tiêu đề cuốn sách kinh điển về dấu câu: "shoots" và "leaves" vừa là danh từ (chồi măng, lá), vừa là động từ (bắn, rời đi) — thêm dấu phẩy biến cả câu thành chuỗi 3 hành động!',
  },
  {
    id: 'pt-overtime-staff',
    category: 'relative-oxford',
    titleVi: 'Ai được thưởng? Tất cả nhân viên hay chỉ người tăng ca?',
    artScene: 'overtime-staff',
    markSymbol: ', ... ,',
    slots: [
      { text: 'Staff', markOn: ',', interactive: true },
      { text: 'who' },
      { text: 'work' },
      { text: 'overtime', markOn: ',', interactive: true },
      { text: 'get' },
      { text: 'a' },
      { text: 'bonus.' },
    ],
    versionOff: {
      labelVi: 'Không dấu phẩy (Chỉ nhóm tăng ca)',
      sentence: 'Staff who work overtime get a bonus.',
      spokenScript: 'Staff who work overtime get a bonus.',
      meaningVi: 'CHỈ những nhân viên làm tăng ca mới được thưởng.',
      moodBadge: '🎯 Điều kiện chặt chẽ',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: 'Có 2 dấu phẩy (Tất cả nhân viên)',
      sentence: 'Staff, who work overtime, get a bonus.',
      spokenScript: 'Staff, who work overtime, get a bonus.',
      meaningVi: 'MỌI nhân viên đều làm tăng ca và TẤT CẢ đều nhận thưởng! (Sếp tốn tiền to!)',
      moodBadge: '💸 Hiểu rộng toàn bộ',
      isSafeOrCorrect: false,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Viết quy định chính xác rằng CHỈ nhân viên tăng ca mới nhận thưởng.',
    explanationVi:
      'Trong hợp đồng và quy chế nhân sự, cặp dấu phẩy đặt nhầm quanh mệnh đề "who..." có thể khiến điều kiện áp dụng bị mở rộng sang 100% nhân sự!',
  },
  {
    id: 'pt-woman-man',
    category: 'relative-oxford',
    titleVi: 'Đảo cực 180 độ quyền lực chỉ bằng dấu câu',
    artScene: 'woman-man',
    markSymbol: ': ,',
    slots: [
      { text: 'Woman', markOff: ',', markOn: ':', interactive: true },
      { text: 'without' },
      { text: 'her', markOn: ',', interactive: true },
      { text: 'man', markOff: ',', interactive: true },
      { text: 'is' },
      { text: 'nothing.' },
    ],
    versionOff: {
      labelVi: 'Cách ngắt 1 (Woman, without her man, ...)',
      sentence: 'Woman, without her man, is nothing.',
      spokenScript: 'Woman, without her man, is nothing.',
      meaningVi: 'Phụ nữ, nếu thiếu đàn ông, chẳng là gì cả.',
      moodBadge: '📜 Góc nhìn cổ điển 1',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Cách ngắt 2 (Woman: without her, man...)',
      sentence: 'Woman: without her, man is nothing.',
      spokenScript: 'Woman: without her, man is nothing.',
      meaningVi: 'Phụ nữ: không có cô ấy, đàn ông chẳng là gì cả! 👑',
      moodBadge: '👑 Đảo chiều cực gắt!',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Ngắt dấu hai chấm & dấu phẩy để biến câu thành lời tôn vinh phái nữ ("Woman: without her, ...").',
    explanationVi:
      'Ví dụ kinh điển của các giáo sư ngôn ngữ học: nguyên văn chữ cái không đổi 1 ký tự nào, nhưng đổi điểm ngắt dấu câu làm chủ ngữ đổi hẳn từ "Woman" sang "man".',
  },
  {
    id: 'pt-twenty-dollar',
    category: 'relative-oxford',
    titleVi: 'Gạch nối thay đổi giá trị: 20 người vs 20 đô-la',
    artScene: 'twenty-dollar',
    markSymbol: '-',
    slots: [
      { text: 'I' },
      { text: 'saw' },
      { text: 'a' },
      { text: 'man', markOn: '-', interactive: true },
      { text: 'eating' },
      { text: 'shark.' },
    ],
    versionOff: {
      labelVi: 'Không gạch nối',
      sentence: 'I saw a man eating shark.',
      spokenScript: 'I saw a man eating shark.',
      meaningVi: 'Tôi thấy một anh chàng đang ngồi ăn thịt cá mập! 🍽️',
      moodBadge: '🍽️ Người ăn cá mập',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Thêm gạch nối (man-eating)',
      sentence: 'I saw a man-eating shark.',
      spokenScript: 'I saw a man-eating shark.',
      meaningVi: 'Tôi thấy một con cá mập ăn thịt người! 🦈',
      moodBadge: '🦈 Cá mập ăn thịt người!',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Thêm dấu gạch nối tính từ ghép để nói về "loài cá mập ăn thịt người".',
    explanationVi:
      'Tính từ ghép đứng trước danh từ ("man-eating shark", "twenty-year-old student") cần dấu gạch nối để gom nghĩa vào đúng danh từ chính.',
  },

  // =========================================================================
  // 4. SEMICOLONS, QUOTES, ITS/IT'S, INDIRECT ? (7 bộ)
  // =========================================================================
  {
    id: 'pt-comma-splice',
    category: 'mechanics-quotes',
    titleVi: 'Sửa lỗi Comma Splice bằng dấu chấm phẩy (;)',
    artScene: 'comma-splice',
    markSymbol: ';',
    slots: [
      { text: 'I' },
      { text: 'love' },
      { text: 'coffee', markOff: ',', markOn: ';', interactive: true },
      { text: 'it' },
      { text: 'keeps' },
      { text: 'me' },
      { text: 'focused.' },
    ],
    versionOff: {
      labelVi: 'Dấu phẩy (Lỗi Comma Splice!)',
      sentence: 'I love coffee, it keeps me focused.',
      spokenScript: 'I love coffee, it keeps me focused.',
      meaningVi: 'Lỗi ghép 2 mệnh đề độc lập chỉ bằng 1 dấu phẩy (mất điểm IELTS Writing!).',
      moodBadge: '❌ Lỗi Comma Splice',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Dấu chấm phẩy (;)',
      sentence: 'I love coffee; it keeps me focused.',
      spokenScript: 'I love coffee; it keeps me focused.',
      meaningVi: 'Chuẩn học thuật! Dấu chấm phẩy nối mượt 2 mệnh đề độc lập có quan hệ chặt chẽ.',
      moodBadge: '✅ Chuẩn IELTS/Academic',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Thay dấu phẩy sai bằng dấu chấm phẩy (;) để sửa lỗi Comma Splice.',
    explanationVi:
      'Hai mệnh đề độc lập không thể chỉ nối bằng dấu phẩy. Hãy dùng dấu chấm phẩy (;), dấu chấm (.), hoặc thêm liên từ (", because / , and").',
  },
  {
    id: 'pt-indirect-question',
    category: 'mechanics-quotes',
    titleVi: 'Bẫy dấu hỏi (?) trong câu hỏi gián tiếp',
    artScene: 'indirect-question',
    markSymbol: '.',
    slots: [
      { text: 'She' },
      { text: 'asked' },
      { text: 'whether' },
      { text: 'I' },
      { text: 'was' },
      { text: 'coming', markOff: '?', markOn: '.', interactive: true },
    ],
    versionOff: {
      labelVi: 'Để dấu hỏi (?) — Sai!',
      sentence: 'She asked whether I was coming?',
      spokenScript: 'She asked whether I was coming?',
      meaningVi: 'Sai ngữ pháp! Đây là câu trần thuật tường thuật lại, không phải câu hỏi trực tiếp.',
      moodBadge: '❌ Thừa dấu hỏi (?)',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Đổi sang dấu chấm (.)',
      sentence: 'She asked whether I was coming.',
      spokenScript: 'She asked whether I was coming.',
      meaningVi: 'Chính xác tuyệt đối! Câu tường thuật kết thúc bằng dấu chấm (.).',
      moodBadge: '✅ Chuẩn câu gián tiếp',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Bỏ dấu hỏi thừa ở cuối câu tường thuật gián tiếp ("She asked whether...").',
    explanationVi:
      'Người Việt hay gắn "?" khi thấy từ "asked / wonder / whether". Hãy nhớ: câu trần thuật tường thuật câu hỏi luôn kết thúc bằng dấu chấm "."!',
  },
  {
    id: 'pt-shouted-stop',
    category: 'mechanics-quotes',
    titleVi: 'Không đặt dấu phẩy sau dấu chấm than trong trích dẫn',
    artScene: 'shouted-stop',
    markSymbol: '!',
    slots: [
      { text: '"Stop!', markOff: '",', markOn: '"', interactive: true },
      { text: 'he' },
      { text: 'shouted.' },
    ],
    versionOff: {
      labelVi: 'Có thêm dấu phẩy (",) — Sai!',
      sentence: '"Stop!", he shouted.',
      spokenScript: 'Stop! he shouted.',
      meaningVi: 'Thừa dấu phẩy! Đã có "!" hoặc "?" bên trong ngoặc thì KHÔNG thêm "," phía sau.',
      moodBadge: '❌ Thừa dấu phẩy',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Bỏ dấu phẩy ("Stop!" he shouted.)',
      sentence: '"Stop!" he shouted.',
      spokenScript: 'Stop! he shouted.',
      meaningVi: 'Chuẩn xuất bản tiếng Anh! Giữ nguyên "!" và viết thường "he" ở ngoài ngoặc.',
      moodBadge: '✅ Chuẩn xuất bản',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Loại bỏ dấu phẩy dư thừa sau dấu chấm than trong câu trích dẫn trực tiếp.',
    explanationVi:
      'Khi lời thoại kết thúc bằng "?" hoặc "!", dấu đó thay thế luôn cho dấu phẩy ngắt trích dẫn (chỉ dùng dấu phẩy khi lời thoại là câu kể thường: "Wait," he said.).',
  },
  {
    id: 'pt-its-cat',
    category: 'mechanics-quotes',
    titleVi: "Bẫy kinh điển: its (của nó) vs it's (nó là)",
    artScene: 'its-cat',
    markSymbol: "'",
    slots: [
      { text: 'The' },
      { text: 'cat' },
      { text: 'chased' },
      { text: 'its', markOff: '', markOn: '', wrapOff: ['', ''], wrapOn: ['', ''], interactive: true },
      { text: 'own' },
      { text: 'tail.' },
    ],
    versionOff: {
      labelVi: "Viết it's (Sai nghĩa!)",
      sentence: "The cat chased it's own tail.",
      spokenScript: 'The cat chased it is own tail.',
      meaningVi: 'Sai! "it\'s" = "it is / it has" → đọc thành "Con mèo đuổi theo nó là đuôi"!',
      moodBadge: "❌ Lỗi it's sở hữu",
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Viết its (Không dấu nháy)',
      sentence: 'The cat chased its own tail.',
      spokenScript: 'The cat chased its own tail.',
      meaningVi: 'Chuẩn 100%! Tính từ sở hữu "its" KHÔNG có dấu nháy đơn (giống his, her, their).',
      moodBadge: '🐱 Chuẩn sở hữu its',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Chọn dạng sở hữu đúng ("its" không có dấu nháy) cho "cái đuôi của nó".',
    explanationVi:
      'Mẹo nhớ nhanh: Nếu thay được bằng "it is" hoặc "it has" thì mới dùng "it\'s". Sở hữu "của nó" luôn là "its" không dấu nháy!',
  },
  {
    id: 'pt-nested-quotes',
    category: 'mechanics-quotes',
    titleVi: 'Trích dẫn lồng nhau: Chuẩn Mỹ (AmE) vs Chuẩn Anh (BrE)',
    artScene: 'nested-quotes',
    markSymbol: '“ ‘ ’ ”',
    slots: [
      { text: 'She' },
      { text: 'said,' },
      { text: 'He shouted Run!', wrapOff: ['"', '"'], wrapOn: ["'", "'"], interactive: true },
    ],
    versionOff: {
      labelVi: 'Chuẩn Anh–Mỹ (Kép ngoài · Đơn trong)',
      sentence: 'She said, "He shouted \'Run!\'"',
      spokenScript: 'She said, He shouted, Run!',
      meaningVi: 'Anh–Mỹ (AmE): Ngoặc kép "..." bọc ngoài, ngoặc đơn \'...\' lồng bên trong.',
      moodBadge: '🇺🇸 Chuẩn Anh–Mỹ (AmE)',
      isSafeOrCorrect: true,
    },
    versionOn: {
      labelVi: 'Chuẩn Anh–Anh (Đơn ngoài · Kép trong)',
      sentence: "She said, 'He shouted \"Run!\"'",
      spokenScript: 'She said, He shouted, Run!',
      meaningVi: 'Anh–Anh (BrE): Thường dùng ngoặc đơn \'...\' bọc ngoài, ngoặc kép "..." lồng bên trong.',
      moodBadge: '🇬🇧 Chuẩn Anh–Anh (BrE)',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'off',
    challengeGoalVi: 'Chọn định dạng trích dẫn lồng nhau theo chuẩn Anh–Mỹ (ngoặc kép bọc ngoài, ngoặc đơn bên trong).',
    explanationVi:
      'Cả 2 chuẩn đều đúng miễn là bạn nhất quán trong cùng 1 bài viết: AmE ưu tiên kép ngoài–đơn trong; BrE truyền thống dùng đơn ngoài–kép trong.',
  },
  {
    id: 'pt-ps-and-qs',
    category: 'mechanics-quotes',
    titleVi: "Ngoại lệ hiếm gặp: p's and q's (số nhiều chữ cái)",
    artScene: 'ps-and-qs',
    markSymbol: "'s",
    slots: [
      { text: 'Mind' },
      { text: 'your' },
      { text: 'p', markOff: 's', markOn: "'s", interactive: true },
      { text: 'and' },
      { text: 'q', markOff: 's', markOn: "'s", interactive: true },
      { text: 'at' },
      { text: 'dinner.' },
    ],
    versionOff: {
      labelVi: 'Không dấu nháy (ps and qs)',
      sentence: 'Mind your ps and qs at dinner.',
      spokenScript: 'Mind your ps and qs at dinner.',
      meaningVi: 'Rất dễ đọc nhầm chữ "ps" thành từ viết tắt P.S. (tái bút)!',
      moodBadge: '🤔 Dễ đọc nhầm',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: "Có dấu nháy (p's and q's)",
      sentence: "Mind your p's and q's at dinner.",
      spokenScript: 'Mind your peas and queues at dinner.',
      meaningVi: 'Hãy chú ý cư xử lịch sự, giữ phép tắc trên bàn ăn nhé!',
      moodBadge: '✨ Ngoại lệ chuẩn mực',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: "Đặt dấu nháy số nhiều chữ cái thường chuẩn cho thành ngữ \"Mind your p's and q's\".",
    explanationVi:
      'Bình thường số nhiều KHÔNG dùng \'s (như 1990s, PDFs), nhưng riêng chữ cái viết thường đứng lẻ ("dot your i\'s", "mind your p\'s and q\'s") ĐƯỢC dùng \'s để tránh đọc nhầm thành "is" hay "ps".',
  },
  {
    id: 'pt-em-dash-twist',
    category: 'mechanics-quotes',
    titleVi: 'Dấu gạch ngang dài (—) tạo nhịp nhấn bất ngờ',
    artScene: 'em-dash-twist',
    markSymbol: '—',
    slots: [
      { text: 'Only' },
      { text: 'one' },
      { text: 'person' },
      { text: 'forgot' },
      { text: 'the' },
      { text: 'keys', markOff: ',', markOn: ' —', interactive: true },
      { text: 'me!' },
    ],
    versionOff: {
      labelVi: 'Dấu phẩy thường',
      sentence: 'Only one person forgot the keys, me!',
      spokenScript: 'Only one person forgot the keys, me!',
      meaningVi: 'Ngắt nhịp hơi yếu, dễ tạo cảm giác câu bị cụt cuối.',
      moodBadge: '📝 Nhịp phẳng',
      isSafeOrCorrect: false,
    },
    versionOn: {
      labelVi: 'Dấu gạch ngang dài (—)',
      sentence: 'Only one person forgot the keys — me!',
      spokenScript: 'Only one person forgot the keys... me!',
      meaningVi: 'Tạo khoảng lặng kịch tính hoàn hảo trước cú chốt bất ngờ "chính là tôi!"',
      moodBadge: '🎭 Cú chốt ấn tượng',
      isSafeOrCorrect: true,
    },
    correctToggleState: 'on',
    challengeGoalVi: 'Dùng Em-dash (—) để tạo khoảng nghỉ nhấn mạnh trước từ chốt "me!".',
    explanationVi:
      'Em-dash (—) là vũ khí viết văn cực hay giúp ngắt nhịp mạnh hơn dấu phẩy và dẫn dắt người đọc thẳng tới điểm nhấn bất ngờ ở cuối câu.',
  },
];

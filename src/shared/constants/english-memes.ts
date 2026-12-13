export type MemeCategory =
  | 'home'
  | 'flashcard_high'
  | 'flashcard_low'
  | 'quiz_high'
  | 'quiz_mid'
  | 'quiz_low'
  | 'streak';

export type CatArchetype =
  | 'confused-math-cat'
  | 'smudge-salad-cat'
  | 'loading-cat'
  | 'polite-cat'
  | 'vibing-cat'
  | 'crying-cat'
  | 'business-cat'
  | 'side-eye-cat'
  | 'typing-cat'
  | 'pop-cat'
  | 'grumpy-cat'
  | 'sleepy-cat'
  | 'sunglasses-cool-cat'
  | 'shocked-kitten'
  | 'coffee-cat'
  | 'detective-cat';

export interface EnglishMemeItem {
  id: string;
  catArchetype: CatArchetype;
  category: MemeCategory;
  streakMilestone?: 3 | 7 | 14 | 30;
  tagLabel: string;
  englishCaption: string;
  vietnameseSub: string;
  vocabWord: string;
  vocabIpa: string;
  vocabPartOfSpeech: string;
  vocabMeaning: string;
  optionalImagePath: string;
  bgGradientClass: string;
}

export const ENGLISH_MEMES: EnglishMemeItem[] = [
  // --- HOME / DAILY CAT MEMES (8 memes) ---
  {
    id: 'confused-math-cat',
    catArchetype: 'confused-math-cat',
    category: 'home',
    tagLabel: 'Chính tả tiếng Anh',
    englishCaption:
      'Me trying to figure out why "queue" has 4 silent letters just waiting in line.',
    vietnameseSub:
      'Khi tôi cố tính xem tại sao từ "queue" có tới 4 chữ cái đứng xếp hàng chỉ để... câm lặng.',
    vocabWord: 'queue',
    vocabIpa: '/kjuː/',
    vocabPartOfSpeech: 'noun / verb',
    vocabMeaning: 'hàng đợi; xếp hàng',
    optionalImagePath: '/memes/cats/confused-math-cat.jpg',
    bgGradientClass: 'from-amber-50 via-orange-50/70 to-white',
  },
  {
    id: 'smudge-salad-cat',
    catArchetype: 'smudge-salad-cat',
    category: 'home',
    tagLabel: 'Cú lừa phát âm',
    englishCaption:
      'Textbook: "Read" rhymes with "lead". Also textbook: "Read" rhymes with "lead" — not the same ones!',
    vietnameseSub:
      'Sách giáo khoa: "Read" đọc giống "lead", nhưng "read" (quá khứ) lại đọc giống "lead" (chì). Ủa alo?!',
    vocabWord: 'ambiguous',
    vocabIpa: '/æmˈbɪɡ.ju.əs/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'mơ hồ, có thể hiểu theo nhiều nghĩa',
    optionalImagePath: '/memes/cats/smudge-salad-cat.jpg',
    bgGradientClass: 'from-emerald-50 via-lime-50/60 to-white',
  },
  {
    id: 'loading-cat',
    catArchetype: 'loading-cat',
    category: 'home',
    tagLabel: 'Listening 1.0x',
    englishCaption:
      'My brain buffering at 99% when the native speaker says "Whatchamacallit?"',
    vietnameseSub:
      'Não xoay vòng 99% khi người bản xứ nuốt âm một tràng dài như bắn rap.',
    vocabWord: 'comprehend',
    vocabIpa: '/ˌkɑːm.prɪˈhend/',
    vocabPartOfSpeech: 'verb',
    vocabMeaning: 'hiểu thấu, lĩnh hội',
    optionalImagePath: '/memes/cats/loading-cat.jpg',
    bgGradientClass: 'from-sky-50 via-indigo-50/60 to-white',
  },
  {
    id: 'polite-cat',
    catArchetype: 'polite-cat',
    category: 'home',
    tagLabel: 'Tiếng Anh lịch sự',
    englishCaption:
      'Saying "I see, thank you for sharing" when you actually didn\'t catch a single word.',
    vietnameseSub:
      'Cười mỉm gật đầu "I see" thật lịch sự dù nãy giờ chưa nghe kịp chữ nào.',
    vocabWord: 'courteous',
    vocabIpa: '/ˈkɜːr.t̬i.əs/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'lịch sự, nhã nhặn',
    optionalImagePath: '/memes/cats/polite-cat.jpg',
    bgGradientClass: 'from-stone-100 via-amber-50/50 to-white',
  },
  {
    id: 'business-cat',
    catArchetype: 'business-cat',
    category: 'home',
    tagLabel: 'Dân văn phòng',
    englishCaption:
      'Per my last email = Please read the email I already sent you before asking again.',
    vietnameseSub:
      '"Per my last email" dịch sang tiếng Việt công sở: "Đọc lại mail cũ giùm tui đi ạ!"',
    vocabWord: 'per my last email',
    vocabIpa: '/pɜːr maɪ læst ˈiː.meɪl/',
    vocabPartOfSpeech: 'phrase',
    vocabMeaning: 'như tôi đã nêu trong email trước',
    optionalImagePath: '/memes/cats/business-cat.jpg',
    bgGradientClass: 'from-slate-100 via-rose-50/50 to-white',
  },
  {
    id: 'side-eye-cat',
    catArchetype: 'side-eye-cat',
    category: 'home',
    tagLabel: 'Âm câm kinh điển',
    englishCaption:
      'The letter "S" in "ISLAND" watching everyone else do all the pronunciation work.',
    vietnameseSub:
      'Chữ "S" trong từ "ISLAND" liếc ngang cả team phát âm vì ngồi chơi không cần đọc.',
    vocabWord: 'island',
    vocabIpa: '/ˈaɪ.lənd/',
    vocabPartOfSpeech: 'noun',
    vocabMeaning: 'hòn đảo (chữ s câm)',
    optionalImagePath: '/memes/cats/side-eye-cat.jpg',
    bgGradientClass: 'from-cyan-50 via-sky-50/70 to-white',
  },
  {
    id: 'coffee-cat',
    catArchetype: 'coffee-cat',
    category: 'home',
    tagLabel: 'Năng lượng buổi sáng',
    englishCaption:
      'Me after one sip of iced coffee: ready to conquer 50 C1 vocabulary cards!',
    vietnameseSub:
      'Làm ngụm cà phê xong là thấy tự tin cân trọn 50 thẻ từ vựng C1 ngay!',
    vocabWord: 'invigorate',
    vocabIpa: '/ɪnˈvɪɡ.ə.reɪt/',
    vocabPartOfSpeech: 'verb',
    vocabMeaning: 'tiếp thêm sinh lực, làm tỉnh táo',
    optionalImagePath: '/memes/cats/coffee-cat.jpg',
    bgGradientClass: 'from-amber-50 via-yellow-50/70 to-white',
  },
  {
    id: 'detective-cat',
    catArchetype: 'detective-cat',
    category: 'home',
    tagLabel: 'Giải mã Phrasal Verbs',
    englishCaption:
      'Investigating how "give" + "up" somehow means "surrender" instead of handing something upward.',
    vietnameseSub:
      'Thám tử mèo đang điều tra xem tại sao "give + up" lại biến thành "từ bỏ".',
    vocabWord: 'give up',
    vocabIpa: '/ɡɪv ʌp/',
    vocabPartOfSpeech: 'phrasal_verb',
    vocabMeaning: 'từ bỏ, đầu hàng',
    optionalImagePath: '/memes/cats/detective-cat.jpg',
    bgGradientClass: 'from-violet-50 via-indigo-50/60 to-white',
  },

  // --- FLASHCARD COMPLETION: HIGH RECALL (>=80%) (2 memes) ---
  {
    id: 'sunglasses-cool-cat',
    catArchetype: 'sunglasses-cool-cat',
    category: 'flashcard_high',
    tagLabel: 'Native Speaker Mindset',
    englishCaption:
      '80%+ recall accuracy! SM-2 algorithm just said: "See you in 4 days, boss."',
    vietnameseSub:
      'Nhớ trên 80% bộ thẻ! Thuật toán SM-2 gật gù: "Đỉnh quá sếp, 4 ngày nữa gặp lại!"',
    vocabWord: 'nailed it',
    vocabIpa: '/neɪld ɪt/',
    vocabPartOfSpeech: 'idiom',
    vocabMeaning: 'làm xuất sắc, chuẩn không cần chỉnh',
    optionalImagePath: '/memes/cats/sunglasses-cool-cat.jpg',
    bgGradientClass: 'from-emerald-50 via-indigo-50/60 to-white',
  },
  {
    id: 'vibing-cat',
    catArchetype: 'vibing-cat',
    category: 'flashcard_high',
    tagLabel: 'Từ điển biết đi',
    englishCaption:
      'Vibing through the entire deck with zero hints and crisp pronunciation.',
    vietnameseSub:
      'Lật thẻ mượt như bơ, thuộc làu từ vựng lẫn phiên âm IPA — quá cháy!',
    vocabWord: 'fluent',
    vocabIpa: '/ˈfluː.ənt/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'trôi chảy, lưu loát',
    optionalImagePath: '/memes/cats/vibing-cat.jpg',
    bgGradientClass: 'from-amber-50 via-emerald-50/60 to-white',
  },

  // --- FLASHCARD COMPLETION: LOW RECALL (<80%) (2 memes) ---
  {
    id: 'crying-cat',
    catArchetype: 'crying-cat',
    category: 'flashcard_low',
    tagLabel: 'Đồng cảm sâu sắc',
    englishCaption:
      'Pressed "Again" five times on the same word, but hey — repetition builds memory!',
    vietnameseSub:
      'Bấm "Quên" hơi nhiều một xíu nhưng không sao — mỗi lần quên là một lần não ghi dấu sâu hơn!',
    vocabWord: 'persevere',
    vocabIpa: '/ˌpɜːr.səˈvɪr/',
    vocabPartOfSpeech: 'verb',
    vocabMeaning: 'kiên trì, bền bỉ không bỏ cuộc',
    optionalImagePath: '/memes/cats/crying-cat.jpg',
    bgGradientClass: 'from-rose-50 via-amber-50/60 to-white',
  },
  {
    id: 'sleepy-cat',
    catArchetype: 'sleepy-cat',
    category: 'flashcard_low',
    tagLabel: 'Não cần nghỉ xíu',
    englishCaption:
      'Brain getting sleepy mid-session? Take a 5-minute break and brush up on the tricky ones!',
    vietnameseSub:
      'Mắt hơi díu lại rồi đúng không? Nghỉ 5 phút rồi quay lại ôn nốt mấy thẻ khó nhé!',
    vocabWord: 'brush up on',
    vocabIpa: '/brʌʃ ʌp ɒn/',
    vocabPartOfSpeech: 'phrasal_verb',
    vocabMeaning: 'ôn lại, trau dồi lại kiến thức',
    optionalImagePath: '/memes/cats/sleepy-cat.jpg',
    bgGradientClass: 'from-slate-100 via-amber-50/60 to-white',
  },

  // --- QUIZ RESULT: 90-100% (2 memes) ---
  {
    id: 'pop-cat',
    catArchetype: 'pop-cat',
    category: 'quiz_high',
    tagLabel: '90–100% · Out trình!',
    englishCaption:
      'POV: You just aced the test with 90%+ and your inner cat goes POP-POP-POP!',
    vietnameseSub:
      'Khi bạn giải gọn bài test 90–100% và chiếc mèo bên trong há hốc ăn mừng!',
    vocabWord: 'ace the test',
    vocabIpa: '/eɪs ðə test/',
    vocabPartOfSpeech: 'idiom',
    vocabMeaning: 'đạt điểm cao chót vót trong bài thi',
    optionalImagePath: '/memes/cats/pop-cat.jpg',
    bgGradientClass: 'from-emerald-50 via-amber-50/70 to-white',
  },
  {
    id: 'typing-cat',
    catArchetype: 'typing-cat',
    category: 'quiz_high',
    tagLabel: '90–100% · Tốc độ ánh sáng',
    englishCaption:
      'Speed-running the dictation & multiple-choice questions like a true pro!',
    vietnameseSub:
      'Gõ đáp án nhanh như mèo gõ phím mà vẫn chuẩn xác gần tuyệt đối!',
    vocabWord: 'phenomenal',
    vocabIpa: '/fəˈnɑː.mə.nəl/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'phi thường, xuất sắc vượt trội',
    optionalImagePath: '/memes/cats/typing-cat.jpg',
    bgGradientClass: 'from-indigo-50 via-emerald-50/60 to-white',
  },

  // --- QUIZ RESULT: 60-89% (1 meme) ---
  {
    id: 'shocked-kitten',
    catArchetype: 'shocked-kitten',
    category: 'quiz_mid',
    tagLabel: '60–89% · Khá lắm rồi!',
    englishCaption:
      'Solid passing score! Just a couple of sneaky distractors left to review.',
    vietnameseSub:
      'Điểm số vững vàng trên mức đạt! Chỉ còn vài câu bẫy nho nhỏ — lưu vào Flashcard là xong!',
    vocabWord: 'promising',
    vocabIpa: '/ˈprɑː.mɪ.sɪŋ/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'đầy hứa hẹn, có triển vọng tốt',
    optionalImagePath: '/memes/cats/shocked-kitten.jpg',
    bgGradientClass: 'from-sky-50 via-indigo-50/60 to-white',
  },

  // --- QUIZ RESULT: <60% (1 meme) ---
  {
    id: 'grumpy-cat',
    catArchetype: 'grumpy-cat',
    category: 'quiz_low',
    tagLabel: 'Dưới 60% · Thua keo này ta bày keo khác',
    englishCaption:
      'That quiz had attitude, but mistakes today are free points on exam day!',
    vietnameseSub:
      'Đề thi hôm nay hơi "cọc" một xíu, nhưng sai lúc luyện tập để đi thi thật không mất điểm!',
    vocabWord: 'bounce back',
    vocabIpa: '/baʊns bæk/',
    vocabPartOfSpeech: 'phrasal_verb',
    vocabMeaning: 'vực dậy, lấy lại phong độ nhanh chóng',
    optionalImagePath: '/memes/cats/grumpy-cat.jpg',
    bgGradientClass: 'from-rose-50 via-orange-50/60 to-white',
  },

  // --- STREAK MILESTONES: 3, 7, 14, 30 DAYS (4 memes) ---
  {
    id: 'streak-3-polite-cat',
    catArchetype: 'polite-cat',
    category: 'streak',
    streakMilestone: 3,
    tagLabel: 'Cột mốc 3 ngày liên tiếp!',
    englishCaption:
      '3-day streak unlocked! Building momentum one paw step at a time.',
    vietnameseSub:
      '3 ngày liên tiếp không nghỉ! Ngọn lửa Streak đã bén rồi — giữ vững đà tiến nhé!',
    vocabWord: 'momentum',
    vocabIpa: '/moʊˈmen.təm/',
    vocabPartOfSpeech: 'noun',
    vocabMeaning: 'đà tiến, động lực phát triển',
    optionalImagePath: '/memes/cats/streak-3-polite-cat.jpg',
    bgGradientClass: 'from-amber-50 via-orange-50/80 to-white',
  },
  {
    id: 'streak-7-vibing-cat',
    catArchetype: 'vibing-cat',
    category: 'streak',
    streakMilestone: 7,
    tagLabel: 'Cột mốc 7 ngày Streak!',
    englishCaption:
      'A full 7-day streak! You are officially more consistent than 90% of learners.',
    vietnameseSub:
      'Trọn vẹn 1 tuần giữ Streak 7/7 ngày! Thói quen học tiếng Anh đã hình thành rồi!',
    vocabWord: 'consistent',
    vocabIpa: '/kənˈsɪs.tənt/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'kiên định, đều đặn, nhất quán',
    optionalImagePath: '/memes/cats/streak-7-vibing-cat.jpg',
    bgGradientClass: 'from-orange-50 via-amber-100/60 to-white',
  },
  {
    id: 'streak-14-business-cat',
    catArchetype: 'business-cat',
    category: 'streak',
    streakMilestone: 14,
    tagLabel: 'Cột mốc 14 ngày Streak!',
    englishCaption:
      '14 days straight! Business Cat approves your CEO-level dedication.',
    vietnameseSub:
      '2 tuần liên tiếp không bỏ buổi nào! Mèo Giám đốc duyệt ngay tinh thần kỷ luật này!',
    vocabWord: 'dedication',
    vocabIpa: '/ˌded.ɪˈkeɪ.ʃən/',
    vocabPartOfSpeech: 'noun',
    vocabMeaning: 'sự tận tụy, cống hiến hết mình',
    optionalImagePath: '/memes/cats/streak-14-business-cat.jpg',
    bgGradientClass: 'from-amber-50 via-rose-50/70 to-white',
  },
  {
    id: 'streak-30-sunglasses-cat',
    catArchetype: 'sunglasses-cool-cat',
    category: 'streak',
    streakMilestone: 30,
    tagLabel: 'Huyền thoại 30 ngày Streak!',
    englishCaption:
      '30-DAY STREAK! You are officially unstoppable!',
    vietnameseSub:
      '30 NGÀY LIÊN TIẾP! Chính thức thành huyền thoại bất khả chiến bại!',
    vocabWord: 'unstoppable',
    vocabIpa: '/ʌnˈstɑː.pə.bəl/',
    vocabPartOfSpeech: 'adjective',
    vocabMeaning: 'không thể ngăn cản, bất khả chiến bại',
    optionalImagePath: '/memes/cats/streak-30-sunglasses-cat.jpg',
    bgGradientClass: 'from-yellow-50 via-amber-100/80 to-rose-50/50',
  },
];

export function getDailyMemes(): EnglishMemeItem[] {
  return ENGLISH_MEMES.filter((m) => m.category === 'home');
}

export function getMemeForFlashcardResult(accuracyPercent: number): EnglishMemeItem {
  const pool = ENGLISH_MEMES.filter((m) =>
    accuracyPercent >= 80
      ? m.category === 'flashcard_high'
      : m.category === 'flashcard_low'
  );
  return pool[Math.floor(Math.random() * pool.length)] ?? ENGLISH_MEMES[0]!;
}

export function getMemeForQuizScore(scorePercent: number): EnglishMemeItem {
  const category: MemeCategory =
    scorePercent >= 90
      ? 'quiz_high'
      : scorePercent >= 60
        ? 'quiz_mid'
        : 'quiz_low';
  const pool = ENGLISH_MEMES.filter((m) => m.category === category);
  return pool[Math.floor(Math.random() * pool.length)] ?? ENGLISH_MEMES[0]!;
}

export function getStreakMilestoneMeme(
  streakDays: number
): EnglishMemeItem | null {
  const milestones: Array<3 | 7 | 14 | 30> = [30, 14, 7, 3];
  const matched = milestones.find((m) => streakDays === m);
  if (!matched) return null;
  return (
    ENGLISH_MEMES.find(
      (item) => item.category === 'streak' && item.streakMilestone === matched
    ) ?? null
  );
}

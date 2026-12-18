export interface RegisterUpgradeItem {
  id: string;
  casual: string;
  contextTag: string;
  bestFormal: string;
  distractors: [string, string];
  nuanceVi: string;
}

export interface UkUsPairItem {
  id: string;
  uk: string;
  us: string;
  kind: 'spelling' | 'vocabulary';
  meaningVi: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 26 Casual -> Formal / Business Email & Delexical Verb Upgrades (>= 25)
// ─────────────────────────────────────────────────────────────────────────────

export const REGISTER_UPGRADE_ITEMS: RegisterUpgradeItem[] = [
  {
    id: 'ru-1',
    casual: 'I want you to send me the invoice today.',
    contextTag: 'Email đề nghị lịch sự',
    bestFormal: 'I would appreciate it if you could send over the invoice today.',
    distractors: [
      'You must send me the invoice right now.',
      'Give me the invoice before tonight.',
    ],
    nuanceVi: '"I would appreciate it if you could..." làm mềm yêu cầu công việc cực kỳ tinh tế thay cho "I want you to".',
  },
  {
    id: 'ru-2',
    casual: 'Tell me if you need anything else.',
    contextTag: 'Kết email chuyên nghiệp',
    bestFormal: 'Please let me know should you require any further assistance.',
    distractors: [
      'Say to me if you want more stuff.',
      'Inform me immediately if you lack things.',
    ],
    nuanceVi: 'Đảo ngữ câu điều kiện "should you require..." mang sắc thái lịch thiệp, chuẩn văn phong công sở.',
  },
  {
    id: 'ru-3',
    casual: 'We need to decide fast.',
    contextTag: 'Delexical verb (make)',
    bestFormal: 'We need to make a timely decision.',
    distractors: [
      'We need to do a quick decision.',
      'We need to take a fast deciding.',
    ],
    nuanceVi: 'Collocation chuẩn: "make a decision" (KHÔNG dùng "do a decision"); "timely" lịch sự hơn "fast".',
  },
  {
    id: 'ru-4',
    casual: 'Can you look at my slides?',
    contextTag: 'Delexical verb (take a look)',
    bestFormal: 'Could you please take a quick look at my presentation slides?',
    distractors: [
      'Can you do a look on my slides?',
      'Will you watch my slides now?',
    ],
    nuanceVi: 'Cụm delexical tự nhiên: "take a look at" hoặc "review" mềm mại hơn "look at".',
  },
  {
    id: 'ru-5',
    casual: 'Please comment on my report.',
    contextTag: 'Delexical verb (give feedback)',
    bestFormal: 'I would value your constructive feedback on the report.',
    distractors: [
      'Please make me some feedbacks.',
      'Give me your judging on this report.',
    ],
    nuanceVi: 'Collocation chuẩn: "give feedback" (feedback không đếm được, không thêm -s!).',
  },
  {
    id: 'ru-6',
    casual: 'Let’s talk for a minute.',
    contextTag: 'Delexical verb (have a chat)',
    bestFormal: 'Would you have time for a quick chat this afternoon?',
    distractors: [
      'Let’s do a quick talk today.',
      'Make a short conversation with me.',
    ],
    nuanceVi: '"have a quick chat" thân thiện nhưng rất chuyên nghiệp trong môi trường làm việc quốc tế.',
  },
  {
    id: 'ru-7',
    casual: 'Sorry I’m late with my reply.',
    contextTag: 'Xin lỗi trả lời muộn',
    bestFormal: 'My apologies for the delayed response.',
    distractors: [
      'Forgive me because I replied slow.',
      'Sorry my answer came very late.',
    ],
    nuanceVi: '"My apologies for the delayed response" hoặc "Thank you for your patience" chuyên nghiệp hơn "Sorry I’m late".',
  },
  {
    id: 'ru-8',
    casual: 'I can’t come to the meeting.',
    contextTag: 'Báo vắng họp lịch sự',
    bestFormal: 'Unfortunately, I will be unable to attend the meeting.',
    distractors: [
      'I won’t show up at the meeting.',
      'I don’t have time to come there.',
    ],
    nuanceVi: '"unable to attend" lịch sự, trang trọng hơn hẳn "can’t come".',
  },
  {
    id: 'ru-9',
    casual: 'Fix this bug ASAP!',
    contextTag: 'Yêu cầu xử lý sự cố',
    bestFormal: 'Could your team prioritize resolving this issue at your earliest convenience?',
    distractors: [
      'Make this bug fixed immediately!',
      'Do a repair on this bug fast.',
    ],
    nuanceVi: '"resolve an issue" và "at your earliest convenience" giảm căng thẳng nhưng vẫn giữ tính ưu tiên cao.',
  },
  {
    id: 'ru-10',
    casual: 'We got a lot of complaints.',
    contextTag: 'Báo cáo học thuật / công sở',
    bestFormal: 'We have received a considerable number of customer inquiries.',
    distractors: [
      'We grabbed tons of bad comments.',
      'We took much complaints recently.',
    ],
    nuanceVi: 'Tránh "got" và "a lot of" trong báo cáo — thay bằng "received" + "a considerable number of".',
  },
  {
    id: 'ru-11',
    casual: 'I’m writing to ask about the job.',
    contextTag: 'Mở đầu email ứng tuyển',
    bestFormal: 'I am writing to inquire about the Product Designer position.',
    distractors: [
      'I write to ask you for that job.',
      'I want to know about your job opening.',
    ],
    nuanceVi: '"inquire about" trang trọng và tự nhiên hơn "ask about" trong thư tín.',
  },
  {
    id: 'ru-12',
    casual: 'Here is the file you asked for.',
    contextTag: 'Đính kèm tài liệu',
    bestFormal: 'Please find attached the requested document.',
    distractors: [
      'Look below for the file you wanted.',
      'I put the file right here for you.',
    ],
    nuanceVi: '"Please find attached..." là công thức vàng quen thuộc nhất khi gửi file đính kèm.',
  },
  {
    id: 'ru-13',
    casual: 'Let’s find out why sales dropped.',
    contextTag: 'Phân tích nguyên nhân',
    bestFormal: 'Let us investigate the underlying cause of the decline in sales.',
    distractors: [
      'Let’s search why selling went down.',
      'We should see why sales fell off.',
    ],
    nuanceVi: '"investigate the underlying cause" nâng cấp hẳn từ "find out why" lên tầm B2–C1.',
  },
  {
    id: 'ru-14',
    casual: 'Thanks for helping me so fast!',
    contextTag: 'Cảm ơn hỗ trợ kịp thời',
    bestFormal: 'Thank you very much for your prompt assistance.',
    distractors: [
      'Thanks a bunch for fast helping.',
      'I thank you for doing help quickly.',
    ],
    nuanceVi: '"prompt assistance" (sự hỗ trợ kịp thời) là cụm từ cố định chuẩn mực.',
  },
  {
    id: 'ru-15',
    casual: 'I need more time to finish this.',
    contextTag: 'Xin gia hạn tiến độ',
    bestFormal: 'I would require a brief extension to finalize this deliverable.',
    distractors: [
      'Give me extra days to end this.',
      'I cannot finish on time so wait.',
    ],
    nuanceVi: '"a brief extension" + "finalize" thể hiện sự chuyên nghiệp và kiểm soát tiến độ.',
  },
  {
    id: 'ru-16',
    casual: 'We talked about this last week.',
    contextTag: 'Nhắc lại nội dung họp',
    bestFormal: 'As discussed during last week’s meeting...',
    distractors: [
      'Like we chatted before last week...',
      'Remember we spoke on this already...',
    ],
    nuanceVi: '"As discussed..." cực ngắn gọn, lịch sự để dẫn lại điểm đã thống nhất.',
  },
  {
    id: 'ru-17',
    casual: 'You forgot to attach the PDF.',
    contextTag: 'Nhắc người khác quên đính kèm',
    bestFormal: 'It appears the PDF attachment may have been omitted.',
    distractors: [
      'You missed putting the PDF in!',
      'Why didn’t you send the PDF file?',
    ],
    nuanceVi: 'Dùng câu bị động ("may have been omitted") giúp tránh đổ lỗi trực diện "You forgot...".',
  },
  {
    id: 'ru-18',
    casual: 'I think your idea has a problem.',
    contextTag: 'Nêu quan ngại lịch sự',
    bestFormal: 'I would like to raise a small concern regarding this approach.',
    distractors: [
      'Your plan looks kind of broken.',
      'I want to make a worry about your idea.',
    ],
    nuanceVi: 'Cụm "raise a concern" (nêu ra mối quan ngại) rất khách quan và lịch sự.',
  },
  {
    id: 'ru-19',
    casual: 'Keep in mind the deadline is Friday.',
    contextTag: 'Nhắc hạn chót khéo léo',
    bestFormal: 'Please bear in mind that the submission deadline is this Friday.',
    distractors: [
      'Don’t forget Friday or else.',
      'Remember hard that Friday is the end.',
    ],
    nuanceVi: '"Please bear in mind that..." trang trọng hơn "Keep in mind".',
  },
  {
    id: 'ru-20',
    casual: 'Call me if you’re confused.',
    contextTag: 'Mời trao đổi làm rõ',
    bestFormal: 'Please do not hesitate to reach out if any point requires clarification.',
    distractors: [
      'Ring me when your brain is confused.',
      'Phone me if you don’t get it.',
    ],
    nuanceVi: '"requires clarification" lịch sự gấp nhiều lần so với gọi người đọc là "confused".',
  },
  {
    id: 'ru-21',
    casual: 'The plan worked really well.',
    contextTag: 'Đánh giá kết quả dự án',
    bestFormal: 'The initiative yielded highly positive outcomes.',
    distractors: [
      'The plan did super nice things.',
      'Our plan ran very goodly.',
    ],
    nuanceVi: '"yield positive outcomes" là cụm viết báo cáo học thuật/IELTS Writing cực kỳ ăn điểm.',
  },
  {
    id: 'ru-22',
    casual: 'So, we cut costs by 15%.',
    contextTag: 'Từ nối kết quả học thuật',
    bestFormal: 'Consequently, operational expenditure was reduced by 15%.',
    distractors: [
      'So anyway, we chopped 15% money.',
      'Thereforely, we made costs 15% down.',
    ],
    nuanceVi: 'Thay "So" đầu câu bằng "Consequently," hoặc "As a result," giúp văn bản sắc nét chuẩn B2–C1.',
  },
  {
    id: 'ru-23',
    casual: 'We have to pay attention to security.',
    contextTag: 'Nhấn mạnh ưu tiên',
    bestFormal: 'We must give top priority to data security.',
    distractors: [
      'We need to do careful attention on security.',
      'We must take a focus to security.',
    ],
    nuanceVi: 'Cụm "give priority to" hoặc "pay close attention to" chuẩn collocation.',
  },
  {
    id: 'ru-24',
    casual: 'Can we move our call to Tuesday?',
    contextTag: 'Đổi lịch họp lịch sự',
    bestFormal: 'Would it be possible to reschedule our call to Tuesday?',
    distractors: [
      'Let’s shift the call away to Tuesday.',
      'Can we push Tuesday for our phone?',
    ],
    nuanceVi: '"Would it be possible to reschedule..." lịch sự tuyệt đối khi thay đổi lịch hẹn.',
  },
  {
    id: 'ru-25',
    casual: 'Just checking if you saw my email.',
    contextTag: 'Gửi email nhắc phản hồi (follow-up)',
    bestFormal: 'I am writing to kindly follow up on my previous email.',
    distractors: [
      'Did you ignore my last message?',
      'I just ping you to read my mail.',
    ],
    nuanceVi: '"kindly follow up on my previous email" là chuẩn mực lịch sự khi nhắc phản hồi.',
  },
  {
    id: 'ru-26',
    casual: 'Hope to hear from you soon! Bye!',
    contextTag: 'Chào kết email trang trọng',
    bestFormal: 'I look forward to hearing from you. Kind regards,',
    distractors: [
      'I look forward to hear you. See ya,',
      'Wait for your mail! Cheers mate,',
    ],
    nuanceVi: 'Lưu ý bẫy ngữ pháp kinh điển: "look forward to + V-ing" (hearing, KHÔNG phải hear)!',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 38 UK <-> US Spelling & Vocabulary Pairs (>= 35)
// ─────────────────────────────────────────────────────────────────────────────

export const UK_US_PAIRS: UkUsPairItem[] = [
  // Spelling pairs (-our/-or, -ise/-ize, -re/-er, etc.)
  { id: 'ukus-1', uk: 'colour', us: 'color', kind: 'spelling', meaningVi: 'màu sắc' },
  { id: 'ukus-2', uk: 'realise', us: 'realize', kind: 'spelling', meaningVi: 'nhận ra' },
  { id: 'ukus-3', uk: 'theatre', us: 'theater', kind: 'spelling', meaningVi: 'nhà hát' },
  { id: 'ukus-4', uk: 'favourite', us: 'favorite', kind: 'spelling', meaningVi: 'yêu thích' },
  { id: 'ukus-5', uk: 'centre', us: 'center', kind: 'spelling', meaningVi: 'trung tâm' },
  { id: 'ukus-6', uk: 'organise', us: 'organize', kind: 'spelling', meaningVi: 'tổ chức' },
  { id: 'ukus-7', uk: 'travelling', us: 'traveling', kind: 'spelling', meaningVi: 'du lịch / di chuyển' },
  { id: 'ukus-8', uk: 'catalogue', us: 'catalog', kind: 'spelling', meaningVi: 'danh mục' },
  { id: 'ukus-9', uk: 'cheque', us: 'check', kind: 'spelling', meaningVi: 'tờ séc ngân hàng' },
  { id: 'ukus-10', uk: 'defence', us: 'defense', kind: 'spelling', meaningVi: 'phòng thủ' },
  { id: 'ukus-11', uk: 'programme', us: 'program', kind: 'spelling', meaningVi: 'chương trình' },
  { id: 'ukus-12', uk: 'grey', us: 'gray', kind: 'spelling', meaningVi: 'màu xám' },
  { id: 'ukus-13', uk: 'neighbour', us: 'neighbor', kind: 'spelling', meaningVi: 'hàng xóm' },
  { id: 'ukus-14', uk: 'licence (n.)', us: 'license', kind: 'spelling', meaningVi: 'giấy phép' },
  { id: 'ukus-15', uk: 'apologise', us: 'apologize', kind: 'spelling', meaningVi: 'xin lỗi' },

  // Vocabulary pairs
  { id: 'ukus-16', uk: 'flat', us: 'apartment', kind: 'vocabulary', meaningVi: 'căn hộ chung cư' },
  { id: 'ukus-17', uk: 'lift', us: 'elevator', kind: 'vocabulary', meaningVi: 'thang máy' },
  { id: 'ukus-18', uk: 'queue', us: 'line', kind: 'vocabulary', meaningVi: 'xếp hàng' },
  { id: 'ukus-19', uk: 'lorry', us: 'truck', kind: 'vocabulary', meaningVi: 'xe tải' },
  { id: 'ukus-20', uk: 'biscuit', us: 'cookie', kind: 'vocabulary', meaningVi: 'bánh quy' },
  { id: 'ukus-21', uk: 'petrol', us: 'gas', kind: 'vocabulary', meaningVi: 'xăng xe' },
  { id: 'ukus-22', uk: 'holiday', us: 'vacation', kind: 'vocabulary', meaningVi: 'kỳ nghỉ' },
  { id: 'ukus-23', uk: 'underground', us: 'subway', kind: 'vocabulary', meaningVi: 'tàu điện ngầm' },
  { id: 'ukus-24', uk: 'rubbish', us: 'trash', kind: 'vocabulary', meaningVi: 'rác thải' },
  { id: 'ukus-25', uk: 'pavement', us: 'sidewalk', kind: 'vocabulary', meaningVi: 'vỉa hè' },
  { id: 'ukus-26', uk: 'autumn', us: 'fall', kind: 'vocabulary', meaningVi: 'mùa thu' },
  { id: 'ukus-27', uk: 'chemist', us: 'pharmacy', kind: 'vocabulary', meaningVi: 'hiệu thuốc' },
  { id: 'ukus-28', uk: 'chips', us: 'fries', kind: 'vocabulary', meaningVi: 'khoai tây chiên' },
  { id: 'ukus-29', uk: 'crisps', us: 'chips', kind: 'vocabulary', meaningVi: 'bim bim khoai tây' },
  { id: 'ukus-30', uk: 'sweets', us: 'candy', kind: 'vocabulary', meaningVi: 'kẹo ngọt' },
  { id: 'ukus-31', uk: 'jumper', us: 'sweater', kind: 'vocabulary', meaningVi: 'áo len chui đầu' },
  { id: 'ukus-32', uk: 'trousers', us: 'pants', kind: 'vocabulary', meaningVi: 'quần dài' },
  { id: 'ukus-33', uk: 'trainers', us: 'sneakers', kind: 'vocabulary', meaningVi: 'giày thể thao' },
  { id: 'ukus-34', uk: 'boot (car)', us: 'trunk', kind: 'vocabulary', meaningVi: 'cốp xe hơi' },
  { id: 'ukus-35', uk: 'torch', us: 'flashlight', kind: 'vocabulary', meaningVi: 'đèn pin' },
  { id: 'ukus-36', uk: 'tap', us: 'faucet', kind: 'vocabulary', meaningVi: 'vòi nước' },
  { id: 'ukus-37', uk: 'postcode', us: 'zip code', kind: 'vocabulary', meaningVi: 'mã bưu chính' },
  { id: 'ukus-38', uk: 'timetable', us: 'schedule', kind: 'vocabulary', meaningVi: 'thời khóa biểu / lịch trình' },
];

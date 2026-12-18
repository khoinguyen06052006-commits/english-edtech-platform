export type RegisterLevel = 'casual' | 'professional' | 'formal';

export interface RegisterSwapItem {
  casual: string;
  professional: string;
  formal: string;
  ruleVi: string;
}

export interface RegisterDjSet {
  id: string;
  topicVi: string;
  emoji: string;
  casual: string;
  professional: string;
  formal: string;
  swaps: RegisterSwapItem[];
  /** Scenario for the 10-question "Đúng người, đúng giọng" quiz */
  quizContextVi: string;
  quizTargetRegister: RegisterLevel;
}

export const REGISTER_LEVEL_META: Record<
  RegisterLevel,
  {
    stepIndex: 0 | 1 | 2;
    labelVi: string;
    shortLabel: string;
    subtitleVi: string;
    ledColorClass: string;
    badgeClass: string;
    highlightClass: string;
  }
> = {
  casual: {
    stepIndex: 0,
    labelVi: 'Nấc 1 · Nhắn tin bạn thân (Casual)',
    shortLabel: 'Casual',
    subtitleVi: 'Viết tắt, slang, phrasal verbs, câu hỏi trực tiếp',
    ledColorClass: 'bg-emerald-400 shadow-[0_0_14px_#34d399]',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
    highlightClass:
      'rounded-md bg-emerald-500/20 px-1 font-extrabold text-emerald-800 dark:text-emerald-200',
  },
  professional: {
    stepIndex: 1,
    labelVi: 'Nấc 2 · Email công sở chuẩn mực (Professional)',
    shortLabel: 'Professional',
    subtitleVi: 'Lịch sự, rõ ràng, không dùng viết tắt chat',
    ledColorClass: 'bg-sky-400 shadow-[0_0_14px_#38bdf8]',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
    highlightClass:
      'rounded-md bg-sky-500/20 px-1 font-extrabold text-sky-800 dark:text-sky-200',
  },
  formal: {
    stepIndex: 2,
    labelVi: 'Nấc 3 · Tiểu luận / Trang trọng C2 (Formal)',
    shortLabel: 'Formal C2',
    subtitleVi: 'Dạng đầy đủ, từ gốc Latin, bị động & câu gián tiếp',
    ledColorClass: 'bg-purple-400 shadow-[0_0_14px_#c084fc]',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
    highlightClass:
      'rounded-md bg-purple-500/20 px-1 font-extrabold text-purple-800 dark:text-purple-200',
  },
};

export const REGISTER_DJ_SETS: RegisterDjSet[] = [
  {
    id: 'dj-01',
    topicVi: 'Nhờ gửi gấp tài liệu / ảnh',
    emoji: '📎',
    casual: 'Hey Sam, can u send me the pics & info asap? Thx!',
    professional: 'Hi Sam, could you please send me the photos and information as soon as possible? Thanks!',
    formal: 'Dear Mr. Sam, I would be grateful if you could forward the photographs and relevant information at your earliest convenience. Kind regards,',
    swaps: [
      { casual: 'Hey Sam', professional: 'Hi Sam', formal: 'Dear Mr. Sam', ruleVi: 'Lời chào mở đầu theo bậc quan hệ' },
      { casual: 'can u send me', professional: 'could you please send me', formal: 'I would be grateful if you could forward', ruleVi: 'Câu hỏi trực tiếp → Câu gián tiếp lịch sự C2' },
      { casual: 'pics & info', professional: 'photos and information', formal: 'photographs and relevant information', ruleVi: 'Bỏ từ viết tắt chat sang danh từ đầy đủ' },
      { casual: 'asap', professional: 'as soon as possible', formal: 'at your earliest convenience', ruleVi: 'Cụm chỉ thời gian gấp sang trang trọng' },
    ],
    quizContextVi: 'Viết email gửi đối tác cao cấp lần đầu làm việc để xin hồ sơ dự án sớm.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-02',
    topicVi: 'Xin hoãn lịch họp',
    emoji: '🗓️',
    casual: "Sorry, I can't make it today — gonna put off our meeting till Friday. Cheers!",
    professional: 'Apologies, I cannot attend today, so I would like to reschedule our meeting to Friday. Best regards,',
    formal: 'Please accept my sincere apologies; I am unable to attend today. Consequently, it is necessary to postpone our meeting until Friday. Sincerely,',
    swaps: [
      { casual: "can't make it", professional: 'cannot attend', formal: 'am unable to attend', ruleVi: 'Bỏ rút gọn can\'t → dạng đầy đủ trang trọng' },
      { casual: 'put off', professional: 'reschedule', formal: 'postpone', ruleVi: 'Phrasal verb → động từ gốc Latin trang trọng' },
      { casual: 'gonna', professional: 'would like to', formal: 'it is necessary to', ruleVi: 'Slang nói nhanh → cấu trúc vô nhân xưng' },
    ],
    quizContextVi: 'Gửi email cho đồng nghiệp cùng team xin dời buổi họp nội bộ sang thứ Sáu.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-03',
    topicVi: 'Báo tin tìm ra nguyên nhân lỗi',
    emoji: '🔎',
    casual: "Good news! We've finally found out why the app crashed.",
    professional: 'Good news — we have finally identified why the application crashed.',
    formal: 'We are pleased to report that we have successfully discovered the root cause of the system failure.',
    swaps: [
      { casual: "We've", professional: 'we have', formal: 'we have successfully', ruleVi: 'Tách viết tắt we\'ve thành dạng đầy đủ' },
      { casual: 'found out', professional: 'identified', formal: 'discovered the root cause of', ruleVi: 'Phrasal verb → từ vựng chuyên môn/học thuật' },
      { casual: 'the app crashed', professional: 'the application crashed', formal: 'the system failure', ruleVi: 'Danh từ hóa (Nominalization) chuẩn C2' },
    ],
    quizContextVi: 'Nhắn nhanh lên nhóm chat của nhóm bạn thân cùng làm hackathon lúc nửa đêm.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-04',
    topicVi: 'Báo giá tăng chi phí',
    emoji: '📈',
    casual: 'Just a heads-up: prices are gonna go up really big next month.',
    professional: 'Please note that our prices will increase significantly next month.',
    formal: 'Furthermore, it should be noted that pricing is projected to increase considerably during the upcoming month.',
    swaps: [
      { casual: 'Just a heads-up', professional: 'Please note that', formal: 'it should be noted that', ruleVi: 'Thành ngữ thân mật → câu bị động khách quan' },
      { casual: 'go up', professional: 'increase', formal: 'increase', ruleVi: 'Phrasal verb → động từ học thuật' },
      { casual: 'really big', professional: 'significantly', formal: 'considerably', ruleVi: 'Trạng từ thân mật → trạng từ học thuật' },
    ],
    quizContextVi: 'Viết thông báo chính thức trong báo cáo tài chính quý trình hội đồng quản trị.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-05',
    topicVi: 'Đề nghị liên hệ hỗ trợ',
    emoji: '📞',
    casual: 'Wanna get in touch with me later if u need any stuff fixed?',
    professional: 'Please feel free to contact me later if you need any items repaired.',
    formal: 'Should you require any further assistance regarding equipment repairs, please do not hesitate to contact our office.',
    swaps: [
      { casual: 'Wanna', professional: 'Please feel free to', formal: 'please do not hesitate to', ruleVi: 'Rút gọn slang → công thức lịch sự chuẩn' },
      { casual: 'get in touch with', professional: 'contact', formal: 'contact', ruleVi: 'Cụm thân mật → động từ đơn trang trọng' },
      { casual: 'stuff', professional: 'items', formal: 'equipment', ruleVi: 'Thay từ mơ hồ "stuff" bằng danh từ cụ thể' },
    ],
    quizContextVi: 'Viết email chăm sóc khách hàng sau khi bàn giao sản phẩm tại công ty.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-06',
    topicVi: 'Bình luận thói quen trẻ em dùng màn hình',
    emoji: '📱',
    casual: "Kids spend a lot of time on phones these days, and it's kinda bad.",
    professional: 'Children spend a large amount of time on smartphones nowadays, which is concerning.',
    formal: 'In addition, children devote a great deal of time to mobile devices; consequently, this trend has raised considerable concern.',
    swaps: [
      { casual: 'Kids', professional: 'Children', formal: 'children', ruleVi: 'Từ thân mật "kids" → danh từ chuẩn "children"' },
      { casual: 'a lot of', professional: 'a large amount of', formal: 'a great deal of', ruleVi: 'Lượng từ văn nói → lượng từ học thuật' },
      { casual: 'kinda bad', professional: 'concerning', formal: 'raised considerable concern', ruleVi: 'Bỏ slang "kinda" → diễn đạt khách quan C2' },
    ],
    quizContextVi: 'Viết đoạn thân bài IELTS Writing Task 2 về tác động công nghệ tới trẻ nhỏ.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-07',
    topicVi: 'Cảm ơn đã giúp đỡ',
    emoji: '🙏',
    casual: 'Thanks a ton for helping me get that report done! You rock!',
    professional: 'Thank you very much for helping me complete that report. I truly appreciate your support.',
    formal: 'I would like to express my sincere gratitude for your invaluable assistance in obtaining and finalizing the report.',
    swaps: [
      { casual: 'Thanks a ton', professional: 'Thank you very much', formal: 'express my sincere gratitude', ruleVi: 'Cảm ơn thân mật → công thức trang trọng' },
      { casual: 'get ... done', professional: 'complete', formal: 'obtaining and finalizing', ruleVi: 'Động từ đa nghĩa "get" → động từ chính xác' },
      { casual: 'You rock!', professional: 'I truly appreciate your support.', formal: 'your invaluable assistance', ruleVi: 'Khen kiểu bạn bè → ghi nhận chuyên nghiệp' },
    ],
    quizContextVi: 'Nhắn tin cảm ơn cậu bạn thân vừa thức khuya giúp mình sửa bài tập.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-08',
    topicVi: 'Phản đối một đề xuất',
    emoji: '⚖️',
    casual: "Sorry, I don't think that plan is okay — it's got big problems.",
    professional: 'However, I have reservations about this plan, as it presents several major issues.',
    formal: 'However, it is recommended that this proposal be revised, as it exhibits significant limitations.',
    swaps: [
      { casual: "don't think ... is okay", professional: 'have reservations about', formal: 'it is recommended that ... be revised', ruleVi: 'Ý kiến cá nhân → bị động giả định học thuật' },
      { casual: 'big problems', professional: 'several major issues', formal: 'significant limitations', ruleVi: 'Tính từ đơn giản "big" → "significant"' },
    ],
    quizContextVi: 'Góp ý phản biện trong cuộc họp với trưởng phòng về kế hoạch quý tới.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-09',
    topicVi: 'Xin nghỉ ốm',
    emoji: '🤒',
    casual: "Hey boss, I'm super sick today so I can't come in.",
    professional: 'Hi Alex, I am feeling unwell today and will need to take a sick day.',
    formal: 'Dear Mr. Lee, I am writing to formally inform you that I am indisposed today and therefore unable to attend the office.',
    swaps: [
      { casual: 'super sick', professional: 'feeling unwell', formal: 'indisposed', ruleVi: 'Từ cảm thán "super" → diễn đạt lịch sự' },
      { casual: "can't come in", professional: 'will need to take a sick day', formal: 'unable to attend the office', ruleVi: 'Phrasal verb + rút gọn → đầy đủ trang trọng' },
    ],
    quizContextVi: 'Nhắn email cho quản lý trực tiếp buổi sáng để xin nghỉ phép bệnh 1 ngày.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-10',
    topicVi: 'Xin lỗi giao hàng / nộp bài trễ',
    emoji: '⏰',
    casual: "So sorry I'm late with the file! I'll get it to u tonight.",
    professional: 'I apologize for the delay in submitting the file. I will deliver it to you this evening.',
    formal: 'Please accept my apologies for the delayed submission of the document; it will be delivered by this evening.',
    swaps: [
      { casual: "So sorry I'm late", professional: 'I apologize for the delay', formal: 'Please accept my apologies for the delayed submission', ruleVi: 'Danh từ hóa "delay / submission"' },
      { casual: "I'll get it to u", professional: 'I will deliver it to you', formal: 'it will be delivered', ruleVi: 'Chủ động viết tắt → bị động trang trọng' },
    ],
    quizContextVi: 'Gửi email xin lỗi sếp tổng và khách hàng về việc nộp báo cáo chậm 2 giờ.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-11',
    topicVi: 'Mời tham dự sự kiện',
    emoji: '🎉',
    casual: 'Hey everyone! Wanna drop by our launch party next Friday?',
    professional: 'Hello team, we would love to invite you to our product launch event next Friday.',
    formal: 'We are honored to extend a formal invitation to our upcoming product launch ceremony next Friday.',
    swaps: [
      { casual: 'drop by', professional: 'invite you to', formal: 'extend a formal invitation to', ruleVi: 'Phrasal verb thân mật → cụm trang trọng' },
      { casual: 'launch party', professional: 'product launch event', formal: 'product launch ceremony', ruleVi: 'Nâng cấp sắc thái danh từ sự kiện' },
    ],
    quizContextVi: 'Nhắn trên nhóm bạn cùng lớp đại học rủ ghé tiệc sinh nhật cuối tuần.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-12',
    topicVi: 'Đề xuất cải tiến quy trình',
    emoji: '💡',
    casual: 'We should totally check out a better way to handle complaints.',
    professional: 'We should explore a more effective approach to handling customer complaints.',
    formal: 'Therefore, it is strongly recommended that a more efficient procedure be adopted to address client grievances.',
    swaps: [
      { casual: 'totally check out', professional: 'explore', formal: 'it is strongly recommended that ... be adopted', ruleVi: 'Từ cảm thán + phrasal verb → bị động khuyến nghị' },
      { casual: 'handle complaints', professional: 'handling customer complaints', formal: 'address client grievances', ruleVi: 'Nâng cấp động từ & danh từ chuyên ngành' },
    ],
    quizContextVi: 'Viết phần kết luận đề xuất giải pháp trong luận văn thạc sĩ quản trị.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-13',
    topicVi: 'Hỏi xác nhận thông tin',
    emoji: '❓',
    casual: 'Did u get my email? Let me know if everything looks okay!',
    professional: 'Could you please confirm if you received my email and whether everything looks acceptable?',
    formal: 'I would appreciate it if you could confirm receipt of my previous correspondence and verify that all details are acceptable.',
    swaps: [
      { casual: 'Did u get', professional: 'confirm if you received', formal: 'confirm receipt of', ruleVi: 'Câu hỏi trực tiếp → gián tiếp & danh từ hóa' },
      { casual: 'looks okay', professional: 'looks acceptable', formal: 'all details are acceptable', ruleVi: 'Thay "okay" bằng "acceptable"' },
    ],
    quizContextVi: 'Nhắn nhanh cho bạn thân xem cậu ấy đã nhận được ảnh đi chơi chưa.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-14',
    topicVi: 'Nhờ giải thích lại chi tiết',
    emoji: '🧩',
    casual: "Wait, I don't really get part 3 — can u break it down for me?",
    professional: 'Could you please clarify section 3 in a little more detail?',
    formal: 'I would be most grateful if you could provide further clarification regarding the third section.',
    swaps: [
      { casual: "don't really get", professional: 'clarify', formal: 'provide further clarification', ruleVi: 'Khẩu ngữ "get" (= hiểu) → danh từ hóa "clarification"' },
      { casual: 'break it down', professional: 'in a little more detail', formal: 'regarding the third section', ruleVi: 'Phrasal verb → cụm giới từ trang trọng' },
    ],
    quizContextVi: 'Gửi email hỏi đồng nghiệp phòng tài chính làm rõ mục 3 trong bảng dự toán.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-15',
    topicVi: 'Báo kết quả khảo sát tốt',
    emoji: '📊',
    casual: 'Awesome! A lot of users really liked the new update.',
    professional: 'Great news: many users responded very positively to the new update.',
    formal: 'Moreover, empirical feedback indicates that a substantial proportion of users responded favorably to the recent upgrade.',
    swaps: [
      { casual: 'A lot of users', professional: 'many users', formal: 'a substantial proportion of users', ruleVi: 'Lượng từ văn nói → cụm thống kê học thuật' },
      { casual: 'really liked', professional: 'responded very positively to', formal: 'responded favorably to', ruleVi: 'Động từ cảm tính → đánh giá khách quan' },
    ],
    quizContextVi: 'Trình bày kết quả khảo sát dữ liệu trong bài báo nghiên cứu khoa học.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-16',
    topicVi: 'Xin gia hạn deadline',
    emoji: '⏳',
    casual: 'Hey, any chance I can have two extra days? Swamped right now!',
    professional: 'Would it be possible to request a two-day extension due to my current workload?',
    formal: 'I am writing to respectfully request a two-day extension to the submission deadline owing to unforeseen scheduling constraints.',
    swaps: [
      { casual: 'any chance I can have', professional: 'Would it be possible to request', formal: 'respectfully request', ruleVi: 'Khẩu ngữ hỏi thăm → đề nghị chuẩn mực' },
      { casual: 'Swamped right now', professional: 'due to my current workload', formal: 'owing to unforeseen scheduling constraints', ruleVi: 'Slang "swamped" → cấu trúc nguyên nhân trang trọng' },
    ],
    quizContextVi: 'Gửi email cho trưởng nhóm để xin gia hạn thêm 2 ngày cho bản thảo.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-17',
    topicVi: 'Chào mừng thành viên mới',
    emoji: '👋',
    casual: 'Welcome aboard, Linh! So stoked to have u on the crew!',
    professional: 'Welcome to the team, Linh! We are very pleased to have you join us.',
    formal: 'Dear Ms. Linh, on behalf of the department, we extend our warmest welcome upon your appointment to our organization.',
    swaps: [
      { casual: 'So stoked', professional: 'very pleased', formal: 'extend our warmest welcome', ruleVi: 'Slang cảm xúc mạnh → chào đón chuẩn mực' },
      { casual: 'the crew', professional: 'the team', formal: 'our organization', ruleVi: 'Danh từ thân mật → danh từ tổ chức' },
    ],
    quizContextVi: 'Viết tin nhắn chào đón bạn mới vào nhóm câu lạc bộ sinh viên năng động.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-18',
    topicVi: 'Phàn nàn sản phẩm lỗi',
    emoji: '📦',
    casual: "Hey, the speaker I got is totally broken — wanna swap it!",
    professional: 'Hello, the speaker I received arrived damaged, and I would like to request a replacement.',
    formal: 'Dear Sir or Madam, the audio unit delivered on Monday is defective; accordingly, I am requesting a prompt replacement.',
    swaps: [
      { casual: 'got', professional: 'received', formal: 'delivered', ruleVi: 'Động từ "get" → "receive / deliver"' },
      { casual: 'totally broken', professional: 'arrived damaged', formal: 'is defective', ruleVi: 'Từ đời thường → thuật ngữ thương mại' },
      { casual: 'swap it', professional: 'request a replacement', formal: 'requesting a prompt replacement', ruleVi: 'Từ thân mật → danh từ hóa chuẩn mực' },
    ],
    quizContextVi: 'Gửi email hỗ trợ cho cửa hàng điện tử để yêu cầu đổi sản phẩm bị hỏng.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-19',
    topicVi: 'Hủy cuộc hẹn',
    emoji: '🚫',
    casual: "Oops, gotta call off dinner tonight — something popped up!",
    professional: 'Unfortunately, I need to cancel our dinner plans tonight due to an unexpected commitment.',
    formal: 'Regrettably, I must cancel our engagement this evening owing to an unforeseen matter that requires immediate attention.',
    swaps: [
      { casual: 'call off', professional: 'cancel', formal: 'cancel our engagement', ruleVi: 'Phrasal verb → động từ đơn trang trọng' },
      { casual: 'something popped up', professional: 'an unexpected commitment', formal: 'an unforeseen matter', ruleVi: 'Phrasal verb "pop up" → danh từ học thuật' },
    ],
    quizContextVi: 'Nhắn nhanh cho bạn thân báo tối nay bận đột xuất không đi ăn được.',
    quizTargetRegister: 'casual',
  },
  {
    id: 'dj-20',
    topicVi: 'Nhắc tuân thủ quy định bảo mật',
    emoji: '🔒',
    casual: "Don't share ur password with anyone — it's super risky!",
    professional: 'Please ensure that you never share your password with anyone, as it poses a serious security risk.',
    formal: 'Employees are strictly advised not to disclose their credentials to any third party, as doing so constitutes a severe security breach.',
    swaps: [
      { casual: "Don't share", professional: 'never share', formal: 'strictly advised not to disclose', ruleVi: 'Mệnh lệnh trực tiếp → khuyến cáo bị động trang trọng' },
      { casual: 'super risky', professional: 'a serious security risk', formal: 'constitutes a severe security breach', ruleVi: 'Nâng cấp cụm đánh giá mức độ rủi ro' },
    ],
    quizContextVi: 'Soạn điều khoản chính sách an ninh thông tin cho sổ tay nhân viên tập đoàn.',
    quizTargetRegister: 'formal',
  },
  {
    id: 'dj-21',
    topicVi: 'Gửi phản hồi góp ý bài viết',
    emoji: '📝',
    casual: 'Your draft is pretty cool, just cut out the boring intro!',
    professional: 'Your draft is strong overall; I suggest shortening the introduction to make it more engaging.',
    formal: 'The manuscript demonstrates considerable merit; however, it is advisable to condense the introductory section for greater conciseness.',
    swaps: [
      { casual: 'pretty cool', professional: 'strong overall', formal: 'demonstrates considerable merit', ruleVi: 'Khen thân mật → đánh giá học thuật' },
      { casual: 'cut out', professional: 'shortening', formal: 'condense', ruleVi: 'Phrasal verb → động từ súc tích C2' },
    ],
    quizContextVi: 'Viết nhận xét đồng nghiệp (peer review) cho bài viết blog công ty.',
    quizTargetRegister: 'professional',
  },
  {
    id: 'dj-22',
    topicVi: 'Kết luận tác động biến đổi khí hậu',
    emoji: '🌍',
    casual: "If we don't act fast, things are gonna get way worse.",
    professional: 'If we do not take prompt action, the situation will worsen considerably.',
    formal: 'Therefore, unless decisive measures are implemented immediately, environmental conditions will deteriorate substantially.',
    swaps: [
      { casual: "If we don't act fast", professional: 'If we do not take prompt action', formal: 'unless decisive measures are implemented immediately', ruleVi: 'Câu điều kiện phủ định → "unless" + bị động C2' },
      { casual: 'get way worse', professional: 'worsen considerably', formal: 'deteriorate substantially', ruleVi: 'Cụm khẩu ngữ → động từ & trạng từ học thuật' },
    ],
    quizContextVi: 'Viết câu kết luận cho bài tiểu luận đại học môn Môi trường.',
    quizTargetRegister: 'formal',
  },
];

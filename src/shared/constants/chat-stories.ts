export interface ChatHighlightedTerm {
  term: string;
  ipa: string;
  noteVi: string;
}

export interface ChatStoryParticipant {
  id: string;
  name: string;
  avatarEmoji: string;
  side: 'left' | 'right';
  bubbleColorClass: string;
  /** Distinct Web Speech pitch so each character sounds different */
  voicePitch: number;
}

export interface ChatBubbleMessage {
  id: string;
  senderId: string;
  text: string;
  formalVersion: string;
  meaningVi: string;
  emoji: string;
  highlightedTerms: ChatHighlightedTerm[];
}

export interface ChatStoryQuizQuestion {
  id: string;
  questionVi: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanationVi: string;
}

export interface ChatStory {
  id: string;
  titleVi: string;
  subtitleEn: string;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1';
  coverEmoji: string;
  groupName: string;
  readMinutes: number;
  participants: ChatStoryParticipant[];
  messages: ChatBubbleMessage[];
  quiz: ChatStoryQuizQuestion[];
}

export const CHAT_STORIES: ChatStory[] = [
  // =========================================================================
  // 1. SỰ CỐ ZOOM CÔNG SỞ (B1) — 13 bubbles
  // =========================================================================
  {
    id: 'story-zoom-mishap',
    titleVi: 'Sự cố Zoom công sở',
    subtitleEn: 'The Unmuted Mic Incident',
    cefrLevel: 'B1',
    coverEmoji: '💻',
    groupName: 'Team Marketing 🔥 (3)',
    readMinutes: 2,
    participants: [
      { id: 'maya', name: 'Maya', avatarEmoji: '👩‍💻', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.18 },
      { id: 'leo', name: 'Leo', avatarEmoji: '🧑‍🎨', side: 'right', bubbleColorClass: 'bg-indigo-600/90 border-indigo-400/40 text-white', voicePitch: 0.88 },
    ],
    messages: [
      {
        id: 'zm-1', senderId: 'maya', emoji: '😱',
        text: 'OMG Leo!! Mute ur mic asap!!',
        formalVersion: 'Leo, please mute your microphone as soon as possible.',
        meaningVi: 'Trời ơi Leo!! Tắt mic ngay lập tức đi!!',
        highlightedTerms: [{ term: 'asap', ipa: '/ˌeɪ.es.eɪˈpiː/', noteVi: 'Viết tắt của "as soon as possible" (càng sớm càng tốt).' }],
      },
      {
        id: 'zm-2', senderId: 'leo', emoji: '🤔',
        text: 'Wait what? I thought I was muted tbh.',
        formalVersion: 'Excuse me? To be honest, I believed my microphone was muted.',
        meaningVi: 'Khoan gì cơ? Thật lòng tôi cứ tưởng mình tắt mic rồi chứ.',
        highlightedTerms: [{ term: 'tbh', ipa: '/ˌtiː.biːˈeɪtʃ/', noteVi: 'To be honest — thành thật mà nói.' }],
      },
      {
        id: 'zm-3', senderId: 'maya', emoji: '🙈',
        text: 'Nope! Everyone just heard u singing Taylor Swift loudly!',
        formalVersion: 'No, everyone in the call just heard you singing loudly.',
        meaningVi: 'Không hề! Cả phòng vừa nghe ông hát Taylor Swift ầm ĩ luôn!',
        highlightedTerms: [{ term: 'Nope', ipa: '/noʊp/', noteVi: 'Cách nói thân mật của "No".' }],
      },
      {
        id: 'zm-4', senderId: 'leo', emoji: '😳',
        text: 'Oops! Did the VP hear it too?!',
        formalVersion: 'I apologize — did the Vice President hear that as well?',
        meaningVi: 'Ối trời! Phó giám đốc cũng nghe thấy luôn hả?!',
        highlightedTerms: [{ term: 'Oops!', ipa: '/uːps/', noteVi: 'Thán từ khi lỡ gây ra sai sót nhỏ.' }],
      },
      {
        id: 'zm-5', senderId: 'maya', emoji: '😂',
        text: 'Yep, she literally froze mid-sentence. Kinda hilarious imo!',
        formalVersion: 'Yes, she paused mid-sentence. In my opinion, it was rather amusing.',
        meaningVi: 'Chuẩn luôn, sếp đơ ngang câu luôn. Theo tôi thì hơi bị buồn cười!',
        highlightedTerms: [
          { term: 'kinda', ipa: '/ˈkaɪn.də/', noteVi: 'Kind of — hơi hơi, có phần.' },
          { term: 'imo', ipa: '/ˌaɪ.emˈoʊ/', noteVi: 'In my opinion — theo ý kiến của tôi.' },
        ],
      },
      {
        id: 'zm-6', senderId: 'leo', emoji: '😩',
        text: 'Ugh! I wanna disappear into the floor right now.',
        formalVersion: 'This is terribly embarrassing; I wish I could vanish immediately.',
        meaningVi: 'Trời đất ơi! Tôi chỉ muốn độn thổ ngay lúc này thôi.',
        highlightedTerms: [
          { term: 'Ugh!', ipa: '/ʌɡ/', noteVi: 'Thán từ biểu lộ sự ngao ngán, bực bội.' },
          { term: 'wanna', ipa: '/ˈwɑː.nə/', noteVi: 'Want to — muốn.' },
        ],
      },
      {
        id: 'zm-7', senderId: 'maya', emoji: '☕',
        text: 'Chill! Btw, she actually smiled and said u hit the high note.',
        formalVersion: 'Please relax. By the way, she actually smiled and complimented your high note.',
        meaningVi: 'Bình tĩnh! À nhân tiện, sếp thật ra cười tươi và bảo ông lên nốt cao chuẩn đấy.',
        highlightedTerms: [{ term: 'btw', ipa: '/ˌbiː.tiːˈdʌb.əl.juː/', noteVi: 'By the way — nhân tiện.' }],
      },
      {
        id: 'zm-8', senderId: 'leo', emoji: '😮‍💨',
        text: 'Phew! Wait, is she gonna bring it up in the Q&A?',
        formalVersion: 'What a relief! Do you think she is going to mention it during the Q&A session?',
        meaningVi: 'Phù may quá! Khoan, sếp có định nhắc vụ đó trong phần hỏi đáp không?',
        highlightedTerms: [
          { term: 'Phew!', ipa: '/fjuː/', noteVi: 'Thán từ thở phào nhẹ nhõm.' },
          { term: 'gonna', ipa: '/ˈɡʌn.ə/', noteVi: 'Going to — sắp sửa.' },
        ],
      },
      {
        id: 'zm-9', senderId: 'maya', emoji: '🎤',
        text: 'Brb, she just typed in the public chat: "Encore after the slides?"',
        formalVersion: 'Please wait a moment; she has just written in the main chat asking for an encore.',
        meaningVi: 'Chờ xíu nhé, sếp vừa nhắn lên khung chat chung: "Hát thêm bài nữa sau slide nhé?"',
        highlightedTerms: [{ term: 'brb', ipa: '/ˌbiː.ɑːrˈbiː/', noteVi: 'Be right back — quay lại ngay.' }],
      },
      {
        id: 'zm-10', senderId: 'leo', emoji: '🤣',
        text: 'Wow, best boss ever! At least everyone woke up.',
        formalVersion: 'That is remarkable — she is a wonderful manager, and everyone became alert.',
        meaningVi: 'Chà, sếp tuyệt vời nhất hệ mặt trời! Ít ra cả phòng tỉnh ngủ hẳn.',
        highlightedTerms: [{ term: 'Wow', ipa: '/waʊ/', noteVi: 'Thán từ trầm trồ ngạc nhiên.' }],
      },
      {
        id: 'zm-11', senderId: 'maya', emoji: '👀',
        text: 'True! Next time double-check that red mic icon before karaoke!',
        formalVersion: 'Indeed. Next time, please verify that your microphone is muted before singing.',
        meaningVi: 'Chuẩn! Lần sau nhớ kiểm tra kỹ biểu tượng mic đỏ trước khi mở karaoke nhé!',
        highlightedTerms: [{ term: 'double-check', ipa: '/ˌdʌb.əlˈtʃek/', noteVi: 'Kiểm tra kỹ lại lần hai.' }],
      },
      {
        id: 'zm-12', senderId: 'leo', emoji: '🤝',
        text: 'Deal! I owe u a giant iced latte for saving me.',
        formalVersion: 'Agreed. I owe you an iced latte in appreciation for warning me.',
        meaningVi: 'Chốt kèo! Tôi nợ bà một ly latte đá khổng lồ vì đã cứu nguy.',
        highlightedTerms: [{ term: 'owe someone', ipa: '/oʊ/', noteVi: 'Nợ ai đó một ân tình / món quà.' }],
      },
    ],
    quiz: [
      {
        id: 'zm-q1',
        questionVi: 'Chuyện gì đã xảy ra với Leo trong cuộc họp Zoom?',
        options: ['Leo ngủ quên trên camera', 'Leo quên tắt mic và hát rất to', 'Leo chia sẻ nhầm màn hình game'],
        correctIndex: 1,
        explanationVi: 'Maya báo "Everyone just heard u singing Taylor Swift loudly!" vì Leo quên tắt mic.',
      },
      {
        id: 'zm-q2',
        questionVi: 'Thái độ của Phó giám đốc (VP) trước sự cố này thế nào?',
        options: ['Rất tức giận và đuổi Leo khỏi họp', 'Bật cười và đùa xin hát thêm bài nữa', 'Tắt Zoom ngay lập tức'],
        correctIndex: 1,
        explanationVi: 'Sếp mỉm cười khen nốt cao và nhắn đùa "Encore after the slides?".',
      },
    ],
  },

  // =========================================================================
  // 2. CHIẾC BÁNH TRONG TỦ LẠNH VĂN PHÒNG (A2) — 12 bubbles
  // =========================================================================
  {
    id: 'story-office-cake',
    titleVi: 'Chiếc bánh trong tủ lạnh văn phòng',
    subtitleEn: 'The Missing Tiramisu Mystery',
    cefrLevel: 'A2',
    coverEmoji: '🍰',
    groupName: 'Bếp Chung Tầng 5 🍰',
    readMinutes: 2,
    participants: [
      { id: 'linh', name: 'Linh', avatarEmoji: '👩', side: 'right', bubbleColorClass: 'bg-emerald-600/90 border-emerald-400/40 text-white', voicePitch: 1.15 },
      { id: 'ben', name: 'Ben', avatarEmoji: '🧔', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 0.85 },
    ],
    messages: [
      {
        id: 'oc-1', senderId: 'linh', emoji: '😠',
        text: 'Hey guys, who ate my tiramisu from the office fridge?!',
        formalVersion: 'Hello everyone, may I ask who consumed my tiramisu from the shared refrigerator?',
        meaningVi: 'Mọi người ơi, ai đã ăn mất miếng bánh tiramisu của mình trong tủ lạnh thế?!',
        highlightedTerms: [{ term: 'fridge', ipa: '/frɪdʒ/', noteVi: 'Cách gọi ngắn thông dụng của "refrigerator".' }],
      },
      {
        id: 'oc-2', senderId: 'ben', emoji: '😬',
        text: 'Uh-oh... Was it in a clear box with a yellow sticky note?',
        formalVersion: 'Oh dear — was it stored in a transparent container with a yellow label?',
        meaningVi: 'Ối dồi ôi... Có phải nó nằm trong hộp nhựa trong dán giấy nhớ màu vàng không?',
        highlightedTerms: [{ term: 'Uh-oh', ipa: '/ˈʌʔ.oʊ/', noteVi: 'Thán từ báo hiệu sắp có rắc rối.' }],
      },
      {
        id: 'oc-3', senderId: 'linh', emoji: '🧐',
        text: 'YES! The note literally said "DO NOT TOUCH"!',
        formalVersion: 'Yes, the label explicitly stated not to touch it.',
        meaningVi: 'ĐÚNG RỒI! Tờ giấy ghi rõ mồn một "CẤM ĐỘNG VÀO" mà!',
        highlightedTerms: [{ term: 'literally', ipa: '/ˈlɪt.ər.əl.i/', noteVi: 'Theo đúng nghĩa đen, rõ ràng rành mạch.' }],
      },
      {
        id: 'oc-4', senderId: 'ben', emoji: '😅',
        text: 'Oops! I kinda thought it was leftover cake from Friday!',
        formalVersion: 'I apologize; I mistakenly assumed it was remaining cake from Friday.',
        meaningVi: 'Ối! Tớ hơi tưởng nhầm đó là bánh thừa từ tiệc thứ Sáu!',
        highlightedTerms: [{ term: 'leftover', ipa: '/ˈleftˌoʊ.vər/', noteVi: 'Thức ăn thừa sau bữa tiệc.' }],
      },
      {
        id: 'oc-5', senderId: 'linh', emoji: '😑',
        text: 'Seriously?! Wait — how did it taste btw?',
        formalVersion: 'Are you serious? By the way, how did it taste?',
        meaningVi: 'Thật luôn hả?! Mà khoan — nhân tiện, ăn thấy vị sao?',
        highlightedTerms: [{ term: 'Seriously?!', ipa: '/ˈsɪr.i.əs.li/', noteVi: 'Thật không đấy?! (ngạc nhiên / không tin nổi).' }],
      },
      {
        id: 'oc-6', senderId: 'ben', emoji: '🤢',
        text: 'Yuck! Tbh it tasted super salty, like soy sauce?!',
        formalVersion: 'How unpleasant! To be honest, it tasted extraordinarily salty, almost like soy sauce.',
        meaningVi: 'Eo ôi ghê quá! Nói thật vị nó mặn chát như nước tương ấy?!',
        highlightedTerms: [{ term: 'Yuck!', ipa: '/jʌk/', noteVi: 'Thán từ chê đồ ăn dở hoặc ghê miệng.' }],
      },
      {
        id: 'oc-7', senderId: 'linh', emoji: '😈',
        text: 'Haha! Because I accidentally used salt instead of sugar when baking it!',
        formalVersion: 'That is because I inadvertently used salt rather than sugar while preparing it.',
        meaningVi: 'Haha! Tại lúc nướng mình cho nhầm muối thay vì đường đấy!',
        highlightedTerms: [{ term: 'instead of', ipa: '/ɪnˈsted əv/', noteVi: 'Thay vì.' }],
      },
      {
        id: 'oc-8', senderId: 'ben', emoji: '😱',
        text: 'Whoa!! Wait why did u even put it in the fridge then?!',
        formalVersion: 'Goodness! Why did you place it in the refrigerator in that case?',
        meaningVi: 'Trời ơi!! Thế sao bà còn cất nó vào tủ lạnh làm gì?!',
        highlightedTerms: [{ term: 'Whoa!', ipa: '/woʊ/', noteVi: 'Thán từ sửng sốt, choáng váng.' }],
      },
      {
        id: 'oc-9', senderId: 'linh', emoji: '🕵️‍♀️',
        text: 'To catch the office fridge thief! And imo it worked like magic.',
        formalVersion: 'To identify the individual taking food from the refrigerator — in my opinion, it succeeded.',
        meaningVi: 'Để bắt tận tay thủ phạm hay ăn vụng tủ lạnh! Và theo mình thì hiệu nghiệm như phép màu.',
        highlightedTerms: [{ term: 'like magic', ipa: '/laɪk ˈmædʒ.ɪk/', noteVi: 'Hiệu nghiệm ngay lập tức như phép màu.' }],
      },
      {
        id: 'oc-10', senderId: 'ben', emoji: '💧',
        text: 'Brb, gotta drink two liters of water asap!',
        formalVersion: 'Excuse me for a moment; I must drink water immediately.',
        meaningVi: 'Chờ xíu nha, phải đi uống ngay 2 lít nước gấp!',
        highlightedTerms: [{ term: 'gotta', ipa: '/ˈɡɑː.tə/', noteVi: 'Got to / Have to — phải làm gì đó.' }],
      },
      {
        id: 'oc-11', senderId: 'linh', emoji: '🧁',
        text: 'No worries, I brought a REAL sweet one at my desk. Wanna slice?',
        formalVersion: 'Do not worry; I have a genuinely sweet cake at my desk. Would you like a piece?',
        meaningVi: 'Đừng lo, mình có để một chiếc bánh ngọt THẬT ở bàn làm việc. Muốn ăn 1 miếng không?',
        highlightedTerms: [{ term: 'No worries', ipa: '/noʊ ˈwɜːr.iz/', noteVi: 'Không sao đâu / Đừng bận tâm.' }],
      },
      {
        id: 'oc-12', senderId: 'ben', emoji: '🙏',
        text: 'Phew! Promise I will never steal lunch again!',
        formalVersion: 'What a relief! I promise never to take anyone else’s lunch again.',
        meaningVi: 'Phù may quá! Hứa từ nay không bao giờ ăn nhầm bữa trưa của ai nữa!',
        highlightedTerms: [{ term: 'Promise', ipa: '/ˈprɑː.mɪs/', noteVi: 'Hứa chắc chắn.' }],
      },
    ],
    quiz: [
      {
        id: 'oc-q1',
        questionVi: 'Tại sao chiếc bánh tiramisu trong tủ lạnh lại mặn chát?',
        options: ['Vì tủ lạnh bị hỏng', 'Vì Linh nướng nhầm muối thay đường và dùng để bẫy kẻ ăn vụng', 'Vì Ben tự đổ nước tương vào'],
        correctIndex: 1,
        explanationVi: 'Linh giải thích đã lỡ dùng muối thay đường và cố ý đặt bẫy bắt thủ phạm ăn vụng tủ lạnh.',
      },
      {
        id: 'oc-q2',
        questionVi: 'Thán từ "Yuck!" trong truyện diễn đạt cảm xúc gì?',
        options: ['Khen món ăn tuyệt hảo', 'Chê món ăn có vị ghê/khó chịu', 'Thở phào nhẹ nhõm'],
        correctIndex: 1,
        explanationVi: '"Yuck!" dùng khi nếm hoặc thấy thứ gì đó rất khó chịu/dở tệ.',
      },
    ],
  },

  // =========================================================================
  // 3. GROUP CHAT ĐI TRỄ SÂN BAY (B1) — 12 bubbles
  // =========================================================================
  {
    id: 'story-airport-rush',
    titleVi: 'Group chat đi trễ sân bay',
    subtitleEn: 'Boarding Gate 14B Sprint',
    cefrLevel: 'B1',
    coverEmoji: '✈️',
    groupName: 'Da Nang Trip 🌴 (3)',
    readMinutes: 2,
    participants: [
      { id: 'an', name: 'An', avatarEmoji: '🧳', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.12 },
      { id: 'minh', name: 'Minh', avatarEmoji: '🏃', side: 'right', bubbleColorClass: 'bg-sky-600/90 border-sky-400/40 text-white', voicePitch: 0.9 },
    ],
    messages: [
      {
        id: 'ar-1', senderId: 'an', emoji: '🚨',
        text: 'Minh!! Where r u?! Boarding starts in 15 mins!!',
        formalVersion: 'Minh, where are you currently? Boarding commences in fifteen minutes.',
        meaningVi: 'Minh ơi!! Đang ở đâu rồi?! 15 phút nữa lên máy bay rồi đó!!',
        highlightedTerms: [{ term: 'Boarding', ipa: '/ˈbɔːr.dɪŋ/', noteVi: 'Thủ tục lên máy bay tại cửa khởi hành.' }],
      },
      {
        id: 'ar-2', senderId: 'minh', emoji: '🚕',
        text: 'Ugh! Stuck in traffic near the bridge! Gonna sprint once I drop off!',
        formalVersion: 'Unfortunately, I am delayed in traffic near the bridge and will hurry upon arrival.',
        meaningVi: 'Chán quá! Đang kẹt xe ngay gần cầu! Xuống xe là chạy nước rút luôn!',
        highlightedTerms: [{ term: 'sprint', ipa: '/sprɪnt/', noteVi: 'Chạy nước rút hết tốc lực.' }],
      },
      {
        id: 'ar-3', senderId: 'an', emoji: '🛂',
        text: 'Security line is kinda short today, thank goodness. Checked in online yet?',
        formalVersion: 'The security queue is relatively short today. Have you completed online check-in?',
        meaningVi: 'Hàng soi chiếu hôm nay khá ngắn, may quá. Ông check-in online chưa?',
        highlightedTerms: [{ term: 'thank goodness', ipa: '/θæŋk ˈɡʊd.nəs/', noteVi: 'Ơn trời, may quá.' }],
      },
      {
        id: 'ar-4', senderId: 'minh', emoji: '📱',
        text: 'Yep! QR code ready and carry-on only, no checked bag.',
        formalVersion: 'Yes, my boarding pass is prepared and I am traveling with carry-on luggage only.',
        meaningVi: 'Rồi! Mã QR sẵn sàng và chỉ mang hành lý xách tay, không ký gửi.',
        highlightedTerms: [{ term: 'carry-on', ipa: '/ˈkær.i.ɑːn/', noteVi: 'Hành lý xách tay mang lên cabin.' }],
      },
      {
        id: 'ar-5', senderId: 'an', emoji: '📢',
        text: 'Whoa, Gate changed from 12A to 14B! Go right after security!',
        formalVersion: 'Attention: the departure gate has been relocated from 12A to 14B; turn right past security.',
        meaningVi: 'Khoan đã, đổi cửa từ 12A sang 14B rồi! Qua soi chiếu rẽ phải ngay nhé!',
        highlightedTerms: [{ term: 'Gate', ipa: '/ɡeɪt/', noteVi: 'Cửa ra máy bay ở sân bay.' }],
      },
      {
        id: 'ar-6', senderId: 'minh', emoji: '💨',
        text: 'Got it! Just passed security — oops, forgot to tie my shoelace!',
        formalVersion: 'Understood. I have cleared security, though I inadvertently left my shoelace untied.',
        meaningVi: 'Đã rõ! Vừa qua soi chiếu — ối, quên buộc dây giày mất tiêu!',
        highlightedTerms: [{ term: 'cleared security', ipa: '/klɪrd sɪˈkjʊr.ə.ti/', noteVi: 'Đi qua xong cửa kiểm tra an ninh.' }],
      },
      {
        id: 'ar-7', senderId: 'an', emoji: '⏰',
        text: 'Final call is on the screen! Run asap!!',
        formalVersion: 'The final boarding call is displayed; please proceed immediately.',
        meaningVi: 'Màn hình hiện thông báo gọi lần cuối rồi! Chạy gấp lên!!',
        highlightedTerms: [{ term: 'Final call', ipa: '/ˈfaɪ.nəl kɔːl/', noteVi: 'Thông báo gọi khách lên máy bay lần cuối.' }],
      },
      {
        id: 'ar-8', senderId: 'minh', emoji: '👀',
        text: 'I see u waving!! Holding my shoes like a maniac haha!',
        formalVersion: 'I can see you waving at the gate while I hurry toward you.',
        meaningVi: 'Thấy bà đang vẫy tay rồi!! Tay cầm giày chạy như phim hài luôn haha!',
        highlightedTerms: [{ term: 'waving', ipa: '/ˈweɪ.vɪŋ/', noteVi: 'Vẫy tay ra hiệu.' }],
      },
      {
        id: 'ar-9', senderId: 'an', emoji: '🎫',
        text: 'Phew!! Made it with 90 seconds left! Never doing this again tbh.',
        formalVersion: 'What a relief — we boarded with ninety seconds remaining. Honestly, let us avoid this in the future.',
        meaningVi: 'Phù!! Kịp đúng còn 90 giây! Thật lòng không bao giờ dám mạo hiểm thế này nữa.',
        highlightedTerms: [{ term: 'Made it', ipa: '/meɪd ɪt/', noteVi: 'Kịp giờ / xoay xở thành công.' }],
      },
      {
        id: 'ar-10', senderId: 'minh', emoji: '🏖️',
        text: 'Alas, my dignity is gone, but at least we are on the plane!',
        formalVersion: 'Regrettably, I felt quite embarrassed, yet at least we have successfully boarded.',
        meaningVi: 'Than ôi, hình tượng bay sạch rồi, nhưng ít ra tụi mình đã yên vị trên máy bay!',
        highlightedTerms: [{ term: 'Alas', ipa: '/əˈlæs/', noteVi: 'Thán từ hài hước/trang trọng nghĩa là "Than ôi / Tiếc thay".' }],
      },
      {
        id: 'ar-11', senderId: 'an', emoji: '✈️',
        text: 'Airplane mode on! See u in Da Nang in 1 hour!',
        formalVersion: 'Switching to airplane mode now; see you upon arrival in Da Nang.',
        meaningVi: 'Bật chế độ máy bay đây! Hẹn gặp ở Đà Nẵng sau 1 tiếng nhé!',
        highlightedTerms: [{ term: 'Airplane mode', ipa: '/ˈer.pleɪn moʊd/', noteVi: 'Chế độ máy bay trên điện thoại.' }],
      },
      {
        id: 'ar-12', senderId: 'minh', emoji: '🌴',
        text: 'Seat 14C — window view! Best trip already imo!',
        formalVersion: 'I have a window seat at 14C; in my opinion, this trip is already off to a great start.',
        meaningVi: 'Ghế 14C — view cửa sổ luôn! Theo mình thì chuyến đi đã quá tuyệt rồi!',
        highlightedTerms: [{ term: 'window view', ipa: '/ˈwɪn.doʊ vjuː/', noteVi: 'Chỗ ngồi ngắm cảnh cạnh cửa sổ.' }],
      },
    ],
    quiz: [
      {
        id: 'ar-q1',
        questionVi: 'Nhờ đâu mà Minh vẫn kịp lên máy bay dù bị kẹt xe?',
        options: ['Chuyến bay bị hoãn 2 tiếng', 'Minh đã check-in online, chỉ có hành lý xách tay và hàng soi chiếu ngắn', 'Hãng bay mở thêm cửa riêng'],
        correctIndex: 1,
        explanationVi: 'Minh có sẵn mã QR, chỉ mang carry-on và An báo hàng an ninh hôm đó ngắn.',
      },
      {
        id: 'ar-q2',
        questionVi: 'Cụm "Final call" ở sân bay có nghĩa là gì?',
        options: ['Cuộc gọi điện thoại cuối cùng', 'Thông báo gọi hành khách ra cửa lên máy bay lần cuối', 'Giờ hạ cánh dự kiến'],
        correctIndex: 1,
        explanationVi: '"Final call" là thông báo khẩn cuối cùng trước khi đóng cửa máy bay.',
      },
    ],
  },

  // =========================================================================
  // 4. BÍ ẨN CHÌA KHÓA CĂN HỘ (A2) — 12 bubbles
  // =========================================================================
  {
    id: 'story-missing-keys',
    titleVi: 'Bí ẩn chìa khóa căn hộ',
    subtitleEn: 'Locked Out at 9 PM',
    cefrLevel: 'A2',
    coverEmoji: '🔑',
    groupName: 'Roommates 402 🏠',
    readMinutes: 2,
    participants: [
      { id: 'nam', name: 'Nam', avatarEmoji: '🧑', side: 'right', bubbleColorClass: 'bg-purple-600/90 border-purple-400/40 text-white', voicePitch: 0.92 },
      { id: 'kate', name: 'Kate', avatarEmoji: '👩', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.18 },
    ],
    messages: [
      { id: 'mk-1', senderId: 'nam', emoji: '😰', text: 'Hey Kate, r u home? I kinda locked myself out...', formalVersion: 'Hello Kate, are you at home? I accidentally locked myself outside.', meaningVi: 'Kate ơi cậu ở nhà không? Tớ hơi bị tự khóa mình ngoài cửa rồi...', highlightedTerms: [{ term: 'locked myself out', ipa: '/lɑːkt maɪˈself aʊt/', noteVi: 'Quên chìa trong nhà và bị khóa trái ngoài cửa.' }] },
      { id: 'mk-2', senderId: 'kate', emoji: '🛍️', text: 'Oops! I am at the grocery store rn! Back in 15 mins.', formalVersion: 'Oh dear, I am currently at the supermarket and will return in fifteen minutes.', meaningVi: 'Ối! Tớ đang ở siêu thị ngay lúc này! 15 phút nữa mới về.', highlightedTerms: [{ term: 'rn', ipa: '/raɪt naʊ/', noteVi: 'Viết tắt của "right now" (ngay bây giờ).' }] },
      { id: 'mk-3', senderId: 'nam', emoji: '🤦', text: 'Ugh, my phone battery is at 4% too!', formalVersion: 'How frustrating; my telephone battery is also down to four percent.', meaningVi: 'Chán ghê, pin điện thoại tớ còn đúng 4% nữa chứ!', highlightedTerms: [{ term: 'battery', ipa: '/ˈbæt.ər.i/', noteVi: 'Pin điện thoại.' }] },
      { id: 'mk-4', senderId: 'kate', emoji: '💡', text: 'Wait — check the spare key under the blue cactus pot!', formalVersion: 'Wait a moment; please check the duplicate key beneath the blue plant pot.', meaningVi: 'Khoan — tìm chiếc chìa dự phòng dưới chậu xương rồng xanh đi!', highlightedTerms: [{ term: 'spare key', ipa: '/sper kiː/', noteVi: 'Chìa khóa dự phòng.' }] },
      { id: 'mk-5', senderId: 'nam', emoji: '🌵', text: 'Ouch!! Just poked my finger — no key under there!', formalVersion: 'Ow! I pricked my finger, and there is no key underneath.', meaningVi: 'Ái!! Vừa bị gai đâm tay — chẳng có chìa nào ở dưới cả!', highlightedTerms: [{ term: 'Ouch!', ipa: '/aʊtʃ/', noteVi: 'Thán từ kêu đau bất ngờ.' }] },
      { id: 'mk-6', senderId: 'kate', emoji: '🤔', text: 'Whoa, really? Did u check ur jacket pocket btw?', formalVersion: 'Really? By the way, have you checked your coat pocket?', meaningVi: 'Ủa thật hả? Nhân tiện cậu sờ kỹ túi áo khoác chưa?', highlightedTerms: [{ term: 'pocket', ipa: '/ˈpɑː.kɪt/', noteVi: 'Túi áo / túi quần.' }] },
      { id: 'mk-7', senderId: 'nam', emoji: '🧥', text: 'Checked all four pockets! Just receipts and a melted mint. Yuck!', formalVersion: 'I checked every pocket and found only receipts and a melted sweet.', meaningVi: 'Lục cả 4 túi rồi! Toàn hóa đơn với viên kẹo bạc hà chảy nước. Ghê quá!', highlightedTerms: [{ term: 'receipts', ipa: '/rɪˈsiːts/', noteVi: 'Hóa đơn mua hàng (chữ "p" câm!).' }] },
      { id: 'mk-8', senderId: 'kate', emoji: '🕵️', text: 'Brb, checking my bag... OMG the spare key is in MY purse!', formalVersion: 'One moment please — I have discovered the spare key inside my handbag.', meaningVi: 'Chờ xíu kiểm tra túi... Trời ơi chìa dự phòng nằm trong ví TỚ!', highlightedTerms: [{ term: 'purse', ipa: '/pɜːrs/', noteVi: 'Ví / túi xách nhỏ.' }] },
      { id: 'mk-9', senderId: 'nam', emoji: '😅', text: 'Haha wait — look down at the doormat? No, wait... MY KEYS ARE IN THE LOCK!', formalVersion: 'Wait a second — I have just noticed my keys are still inserted in the lock!', meaningVi: 'Haha khoan — nhìn xuống thảm cửa? Không, khoan... CHÌA CỦA TỚ ĐANG CẮM SẴN TRÊN Ổ KHÓA!', highlightedTerms: [{ term: 'in the lock', ipa: '/ɪn ðə lɑːk/', noteVi: 'Đang cắm ngay trên ổ khóa cửa.' }] },
      { id: 'mk-10', senderId: 'kate', emoji: '🤣', text: 'NO WAY!! You stood outside an unlocked door for 10 mins?!', formalVersion: 'Unbelievable! You remained outside an unlocked entrance for ten minutes?', meaningVi: 'KHÔNG THỂ TIN NỔI!! Cậu đứng ngoài cánh cửa cắm sẵn chìa suốt 10 phút luôn á?!', highlightedTerms: [{ term: 'NO WAY!', ipa: '/noʊ weɪ/', noteVi: 'Không đời nào / Không thể tin nổi!' }] },
      { id: 'mk-11', senderId: 'nam', emoji: '🙈', text: 'Phew! Tbh I desperately need coffee tomorrow morning.', formalVersion: 'What a relief! To be honest, I urgently need coffee tomorrow morning.', meaningVi: 'Phù! Thật lòng sáng mai tớ cần gấp một ly cà phê tỉnh táo.', highlightedTerms: [{ term: 'desperately', ipa: '/ˈdes.pər.ət.li/', noteVi: 'Cực kỳ, vô cùng (cần thiết).' }] },
      { id: 'mk-12', senderId: 'kate', emoji: '🍩', text: 'Gonna bring donuts home to celebrate ur detective skills!', formalVersion: 'I am going to bring doughnuts home to celebrate your investigative efforts.', meaningVi: 'Sắp mang bánh donut về ăn mừng tài thám tử của cậu đây!', highlightedTerms: [{ term: 'detective skills', ipa: '/dɪˈtek.tɪv skɪlz/', noteVi: 'Kỹ năng suy luận thám tử (nói đùa).' }] },
    ],
    quiz: [
      {
        id: 'mk-q1',
        questionVi: 'Cuối cùng chìa khóa của Nam thực sự ở đâu?',
        options: ['Dưới chậu xương rồng xanh', 'Trong túi áo khoác cùng hóa đơn', 'Cắm sẵn ngay trên ổ khóa cửa'],
        correctIndex: 2,
        explanationVi: 'Nam phát hiện ra "MY KEYS ARE IN THE LOCK!" sau khi lục khắp nơi.',
      },
      {
        id: 'mk-q2',
        questionVi: 'Từ "receipts" (hóa đơn) có chữ cái nào bị câm khi phát âm?',
        options: ['Chữ "p" (/rɪˈsiːts/)', 'Chữ "c"', 'Chữ "t"'],
        correctIndex: 0,
        explanationVi: 'Chữ "p" trong "receipt" hoàn toàn câm — đọc là /rɪˈsiːt/.',
      },
    ],
  },

  // =========================================================================
  // 5. GỌI NHẦM NGƯỜI YÊU CŨ (B2) — 12 bubbles
  // =========================================================================
  {
    id: 'story-wrong-call',
    titleVi: 'Gọi nhầm người yêu cũ',
    subtitleEn: 'The 11 PM Pocket Dial',
    cefrLevel: 'B2',
    coverEmoji: '📱',
    groupName: 'Bestie Emergency 🆘',
    readMinutes: 2,
    participants: [
      { id: 'chloe', name: 'Chloe', avatarEmoji: '👩', side: 'right', bubbleColorClass: 'bg-rose-600/90 border-rose-400/40 text-white', voicePitch: 1.18 },
      { id: 'sam', name: 'Sam', avatarEmoji: '🧑‍🎤', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 0.9 },
    ],
    messages: [
      { id: 'wc-1', senderId: 'chloe', emoji: '💀', text: 'Sam!! SOS!! I just pocket-dialed my ex from 2 years ago!!', formalVersion: 'Sam, I need urgent advice: I inadvertently telephoned my former partner from two years ago.', meaningVi: 'Sam ơi!! Cấp cứu!! Tớ vừa lỡ bấm nhầm gọi cho người yêu cũ từ 2 năm trước!!', highlightedTerms: [{ term: 'pocket-dialed', ipa: '/ˈpɑː.kɪt daɪəld/', noteVi: 'Lỡ chạm màn hình trong túi quần/túi xách gọi nhầm.' }] },
      { id: 'wc-2', senderId: 'sam', emoji: '😳', text: 'Whoa! Did u hang up before it rang?!', formalVersion: 'Goodness — did you disconnect the call before it rang?', meaningVi: 'Ối! Cậu có kịp cúp máy trước khi đổ chuông không?!', highlightedTerms: [{ term: 'hang up', ipa: '/hæŋ ʌp/', noteVi: 'Cúp máy điện thoại.' }] },
      { id: 'wc-3', senderId: 'chloe', emoji: '😭', text: 'Alas, no! It rang twice AND he actually texted back "Hey, everything okay?"', formalVersion: 'Regrettably, no; it rang twice and he subsequently messaged asking if everything was alright.', meaningVi: 'Than ôi, không kịp! Đổ tận 2 hồi chuông VÀ ảnh còn nhắn lại "Này, ổn cả chứ?"', highlightedTerms: [{ term: 'Alas', ipa: '/əˈlæs/', noteVi: 'Than ôi, thật đáng tiếc.' }] },
      { id: 'wc-4', senderId: 'sam', emoji: '🍿', text: 'Yikes! Don\'t panic. What r u gonna reply?', formalVersion: 'How awkward! Please remain calm. How do you intend to respond?', meaningVi: 'Trời đất ngại ghê! Bình tĩnh nào. Cậu định nhắn lại sao?', highlightedTerms: [{ term: 'Yikes!', ipa: '/jaɪks/', noteVi: 'Thán từ khi gặp tình huống ngại ngùng hoặc giật mình.' }] },
      { id: 'wc-5', senderId: 'chloe', emoji: '🏃‍♀️', text: 'Should I throw my phone in the river and move to Iceland?!', formalVersion: 'Should I discard my phone and relocate to Iceland immediately?', meaningVi: 'Hay tớ quăng điện thoại xuống sông rồi chuyển qua Iceland sống luôn?!', highlightedTerms: [{ term: 'throw ... in', ipa: '/θroʊ/', noteVi: 'Ném đi (nói quá hài hước).' }] },
      { id: 'wc-6', senderId: 'sam', emoji: '🧠', text: 'Haha chill! Imo honesty is way smoother than ghosting. Just say pocket dial!', formalVersion: 'Please calm down. In my opinion, being honest is far more graceful than ignoring him.', meaningVi: 'Haha bình tĩnh! Theo tớ nói thật ngầu hơn im lặng né tránh. Cứ bảo bấm nhầm thôi!', highlightedTerms: [{ term: 'ghosting', ipa: '/ˈɡoʊs.tɪŋ/', noteVi: 'Bỗng dưng im lặng mất hút không trả lời tin nhắn.' }] },
      { id: 'wc-7', senderId: 'chloe', emoji: '⌨️', text: 'Okay, typing: "Haha oops, total pocket dial! Hope u are doing well btw!"', formalVersion: 'I am composing: "Apologies, that was an accidental call. I hope you are well."', meaningVi: 'Ok đang gõ: "Haha ối, lỡ bấm nhầm hoàn toàn! Nhân tiện chúc bạn luôn khỏe nhé!"', highlightedTerms: [{ term: 'total', ipa: '/ˈtoʊ.təl/', noteVi: 'Hoàn toàn, 100%.' }] },
      { id: 'wc-8', senderId: 'sam', emoji: '✨', text: '10/10! Casual, mature, zero awkwardness. Hit send asap!', formalVersion: 'Excellent — it sounds polite, mature, and completely comfortable. Please send it.', meaningVi: '10 điểm luôn! Tự nhiên, trưởng thành, không hề sượng. Bấm gửi liền đi!', highlightedTerms: [{ term: 'zero awkwardness', ipa: '/ˈɔːk.wərd.nəs/', noteVi: 'Hoàn toàn không ngại ngùng.' }] },
      { id: 'wc-9', senderId: 'chloe', emoji: '👀', text: 'Sent! He is typing... omg my heart rate is 140 bpm!', formalVersion: 'Sent. He is currently replying, and I feel extremely nervous.', meaningVi: 'Gửi rồi! Ảnh đang gõ... trời ơi nhịp tim tớ lên 140 rồi!', highlightedTerms: [{ term: 'heart rate', ipa: '/hɑːrt reɪt/', noteVi: 'Nhịp tim.' }] },
      { id: 'wc-10', senderId: 'chloe', emoji: '😌', text: 'Phew! He replied: "No problem at all! Good to hear from u, take care!"', formalVersion: 'What a relief! He replied politely wishing me well.', meaningVi: 'Phù nhẹ cả người! Ảnh nhắn: "Không có gì đâu! Vui khi thấy tin bạn, giữ gìn sức khỏe nhé!"', highlightedTerms: [{ term: 'take care', ipa: '/teɪk ker/', noteVi: 'Giữ gìn sức khỏe / bảo trọng nhé.' }] },
      { id: 'wc-11', senderId: 'sam', emoji: '👏', text: 'See? Crisis averted! Now delete his number from Favorites asap haha.', formalVersion: 'You see? The awkward situation has been resolved. Now remove his contact from Favorites.', meaningVi: 'Thấy chưa? Qua ải an toàn! Giờ xóa số ảnh khỏi mục Yêu thích ngay đi haha.', highlightedTerms: [{ term: 'Crisis averted', ipa: '/ˈkraɪ.sɪs əˈvɜːr.tɪd/', noteVi: 'Nguy cơ đã được hóa giải.' }] },
      { id: 'wc-12', senderId: 'chloe', emoji: '❤️', text: 'Already done! Tbh u are the best crisis manager ever.', formalVersion: 'Completed. To be honest, you are an extraordinary advisor in difficult moments.', meaningVi: 'Xóa xong ngay rồi! Thật lòng cậu là chuyên gia xử lý khủng hoảng đỉnh nhất.', highlightedTerms: [{ term: 'crisis manager', ipa: '/ˈkraɪ.sɪs ˈmæn.ɪ.dʒər/', noteVi: 'Người xử lý khủng hoảng.' }] },
    ],
    quiz: [
      {
        id: 'wc-q1',
        questionVi: 'Từ "ghosting" trong tin nhắn của Sam có nghĩa là gì?',
        options: ['Kể chuyện ma lúc nửa đêm', 'Bỗng dưng im lặng bốc hơi, không trả lời tin nhắn', 'Gọi video liên tục'],
        correctIndex: 1,
        explanationVi: '"Ghosting" là slang phổ biến chỉ việc đột ngột cắt liên lạc, không phản hồi tin nhắn.',
      },
      {
        id: 'wc-q2',
        questionVi: 'Lời khuyên của Sam giúp Chloe giải quyết tình huống như thế nào?',
        options: ['Đổi sim mới ngay lập tức', 'Nói thẳng là lỡ bấm nhầm một cách lịch sự và thoải mái', 'Giả vờ nhầm máy'],
        correctIndex: 1,
        explanationVi: 'Sam khuyên trung thực sẽ tự nhiên và trưởng thành hơn việc im lặng né tránh.',
      },
    ],
  },

  // =========================================================================
  // 6. CUỘC HỌP KHẨN LÚC NỬA ĐÊM (B2) — 12 bubbles
  // =========================================================================
  {
    id: 'story-midnight-deploy',
    titleVi: 'Cuộc họp khẩn lúc nửa đêm',
    subtitleEn: 'Friday Night Server Alert',
    cefrLevel: 'B2',
    coverEmoji: '🌙',
    groupName: 'Dev On-Call 🚨',
    readMinutes: 2,
    participants: [
      { id: 'duc', name: 'Đức', avatarEmoji: '👨‍💻', side: 'right', bubbleColorClass: 'bg-cyan-600/90 border-cyan-400/40 text-white', voicePitch: 0.86 },
      { id: 'elena', name: 'Elena', avatarEmoji: '👩‍🔧', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.15 },
    ],
    messages: [
      { id: 'md-1', senderId: 'elena', emoji: '🚨', text: 'Hey Duc, sorry to ping u at 11:45 PM — checkout API is kinda throwing 500s!', formalVersion: 'Hello Duc, I apologize for contacting you so late, but the checkout API is returning server errors.', meaningVi: 'Đức ơi xin lỗi nhắn giờ muộn — API thanh toán đang báo lỗi 500 liên tục!', highlightedTerms: [{ term: 'ping someone', ipa: '/pɪŋ/', noteVi: 'Nhắn tin gọi nhanh trong môi trường tech.' }] },
      { id: 'md-2', senderId: 'duc', emoji: '☕', text: 'Ugh, right when I hit the sack! Jumping on my laptop asap.', formalVersion: 'How unfortunate, just as I was retiring to sleep. I will log in immediately.', meaningVi: 'Chán ghê, vừa mới đặt lưng xuống giường! Bật laptop lên ngay đây.', highlightedTerms: [{ term: 'hit the sack', ipa: '/hɪt ðə sæk/', noteVi: 'Thành ngữ: đi ngủ.' }] },
      { id: 'md-3', senderId: 'elena', emoji: '📊', text: 'Looks like the new promo code patch went live 20 mins ago.', formalVersion: 'It appears that the recent promotional code update was deployed twenty minutes ago.', meaningVi: 'Có vẻ bản vá mã khuyến mãi mới vừa đẩy lên 20 phút trước.', highlightedTerms: [{ term: 'went live', ipa: '/went laɪv/', noteVi: 'Chính thức chạy trên môi trường thực tế.' }] },
      { id: 'md-4', senderId: 'duc', emoji: '🔍', text: 'Found it! Oops, someone forgot a null check when discount is 0%.', formalVersion: 'I have identified the issue: a null validation was omitted for zero-percent discounts.', meaningVi: 'Tìm thấy rồi! Ối, ai đó quên kiểm tra null khi mã giảm giá là 0%.', highlightedTerms: [{ term: 'null check', ipa: '/nʌl tʃek/', noteVi: 'Kiểm tra giá trị rỗng trong lập trình.' }] },
      { id: 'md-5', senderId: 'elena', emoji: '⚡', text: 'Wanna roll back first or hotfix directly? Imo rollback is safer!', formalVersion: 'Should we revert the release first or apply a hotfix? In my opinion, reverting is safer.', meaningVi: 'Ông muốn quay lui bản cũ trước hay vá nóng luôn? Theo tôi quay lui an toàn hơn!', highlightedTerms: [{ term: 'roll back', ipa: '/roʊl bæk/', noteVi: 'Khôi phục về phiên bản ổn định trước đó.' }] },
      { id: 'md-6', senderId: 'duc', emoji: '🚀', text: '100% agree — rolling back now. Brb 60 seconds!', formalVersion: 'I completely agree; initiating the rollback now. I will update you in one minute.', meaningVi: 'Đồng ý 100% — đang quay lui ngay. Đợi 60 giây nhé!', highlightedTerms: [{ term: '100% agree', ipa: '/əˈɡriː/', noteVi: 'Đồng tình tuyệt đối.' }] },
      { id: 'md-7', senderId: 'elena', emoji: '📈', text: 'Error rate just dropped to 0.0%! Phew, green across the board!', formalVersion: 'The error rate has returned to zero percent; all system metrics are healthy.', meaningVi: 'Tỷ lệ lỗi tụt về 0.0% rồi! Phù, toàn bộ bảng theo dõi xanh mướt!', highlightedTerms: [{ term: 'across the board', ipa: '/əˈkrɔːs ðə bɔːrd/', noteVi: 'Trên toàn bộ mọi hạng mục.' }] },
      { id: 'md-8', senderId: 'duc', emoji: '😮‍💨', text: 'Wow, that was intense! Tbh Friday night deploys should be illegal haha.', formalVersion: 'That was quite stressful. To be honest, deploying on Friday evenings should be prohibited.', meaningVi: 'Chà, căng thẳng thật sự! Thật lòng nên cấm đẩy code tối thứ Sáu luôn haha.', highlightedTerms: [{ term: 'intense', ipa: '/ɪnˈtens/', noteVi: 'Căng thẳng, kịch tính cao độ.' }] },
      { id: 'md-9', senderId: 'elena', emoji: '📜', text: 'Rule #1 of engineering: never deploy on Friday! Btw, take Monday morning off.', formalVersion: 'As a rule, we should avoid Friday deployments. By the way, please take Monday morning off.', meaningVi: 'Luật số 1 ngành kỹ thuật: cấm deploy thứ Sáu! À nhân tiện, sáng thứ Hai nghỉ bù nhé.', highlightedTerms: [{ term: 'take ... off', ipa: '/teɪk ɔːf/', noteVi: 'Nghỉ phép một khoảng thời gian.' }] },
      { id: 'md-10', senderId: 'duc', emoji: '🛌', text: 'Deal! Gonna sleep till noon on Monday. Night!', formalVersion: 'Thank you very much; I plan to rest late on Monday. Good night.', meaningVi: 'Chốt luôn! Thứ Hai ngủ nướng tới trưa. Ngủ ngon nhé!', highlightedTerms: [{ term: 'sleep till noon', ipa: '/sliːp tɪl nuːn/', noteVi: 'Ngủ nướng tới tận trưa.' }] },
      { id: 'md-11', senderId: 'elena', emoji: '⭐', text: 'Sweet dreams, hero! Thanks a ton for the quick save!', formalVersion: 'Rest well, and thank you very much for your prompt resolution.', meaningVi: 'Ngủ ngon nhé người hùng! Cảm ơn rất nhiều vì pha cứu nguy siêu tốc!', highlightedTerms: [{ term: 'quick save', ipa: '/kwɪk seɪv/', noteVi: 'Pha xử lý cứu nguy nhanh gọn.' }] },
      { id: 'md-12', senderId: 'duc', emoji: '👍', text: 'Anytime! Catch u Monday afternoon!', formalVersion: 'You are most welcome. I shall see you on Monday afternoon.', meaningVi: 'Lúc nào cũng sẵn sàng! Hẹn chiều thứ Hai nhé!', highlightedTerms: [{ term: 'Catch you', ipa: '/kætʃ juː/', noteVi: 'Gặp lại bạn sau nhé (thân mật).' }] },
    ],
    quiz: [
      {
        id: 'md-q1',
        questionVi: 'Đức và Elena đã chọn giải pháp nào để xử lý sự cố nhanh và an toàn nhất?',
        options: ['Tắt toàn bộ server đến sáng thứ Hai', 'Roll back (quay lui về bản ổn định trước đó)', 'Viết lại toàn bộ app thanh toán'],
        correctIndex: 1,
        explanationVi: 'Cả hai đồng thuận roll back ngay, giúp tỷ lệ lỗi giảm về 0.0% chỉ sau 60 giây.',
      },
      {
        id: 'md-q2',
        questionVi: 'Cụm "green across the board" mang ý nghĩa gì?',
        options: ['Màn hình bị lỗi sọc xanh', 'Tất cả mọi chỉ số hệ thống đều hoạt động bình thường, ổn định', 'Đang vẽ bảng màu xanh'],
        correctIndex: 1,
        explanationVi: '"Across the board" = đồng loạt ở mọi hạng mục; màu xanh biểu thị hệ thống khỏe mạnh.',
      },
    ],
  },

  // =========================================================================
  // 7. CHUYẾN DU LỊCH BÃO TÁP (B1) — 12 bubbles
  // =========================================================================
  {
    id: 'story-stormy-trip',
    titleVi: 'Chuyến du lịch bão táp',
    subtitleEn: 'Beach Resort vs Monsoon',
    cefrLevel: 'B1',
    coverEmoji: '⛈️',
    groupName: 'Island Squad 🌊',
    readMinutes: 2,
    participants: [
      { id: 'vy', name: 'Vy', avatarEmoji: '🕶️', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.16 },
      { id: 'tuan', name: 'Tuấn', avatarEmoji: '🏄', side: 'right', bubbleColorClass: 'bg-teal-600/90 border-teal-400/40 text-white', voicePitch: 0.88 },
    ],
    messages: [
      { id: 'st-1', senderId: 'vy', emoji: '🌧️', text: 'Ugh!! Look outside the villa — it is raining cats and dogs!', formalVersion: 'How unfortunate — it is raining extraordinarily heavily outside the villa.', meaningVi: 'Chán quá!! Nhìn ngoài biệt thự kìa — mưa như trút nước luôn!', highlightedTerms: [{ term: 'raining cats and dogs', ipa: '/ˈreɪ.nɪŋ kæts ənd dɔːɡz/', noteVi: 'Thành ngữ: mưa tầm tã, mưa như trút nước.' }] },
      { id: 'st-2', senderId: 'tuan', emoji: '🩴', text: 'Oops, I literally packed 5 pairs of sunglasses and zero umbrellas.', formalVersion: 'Unfortunately, I packed five pairs of sunglasses and did not bring an umbrella.', meaningVi: 'Ối, tôi mang đúng 5 cái kính râm mà không có nổi 1 chiếc ô.', highlightedTerms: [{ term: 'packed', ipa: '/pækt/', noteVi: 'Đóng gói hành lý.' }] },
      { id: 'st-3', senderId: 'vy', emoji: '🚤', text: 'Just got a message: our snorkeling boat tour is cancelled asap.', formalVersion: 'I have just received notification that our snorkeling excursion has been canceled.', meaningVi: 'Vừa nhận tin nhắn: tour tàu lặn ngắm san hô bị hủy khẩn cấp rồi.', highlightedTerms: [{ term: 'snorkeling', ipa: '/ˈsnɔːr.kəl.ɪŋ/', noteVi: 'Lặn biển bằng ống thở.' }] },
      { id: 'st-4', senderId: 'tuan', emoji: '😭', text: 'Alas, my dream beach selfie is ruined! What r we gonna do now?', formalVersion: 'Regrettably, our beach plans are ruined. What shall we do instead?', meaningVi: 'Than ôi, bức ảnh sống ảo bãi biển tan tành rồi! Giờ tụi mình làm gì đây?', highlightedTerms: [{ term: 'ruined', ipa: '/ˈruː.ɪnd/', noteVi: 'Bị phá hỏng hoàn toàn.' }] },
      { id: 'st-5', senderId: 'vy', emoji: '🎲', text: 'Wait — the hotel lobby has board games, hot cocoa, AND a cooking class!', formalVersion: 'Actually, the hotel offers board games, hot chocolate, and a culinary workshop.', meaningVi: 'Khoan — sảnh khách sạn có board game, ca cao nóng VÀ lớp học nấu ăn kìa!', highlightedTerms: [{ term: 'hot cocoa', ipa: '/hɑːt ˈkoʊ.koʊ/', noteVi: 'Ca cao nóng.' }] },
      { id: 'st-6', senderId: 'tuan', emoji: '😮', text: 'Whoa, free cooking class?! Tbh I wanna learn how to roll spring rolls!', formalVersion: 'Remarkable — is the cooking class complimentary? Honestly, I would like to learn to make spring rolls.', meaningVi: 'Chà, lớp nấu ăn miễn phí á?! Thật lòng tôi muốn học cuốn nem rán lắm!', highlightedTerms: [{ term: 'spring rolls', ipa: '/sprɪŋ roʊlz/', noteVi: 'Nem rán / gỏi cuốn.' }] },
      { id: 'st-7', senderId: 'vy', emoji: '👩‍🍳', text: 'Yep! Starts in 10 mins. Grab a hoodie and meet me downstairs!', formalVersion: 'Yes, it begins in ten minutes. Please bring a sweatshirt and meet me in the lobby.', meaningVi: 'Chuẩn! 10 phút nữa bắt đầu. Cầm áo khoác nỉ xuống sảnh gặp tôi nhé!', highlightedTerms: [{ term: 'hoodie', ipa: '/ˈhʊd.i/', noteVi: 'Áo nỉ có mũ trùm đầu.' }] },
      { id: 'st-8', senderId: 'tuan', emoji: '🔥', text: 'Brb! Gonna become MasterChef in 1 hour imo!', formalVersion: 'I will be right down; in my opinion, I shall master cooking within an hour.', meaningVi: 'Xuống liền! Theo tôi sau 1 tiếng nữa thành Vua Đầu Bếp luôn!', highlightedTerms: [{ term: 'Brb', ipa: '/ˌbiː.ɑːrˈbiː/', noteVi: 'Be right back — xuống/quay lại ngay.' }] },
      { id: 'st-9', senderId: 'vy', emoji: '✨', text: 'Haha wait — the chef just said the storm clears up by 4 PM btw!', formalVersion: 'By the way, the chef just informed us that the storm will dissipate by four o’clock.', meaningVi: 'Haha khoan — nhân tiện đầu bếp vừa bảo 4 giờ chiều là tan bão đấy!', highlightedTerms: [{ term: 'clears up', ipa: '/klɪrz ʌp/', noteVi: '(Thời tiết) quang đãng, tạnh mưa trở lại.' }] },
      { id: 'st-10', senderId: 'tuan', emoji: '🌅', text: 'Wow! Sunset after a storm is always insane! Blessing in disguise!', formalVersion: 'Wonderful — post-storm sunsets are breathtaking. This turned out to be a blessing in disguise.', meaningVi: 'Chà! Hoàng hôn sau cơn bão lúc nào cũng đẹp điên đảo! Đúng là trong cái rủi có cái may!', highlightedTerms: [{ term: 'blessing in disguise', ipa: '/ˈbles.ɪŋ ɪn dɪsˈɡaɪz/', noteVi: 'Thành ngữ: trong cái rủi có cái may.' }] },
      { id: 'st-11', senderId: 'vy', emoji: '🍜', text: 'Phew, best backup plan ever! Come down before they run out of aprons!', formalVersion: 'What a relief — this is a splendid alternative plan. Come down before the aprons are taken.', meaningVi: 'Phù, phương án dự phòng đỉnh nhất! Xuống nhanh kẻo hết tạp dề!', highlightedTerms: [{ term: 'run out of', ipa: '/rʌn aʊt əv/', noteVi: 'Hết sạch thứ gì đó.' }] },
      { id: 'st-12', senderId: 'tuan', emoji: '🏃', text: 'In the elevator right now! Save me the coolest apron!', formalVersion: 'I am currently in the elevator; please reserve an apron for me.', meaningVi: 'Đang trong thang máy rồi! Giữ cho tôi cái tạp dề ngầu nhất nhé!', highlightedTerms: [{ term: 'elevator', ipa: '/ˈel.ə.veɪ.tər/', noteVi: 'Thang máy (US; UK gọi là lift).' }] },
    ],
    quiz: [
      {
        id: 'st-q1',
        questionVi: 'Cụm "clears up" trong câu "the storm clears up by 4 PM" có nghĩa là gì?',
        options: ['Dọn sạch phòng', 'Cơn bão tan, trời quang trở lại', 'Cơn bão mạnh lên gấp đôi'],
        correctIndex: 1,
        explanationVi: 'Khi nói về thời tiết, "clear up" nghĩa là tạnh mưa, mây tan, trời quang.',
      },
      {
        id: 'st-q2',
        questionVi: 'Tại sao Tuấn lại gọi cơn bão là "blessing in disguise"?',
        options: ['Vì nhờ bão mà họ được học lớp nấu ăn miễn phí và sắp ngắm hoàng hôn tuyệt đẹp', 'Vì Tuấn được hoàn tiền vé máy bay', 'Vì Tuấn không thích đi biển'],
        correctIndex: 0,
        explanationVi: 'Từ việc bị hủy tour tàu, cả hai lại có trải nghiệm nấu ăn thú vị và đón hoàng hôn sau mưa.',
      },
    ],
  },

  // =========================================================================
  // 8. THỬ THÁCH NẤU ĂN (C1) — 12 bubbles
  // =========================================================================
  {
    id: 'story-cooking-chaos',
    titleVi: 'Thử thách nấu ăn thảm họa',
    subtitleEn: 'Michelin Star or Smoke Alarm?',
    cefrLevel: 'C1',
    coverEmoji: '👨‍🍳',
    groupName: 'Sunday Dinner Club 🍝',
    readMinutes: 2,
    participants: [
      { id: 'hannah', name: 'Hannah', avatarEmoji: '👩‍🍳', side: 'left', bubbleColorClass: 'bg-slate-800/90 border-white/10 text-slate-100', voicePitch: 1.15 },
      { id: 'alex', name: 'Alex', avatarEmoji: '🔥', side: 'right', bubbleColorClass: 'bg-amber-600/90 border-amber-400/40 text-white', voicePitch: 0.9 },
    ],
    messages: [
      { id: 'cc-1', senderId: 'alex', emoji: '👨‍🍳', text: 'Hey Hannah, gonna blow ur mind tonight — making handmade truffle risotto!', formalVersion: 'Hello Hannah, I intend to impress you tonight by preparing homemade truffle risotto.', meaningVi: 'Hannah ơi tối nay định làm bà choáng váng — tự tay nấu cơm Ý risotto nấm truffle!', highlightedTerms: [{ term: 'blow your mind', ipa: '/bloʊ jʊr maɪnd/', noteVi: 'Làm ai đó cực kỳ kinh ngạc, trầm trồ.' }] },
      { id: 'cc-2', senderId: 'hannah', emoji: '🤨', text: 'Bold claim! Remember the infamous carbonara incident last fall?', formalVersion: 'That is an ambitious assertion; do you recall the memorable carbonara mishap last autumn?', meaningVi: 'Tuyên bố táo bạo ghê! Nhớ sự cố mì carbonara khét tiếng mùa thu năm ngoái không?', highlightedTerms: [{ term: 'infamous', ipa: '/ˈɪn.fə.məs/', noteVi: 'Khét tiếng (nổi tiếng theo nghĩa tiêu cực/hài hước).' }] },
      { id: 'cc-3', senderId: 'alex', emoji: '😤', text: 'Hey, scrambled-egg pasta was kinda avant-garde imo!', formalVersion: 'In my opinion, that unconventional pasta was rather experimental.', meaningVi: 'Này, mì trứng bác kiểu đó theo tôi là hơi bị tiên phong nghệ thuật đấy nhé!', highlightedTerms: [{ term: 'avant-garde', ipa: '/ˌæv.ɑːntˈɡɑːrd/', noteVi: 'Tiên phong, phá cách (dùng nói đùa về món ăn hỏng).' }] },
      { id: 'cc-4', senderId: 'hannah', emoji: '⏳', text: 'Haha fair enough. Btw, are u stirring the broth gradually like the recipe says?', formalVersion: 'Fair enough. By the way, are you incorporating the broth gradually as instructed?', meaningVi: 'Haha cũng được. Nhân tiện ông có khuấy nước dùng từ từ đúng công thức không đấy?', highlightedTerms: [{ term: 'gradually', ipa: '/ˈɡrædʒ.u.ə.li/', noteVi: 'Dần dần, từng chút một.' }] },
      { id: 'cc-5', senderId: 'alex', emoji: '🚨', text: 'Oops!! I dumped the whole pot in at once... and now the smoke alarm is screaming!', formalVersion: 'Oh dear, I poured the entire quantity simultaneously, and the smoke detector has activated.', meaningVi: 'Ối!! Tôi đổ cái ào cả nồi vào cùng lúc... và giờ còi báo khói đang hú ầm ĩ!', highlightedTerms: [{ term: 'dumped', ipa: '/dʌmpt/', noteVi: 'Đổ ụp, đổ dồn một lúc.' }] },
      { id: 'cc-6', senderId: 'hannah', emoji: '🪟', text: 'Whoa!! Open every window asap and wave a towel under the sensor!', formalVersion: 'Please open all windows immediately and fan the air beneath the smoke detector.', meaningVi: 'Trời đất!! Mở tung mọi cửa sổ gấp rồi lấy khăn phẩy dưới cảm biến đi!', highlightedTerms: [{ term: 'sensor', ipa: '/ˈsen.sər/', noteVi: 'Cảm biến báo khói.' }] },
      { id: 'cc-7', senderId: 'alex', emoji: '💨', text: 'Phew, alarm stopped! Alas, the risotto now resembles concrete. Yuck!', formalVersion: 'What a relief, the alarm has ceased; regrettably, the risotto now has the consistency of concrete.', meaningVi: 'Phù, còi tắt rồi! Than ôi, nồi risotto giờ trông y chang bê tông. Kinh quá!', highlightedTerms: [{ term: 'resembles', ipa: '/rɪˈzem.bəlz/', noteVi: 'Trông giống hệt như.' }] },
      { id: 'cc-8', senderId: 'hannah', emoji: '🍕', text: 'Tbh I kinda saw this coming, so I already ordered wood-fired pizza!', formalVersion: 'To be honest, I anticipated this outcome and took the liberty of ordering artisanal pizza.', meaningVi: 'Nói thật tôi hơi đoán trước kịch bản này rồi, nên đặt sẵn pizza nướng củi!', highlightedTerms: [{ term: 'saw this coming', ipa: '/sɔː ðɪs ˈkʌm.ɪŋ/', noteVi: 'Đoán trước được chuyện sắp xảy ra.' }] },
      { id: 'cc-9', senderId: 'alex', emoji: '😭', text: 'Wait u doubted my culinary genius?! Yet I am weirdly grateful rn.', formalVersion: 'You doubted my culinary abilities? Nevertheless, I am genuinely grateful right now.', meaningVi: 'Khoan bà nghi ngờ thiên tài ẩm thực của tôi á?! Cơ mà lúc này lại thấy biết ơn kỳ lạ.', highlightedTerms: [{ term: 'culinary', ipa: '/ˈkʌl.ə.ner.i/', noteVi: 'Thuộc về nghệ thuật nấu nướng.' }] },
      { id: 'cc-10', senderId: 'hannah', emoji: '🚪', text: 'Delivery guy is 2 mins away — brb grabbing plates!', formalVersion: 'The courier will arrive in two minutes; I shall fetch plates momentarily.', meaningVi: 'Shipper còn 2 phút nữa tới — đợi xíu đi lấy đĩa!', highlightedTerms: [{ term: 'grabbing', ipa: '/ˈɡræb.ɪŋ/', noteVi: 'Lấy nhanh (khẩu ngữ).' }] },
      { id: 'cc-11', senderId: 'alex', emoji: '🥂', text: 'Wow, true friendship is having a backup pizza ready. Cheers!', formalVersion: 'True friendship truly means preparing an alternative dinner in advance. Thank you.', meaningVi: 'Chà, tình bạn đích thực là luôn có chiếc pizza dự phòng sẵn sàng. Cạn ly!', highlightedTerms: [{ term: 'Cheers!', ipa: '/tʃɪrz/', noteVi: 'Cảm ơn / Chúc mừng (thân mật kiểu Anh).' }] },
      { id: 'cc-12', senderId: 'hannah', emoji: '🥗', text: 'Next week u are officially on salad duty — no stoves allowed!', formalVersion: 'Next week, you shall be formally assigned to salad preparation without using the stove.', meaningVi: 'Tuần sau ông chính thức nhận nhiệm vụ trộn salad — cấm bén mảng tới bếp lửa!', highlightedTerms: [{ term: 'on ... duty', ipa: '/ɑːn ˈduː.ti/', noteVi: 'Đảm nhận nhiệm vụ trực/làm việc gì.' }] },
    ],
    quiz: [
      {
        id: 'cc-q1',
        questionVi: 'Từ "infamous" trong câu của Hannah có sắc thái gì?',
        options: ['Nổi tiếng lừng lẫy vì tuyệt ngon', 'Khét tiếng vì một sự cố hài hước/tồi tệ', 'Hoàn toàn vô danh'],
        correctIndex: 1,
        explanationVi: '"Infamous" = nổi tiếng theo hướng tiêu cực/đáng nhớ vì lỗi (khác với "famous").',
      },
      {
        id: 'cc-q2',
        questionVi: 'Hannah đã chuẩn bị phương án cứu cánh gì cho bữa tối?',
        options: ['Tự nấu lại nồi risotto mới', 'Đặt sẵn pizza nướng củi vì đoán trước Alex sẽ làm hỏng', 'Đi ăn nhà hàng Michelin'],
        correctIndex: 1,
        explanationVi: 'Hannah nói "I kinda saw this coming, so I already ordered wood-fired pizza!".',
      },
    ],
  },
];

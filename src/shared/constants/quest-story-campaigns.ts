export type QuestItemId =
  | 'oyster-card'
  | 'raincoat'
  | 'power-bank'
  | 'spare-ticket'
  | 'hot-coffee'
  | 'signature-pen'
  | 'portfolio'
  | 'visitor-pass';

export interface QuestItemMeta {
  id: QuestItemId;
  nameVi: string;
  descVi: string;
}

export interface QuestChoice {
  id: string;
  englishDialogue: string;
  hintTagVi?: string;
  requiredItem?: QuestItemId;
  isGrammarCorrect: boolean;
  hpDelta: number;
  confidenceDelta: number;
  grantItem?: QuestItemId;
  outcomeVi: string;
  grammarLessonVi: string;
  nextNodeId: string;
}

export interface QuestEnding {
  id: string;
  tier: 'rare' | 'funny' | 'stumble';
  badgeVi: string;
  titleVi: string;
  epilogueVi: string;
}

export interface QuestSceneNode {
  id: string;
  stepNumber: number;
  locationEn: string;
  speakerName: string;
  narrationVi: string;
  npcLineEn: string;
  choices?: QuestChoice[];
  ending?: QuestEnding;
}

export interface QuestCampaign {
  id: 'london-fog' | 'manhattan-interview';
  titleVi: string;
  subtitleVi: string;
  cefrLevel: string;
  dialect: 'en-GB' | 'en-US';
  themeGradient: string;
  startNodeId: string;
  nodes: Record<string, QuestSceneNode>;
}

export const QUEST_ITEM_META: Record<QuestItemId, QuestItemMeta> = {
  'oyster-card': {
    id: 'oyster-card',
    nameVi: 'Thẻ Metro Oyster',
    descVi: 'Đi tàu điện ngầm London không cần xếp hàng mua vé lẻ',
  },
  raincoat: {
    id: 'raincoat',
    nameVi: 'Áo mưa gấp gọn',
    descVi: 'Cứu nguy giữa những cơn mưa bất chợt xứ sương mù',
  },
  'power-bank': {
    id: 'power-bank',
    nameVi: 'Sạc dự phòng',
    descVi: 'Cứu điện thoại khỏi sập nguồn ở phút 89',
  },
  'spare-ticket': {
    id: 'spare-ticket',
    nameVi: 'Vé tàu dự phòng',
    descVi: 'Mở lối tắt bí mật tới Ending Hiếm tại King’s Cross',
  },
  'hot-coffee': {
    id: 'hot-coffee',
    nameVi: 'Cà phê nóng',
    descVi: 'Tạo thiện cảm bất ngờ trong thang máy Manhattan',
  },
  'signature-pen': {
    id: 'signature-pen',
    nameVi: 'Bút ký doanh nhân',
    descVi: 'Ghi chú sắc bén giúp mở lựa chọn phản biện đỉnh cao',
  },
  portfolio: {
    id: 'portfolio',
    nameVi: 'Hồ sơ bản in',
    descVi: 'Cứu nguy ngay lập tức khi máy chiếu gặp sự cố',
  },
  'visitor-pass': {
    id: 'visitor-pass',
    nameVi: 'Thẻ Khách VIP',
    descVi: 'Cho phép lên thẳng tầng 42 phỏng vấn cùng Giám đốc',
  },
};

export const QUEST_CAMPAIGNS: QuestCampaign[] = [
  // =========================================================================
  // CAMPAIGN 1: 24 GIỜ KẸT Ở LONDON MÙA SƯƠNG MÙ (A2–B1, en-GB) — 11 SCENES
  // =========================================================================
  {
    id: 'london-fog',
    titleVi: '24 Giờ Kẹt Ở London Mùa Sương Mù',
    subtitleVi:
      'Chuyến bay nối chuyến bị hoãn 24 giờ! Vượt qua mê cung tàu điện ngầm, quán pub và vali thất lạc để kịp chuyến tàu sáng mai.',
    cefrLevel: 'A2–B1',
    dialect: 'en-GB',
    themeGradient: 'from-slate-900 via-sky-950 to-indigo-950',
    startNodeId: 'ld-01',
    nodes: {
      'ld-01': {
        id: 'ld-01',
        stepNumber: 1,
        locationEn: 'Heathrow Terminal 5 · Information Desk',
        speakerName: 'Officer Claire',
        narrationVi:
          'Sương mù dày đặc làm chuyến bay nối chuyến bị dời sang trưa mai. Bạn cần hỏi đường ra tuyến tàu điện ngầm Piccadilly Line thật lịch sự.',
        npcLineEn:
          'Good afternoon! Welcome to London Heathrow. How may I help you today?',
        choices: [
          {
            id: 'ld-01-a',
            englishDialogue:
              'Excuse me, could you tell me where the Underground station is?',
            hintTagVi: 'Câu hỏi gián tiếp lịch sự',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 12,
            grantItem: 'oyster-card',
            outcomeVi:
              'Claire mỉm cười vì cách hỏi siêu chuẩn Anh–Anh! Cô ấy còn tặng bạn bản đồ kèm thẻ Oyster trống chưa nạp tiền.',
            grammarLessonVi:
              'Câu hỏi gián tiếp KHÔNG đảo ngữ: "where the Underground station is" (không phải "where is...").',
            nextNodeId: 'ld-02',
          },
          {
            id: 'ld-01-b',
            englishDialogue: 'Tell me where is the Underground station now.',
            hintTagVi: 'Hỏi thẳng & đảo ngữ',
            isGrammarCorrect: false,
            hpDelta: -10,
            confidenceDelta: -8,
            outcomeVi:
              'Claire hơi giật mình vì giọng nghe như đang ra lệnh, nhưng vẫn chỉ tay hướng thang máy xuống hầm tàu.',
            grammarLessonVi:
              'Tránh "Tell me where is..." — hãy dùng "Could you tell me where ... is?" để vừa lịch sự vừa đúng trật tự từ!',
            nextNodeId: 'ld-02',
          },
        ],
      },
      'ld-02': {
        id: 'ld-02',
        stepNumber: 2,
        locationEn: 'Currency Exchange · Concourse B',
        speakerName: 'Cashier Ben',
        narrationVi:
          'Bạn muốn đổi tiền bảng Anh và thắc mắc sao quầy này ít khách xếp hàng hơn quầy bên cạnh.',
        npcLineEn:
          'Hello there! Lucky you — the queue is moving quickly right now.',
        choices: [
          {
            id: 'ld-02-a',
            englishDialogue:
              'Yes! There are fewer people here than at Gate 4. Could I change £80, please?',
            hintTagVi: 'fewer vs less',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 10,
            grantItem: 'raincoat',
            outcomeVi:
              'Ben vui vẻ đổi tiền lẻ siêu nhanh và thấy trời đang lất phất mưa nên tặng kèm chiếc áo mưa gấp gọn khuyến mãi của quầy!',
            grammarLessonVi:
              '"People" đếm được số nhiều → dùng "fewer people" (còn "less" dùng cho không đếm được như "less money/time").',
            nextNodeId: 'ld-03',
          },
          {
            id: 'ld-02-b',
            englishDialogue:
              'Yes! There are less peoples here. Change me £80.',
            hintTagVi: 'less peoples',
            isGrammarCorrect: false,
            hpDelta: -10,
            confidenceDelta: -10,
            outcomeVi:
              'Ben bật cười nhỏ trước từ "peoples" (nghĩa là các dân tộc!), đổi tiền xong bạn đi ra ngoài thì trời đổ mưa phùn lạnh buốt.',
            grammarLessonVi:
              'Không nói "less peoples" → nói chuẩn là "fewer people"!',
            nextNodeId: 'ld-03',
          },
        ],
      },
      'ld-03': {
        id: 'ld-03',
        stepNumber: 3,
        locationEn: 'Baggage Assistance Office',
        speakerName: 'Agent Harry',
        narrationVi:
          'Ôi không! Chiếc vali nhỏ của bạn không thấy trên băng chuyền. Bạn nhờ nhân viên tìm giúp hành lý — coi chừng nhầm "look for" và "look after"!',
        npcLineEn: 'Take a deep breath. What seems to be the trouble with your luggage?',
        choices: [
          {
            id: 'ld-03-a',
            englishDialogue:
              'I am looking for my navy cabin suitcase — could you check if it arrived on Belt 4?',
            hintTagVi: 'look for = tìm kiếm',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 12,
            outcomeVi:
              'Harry tra máy 30 giây là thấy vali của bạn đang nằm an toàn ở góc kho Belt 4! Bạn nhận lại hành lý nguyên vẹn.',
            grammarLessonVi:
              '"look for" = tìm kiếm; còn "look after" = chăm sóc/trông giữ!',
            nextNodeId: 'ld-04',
          },
          {
            id: 'ld-03-b',
            englishDialogue:
              'I am looking after my navy suitcase everywhere, please help!',
            hintTagVi: 'look after = chăm sóc',
            isGrammarCorrect: false,
            hpDelta: -15,
            confidenceDelta: -10,
            outcomeVi:
              'Harry ngớ người tưởng bạn đang nhờ anh ấy trông hộ vali, mất thêm 25 phút giải thích lại mới tìm thấy vali!',
            grammarLessonVi:
              'Tìm đồ bị mất phải dùng "look FOR", không dùng "look AFTER" (trông nom/chăm sóc).',
            nextNodeId: 'ld-04',
          },
        ],
      },
      'ld-04': {
        id: 'ld-04',
        stepNumber: 4,
        locationEn: 'Piccadilly Circus Underground',
        speakerName: 'Station Guard Sam',
        narrationVi:
          'Bạn xuống ga tàu điện ngầm đông nghịt. Nếu bạn có Thẻ Metro Oyster trong túi đồ, bạn có thể qua cổng tức thì!',
        npcLineEn: 'Mind the gap, folks! Do you need a paper ticket or are you tapping in?',
        choices: [
          {
            id: 'ld-04-secret',
            englishDialogue:
              'I already have my Oyster card! Could you tell me which platform goes to King’s Cross?',
            hintTagVi: '🔓 Bí mật · Cần Thẻ Metro Oyster',
            requiredItem: 'oyster-card',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 15,
            grantItem: 'spare-ticket',
            outcomeVi:
              'Bạn chạm thẻ Oyster mượt mà như dân London thứ thiệt! Sam ấn tượng quá chỉ luôn lối tắt và tặng 1 phiếu đổi vé tàu dự phòng của nhà ga.',
            grammarLessonVi:
              'Vừa tận dụng đúng vật phẩm, vừa dùng chuẩn câu hỏi gián tiếp "which platform goes to...".',
            nextNodeId: 'ld-05',
          },
          {
            id: 'ld-04-a',
            englishDialogue:
              'I fell asleep during the flight, so I need a single ticket to King’s Cross, please.',
            hintTagVi: 'during + Danh từ',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 8,
            outcomeVi:
              'Bạn mua vé chuẩn xác trong 2 phút và kịp lên đoàn tàu sắp đóng cửa.',
            grammarLessonVi:
              '"during + Noun" ("during the flight") là chuẩn 100%, khác với "while + mệnh đề S+V".',
            nextNodeId: 'ld-05',
          },
          {
            id: 'ld-04-b',
            englishDialogue:
              'I fell asleep while the flight, give me ticket to King’s Cross.',
            hintTagVi: 'while + Danh từ (Sai)',
            isGrammarCorrect: false,
            hpDelta: -12,
            confidenceDelta: -8,
            outcomeVi:
              'Bạn xếp hàng nhầm máy bán vé nên lỡ mất chuyến tàu đầu tiên, đành chờ thêm 12 phút.',
            grammarLessonVi:
              'Trước danh từ ("the flight") dùng DURING, không dùng WHILE!',
            nextNodeId: 'ld-05',
          },
        ],
      },
      'ld-05': {
        id: 'ld-05',
        stepNumber: 5,
        locationEn: 'The Golden Lion Pub · Soho',
        speakerName: 'Bartender Fiona',
        narrationVi:
          'Bụng đói meo giữa trời sương mù, bạn tấp vào quán pub ấm cúng để gọi bữa tối kèm đồ uống.',
        npcLineEn: 'Evening love! Fancy something warm from the kitchen tonight?',
        choices: [
          {
            id: 'ld-05-a',
            englishDialogue:
              'Yes please! May I have the fish and chips, and is the apple crumble under puddings gluten-free?',
            hintTagVi: 'Puddings = Tráng miệng (UK)',
            isGrammarCorrect: true,
            hpDelta: 12,
            confidenceDelta: 10,
            outcomeVi:
              'Fiona khen bạn gọi món quá chuẩn phong cách London! Bữa tối nóng hổi giúp hồi lại sức khỏe tức thì.',
            grammarLessonVi:
              'Ở Anh, "puddings" chỉ chung các món tráng miệng, và "May I have..." rất lịch sự.',
            nextNodeId: 'ld-06',
          },
          {
            id: 'ld-05-b',
            englishDialogue:
              'I want an entree of fish and chips, it looks very delicious!',
            hintTagVi: 'Bẫy Entrée (UK) & very delicious',
            isGrammarCorrect: false,
            hpDelta: -5,
            confidenceDelta: -10,
            outcomeVi:
              'Fiona tưởng bạn chỉ gọi phần khai vị nhỏ xíu vì ở Anh "entrée" là khai vị — đĩa mang ra bé tí khiến bụng vẫn hơi đói!',
            grammarLessonVi:
              'Ở Anh gọi món chính là "main course"; tránh "very delicious" → nói "absolutely delicious"!',
            nextNodeId: 'ld-06',
          },
        ],
      },
      'ld-06': {
        id: 'ld-06',
        stepNumber: 6,
        locationEn: 'Soho Café Corner · Pin điện thoại còn 3%!',
        speakerName: 'Fellow Traveler Mia',
        narrationVi:
          'Điện thoại báo pin đỏ 3% mà mã đặt phòng khách sạn nằm trong đó! Bạn muốn mượn sạc dự phòng của Mia — coi chừng nhầm "borrow" và "lend"!',
        npcLineEn: 'Oh no, did your phone just die? I actually have a spare charger here.',
        choices: [
          {
            id: 'ld-06-a',
            englishDialogue:
              'You are a lifesaver! Could I borrow your power bank for ten minutes, or could you lend it to me?',
            hintTagVi: 'borrow (mượn về) / lend (cho mượn)',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 14,
            grantItem: 'power-bank',
            outcomeVi:
              'Mia cười tươi cho bạn mượn ngay cục sạc nhanh, pin nhảy vọt lên 65% và bạn mở được mã đặt phòng!',
            grammarLessonVi:
              'Chuẩn: "Can I BORROW sth (from you)?" hoặc "Can you LEND sth to me?" — tuyệt đối không nói "Can you borrow me?"!',
            nextNodeId: 'ld-07',
          },
          {
            id: 'ld-06-b',
            englishDialogue: 'Please borrow me your power bank for ten minutes!',
            hintTagVi: 'borrow me (Bẫy kinh điển)',
            isGrammarCorrect: false,
            hpDelta: -12,
            confidenceDelta: -12,
            outcomeVi:
              'Mia bật cười chỉnh nhẹ: "You mean lend me!" Dù hơi ngượng nhưng cô ấy vẫn tốt bụng cho bạn cắm nhờ 3 phút.',
            grammarLessonVi:
              'Không bao giờ dùng "borrow me"! Hãy nhớ: BORROW = lấy về phía mình, LEND = đưa ra khỏi mình.',
            nextNodeId: 'ld-07',
          },
        ],
      },
      'ld-07': {
        id: 'ld-07',
        stepNumber: 7,
        locationEn: 'King’s Cross · Sáng hôm sau (07:52 AM)',
        speakerName: 'Conductor Arthur',
        narrationVi:
          'Chuyến tàu tốc hành ra sân bay khởi hành lúc 08:00. Bạn chạy tới cổng soát vé đúng lúc đồng hồ chỉ 07:58 — chọn câu chuẩn giữa "on time" và "in time" để chốt hạ hành trình!',
        npcLineEn: 'Blimey, you nearly missed the Heathrow Express! Doors lock in ninety seconds!',
        choices: [
          {
            id: 'ld-07-rare',
            englishDialogue:
              'Phew! I made it just in time — here is my priority spare ticket from yesterday!',
            hintTagVi: '🔓 Nhánh Hiếm · Cần Vé tàu dự phòng',
            requiredItem: 'spare-ticket',
            isGrammarCorrect: true,
            hpDelta: 10,
            confidenceDelta: 20,
            outcomeVi:
              'Arthur mở ngay cổng ưu tiên khoang hạng nhất cho bạn lên tàu đúng tích tắc vàng!',
            grammarLessonVi:
              '"just in time" = vừa kịp trước khi quá muộn (còn "on time" = đúng giờ theo lịch).',
            nextNodeId: 'ld-end-rare',
          },
          {
            id: 'ld-07-good',
            englishDialogue:
              'Phew! Thankfully I arrived just in time before the doors closed!',
            hintTagVi: 'in time = kịp trước lúc muộn',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 10,
            outcomeVi:
              'Bạn phóng kịp qua cánh cửa tàu ngay trước tiếng còi tuýt, trên tay vẫn còn ly trà nóng lắc lư siêu hài hước!',
            grammarLessonVi:
              'Chuẩn: "in time before + mốc" = vừa kịp trước khi sự việc xảy ra.',
            nextNodeId: 'ld-end-funny',
          },
          {
            id: 'ld-07-bad',
            englishDialogue:
              'Wait! I am on time... oh wait, I forgot my jacket at the pub!',
            hintTagVi: 'Hụt nhịp ở phút 89',
            isGrammarCorrect: false,
            hpDelta: -20,
            confidenceDelta: -15,
            outcomeVi:
              'Cánh cửa tàu khép lại ngay trước mũi! Bạn đành cười trừ chờ chuyến sau 15 phút nữa.',
            grammarLessonVi:
              'Nhớ phân biệt "on time" (đúng lịch) vs "in time" (kịp trước lúc cửa đóng).',
            nextNodeId: 'ld-end-stumble',
          },
        ],
      },
      'ld-end-rare': {
        id: 'ld-end-rare',
        stepNumber: 8,
        locationEn: 'Heathrow Express · First Class Cabin',
        speakerName: 'Narrator',
        narrationVi: 'Bạn đã chinh phục trọn vẹn London mùa sương mù!',
        npcLineEn:
          'Welcome aboard First Class! Enjoy complimentary Earl Grey tea all the way to Terminal 5.',
        ending: {
          id: 'ending-london-rare',
          tier: 'rare',
          badgeVi: '🏆 ENDING HIẾM (1/6)',
          titleVi: 'Bậc Thầy Sinh Tồn Xứ Sương Mù',
          epilogueVi:
            'Nhờ giao tiếp tiếng Anh-Anh chuẩn chỉnh, gom đủ Thẻ Oyster & Vé dự phòng, bạn không chỉ kịp chuyến bay mà còn được nâng hạng ghế miễn phí cùng ly trà Earl Grey thơm phức!',
        },
      },
      'ld-end-funny': {
        id: 'ld-end-funny',
        stepNumber: 8,
        locationEn: 'Heathrow Express · Coach C',
        speakerName: 'Narrator',
        narrationVi: 'Một cái kết vừa kịp giờ vừa cười ra nước mắt!',
        npcLineEn:
          'Next stop: Heathrow Terminal 5! Mind your teacup, traveler!',
        ending: {
          id: 'ending-london-funny',
          tier: 'funny',
          badgeVi: '😂 ENDING HÀI HƯỚC (2/6)',
          titleVi: 'Pha Chạy Nước Rút Đi Vào Lịch Sử',
          epilogueVi:
            'Bạn nhảy lên tàu đúng giây thứ 89 trong tiếng vỗ tay cổ vũ của cả toa tàu London! Dù tóc hơi ướt sương mù, tiếng Anh thực chiến của bạn đã cứu cả chuyến đi!',
        },
      },
      'ld-end-stumble': {
        id: 'ld-end-stumble',
        stepNumber: 8,
        locationEn: 'King’s Cross · Platform 9 Bench',
        speakerName: 'Narrator',
        narrationVi: 'Lỡ một nhịp nhưng thu về vô số bài học nhớ đời!',
        npcLineEn:
          'No worries, mate! The next express leaves in fifteen minutes — plenty of time for a scone.',
        ending: {
          id: 'ending-london-stumble',
          tier: 'stumble',
          badgeVi: '😅 ENDING HỤT BƯỚC (3/6)',
          titleVi: 'Chậm Một Nhịp, Giàu Thêm Kinh Nghiệm',
          epilogueVi:
            'Bạn lỡ chuyến 08:00 nhưng vẫn kịp chuyến 08:15 sau khi ăn thêm chiếc bánh scone nóng. Thử chơi lại để nhặt Thẻ Oyster và mở khóa Ending Hiếm nhé!',
        },
      },
    },
  },

  // =========================================================================
  // CAMPAIGN 2: NGÀY PHỎNG VẤN ĐỊNH MỆNH Ở MANHATTAN (B1–B2, en-US)
  // =========================================================================
  {
    id: 'manhattan-interview',
    titleVi: 'Ngày Phỏng Vấn Định Mệnh Ở Manhattan',
    subtitleVi:
      'Chinh phục buổi phỏng vấn tại công ty công nghệ tầng 42 ở New York: từ lễ tân, small talk thang máy, câu hỏi bẫy tới email cảm ơn!',
    cefrLevel: 'B1–B2',
    dialect: 'en-US',
    themeGradient: 'from-slate-950 via-purple-950 to-indigo-950',
    startNodeId: 'ny-01',
    nodes: {
      'ny-01': {
        id: 'ny-01',
        stepNumber: 1,
        locationEn: 'Midtown Manhattan · Lobby Reception',
        speakerName: 'Receptionist Elena',
        narrationVi:
          'Bạn bước vào sảnh tòa nhà kính 50 tầng ở Manhattan sớm 15 phút. Hãy check-in chuyên nghiệp với lễ tân.',
        npcLineEn:
          'Good morning! Welcome to Apex Labs. Do you have an appointment with us today?',
        choices: [
          {
            id: 'ny-01-a',
            englishDialogue:
              'Good morning! I have a 10 a.m. interview with Sarah Chen. Could you let her know I have arrived?',
            hintTagVi: 'Trang trọng & tự nhiên',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 12,
            grantItem: 'visitor-pass',
            outcomeVi:
              'Elena ấn tượng với phong thái điềm tĩnh của bạn, in ngay Thẻ Khách VIP tầng 42 và mời bạn một ly cà phê ở quầy lobby!',
            grammarLessonVi:
              'Cách mở đầu chuẩn công sở Mỹ: "I have a [time] interview with [Name]. Could you let her know...?"',
            nextNodeId: 'ny-02',
          },
          {
            id: 'ny-01-b',
            englishDialogue:
              'Hi! I arrived to your building for discuss about my job.',
            hintTagVi: 'arrive to / discuss about (Sai)',
            isGrammarCorrect: false,
            hpDelta: -10,
            confidenceDelta: -10,
            outcomeVi:
              'Elena vẫn mỉm cười lịch sự chỉ bạn ngồi ghế chờ, nhưng bạn nhận ra mình vừa dính 2 lỗi giới từ!',
            grammarLessonVi:
              'KHÔNG nói "arrive to" (dùng arrive at/in) và KHÔNG nói "discuss about" (chỉ nói "discuss the role").',
            nextNodeId: 'ny-02',
          },
        ],
      },
      'ny-02': {
        id: 'ny-02',
        stepNumber: 2,
        locationEn: 'Express Elevator · Tầng 1 → 42',
        speakerName: 'VP of Product Marcus',
        narrationVi:
          'Tình cờ người đứng chung thang máy lại chính là Phó Giám đốc Sản phẩm! Small talk ngắn 10 giây nhưng cần đúng vị trí trạng từ.',
        npcLineEn:
          'Morning! Crisp autumn day out there, huh? Heading up to the 42nd floor too?',
        choices: [
          {
            id: 'ny-02-a',
            englishDialogue:
              'Yes, indeed! I really enjoy walking through Bryant Park in the morning — it always clears my head.',
            hintTagVi: 'Vị trí trạng từ chuẩn',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 14,
            grantItem: 'hot-coffee',
            outcomeVi:
              'Marcus bật cười hào hứng vì ông cũng chạy bộ ở Bryant Park mỗi sáng! Ông còn chia cho bạn voucher cà phê nóng tại pantry tầng 42.',
            grammarLessonVi:
              'Trạng từ tần suất ("always") đứng TRƯỚC động từ thường ("always clears"); không tách động từ và tân ngữ!',
            nextNodeId: 'ny-03',
          },
          {
            id: 'ny-02-b',
            englishDialogue:
              'Yes! I enjoy very much to walk in the park — clears always my head.',
            hintTagVi: 'Tách V-O & sai vị trí always',
            isGrammarCorrect: false,
            hpDelta: -10,
            confidenceDelta: -8,
            outcomeVi:
              'Marcus hơi nheo mắt 1 giây rồi gật đầu xã giao. Cửa thang máy mở ra ở tầng 42.',
            grammarLessonVi:
              'Không tách động từ & tân ngữ bằng "very much", và sau "enjoy" phải dùng V-ing ("enjoy walking")!',
            nextNodeId: 'ny-03',
          },
        ],
      },
      'ny-03': {
        id: 'ny-03',
        stepNumber: 3,
        locationEn: 'Conference Room 42B · Sự cố Slide!',
        speakerName: 'Hiring Manager Sarah',
        narrationVi:
          'Vừa mở buổi phỏng vấn, cáp HDMI bỗng chập chờn! Bạn cần đề xuất giải pháp thông minh — coi chừng bẫy động từ "suggest"!',
        npcLineEn:
          'Oh dear, the screen is frozen. How would you like to walk us through your case study?',
        choices: [
          {
            id: 'ny-03-a',
            englishDialogue:
              'No problem at all! I suggest switching to my printed portfolio while I explain the key metrics to you.',
            hintTagVi: 'suggest V-ing & explain [sth] to [sb]',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 15,
            grantItem: 'portfolio',
            outcomeVi:
              'Sarah gật gù tán thưởng sự chuẩn bị chuyên nghiệp và khả năng xử lý khủng hoảng bình tĩnh của bạn!',
            grammarLessonVi:
              'Combo chuẩn C1: "suggest + V-ing" (không "suggest you to...") và "explain [sth] to [sb]" (không "explain you")!',
            nextNodeId: 'ny-04',
          },
          {
            id: 'ny-03-b',
            englishDialogue:
              'I suggest you to look at my phone so I can explain you the chart.',
            hintTagVi: 'suggest sb to V / explain sb (Sai)',
            isGrammarCorrect: false,
            hpDelta: -12,
            confidenceDelta: -10,
            outcomeVi:
              'Sarah phải nheo mắt nhìn màn hình điện thoại nhỏ xíu của bạn trong không khí hơi lúng túng.',
            grammarLessonVi:
              'Tránh hai bẫy kinh điển: "suggest + V-ing" (hoặc suggest that S + V) và "explain [something] to [someone]"!',
            nextNodeId: 'ny-04',
          },
        ],
      },
      'ny-04': {
        id: 'ny-04',
        stepNumber: 4,
        locationEn: 'Conference Room 42B · Câu Hỏi Bẫy Phản Biện',
        speakerName: 'Hiring Manager Sarah',
        narrationVi:
          'Sarah thử thách bạn bằng một ý kiến trái chiều về thiết kế sản phẩm. Bạn cần phản biện lịch sự đúng văn phong công sở (Register Switch)!',
        npcLineEn:
          'Honestly, I think launching this feature without user testing would save us two weeks. What do you think?',
        choices: [
          {
            id: 'ny-04-a',
            englishDialogue:
              'I see your point about speed; however, before we make a final decision, could we discuss a quick two-day pilot test?',
            hintTagVi: 'make a decision & discuss (NO about)',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 15,
            grantItem: 'signature-pen',
            outcomeVi:
              'Sarah mỉm cười thật tươi: "Câu trả lời rất sắc bén!" Cô ấy tặng bạn cây bút ký lưu niệm của Apex Labs.',
            grammarLessonVi:
              'Collocation chuẩn: "make a decision" (không "do a decision") + "discuss [noun]" không có "about" + hedging lịch sự "I see your point; however...".',
            nextNodeId: 'ny-05',
          },
          {
            id: 'ny-04-b',
            englishDialogue:
              'Your idea is totally wrong! We must do a decision and discuss about testing first.',
            hintTagVi: 'Quá thô & sai collocation',
            isGrammarCorrect: false,
            hpDelta: -18,
            confidenceDelta: -15,
            outcomeVi:
              'Cả phòng họp bỗng im lặng 3 giây vì câu "totally wrong" quá gay gắt trong phỏng vấn!',
            grammarLessonVi:
              'Tránh chê thẳng "totally wrong"; dùng "make a decision" và bỏ "about" sau "discuss".',
            nextNodeId: 'ny-05',
          },
        ],
      },
      'ny-05': {
        id: 'ny-05',
        stepNumber: 5,
        locationEn: 'Design Whiteboard · Câu Hỏi Tiến Độ',
        speakerName: 'Tech Lead Devon',
        narrationVi:
          'Devon bước vào hỏi về lịch phát hành bản thử nghiệm — coi chừng vị trí chữ "probably" trước phủ định "won’t" và chữ "enough"!',
        npcLineEn:
          'Will the mobile team be ready by Friday, or do we need a buffer?',
        choices: [
          {
            id: 'ny-05-a',
            englishDialogue:
              'They probably won’t finish all animations by Friday, so we need enough time for QA.',
            hintTagVi: 'probably won’t & enough time',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 12,
            outcomeVi:
              'Devon gật đầu tâm đắc trước đánh giá thực tế và chuẩn xác từng vị trí từ của bạn!',
            grammarLessonVi:
              '"probably" đứng TRƯỚC trợ động từ phủ định rút gọn ("probably won’t"), và "enough" đứng TRƯỚC danh từ ("enough time")!',
            nextNodeId: 'ny-06',
          },
          {
            id: 'ny-05-b',
            englishDialogue:
              'They won’t probably finish it, we don’t have time enough.',
            hintTagVi: 'won’t probably / time enough (Sai)',
            isGrammarCorrect: false,
            hpDelta: -10,
            confidenceDelta: -8,
            outcomeVi:
              'Devon nhướn mày mất 2 giây mới hiểu ý bạn, nhưng vẫn ghi chú lịch QA lên bảng.',
            grammarLessonVi:
              'Phải viết "probably won’t" và "enough time" (chỉ tính từ mới đứng trước enough: "good enough").',
            nextNodeId: 'ny-06',
          },
        ],
      },
      'ny-06': {
        id: 'ny-06',
        stepNumber: 6,
        locationEn: 'Pantry Lounge · Trò Chuyện Cuối Buổi',
        speakerName: 'VP of Product Marcus',
        narrationVi:
          'Trước khi ra về, Marcus hỏi bạn đã quen với nhịp sống nhanh ở New York chưa. Nhớ phân biệt "used to + V" và "be used to + V-ing"!',
        npcLineEn:
          'New York mornings can be pretty intense! How are you handling the fast pace?',
        choices: [
          {
            id: 'ny-06-a',
            englishDialogue:
              'I actually love the energy — I am used to working in fast-paced teams!',
            hintTagVi: 'be used to + V-ing',
            isGrammarCorrect: true,
            hpDelta: 5,
            confidenceDelta: 12,
            outcomeVi:
              'Marcus vỗ vai tán thưởng: "Đúng tinh thần Apex Labs rồi đấy!"',
            grammarLessonVi:
              '"be used to + V-ing" = đã quen với việc gì ở hiện tại ("am used to working").',
            nextNodeId: 'ny-07',
          },
          {
            id: 'ny-06-b',
            englishDialogue: 'Don’t worry, I am used to work very fast!',
            hintTagVi: 'am used to work (Sai)',
            isGrammarCorrect: false,
            hpDelta: -8,
            confidenceDelta: -6,
            outcomeVi:
              'Marcus vẫn cười thân thiện, dù câu bị khựng nhẹ vì thiếu "-ing" sau "am used to".',
            grammarLessonVi:
              'Có "am / is / are" trước "used to" thì bắt buộc dùng V-ing ("working")!',
            nextNodeId: 'ny-07',
          },
        ],
      },
      'ny-07': {
        id: 'ny-07',
        stepNumber: 7,
        locationEn: 'Writing Follow-Up Thank-You Email',
        speakerName: 'Your Laptop · Gmail Draft',
        narrationVi:
          'Buổi phỏng vấn kết thúc tốt đẹp! Giờ là cú chốt hạ: chọn câu kết email cảm ơn chuẩn xác nhất để gửi Sarah trước 5 giờ chiều.',
        npcLineEn:
          'Draft Subject: Thank you for the inspiring conversation — Product Role',
        choices: [
          {
            id: 'ny-07-rare',
            englishDialogue:
              'Thank you for welcoming me on the 42nd floor! I look forward to hearing from you and sharing the full roadmap from my portfolio.',
            hintTagVi: '🔓 Nhánh Hiếm · Cần Thẻ VIP',
            requiredItem: 'visitor-pass',
            isGrammarCorrect: true,
            hpDelta: 10,
            confidenceDelta: 20,
            outcomeVi:
              'Chỉ 2 tiếng sau, điện thoại rung lên: Sarah và Marcus gửi ngay thư mời nhận việc kèm mức đãi ngộ cao nhất khung!',
            grammarLessonVi:
              '"look forward to + V-ing" ("hearing") kết hợp cá nhân hóa chi tiết buổi phỏng vấn là công thức vàng.',
            nextNodeId: 'ny-end-rare',
          },
          {
            id: 'ny-07-good',
            englishDialogue:
              'Thank you again for your time today! I look forward to hearing from you soon.',
            hintTagVi: 'look forward to + V-ing',
            isGrammarCorrect: true,
            hpDelta: 0,
            confidenceDelta: 10,
            outcomeVi:
              'Email gọn sạch chuẩn mực! Hôm sau bạn nhận được lời mời vào vòng ăn trưa thân mật cùng cả team ở Manhattan.',
            grammarLessonVi:
              'Chuẩn: "look forward to hearing from you" (nhớ đuôi -ing sau giới từ "to").',
            nextNodeId: 'ny-end-funny',
          },
          {
            id: 'ny-07-bad',
            englishDialogue:
              'Thx a lot Sarah! I look forward to hear from u asap, btw loved the free snacks!',
            hintTagVi: 'Sai văn phong & look forward to hear',
            isGrammarCorrect: false,
            hpDelta: -15,
            confidenceDelta: -15,
            outcomeVi:
              'Bạn lỡ tay bấm Send phiên bản toàn slang tin nhắn "Thx / u / asap" và quên "-ing" ở "hearing"!',
            grammarLessonVi:
              'Trong email sau phỏng vấn tuyệt đối giữ văn phong chuyên nghiệp và dùng "look forward to hearing".',
            nextNodeId: 'ny-end-stumble',
          },
        ],
      },
      'ny-end-rare': {
        id: 'ny-end-rare',
        stepNumber: 8,
        locationEn: 'Apex Labs · 42nd Floor Offer Call',
        speakerName: 'VP Marcus & Sarah',
        narrationVi: 'Bạn đã chinh phục Manhattan một cách ngoạn mục!',
        npcLineEn:
          'Congratulations! We would love to offer you the Senior Product position — welcome to New York!',
        ending: {
          id: 'ending-ny-rare',
          tier: 'rare',
          badgeVi: '🏆 ENDING HIẾM (4/6)',
          titleVi: 'Chốt Offer Tầng 42 Ngay Trong Ngày',
          epilogueVi:
            'Từ câu check-in sắc sảo, màn small talk thang máy với Phó Giám đốc đến cú xử lý sự cố slide bằng hồ sơ bản in — tiếng Anh công sở chuẩn mực đã mang về chiếc Offer trong mơ!',
        },
      },
      'ny-end-funny': {
        id: 'ny-end-funny',
        stepNumber: 8,
        locationEn: 'Bryant Park · Team Lunch Invite',
        speakerName: 'Hiring Manager Sarah',
        narrationVi: 'Một kết thúc ấm áp và tràn ngập tiếng cười!',
        npcLineEn:
          'Loved your energy! Grab a coffee with the team tomorrow — and yes, the projector is finally fixed!',
        ending: {
          id: 'ending-ny-funny',
          tier: 'funny',
          badgeVi: '😂 ENDING HÀI HƯỚC (5/6)',
          titleVi: 'Chiến Thắng Trái Tim Cả Team Manhattan',
          epilogueVi:
            'Dù chiếc máy chiếu phản chủ giữa trận, sự tự tin và câu email kết chuẩn mực đã giúp bạn lọt thẳng vòng cuối cùng lời mời ăn trưa miễn phí giữa công viên Bryant!',
        },
      },
      'ny-end-stumble': {
        id: 'ny-end-stumble',
        stepNumber: 8,
        locationEn: 'Subway Home · Reviewing Interview Notes',
        speakerName: 'Narrator',
        narrationVi: 'Một trải nghiệm quý giá cho lần phỏng vấn tiếp theo!',
        npcLineEn:
          'Every great career starts with one unforgettable practice interview. Ready for a rematch?',
        ending: {
          id: 'ending-ny-stumble',
          tier: 'stumble',
          badgeVi: '😅 ENDING HỤT BƯỚC (6/6)',
          titleVi: 'Rút Kinh Nghiệm Từ Chiếc Email Phút Chót',
          epilogueVi:
            'Chỉ vì vài lỗi nhỏ về văn phong & giới từ mà cơ hội vụt qua sát nút. Bấm chơi lại chiến dịch, nhặt đủ vật phẩm để mở khóa Ending Hiếm nhé!',
        },
      },
    },
  },
];

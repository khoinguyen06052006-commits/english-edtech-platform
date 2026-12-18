export type RoleplayTone = 'casual' | 'polite' | 'formal';

export type NpcExpression =
  | 'happy'
  | 'neutral'
  | 'surprised'
  | 'concerned'
  | 'impressed';

export type RoleplayAccent = 'en-GB' | 'en-US';

export interface RoleplayKeyPhrase {
  phrase: string;
  ipa: string;
  meaningVi: string;
  usageNote: string;
}

export interface RoleplayChoice {
  id: string;
  text: string;
  translationVi: string;
  tone: RoleplayTone;
  scoreDelta: number; // 0..25 per turn
  npcMood: NpcExpression;
  npcReaction: string;
  npcReactionVi: string;
  feedbackVi: string;
  keyPhrase: RoleplayKeyPhrase;
  nextNodeId: string | null;
}

export interface RoleplayNode {
  id: string;
  stepNumber: number;
  npcLine: string;
  npcLineVi: string;
  defaultMood: NpcExpression;
  contextHintVi: string;
  choices: RoleplayChoice[];
}

export interface RoleplayScenario {
  id: string;
  title: string;
  subtitleVi: string;
  cefrBadge: string;
  accent: RoleplayAccent;
  locationLabel: string;
  npcName: string;
  npcRoleVi: string;
  characterTheme: {
    skin: string;
    hair: string;
    shirt: string;
    accentColor: string;
    accessory: 'apron' | 'lanyard' | 'blazer' | 'glasses' | 'tie' | 'headset';
  };
  startNodeId: string;
  totalTurns: number;
  nodes: Record<string, RoleplayNode>;
}

export const ROLEPLAY_TONE_META: Record<
  RoleplayTone,
  { label: string; badgeClass: string }
> = {
  casual: {
    label: 'Thân mật',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  polite: {
    label: 'Lịch sự',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  formal: {
    label: 'Trang trọng',
    badgeClass:
      'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
};

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Quán cà phê London (A1–A2, en-GB)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'london-cafe',
    title: 'Quán Cà Phê London',
    subtitleVi: 'Gọi đồ uống, xin đổi sang sữa yến mạch & thanh toán lịch sự chuẩn Anh–Anh',
    cefrBadge: 'A1–A2',
    accent: 'en-GB',
    locationLabel: 'Soho Coffee House, London',
    npcName: 'Oliver',
    npcRoleVi: 'Nhân viên pha chế (Barista)',
    characterTheme: {
      skin: '#f8d5b8',
      hair: '#4a3525',
      shirt: '#065f46',
      accentColor: '#10b981',
      accessory: 'apron',
    },
    startNodeId: 'cafe-1',
    totalTurns: 4,
    nodes: {
      'cafe-1': {
        id: 'cafe-1',
        stepNumber: 1,
        npcLine:
          'Morning! Lovely rainy day in London, isn’t it? What can I get for you today?',
        npcLineVi:
          'Chào buổi sáng! Một ngày mưa dễ chịu ở London phải không? Hôm nay tôi lấy gì cho bạn đây?',
        defaultMood: 'happy',
        contextHintVi: 'Gọi một ly flat white theo cách tự nhiên, lịch sự tại Anh.',
        choices: [
          {
            id: 'cafe-1-a',
            text: 'Give me a flat white right now.',
            translationVi: 'Đưa cho tôi một ly flat white ngay.',
            tone: 'casual',
            scoreDelta: 8,
            npcMood: 'surprised',
            npcReaction: 'Oh, right away then! A flat white coming up. Any milk preference?',
            npcReactionVi: 'Ồ, có ngay đây! Một ly flat white. Bạn có yêu cầu gì về sữa không?',
            feedbackVi:
              'Ở Anh, nói "Give me..." hơi cộc lốc giống ra lệnh. Hãy dùng "Could I have... please?" để nghe lịch sự và thiện cảm hơn.',
            keyPhrase: {
              phrase: 'Could I have a flat white, please?',
              ipa: '/kʊd aɪ hæv ə flæt waɪt pliːz/',
              meaningVi: 'Cho tôi gọi một ly flat white nhé?',
              usageNote: 'Mẫu câu gọi đồ tự nhiên và lịch sự nhất tại quán ăn/cà phê Anh–Mỹ.',
            },
            nextNodeId: 'cafe-2-milk',
          },
          {
            id: 'cafe-1-b',
            text: 'Morning! Could I have a flat white, please?',
            translationVi: 'Chào buổi sáng! Cho mình gọi một ly flat white nhé?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Of course! One flat white. Would you like regular milk or a dairy-free option?',
            npcReactionVi: 'Tất nhiên rồi! Một ly flat white. Bạn muốn sữa thường hay loại không chứa sữa bò?',
            feedbackVi:
              'Tuyệt vời! Chào lại "Morning!" kèm "Could I have..., please?" rất tự nhiên và đúng chuẩn văn hóa quán cà phê London.',
            keyPhrase: {
              phrase: 'Could I have a flat white, please?',
              ipa: '/kʊd aɪ hæv ə flæt waɪt pliːz/',
              meaningVi: 'Cho mình một ly flat white nhé?',
              usageNote: 'Kết hợp Could I have + món + please cực kỳ lịch sự.',
            },
            nextNodeId: 'cafe-2-milk',
          },
          {
            id: 'cafe-1-c',
            text: 'Good morning, sir. I would like to formally request one flat white coffee.',
            translationVi: 'Chào buổi sáng thưa ngài. Tôi muốn trang trọng yêu cầu một ly cà phê flat white.',
            tone: 'formal',
            scoreDelta: 14,
            npcMood: 'neutral',
            npcReaction: 'Haha, very polite! No need to be so formal, mate. Regular milk or oat milk?',
            npcReactionVi: 'Haha, lịch sự quá! Không cần khách sáo vậy đâu bạn. Sữa thường hay sữa yến mạch?',
            feedbackVi:
              'Đúng ngữ pháp nhưng hơi quá trang trọng ("formally request", "sir") cho một quán cà phê bình dân. "Could I have..." hoặc "I’ll have..." sẽ tự nhiên hơn.',
            keyPhrase: {
              phrase: 'I would like a flat white, please.',
              ipa: '/aɪ wʊd laɪk ə flæt waɪt pliːz/',
              meaningVi: 'Tôi muốn gọi một ly flat white.',
              usageNote: 'Trang trọng vừa đủ mà không bị cứng nhắc.',
            },
            nextNodeId: 'cafe-2-milk',
          },
        ],
      },
      'cafe-2-milk': {
        id: 'cafe-2-milk',
        stepNumber: 2,
        npcLine:
          'We’ve got whole milk, semi-skimmed, oat, and almond milk. Which one works for you?',
        npcLineVi:
          'Quán có sữa nguyên kem, ít béo, sữa yến mạch và hạnh nhân. Bạn chọn loại nào?',
        defaultMood: 'happy',
        contextHintVi: 'Hỏi đổi sang sữa yến mạch và hỏi nhẹ xem có phụ thu không.',
        choices: [
          {
            id: 'cafe-2-a',
            text: 'Could you swap it for oat milk, please? Is there an extra charge?',
            translationVi: 'Bạn đổi giúp mình sang sữa yến mạch được không? Có tính thêm phí không nhỉ?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'happy',
            npcReaction: 'No extra charge at all! Oat milk is on us. Having it here or to take away?',
            npcReactionVi: 'Không phụ thu gì đâu! Sữa yến mạch miễn phí. Bạn uống tại quán hay mang đi?',
            feedbackVi:
              'Cụm "swap it for oat milk" và "Is there an extra charge?" cực kỳ bản xứ, gọn và lịch sự.',
            keyPhrase: {
              phrase: 'Could you swap it for oat milk, please?',
              ipa: '/kʊd juː swɒp ɪt fɔːr əʊt mɪlk pliːz/',
              meaningVi: 'Bạn đổi giúp sang sữa yến mạch được không?',
              usageNote: 'swap A for B = đổi A lấy B.',
            },
            nextNodeId: 'cafe-3-seat',
          },
          {
            id: 'cafe-2-b',
            text: 'Oat milk! Regular milk hurts my tummy.',
            translationVi: 'Sữa yến mạch nhé! Sữa thường làm mình đau bụng.',
            tone: 'casual',
            scoreDelta: 18,
            npcMood: 'happy',
            npcReaction: 'Gotcha, oat milk it is—no extra cost! Are you drinking in or taking away?',
            npcReactionVi: 'Hiểu rồi, sữa yến mạch nhé—không phụ thu! Bạn uống tại chỗ hay mang đi?',
            feedbackVi:
              'Thân thiện, dễ hiểu và hợp không khí quán cà phê. Bạn có thể thêm "please" ở cuối để ghi điểm cao hơn ở Anh.',
            keyPhrase: {
              phrase: 'Oat milk, please — I’m lactose intolerant.',
              ipa: '/əʊt mɪlk pliːz aɪm ˈlæktəʊs ɪnˈtɒlərənt/',
              meaningVi: 'Cho sữa yến mạch nhé — mình không dung nạp lactose.',
              usageNote: 'Rất hữu ích khi đi du lịch nước ngoài.',
            },
            nextNodeId: 'cafe-3-seat',
          },
          {
            id: 'cafe-2-c',
            text: 'I require oat milk instead of dairy milk.',
            translationVi: 'Tôi yêu cầu sữa yến mạch thay vì sữa bò.',
            tone: 'formal',
            scoreDelta: 12,
            npcMood: 'neutral',
            npcReaction: 'Sure thing, oat milk noted. Would you like that to have in or take away?',
            npcReactionVi: 'Được thôi, đã ghi sữa yến mạch. Bạn dùng tại quán hay mang đi?',
            feedbackVi:
              'Động từ "require" nghe giống văn bản hành chính. Trong hội thoại hàng ngày, "Could I have oat milk instead?" tự nhiên hơn nhiều.',
            keyPhrase: {
              phrase: 'Could I have oat milk instead?',
              ipa: '/kʊd aɪ hæv əʊt mɪlk ɪnˈsted/',
              meaningVi: 'Cho tôi dùng sữa yến mạch thay thế được không?',
              usageNote: 'Ngắn gọn, thân thiện khi đổi món/nguyên liệu.',
            },
            nextNodeId: 'cafe-3-seat',
          },
        ],
      },
      'cafe-3-seat': {
        id: 'cafe-3-seat',
        stepNumber: 3,
        npcLine:
          'Will you be sitting in or taking away? Also, our croissants just came out of the oven!',
        npcLineVi:
          'Bạn ngồi tại quán hay mang đi? Ngoài ra bánh sừng bò vừa mới ra lò đấy!',
        defaultMood: 'happy',
        contextHintVi: 'Chọn mang đi (take away — kiểu Anh) và lịch sự từ chối bánh.',
        choices: [
          {
            id: 'cafe-3-a',
            text: 'To take away, please. No pastry today, thanks — maybe next time!',
            translationVi: 'Cho mình mang đi nhé. Hôm nay không ăn bánh, cảm ơn — để lần sau vậy!',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Brilliant, one oat flat white to take away. That comes to £3.60 altogether.',
            npcReactionVi: 'Tuyệt vời, một ly flat white sữa yến mạch mang đi. Tổng cộng 3,60 bảng nhé.',
            feedbackVi:
              'Xuất sắc! Tại Anh dùng "to take away" (Mỹ dùng "to go") và từ chối kèm "thanks — maybe next time!" cực kỳ duyên dáng.',
            keyPhrase: {
              phrase: 'To take away, please.',
              ipa: '/tuː teɪk əˈweɪ pliːz/',
              meaningVi: 'Cho mình mang đi nhé (Anh–Anh).',
              usageNote: 'Tại Anh nói "take away", tại Mỹ nói "to go".',
            },
            nextNodeId: 'cafe-4-pay',
          },
          {
            id: 'cafe-3-b',
            text: 'To go. No croissant.',
            translationVi: 'Mang đi. Không lấy bánh.',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'neutral',
            npcReaction: 'Alright, takeaway cup it is. That’ll be £3.60, please.',
            npcReactionVi: 'Được rồi, ly mang đi. Của bạn hết 3,60 bảng nhé.',
            feedbackVi:
              'Câu hơi cụt khi từ chối. Chỉ cần thêm "No thanks" hoặc "I’m good, thanks" là nghe mềm mại hơn hẳn.',
            keyPhrase: {
              phrase: 'I’m good for food today, thanks!',
              ipa: '/aɪm ɡʊd fɔː fuːd təˈdeɪ θæŋks/',
              meaningVi: 'Hôm nay mình không gọi thêm đồ ăn đâu, cảm ơn!',
              usageNote: 'Cách từ chối lời mời mua thêm rất tự nhiên.',
            },
            nextNodeId: 'cafe-4-pay',
          },
        ],
      },
      'cafe-4-pay': {
        id: 'cafe-4-pay',
        stepNumber: 4,
        npcLine:
          'That’ll be £3.60, please. You can tap your card right here whenever you’re ready.',
        npcLineVi:
          'Của bạn hết 3,60 bảng. Bạn có thể chạm thẻ ở ngay đây khi sẵn sàng.',
        defaultMood: 'happy',
        contextHintVi: 'Thanh toán không chạm và nói lời cảm ơn kết thúc tự nhiên.',
        choices: [
          {
            id: 'cafe-4-a',
            text: 'Great, I’ll pay by contactless. No need for a receipt, cheers!',
            translationVi: 'Tuyệt, mình trả bằng chạm thẻ nhé. Không cần hóa đơn đâu, cảm ơn bạn!',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'All sorted! Here’s your flat white. Cheers, have a lovely day!',
            npcReactionVi: 'Xong rồi! Flat white của bạn đây. Cảm ơn và chúc một ngày tốt lành!',
            feedbackVi:
              'Quá chuẩn chất London! Từ "cheers" (cảm ơn thân thiện) và "No need for a receipt" được người bản xứ Anh dùng hàng ngày.',
            keyPhrase: {
              phrase: 'No need for a receipt, cheers!',
              ipa: '/nəʊ niːd fɔːr ə rɪˈsiːt tʃɪəz/',
              meaningVi: 'Không cần hóa đơn đâu, cảm ơn bạn!',
              usageNote: 'Lưu ý: chữ "p" trong receipt là âm câm (/rɪˈsiːt/).',
            },
            nextNodeId: null,
          },
          {
            id: 'cafe-4-b',
            text: 'Here is my card. Thank you very much for your assistance.',
            translationVi: 'Thẻ của tôi đây. Cảm ơn rất nhiều vì sự hỗ trợ của bạn.',
            tone: 'formal',
            scoreDelta: 18,
            npcMood: 'happy',
            npcReaction: 'Payment went through! Here’s your coffee—enjoy your morning.',
            npcReactionVi: 'Thanh toán xong rồi! Cà phê của bạn đây—chúc buổi sáng vui vẻ.',
            feedbackVi:
              'Lịch sự và rõ ràng, chỉ hơi trang trọng nhẹ với "assistance". Ở quán cà phê có thể nói ngắn gọn "Thanks a lot!" hoặc "Cheers!".',
            keyPhrase: {
              phrase: 'Can I pay by contactless?',
              ipa: '/kæn aɪ peɪ baɪ ˈkɒntæktləs/',
              meaningVi: 'Mình thanh toán chạm thẻ được không?',
              usageNote: 'contactless = thanh toán không chạm (thẻ/Apple Pay).',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Check-in sân bay bị trễ chuyến (A2–B1, en-US)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'airport-delay',
    title: 'Check-in Sân Bay Bị Trễ Chuyến',
    subtitleVi: 'Hỏi cổng bay, đổi chuyến nối tiếp, kiểm tra hành lý ký gửi tại sân bay Mỹ',
    cefrBadge: 'A2–B1',
    accent: 'en-US',
    locationLabel: 'San Francisco International Airport (SFO)',
    npcName: 'Hannah',
    npcRoleVi: 'Nhân viên quầy hỗ trợ hàng không',
    characterTheme: {
      skin: '#f3cfb6',
      hair: '#1e293b',
      shirt: '#1d4ed8',
      accentColor: '#38bdf8',
      accessory: 'lanyard',
    },
    startNodeId: 'air-1',
    totalTurns: 4,
    nodes: {
      'air-1': {
        id: 'air-1',
        stepNumber: 1,
        npcLine:
          'Hi there, welcome to Pacific Air! I see we’ve had some weather delays this morning. How can I help you?',
        npcLineVi:
          'Chào bạn đến với Pacific Air! Sáng nay thời tiết khiến vài chuyến bị trễ. Tôi giúp gì được cho bạn?',
        defaultMood: 'concerned',
        contextHintVi: 'Giải thích ngắn gọn bạn bị lỡ chuyến nối tiếp do chuyến trước đến trễ.',
        choices: [
          {
            id: 'air-1-a',
            text: 'My incoming flight was delayed, so I missed my connection to Chicago. Could you help me rebook?',
            translationVi: 'Chuyến bay đến của tôi bị trễ nên tôi lỡ chuyến nối sang Chicago. Bạn giúp tôi đổi chuyến được không?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'I’m so sorry about that! Let me pull up your booking right away—may I see your boarding pass?',
            npcReactionVi: 'Thật xin lỗi về sự cố đó! Để tôi kiểm tra mã đặt chỗ ngay—cho tôi xem thẻ lên máy bay nhé?',
            feedbackVi:
              'Rất mạch lạc và bình tĩnh! Các từ khóa "incoming flight", "missed my connection" và "rebook" giúp nhân viên xử lý ngay lập tức.',
            keyPhrase: {
              phrase: 'I missed my connection. Could you help me rebook?',
              ipa: '/aɪ mɪst maɪ kəˈnekʃən kʊd juː help miː ˌriːˈbʊk/',
              meaningVi: 'Tôi bị lỡ chuyến nối tiếp. Bạn giúp tôi đặt lại chuyến được không?',
              usageNote: 'missed my connection = lỡ chuyến bay nối tiếp.',
            },
            nextNodeId: 'air-2-rebook',
          },
          {
            id: 'air-1-b',
            text: 'This is ridiculous! Your airline made me miss my flight. Fix it now!',
            translationVi: 'Thật vô lý! Hãng các người làm tôi lỡ chuyến. Sửa ngay đi!',
            tone: 'casual',
            scoreDelta: 6,
            npcMood: 'concerned',
            npcReaction: 'I completely understand your frustration. Please hand me your passport so I can check the next available seat.',
            npcReactionVi: 'Tôi hiểu sự bực bội của bạn. Vui lòng đưa hộ chiếu để tôi kiểm tra ghế trống kế tiếp.',
            feedbackVi:
              'Trút giận trực tiếp lên nhân viên quầy thường khiến quá trình hỗ trợ căng thẳng hơn. Giữ giọng bình tĩnh sẽ giúp bạn dễ được ưu tiên nâng hạng/voucher hơn.',
            keyPhrase: {
              phrase: 'Could you check the next available flight for me?',
              ipa: '/kʊd juː tʃek ðə nekst əˈveɪləbəl flaɪt fɔːr miː/',
              meaningVi: 'Bạn kiểm tra giúp tôi chuyến trống gần nhất được không?',
              usageNote: 'Luôn hữu ích khi đổi chuyến khẩn cấp.',
            },
            nextNodeId: 'air-2-recovery',
          },
          {
            id: 'air-1-c',
            text: 'Excuse me, my flight is late. I need another plane to Chicago, please.',
            translationVi: 'Xin lỗi, chuyến tôi bị trễ. Tôi cần máy bay khác tới Chicago.',
            tone: 'polite',
            scoreDelta: 17,
            npcMood: 'happy',
            npcReaction: 'No problem, I’ll get you on the next flight to Chicago! Could I see your ID and boarding pass?',
            npcReactionVi: 'Không vấn đề gì, tôi sẽ chuyển bạn sang chuyến tiếp tới Chicago! Cho tôi xem giấy tờ nhé?',
            feedbackVi:
              'Lịch sự và dễ hiểu! Dùng "rebook onto the next flight" thay cho "another plane" sẽ nghe chuyên nghiệp hơn.',
            keyPhrase: {
              phrase: 'Could I be rebooked onto the next flight?',
              ipa: '/kʊd aɪ biː ˌriːˈbʊkt ˈɒntuː ðə nekst flaɪt/',
              meaningVi: 'Tôi có thể được chuyển sang chuyến bay kế tiếp không?',
              usageNote: 'Cấu trúc bị động lịch sự khi đề nghị hãng hỗ trợ.',
            },
            nextNodeId: 'air-2-rebook',
          },
        ],
      },
      'air-2-recovery': {
        id: 'air-2-recovery',
        stepNumber: 2,
        npcLine:
          'I’ve found a seat on Flight PA408 leaving at 3:40 PM from Gate B14. Would you like me to confirm that?',
        npcLineVi:
          'Tôi tìm được ghế trên chuyến PA408 khởi hành lúc 3:40 chiều tại cổng B14. Bạn có muốn tôi xác nhận không?',
        defaultMood: 'neutral',
        contextHintVi: 'Hạ nhiệt cuộc trò chuyện, cảm ơn và hỏi về hành lý ký gửi.',
        choices: [
          {
            id: 'air-2r-a',
            text: 'Sorry for snapping earlier—yes, please confirm PA408! Will my checked bag be transferred automatically?',
            translationVi: 'Xin lỗi vì lúc nãy hơi nóng nảy—vâng, xác nhận PA408 giúp tôi nhé! Hành lý ký gửi của tôi có tự động chuyển sang không?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'happy',
            npcReaction: 'No worries at all, travel days are stressful! Yes, I’ve tagged your checked bag to transfer straight to PA408.',
            npcReactionVi: 'Không sao đâu, đi bay hay căng thẳng mà! Có nhé, tôi đã gắn thẻ chuyển hành lý thẳng sang PA408.',
            feedbackVi:
              'Màn chữa cháy điểm 10! Một lời xin lỗi ngắn ("Sorry for snapping earlier") lập tức lấy lại thiện cảm và giúp câu hỏi về hành lý được ưu tiên.',
            keyPhrase: {
              phrase: 'Will my checked bag be transferred automatically?',
              ipa: '/wɪl maɪ tʃekt bæɡ biː trænsˈfɜːrd ˌɔːtəˈmætɪkli/',
              meaningVi: 'Hành lý ký gửi của tôi có được chuyển tự động không?',
              usageNote: 'checked bag = hành lý ký gửi (carry-on = hành lý xách tay).',
            },
            nextNodeId: 'air-3-gate',
          },
          {
            id: 'air-2r-b',
            text: 'Fine, confirm it. Where is my suitcase?',
            translationVi: 'Được rồi, xác nhận đi. Vali của tôi ở đâu?',
            tone: 'casual',
            scoreDelta: 10,
            npcMood: 'neutral',
            npcReaction: 'It’s confirmed. Your luggage is being transferred to the new flight.',
            npcReactionVi: 'Đã xác nhận. Hành lý đang được chuyển sang chuyến mới.',
            feedbackVi:
              'Vẫn giải quyết được việc nhưng khá khô khan. Hỏi rõ "be transferred automatically" sẽ chắc chắn hơn.',
            keyPhrase: {
              phrase: 'Could you double-check my baggage tag?',
              ipa: '/kʊd juː ˌdʌbəlˈtʃek maɪ ˈbæɡɪdʒ tæɡ/',
              meaningVi: 'Bạn kiểm tra lại giúp tôi thẻ hành lý được không?',
              usageNote: 'double-check = kiểm tra lại lần nữa cho chắc.',
            },
            nextNodeId: 'air-3-gate',
          },
        ],
      },
      'air-2-rebook': {
        id: 'air-2-rebook',
        stepNumber: 2,
        npcLine:
          'Good news! I can get you on Flight PA408 departing at 3:40 PM from Gate B14. Would you prefer an aisle or window seat?',
        npcLineVi:
          'Tin tốt đây! Tôi có thể xếp bạn vào chuyến PA408 bay lúc 3:40 chiều ở cổng B14. Bạn thích ghế lối đi hay cửa sổ?',
        defaultMood: 'happy',
        contextHintVi: 'Chọn ghế và hỏi xác nhận hành lý ký gửi có tự động chuyển chuyến không.',
        choices: [
          {
            id: 'air-2-a',
            text: 'An aisle seat would be wonderful, thank you! Also, will my checked luggage transfer automatically?',
            translationVi: 'Ghế lối đi thì tuyệt quá, cảm ơn bạn! À, hành lý ký gửi của tôi có tự động chuyển sang không?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'You got seat 14C, aisle! And yes, I’ve updated your bag tag so it goes straight onto PA408.',
            npcReactionVi: 'Bạn có ghế 14C lối đi nhé! Đúng rồi, tôi đã cập nhật thẻ hành lý để chuyển thẳng lên PA408.',
            feedbackVi:
              'Mượt mà như người bản xứ! "An aisle seat would be wonderful" vừa lịch sự vừa tạo bầu không khí vui vẻ.',
            keyPhrase: {
              phrase: 'An aisle seat, please.',
              ipa: '/æn aɪl siːt pliːz/',
              meaningVi: 'Cho tôi ghế gần lối đi nhé.',
              usageNote: 'Lưu ý phát âm: "aisle" đọc là /aɪl/ (chữ "s" câm!).',
            },
            nextNodeId: 'air-3-gate',
          },
          {
            id: 'air-2-b',
            text: 'Window seat. Do I need to pick up my bag?',
            translationVi: 'Ghế cửa sổ. Tôi có cần ra lấy lại vali không?',
            tone: 'casual',
            scoreDelta: 17,
            npcMood: 'happy',
            npcReaction: 'Window seat 14A coming right up! No need to claim your bag—we’re transferring it for you.',
            npcReactionVi: 'Ghế cửa sổ 14A có ngay! Không cần ra lấy vali đâu—hãng sẽ tự chuyển giúp bạn.',
            feedbackVi:
              'Rõ ràng và trực diện. Dùng "claim my bag" hoặc "transfer automatically" sẽ chuẩn thuật ngữ sân bay hơn.',
            keyPhrase: {
              phrase: 'Do I need to claim my baggage and re-check it?',
              ipa: '/duː aɪ niːd tuː kleɪm maɪ ˈbæɡɪdʒ ænd ˌriːˈtʃek ɪt/',
              meaningVi: 'Tôi có cần lấy hành lý rồi ký gửi lại không?',
              usageNote: 'Rất quan trọng khi bay quá cảnh (transit).',
            },
            nextNodeId: 'air-3-gate',
          },
        ],
      },
      'air-3-gate': {
        id: 'air-3-gate',
        stepNumber: 3,
        npcLine:
          'Here is your new boarding pass. Boarding starts at 3:05 PM at Gate B14, about a 10-minute walk from here.',
        npcLineVi:
          'Thẻ lên máy bay mới của bạn đây. Giờ lên máy bay bắt đầu lúc 3:05 chiều tại cổng B14, đi bộ khoảng 10 phút.',
        defaultMood: 'happy',
        contextHintVi: 'Hỏi lịch sự xem hãng có phiếu ăn (meal voucher) do trễ chuyến lâu không.',
        choices: [
          {
            id: 'air-3-a',
            text: 'Since it’s a three-hour wait, am I eligible for a meal voucher by any chance?',
            translationVi: 'Vì phải chờ tới 3 tiếng, liệu tôi có đủ điều kiện nhận phiếu ăn không nhỉ?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Great question! Yes, here’s a $20 meal voucher you can use at any café near Terminal B.',
            npcReactionVi: 'Câu hỏi hay đấy! Có chứ, phiếu ăn 20 đô bạn dùng được ở mọi quán gần nhà ga B.',
            feedbackVi:
              'Cụm "am I eligible for... by any chance?" cực kỳ khéo léo — nghe lịch sự, không đòi hỏi mà tỉ lệ được hỗ trợ cực cao!',
            keyPhrase: {
              phrase: 'Am I eligible for a meal voucher by any chance?',
              ipa: '/æm aɪ ˈelɪdʒəbəl fɔːr ə miːl ˈvaʊtʃər baɪ ˈeni tʃæns/',
              meaningVi: 'Liệu tôi có thuộc diện được nhận phiếu ăn không nhỉ?',
              usageNote: 'by any chance = liệu có thể nào (làm mềm câu hỏi).',
            },
            nextNodeId: 'air-4-close',
          },
          {
            id: 'air-3-b',
            text: 'Are you going to pay for my lunch?',
            translationVi: 'Hãng có định trả tiền bữa trưa cho tôi không?',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'surprised',
            npcReaction: 'We do provide a $15 meal voucher for delays over two hours—here you go.',
            npcReactionVi: 'Hãng có hỗ trợ phiếu ăn 15 đô cho chuyến trễ trên 2 tiếng—của bạn đây.',
            feedbackVi:
              'Hơi thẳng thắn quá. Dùng thuật ngữ "meal voucher" cùng "Could I check if..." sẽ nghe tinh tế hơn nhiều.',
            keyPhrase: {
              phrase: 'Does the airline provide meal vouchers for delays?',
              ipa: '/dʌz ði ˈeəlaɪn prəˈvaɪd miːl ˈvaʊtʃərz fɔːr dɪˈleɪz/',
              meaningVi: 'Hãng có cấp phiếu ăn khi bị trễ chuyến không?',
              usageNote: 'Cách hỏi trung lập, chuyên nghiệp.',
            },
            nextNodeId: 'air-4-close',
          },
        ],
      },
      'air-4-close': {
        id: 'air-4-close',
        stepNumber: 4,
        npcLine:
          'You’re all set for Gate B14! Is there anything else I can assist you with before you head over?',
        npcLineVi:
          'Mọi thứ cho cổng B14 đã xong xuôi! Tôi còn có thể hỗ trợ gì thêm trước khi bạn di chuyển không?',
        defaultMood: 'happy',
        contextHintVi: 'Cảm ơn chân thành và xác nhận hướng đi tới cổng B14.',
        choices: [
          {
            id: 'air-4-a',
            text: 'That’s everything — thank you so much for sorting this out so quickly. Have a great shift!',
            translationVi: 'Đủ hết rồi — cảm ơn bạn rất nhiều vì đã xử lý nhanh gọn như vậy. Chúc bạn ca làm việc vui vẻ!',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Aww, thank you! Safe travels to Chicago and enjoy your flight!',
            npcReactionVi: 'Ôi cảm ơn bạn! Thượng lộ bình an tới Chicago và chúc bay vui vẻ nhé!',
            feedbackVi:
              'Cụm "sorting this out" (giải quyết ổn thỏa) và lời chúc "Have a great shift!" thể hiện sự tinh tế đỉnh cao trong giao tiếp Mỹ.',
            keyPhrase: {
              phrase: 'Thank you so much for sorting this out!',
              ipa: '/θæŋk juː səʊ mʌtʃ fɔːr ˈsɔːrtɪŋ ðɪs aʊt/',
              meaningVi: 'Cảm ơn bạn rất nhiều vì đã xử lý ổn thỏa việc này!',
              usageNote: 'sort something out = giải quyết gọn gàng một rắc rối.',
            },
            nextNodeId: null,
          },
          {
            id: 'air-4-b',
            text: 'No, that’s all. Thanks.',
            translationVi: 'Không, vậy thôi. Cảm ơn.',
            tone: 'casual',
            scoreDelta: 17,
            npcMood: 'happy',
            npcReaction: 'You’re welcome! Have a safe flight to Chicago.',
            npcReactionVi: 'Không có gì! Chúc bạn chuyến bay an toàn tới Chicago.',
            feedbackVi:
              'Ổn áp, ngắn gọn và lịch sự cơ bản. Thêm một câu cảm ơn cụ thể sẽ giúp bạn tạo ấn tượng tốt hơn.',
            keyPhrase: {
              phrase: 'I really appreciate your help!',
              ipa: '/aɪ ˈrɪəli əˈpriːʃieɪt jɔːr help/',
              meaningVi: 'Tôi thực sự trân trọng sự giúp đỡ của bạn!',
              usageNote: 'Câu cảm ơn trang nhã dùng được ở mọi tình huống dịch vụ.',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Khách sạn & Xử lý sự cố phòng (B1, en-GB)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'hotel-room-issue',
    title: 'Khách Sạn & Xử Lý Sự Cố Phòng',
    subtitleVi: 'Báo máy lạnh hỏng, đề nghị đổi phòng khéo léo và xác nhận hỗ trợ chuyển hành lý',
    cefrBadge: 'B1',
    accent: 'en-GB',
    locationLabel: 'The Kensington Boutique Hotel, London',
    npcName: 'Claire',
    npcRoleVi: 'Lễ tân khách sạn (Front Desk)',
    characterTheme: {
      skin: '#f9dcc4',
      hair: '#7c2d12',
      shirt: '#4c1d95',
      accentColor: '#a855f7',
      accessory: 'blazer',
    },
    startNodeId: 'hotel-1',
    totalTurns: 4,
    nodes: {
      'hotel-1': {
        id: 'hotel-1',
        stepNumber: 1,
        npcLine:
          'Good evening! Welcome back to the front desk. Is everything comfortable in Room 412?',
        npcLineVi:
          'Chào buổi tối! Chào mừng quý khách quay lại quầy lễ tân. Phòng 412 có thoải mái không ạ?',
        defaultMood: 'happy',
        contextHintVi: 'Báo sự cố máy lạnh không mát theo cách lịch sự, rõ ràng.',
        choices: [
          {
            id: 'hotel-1-a',
            text: 'Good evening. I’m afraid there seems to be an issue with the air conditioning in Room 412 — it’s blowing warm air.',
            translationVi: 'Chào buổi tối. Tôi e là máy lạnh phòng 412 đang có vấn đề — nó chỉ thổi ra hơi nóng.',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'concerned',
            npcReaction: 'Oh dear, I’m terribly sorry about that! Let me call maintenance or see what rooms we have available.',
            npcReactionVi: 'Ôi trời, tôi vô cùng xin lỗi về việc này! Để tôi gọi kỹ thuật hoặc kiểm tra phòng trống ngay.',
            feedbackVi:
              'Quá chuẩn mực Anh–Anh! Mở đầu bằng "I’m afraid there seems to be an issue with..." giúp phản ánh vấn đề cực kỳ nhã nhặn nhưng vẫn rõ trọng tâm.',
            keyPhrase: {
              phrase: 'I’m afraid there seems to be an issue with...',
              ipa: '/aɪm əˈfreɪd ðeə siːmz tuː biː ən ˈɪʃuː wɪð/',
              meaningVi: 'Tôi e rằng có vẻ đang có trục trặc với...',
              usageNote: 'Cấu trúc "mềm hóa" lời phàn nàn kinh điển của người Anh.',
            },
            nextNodeId: 'hotel-2-solution',
          },
          {
            id: 'hotel-1-b',
            text: 'No, my room is like a sauna! The AC is completely broken.',
            translationVi: 'Không, phòng tôi nóng như phòng xông hơi vậy! Máy lạnh hỏng hoàn toàn rồi.',
            tone: 'casual',
            scoreDelta: 14,
            npcMood: 'surprised',
            npcReaction: 'I sincerely apologize for the discomfort. We can send an engineer up right away.',
            npcReactionVi: 'Tôi chân thành xin lỗi vì sự bất tiện này. Chúng tôi có thể cử kỹ thuật lên ngay.',
            feedbackVi:
              'Sinh động và tự nhiên, tuy nhiên với khách sạn boutique tại Anh, giọng điệu nhẹ nhàng hơn ("I’m afraid...") sẽ tạo cảm giác lịch thiệp hơn.',
            keyPhrase: {
              phrase: 'The air conditioning doesn’t seem to be cooling properly.',
              ipa: '/ði eə kənˈdɪʃənɪŋ ˈdʌznt siːm tuː biː ˈkuːlɪŋ ˈprɒpəli/',
              meaningVi: 'Máy lạnh có vẻ không làm mát đúng cách.',
              usageNote: 'doesn’t seem to = có vẻ không (giảm độ gay gắt).',
            },
            nextNodeId: 'hotel-2-solution',
          },
        ],
      },
      'hotel-2-solution': {
        id: 'hotel-2-solution',
        stepNumber: 2,
        npcLine:
          'Our technician can inspect it in about 40 minutes, though it might take a while to repair tonight. How would you like to proceed?',
        npcLineVi:
          'Kỹ thuật viên có thể kiểm tra sau khoảng 40 phút, nhưng tối nay có thể sửa hơi lâu. Quý khách muốn xử lý thế nào ạ?',
        defaultMood: 'concerned',
        contextHintVi: 'Đề nghị lịch sự được đổi sang phòng khác yên tĩnh vì bạn cần nghỉ sớm.',
        choices: [
          {
            id: 'hotel-2-a',
            text: 'As I have an early meeting tomorrow, would it be at all possible to move to another room tonight?',
            translationVi: 'Vì ngày mai tôi có cuộc họp sớm, liệu có thể đổi sang phòng khác tối nay được không?',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Of course! Let me check... Yes, we actually have a lovely quiet Deluxe Room on the 6th floor—complimentary upgrade!',
            npcReactionVi: 'Tất nhiên rồi! Để tôi xem... Có đấy, chúng tôi có phòng Deluxe yên tĩnh ở tầng 6—nâng hạng miễn phí ạ!',
            feedbackVi:
              'Đỉnh cao lịch thiệp! Cấu trúc "would it be at all possible to..." kèm lý do hợp lý ("early meeting") gần như luôn mang lại phương án tốt nhất.',
            keyPhrase: {
              phrase: 'Would it be at all possible to move to another room?',
              ipa: '/wʊd ɪt biː æt ɔːl ˈpɒsəbəl tuː muːv tuː əˈnʌðə ruːm/',
              meaningVi: 'Liệu có khả năng đổi sang phòng khác được không?',
              usageNote: 'would it be at all possible = cách đề nghị cực kỳ tinh tế.',
            },
            nextNodeId: 'hotel-3-move',
          },
          {
            id: 'hotel-2-b',
            text: 'I don’t want to wait 40 minutes. Just give me a new room.',
            translationVi: 'Tôi không muốn đợi 40 phút đâu. Cứ đưa tôi phòng mới đi.',
            tone: 'casual',
            scoreDelta: 10,
            npcMood: 'neutral',
            npcReaction: 'Certainly, let me assign you to Room 504 on the fifth floor.',
            npcReactionVi: 'Vâng, để tôi xếp quý khách sang phòng 504 ở tầng 5.',
            feedbackVi:
              'Hơi cứng nhắc. Khi bạn nhờ lễ tân đổi phòng, thêm "Would you mind..." hoặc "Could we possibly..." sẽ giúp giao tiếp dễ chịu hơn nhiều.',
            keyPhrase: {
              phrase: 'Could we possibly switch to a quieter room?',
              ipa: '/kʊd wiː ˈpɒsəbli swɪtʃ tuː ə ˈkwaɪətə ruːm/',
              meaningVi: 'Liệu chúng tôi có thể đổi sang phòng yên tĩnh hơn không?',
              usageNote: 'switch to = đổi sang.',
            },
            nextNodeId: 'hotel-3-move',
          },
        ],
      },
      'hotel-3-move': {
        id: 'hotel-3-move',
        stepNumber: 3,
        npcLine:
          'Here are your new key cards for the sixth floor. Would you like our porter to help move your luggage?',
        npcLineVi:
          'Thẻ phòng mới ở tầng 6 của quý khách đây ạ. Quý khách có cần nhân viên khuân vác hỗ trợ chuyển hành lý không?',
        defaultMood: 'happy',
        contextHintVi: 'Đồng ý nhận hỗ trợ và xác nhận giờ ăn sáng ngày mai.',
        choices: [
          {
            id: 'hotel-3-a',
            text: 'That would be a huge help, thank you! Also, could you remind me what time breakfast is served tomorrow?',
            translationVi: 'Được thế thì tốt quá, cảm ơn bạn! À, bạn nhắc giúp tôi ngày mai bữa sáng phục vụ mấy giờ nhé?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'happy',
            npcReaction: 'My pleasure! Breakfast runs from 6:30 to 10:00 AM in the conservatory, and it’s included with your stay.',
            npcReactionVi: 'Rất hân hạnh ạ! Bữa sáng phục vụ từ 6:30 đến 10:00 tại phòng kính, và đã bao gồm trong giá phòng.',
            feedbackVi:
              '"That would be a huge help" và "could you remind me..." nghe cực kỳ tự nhiên và lịch sự.',
            keyPhrase: {
              phrase: 'Could you remind me what time breakfast is served?',
              ipa: '/kʊd juː rɪˈmaɪnd miː wɒt taɪm ˈbrekfəst ɪz sɜːvd/',
              meaningVi: 'Bạn nhắc giúp tôi bữa sáng phục vụ lúc mấy giờ nhé?',
              usageNote: 'Dùng "remind me" nhẹ nhàng hơn hỏi cộc lốc "When is breakfast?".',
            },
            nextNodeId: 'hotel-4-end',
          },
          {
            id: 'hotel-3-b',
            text: 'No thanks, I only have one small suitcase. When is breakfast?',
            translationVi: 'Không cần đâu, tôi chỉ có một vali nhỏ thôi. Bữa sáng mấy giờ?',
            tone: 'casual',
            scoreDelta: 18,
            npcMood: 'happy',
            npcReaction: 'Alright! Breakfast is served from 6:30 to 10:00 AM downstairs.',
            npcReactionVi: 'Vâng ạ! Bữa sáng phục vụ từ 6:30 đến 10:00 ở tầng dưới.',
            feedbackVi:
              'Tự nhiên và rõ ý. Thêm "by the way" trước câu hỏi giờ ăn sáng sẽ chuyển mạch êm ái hơn.',
            keyPhrase: {
              phrase: 'I can manage my suitcase myself, thanks!',
              ipa: '/aɪ kæn ˈmænɪdʒ maɪ ˈsuːtkeɪs maɪˈself θæŋks/',
              meaningVi: 'Tôi tự mang vali được, cảm ơn nhé!',
              usageNote: 'manage something oneself = tự xoay xở được.',
            },
            nextNodeId: 'hotel-4-end',
          },
        ],
      },
      'hotel-4-end': {
        id: 'hotel-4-end',
        stepNumber: 4,
        npcLine:
          'Once again, please accept our apologies for the air conditioning. Let us know if you need anything else tonight!',
        npcLineVi:
          'Một lần nữa xin nhận lời xin lỗi của khách sạn về sự cố máy lạnh. Hãy báo ngay nếu quý khách cần gì thêm tối nay nhé!',
        defaultMood: 'happy',
        contextHintVi: 'Ghi nhận cách xử lý chuyên nghiệp của nhân viên và chúc ngủ ngon.',
        choices: [
          {
            id: 'hotel-4-a',
            text: 'No problem at all — I really appreciate how smoothly you handled it. Have a lovely evening!',
            translationVi: 'Không có gì đâu — tôi rất đánh giá cao cách bạn xử lý êm đẹp. Chúc buổi tối vui vẻ!',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Thank you so much for your kindness! Have a restful night in your new room.',
            npcReactionVi: 'Cảm ơn sự tử tế của quý khách! Chúc quý khách ngủ thật ngon trong phòng mới.',
            feedbackVi:
              'Cách kết thúc hoàn hảo! Khen sự chuyên nghiệp ("how smoothly you handled it") để lại ấn tượng tuyệt vời.',
            keyPhrase: {
              phrase: 'I really appreciate how smoothly you handled it.',
              ipa: '/aɪ ˈrɪəli əˈpriːʃieɪt haʊ ˈsmuːðli juː ˈhændəld ɪt/',
              meaningVi: 'Tôi rất trân trọng cách bạn xử lý việc này êm đẹp.',
              usageNote: 'Cụm khen ngợi cực hay trong giao tiếp dịch vụ và công sở.',
            },
            nextNodeId: null,
          },
          {
            id: 'hotel-4-b',
            text: 'Thanks, good night.',
            translationVi: 'Cảm ơn, chúc ngủ ngon.',
            tone: 'casual',
            scoreDelta: 17,
            npcMood: 'happy',
            npcReaction: 'Good night, sleep well!',
            npcReactionVi: 'Chúc ngủ ngon!',
            feedbackVi:
              'Gọn gàng, lịch sự cơ bản.',
            keyPhrase: {
              phrase: 'Thanks again for your help. Good night!',
              ipa: '/θæŋks əˈɡen fɔː jɔː help ɡʊd naɪt/',
              meaningVi: 'Cảm ơn lần nữa vì đã hỗ trợ. Chúc ngủ ngon!',
              usageNote: 'Thanks again = cảm ơn lần nữa trước khi rời đi.',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Phỏng vấn xin việc (B1–B2, en-US)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'job-interview',
    title: 'Phỏng Vấn Xin Việc Chuyên Nghiệp',
    subtitleVi: 'Giới thiệu bản thân súc tích, trình bày điểm mạnh/yếu khéo léo & đặt câu hỏi cuối buổi',
    cefrBadge: 'B1–B2',
    accent: 'en-US',
    locationLabel: 'TechCorp Studio, Austin (Zoom / Onsite)',
    npcName: 'Marcus',
    npcRoleVi: 'Trưởng bộ phận Tuyển dụng (Hiring Manager)',
    characterTheme: {
      skin: '#c68642',
      hair: '#0f172a',
      shirt: '#0f172a',
      accentColor: '#6366f1',
      accessory: 'tie',
    },
    startNodeId: 'job-1',
    totalTurns: 4,
    nodes: {
      'job-1': {
        id: 'job-1',
        stepNumber: 1,
        npcLine:
          'Thanks for coming in today! To kick things off, could you tell me a little bit about yourself and what draws you to this role?',
        npcLineVi:
          'Cảm ơn bạn đã tới hôm nay! Để mở đầu, bạn có thể chia sẻ đôi chút về bản thân và điều gì thu hút bạn ở vị trí này không?',
        defaultMood: 'happy',
        contextHintVi: 'Giới thiệu ngắn gọn theo công thức: Hiện tại → Thành tích → Lý do chọn công ty.',
        choices: [
          {
            id: 'job-1-a',
            text: 'Sure! I’ve spent the past three years building user-focused digital products, where I helped cut onboarding drop-off by 20%. I’m excited about your team’s focus on scalable learning tools.',
            translationVi: 'Chắc chắn rồi! Tôi có 3 năm xây dựng sản phẩm số lấy người dùng làm trung tâm, từng giúp giảm 20% tỉ lệ rời bỏ lúc đầu. Tôi rất hứng thú với định hướng công cụ học tập quy mô lớn của đội bạn.',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Cutting drop-off by 20% is impressive! Let’s dive a bit deeper into how you work on a team.',
            npcReactionVi: 'Giảm 20% tỉ lệ rời bỏ thật ấn tượng! Hãy đi sâu hơn về cách bạn làm việc nhóm nhé.',
            feedbackVi:
              'Câu trả lời chuẩn STAR! Có con số định lượng ("cut drop-off by 20%") và kết nối thẳng với sứ mệnh của công ty.',
            keyPhrase: {
              phrase: 'I’ve spent the past three years focusing on...',
              ipa: '/aɪv spent ðə pæst θriː jɪərz ˈfoʊkəsɪŋ ɒn/',
              meaningVi: 'Trong ba năm qua tôi tập trung chuyên sâu vào...',
              usageNote: 'Cách mở đầu phần giới thiệu bản thân cực chuyên nghiệp.',
            },
            nextNodeId: 'job-2-strength',
          },
          {
            id: 'job-1-b',
            text: 'Well, I graduated a few years ago, I like working with people, and I really need a better salary.',
            translationVi: 'À, tôi tốt nghiệp vài năm trước, thích làm việc với mọi người và tôi rất cần mức lương tốt hơn.',
            tone: 'casual',
            scoreDelta: 8,
            npcMood: 'concerned',
            npcReaction: 'I appreciate the honesty, though I’d love to hear more about the specific impact you’ve made in your recent work.',
            npcReactionVi: 'Tôi trân trọng sự thẳng thắn, nhưng tôi muốn nghe thêm về đóng góp cụ thể gần đây của bạn.',
            feedbackVi:
              'Tránh nói "need a better salary" ngay câu mở đầu. Hãy nhấn mạnh giá trị bạn mang lại cho đội nhóm trước.',
            keyPhrase: {
              phrase: 'What really draws me to this role is...',
              ipa: '/wʌt ˈrɪəli drɔːz miː tuː ðɪs roʊl ɪz/',
              meaningVi: 'Điều thực sự thu hút tôi ở vị trí này là...',
              usageNote: 'Trả lời trực tiếp và sắc nét cho câu hỏi động lực ứng tuyển.',
            },
            nextNodeId: 'job-2-strength',
          },
        ],
      },
      'job-2-strength': {
        id: 'job-2-strength',
        stepNumber: 2,
        npcLine:
          'Every candidate has strengths, of course. What would you say is one area you’re actively trying to improve right now?',
        npcLineVi:
          'Ứng viên nào cũng có thế mạnh. Bạn thấy có một điểm yếu nào mà hiện tại mình đang chủ động cải thiện không?',
        defaultMood: 'neutral',
        contextHintVi: 'Nêu một điểm yếu thật nhưng không chí mạng + hành động cụ thể đang làm để khắc phục.',
        choices: [
          {
            id: 'job-2-a',
            text: 'I used to spend too long polishing minor details before sharing drafts. Lately, I’ve started setting timeboxes and getting early feedback from peers, which has sped up my delivery.',
            translationVi: 'Trước đây tôi hay mất quá nhiều thời gian trau chuốt chi tiết nhỏ trước khi chia sẻ bản nháp. Gần đây tôi đặt khung thời gian và xin góp ý sớm từ đồng nghiệp nên tốc độ bàn giao tăng rõ rệt.',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'That’s a very self-aware answer — timeboxing is actually a habit we encourage here.',
            npcReactionVi: 'Câu trả lời rất tự nhận thức — chia khung thời gian (timeboxing) cũng là thói quen chúng tôi khuyến khích ở đây.',
            feedbackVi:
              'Xuất sắc! Điểm yếu chân thật, không sáo rỗng và đi kèm giải pháp + kết quả tiến bộ cụ thể.',
            keyPhrase: {
              phrase: 'I’ve been actively working on... by setting timeboxes.',
              ipa: '/aɪv biːn ˈæktɪvli ˈwɜːrkɪŋ ɒn/',
              meaningVi: 'Tôi đang chủ động cải thiện việc... bằng cách đặt khung giờ.',
              usageNote: 'Cấu trúc hoàn hảo cho câu hỏi điểm yếu trong phỏng vấn.',
            },
            nextNodeId: 'job-3-collab',
          },
          {
            id: 'job-2-b',
            text: 'Honestly, I don’t really have any weaknesses — I’m just a perfectionist who works too hard.',
            translationVi: 'Thật ra tôi không có điểm yếu nào đâu — tôi chỉ cầu toàn và làm việc quá chăm chỉ thôi.',
            tone: 'casual',
            scoreDelta: 10,
            npcMood: 'surprised',
            npcReaction: 'Haha, I hear that one a lot! Still, knowing where we can grow helps teams collaborate better.',
            npcReactionVi: 'Haha, tôi nghe câu đó nhiều lắm! Dù vậy, biết chỗ cần cải thiện giúp cả đội phối hợp tốt hơn.',
            feedbackVi:
              'Câu "I’m a perfectionist" bị nhà tuyển dụng coi là câu trả lời sáo rỗng (cliché). Hãy chia sẻ 1 kỹ năng thực tế kèm cách bạn khắc phục.',
            keyPhrase: {
              phrase: 'One area I’m actively working to strengthen is...',
              ipa: '/wʌn ˈeriə aɪm ˈæktɪvli ˈwɜːrkɪŋ tuː ˈstreŋθən ɪz/',
              meaningVi: 'Một mảng tôi đang chủ động rèn thêm là...',
              usageNote: 'Cách diễn đạt tích cực, trưởng thành thay cho "my weakness is".',
            },
            nextNodeId: 'job-3-collab',
          },
        ],
      },
      'job-3-collab': {
        id: 'job-3-collab',
        stepNumber: 3,
        npcLine:
          'Imagine two teammates strongly disagree on a technical approach right before a release. How would you step in?',
        npcLineVi:
          'Giả sử hai đồng nghiệp bất đồng gay gắt về giải pháp kỹ thuật ngay sát ngày ra mắt. Bạn sẽ xử lý thế nào?',
        defaultMood: 'neutral',
        contextHintVi: 'Thể hiện tư duy giải quyết xung đột dựa trên dữ liệu và mục tiêu chung.',
        choices: [
          {
            id: 'job-3-a',
            text: 'I’d listen to both sides first, then map out the pros, risks, and release impact on a whiteboard so we align around user outcomes rather than personal preference.',
            translationVi: 'Tôi sẽ lắng nghe cả hai phía trước, rồi liệt kê ưu điểm, rủi ro và tác động lên ngày ra mắt để cả nhóm đồng thuận dựa trên lợi ích người dùng thay vì ý kiến cá nhân.',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Aligning around user outcomes is spot on. That’s exactly the leadership mindset we look for.',
            npcReactionVi: 'Đồng thuận xoay quanh lợi ích người dùng là cực kỳ chuẩn xác. Đó đúng là tư duy chúng tôi tìm kiếm.',
            feedbackVi:
              'Tư duy cực kỳ thuyết phục! Cụm "align around user outcomes" ghi điểm mạnh ở cấp độ B2/C1.',
            keyPhrase: {
              phrase: 'align around shared user outcomes',
              ipa: '/əˈlaɪn əˈraʊnd ʃerd ˈjuːzər ˈaʊtkʌmz/',
              meaningVi: 'đồng thuận xoay quanh kết quả chung cho người dùng',
              usageNote: 'Từ vựng đắt giá trong phỏng vấn công nghệ & quản lý.',
            },
            nextNodeId: 'job-4-questions',
          },
          {
            id: 'job-3-b',
            text: 'I’d stay out of it and let the manager decide.',
            translationVi: 'Tôi sẽ đứng ngoài và để quản lý tự quyết định.',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'concerned',
            npcReaction: 'Escalating when needed makes sense, though we also value teammates who help facilitate constructive discussions.',
            npcReactionVi: 'Báo lên cấp trên khi cần cũng hợp lý, nhưng chúng tôi cũng đánh giá cao người biết điều phối thảo luận xây dựng.',
            feedbackVi:
              'Cách trả lời này hơi thụ động. Nhà tuyển dụng muốn thấy bạn chủ động lắng nghe và hỗ trợ tìm tiếng nói chung.',
            keyPhrase: {
              phrase: 'facilitate a constructive discussion',
              ipa: '/fəˈsɪlɪteɪt ə kənˈstrʌktɪv dɪˈskʌʃən/',
              meaningVi: 'điều phối một cuộc thảo luận mang tính xây dựng',
              usageNote: 'facilitate = hỗ trợ điều phối cho suôn sẻ.',
            },
            nextNodeId: 'job-4-questions',
          },
        ],
      },
      'job-4-questions': {
        id: 'job-4-questions',
        stepNumber: 4,
        npcLine:
          'We have about five minutes left. Do you have any questions for me about the team or the role?',
        npcLineVi:
          'Chúng ta còn khoảng 5 phút. Bạn có câu hỏi nào dành cho tôi về đội ngũ hay vị trí này không?',
        defaultMood: 'happy',
        contextHintVi: 'Đặt một câu hỏi sắc bén cho thấy bạn đã suy nghĩ nghiêm túc về thành công trong 90 ngày đầu.',
        choices: [
          {
            id: 'job-4-a',
            text: 'Yes! What would success look like in the first 90 days for the person who steps into this role?',
            translationVi: 'Có ạ! Với người đảm nhận vị trí này, thành công trong 90 ngày đầu tiên sẽ trông như thế nào?',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Love that question! In the first 90 days, we’d expect you to ship one core feature and build strong rituals with design and QA. Thanks so much for your time today!',
            npcReactionVi: 'Thích câu hỏi đó đấy! Trong 90 ngày đầu, chúng tôi kỳ vọng bạn ra mắt 1 tính năng lõi và phối hợp tốt với thiết kế và QA. Cảm ơn bạn hôm nay nhé!',
            feedbackVi:
              'Câu hỏi "vàng" kết thúc phỏng vấn! Cho thấy tư duy định hướng kết quả và sự nghiêm túc của bạn.',
            keyPhrase: {
              phrase: 'What would success look like in the first 90 days?',
              ipa: '/wʌt wʊd səkˈses lʊk laɪk ɪn ðə fɜːrst ˈnaɪnti deɪz/',
              meaningVi: 'Thành công trong 90 ngày đầu tiên sẽ được đo lường ra sao?',
              usageNote: 'Câu hỏi cuối buổi gây ấn tượng mạnh với mọi Hiring Manager.',
            },
            nextNodeId: null,
          },
          {
            id: 'job-4-b',
            text: 'Nope, I think you covered everything. Thanks!',
            translationVi: 'Không ạ, tôi nghĩ bạn đã nói đủ hết rồi. Cảm ơn!',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'neutral',
            npcReaction: 'Alright, thank you for coming in! Our recruiter will follow up next week.',
            npcReactionVi: 'Được rồi, cảm ơn bạn đã đến! Bộ phận tuyển dụng sẽ liên hệ tuần sau.',
            feedbackVi:
              'Không đặt câu hỏi cuối buổi thường bị hiểu là bạn chưa thực sự hào hứng. Luôn chuẩn bị sẵn ít nhất 1 câu hỏi về kỳ vọng công việc hoặc văn hóa đội ngũ!',
            keyPhrase: {
              phrase: 'Could you share what the team’s biggest priority is this quarter?',
              ipa: '/kʊd juː ʃer wʌt ðə tiːmz ˈbɪɡɪst praɪˈɔːrəti ɪz ðɪs ˈkwɔːrtər/',
              meaningVi: 'Bạn có thể chia sẻ ưu tiên lớn nhất của nhóm trong quý này không?',
              usageNote: 'Một lựa chọn câu hỏi cuối buổi cực kỳ thông minh.',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Thương lượng deadline với sếp/khách hàng (B2, en-US)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'negotiate-deadline',
    title: 'Thương Lượng Deadline Với Sếp',
    subtitleVi: 'Dùng cấu trúc mềm dẻo (I was wondering if..., could/would) để dời hạn và đề xuất giải pháp',
    cefrBadge: 'B2',
    accent: 'en-US',
    locationLabel: 'Product Sync Meeting, New York',
    npcName: 'Rachel',
    npcRoleVi: 'Giám đốc Dự án (Project Director)',
    characterTheme: {
      skin: '#f5d0b5',
      hair: '#3b2416',
      shirt: '#0f766e',
      accentColor: '#14b8a6',
      accessory: 'glasses',
    },
    startNodeId: 'dead-1',
    totalTurns: 4,
    nodes: {
      'dead-1': {
        id: 'dead-1',
        stepNumber: 1,
        npcLine:
          'Hey, quick check-in on the Q4 analytics dashboard. With the two extra client charts added yesterday, are we still on track for Friday at noon?',
        npcLineVi:
          'Chào bạn, hỏi nhanh về bảng phân tích Q4. Với hai biểu đồ khách hàng thêm hôm qua, mình vẫn kịp trưa thứ Sáu chứ?',
        defaultMood: 'neutral',
        contextHintVi: 'Báo sớm rủi ro tiến độ một cách minh bạch, không đổ lỗi và dùng ngôn ngữ mềm dẻo.',
        choices: [
          {
            id: 'dead-1-a',
            text: 'Thanks for checking in! The core charts are on track, though with the two new requirements, I was wondering if we could revisit Friday’s deadline so we don’t compromise QA quality.',
            translationVi: 'Cảm ơn chị đã hỏi thăm! Các biểu đồ chính vẫn đúng tiến độ, nhưng với hai yêu cầu mới, em tự hỏi liệu mình có thể xem xét lại hạn thứ Sáu để không ảnh hưởng chất lượng kiểm thử không ạ.',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'I really appreciate you flagging that early instead of waiting until Friday morning. What timeline feels realistic?',
            npcReactionVi: 'Chị rất trân trọng việc em báo sớm thay vì đợi tới sáng thứ Sáu. Em thấy mốc thời gian nào khả thi?',
            feedbackVi:
              'Quá chuyên nghiệp! Cấu trúc "I was wondering if we could..." + bảo vệ chất lượng ("compromise QA quality") giúp sếp nhìn bạn như người làm chủ dự án.',
            keyPhrase: {
              phrase: 'I was wondering if we could revisit the deadline.',
              ipa: '/aɪ wəz ˈwʌndərɪŋ ɪf wiː kʊd ˌriːˈvɪzɪt ðə ˈdedlaɪn/',
              meaningVi: 'Tôi băn khoăn liệu chúng ta có thể xem xét lại thời hạn không.',
              usageNote: 'I was wondering if + S + could/would = đỉnh cao ngoại giao công sở.',
            },
            nextNodeId: 'dead-2-options',
          },
          {
            id: 'dead-1-b',
            text: 'No way! Adding two charts at the last minute makes Friday impossible.',
            translationVi: 'Không đời nào! Thêm hai biểu đồ phút chót khiến thứ Sáu bất khả thi.',
            tone: 'casual',
            scoreDelta: 8,
            npcMood: 'concerned',
            npcReaction: 'I hear you, the scope did shift. Let’s look at what we can realistically deliver without burning out.',
            npcReactionVi: 'Chị hiểu, phạm vi công việc đúng là có đổi. Hãy xem mình có thể giao những gì thực tế nhé.',
            feedbackVi:
              'Nói "No way!" nghe quá cảm tính trong cuộc họp công việc. Hãy tập trung vào phạm vi (scope) và đề xuất phương án thay thế.',
            keyPhrase: {
              phrase: 'Given the expanded scope, Friday looks quite tight.',
              ipa: '/ˈɡɪvən ði ɪkˈspændɪd skoʊp ˈfraɪdeɪ lʊks kwaɪt taɪt/',
              meaningVi: 'Với phạm vi công việc mở rộng, hạn thứ Sáu khá sát.',
              usageNote: 'tight = sát nút (cách nói lịch sự thay cho "impossible").',
            },
            nextNodeId: 'dead-2-options',
          },
        ],
      },
      'dead-2-options': {
        id: 'dead-2-options',
        stepNumber: 2,
        npcLine:
          'The client wants something concrete to show their board on Friday afternoon. What compromise would you suggest?',
        npcLineVi:
          'Khách hàng muốn có cái gì đó cụ thể để trình bày với ban giám đốc chiều thứ Sáu. Em đề xuất phương án dung hòa nào?',
        defaultMood: 'neutral',
        contextHintVi: 'Đề xuất giao hàng theo 2 đợt (phased delivery): phần lõi đúng thứ Sáu, 2 biểu đồ mới vào thứ Hai.',
        choices: [
          {
            id: 'dead-2-a',
            text: 'Would it work if we ship the fully tested core dashboard by Friday noon, and roll out the two additional charts on Monday morning?',
            translationVi: 'Sẽ ổn chứ nếu mình bàn giao bảng chính đã kiểm thử đầy đủ trưa thứ Sáu, rồi cập nhật hai biểu đồ mới vào sáng thứ Hai ạ?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'A phased delivery is brilliant! That gives them a rock-solid demo for the board and keeps our quality high.',
            npcReactionVi: 'Bàn giao theo giai đoạn thật tuyệt! Khách vừa có bản demo chắc chắn cho ban giám đốc vừa giữ được chất lượng.',
            feedbackVi:
              'Chiến thuật thương lượng điểm 10! "Would it work if we..." mở ra lựa chọn đôi bên cùng thắng (win-win).',
            keyPhrase: {
              phrase: 'Would it work if we take a phased approach?',
              ipa: '/wʊd ɪt wɜːrk ɪf wiː teɪk ə feɪzd əˈproʊtʃ/',
              meaningVi: 'Sẽ ổn chứ nếu chúng ta triển khai theo từng giai đoạn?',
              usageNote: 'Would it work if... = cách hỏi ý kiến đối tác rất mềm dẻo.',
            },
            nextNodeId: 'dead-3-resources',
          },
          {
            id: 'dead-2-b',
            text: 'Just tell the client to wait until next Wednesday for everything.',
            translationVi: 'Cứ bảo khách đợi tới thứ Tư tuần sau lấy hết một thể đi.',
            tone: 'casual',
            scoreDelta: 10,
            npcMood: 'concerned',
            npcReaction: 'Pushing the whole thing to Wednesday might hurt their board meeting. Could we at least give them the core views by Friday?',
            npcReactionVi: 'Dời hết sang thứ Tư có thể ảnh hưởng cuộc họp của họ. Mình ít nhất giao phần lõi trước thứ Sáu được không?',
            feedbackVi:
              'Đẩy trách nhiệm "Just tell the client..." làm giảm uy tín chuyên nghiệp. Hãy chủ động đưa ra phương án khả thi cho buổi họp khách hàng.',
            keyPhrase: {
              phrase: 'Could we prioritize the core deliverables for Friday?',
              ipa: '/kʊd wiː praɪˈɔːrətaɪz ðə kɔːr dɪˈlɪvərəbəlz fɔːr ˈfraɪdeɪ/',
              meaningVi: 'Mình có thể ưu tiên các hạng mục cốt lõi cho thứ Sáu không?',
              usageNote: 'deliverables = các sản phẩm/hạng mục bàn giao.',
            },
            nextNodeId: 'dead-3-resources',
          },
        ],
      },
      'dead-3-resources': {
        id: 'dead-3-resources',
        stepNumber: 3,
        npcLine:
          'To hit both Friday noon and Monday morning comfortably, is there any blocker I can clear for you today?',
        npcLineVi:
          'Để kịp cả trưa thứ Sáu và sáng thứ Hai một cách thoải mái, có vướng mắc nào chị có thể gỡ giúp em hôm nay không?',
        defaultMood: 'happy',
        contextHintVi: 'Đề nghị cụ thể 1 hỗ trợ nhỏ giúp tăng tốc công việc mà không đòi hỏi quá mức.',
        choices: [
          {
            id: 'dead-3-a',
            text: 'That would help a lot! If the client could confirm the metric labels by 3 PM today, I wouldn’t have to redo the layout over the weekend.',
            translationVi: 'Được thế thì tốt quá ạ! Nếu khách hàng xác nhận nhãn chỉ số trước 3 giờ chiều nay, em sẽ không phải sửa lại bố cục cuối tuần.',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'happy',
            npcReaction: 'Consider it done — I’ll email their product lead right after this call and copy you in.',
            npcReactionVi: 'Cứ để chị lo — chị sẽ gửi email cho trưởng sản phẩm bên họ ngay sau cuộc gọi và CC em vào.',
            feedbackVi:
              'Câu điều kiện loại 2 ("If the client could confirm..., I wouldn’t have to...") nêu rõ rủi ro và hành động cần thiết cực kỳ sắc sảo!',
            keyPhrase: {
              phrase: 'If we could lock in the labels today, we’d avoid rework.',
              ipa: '/ɪf wiː kʊd lɒk ɪn ðə ˈleɪbəlz təˈdeɪ wiːd əˈvɔɪd ˌriːˈwɜːrk/',
              meaningVi: 'Nếu chốt được nhãn hôm nay, mình sẽ tránh phải làm lại.',
              usageNote: 'lock in = chốt chắc chắn; rework = phải sửa lại từ đầu.',
            },
            nextNodeId: 'dead-4-confirm',
          },
          {
            id: 'dead-3-b',
            text: 'I think I’m fine, I’ll just work all weekend if needed.',
            translationVi: 'Em ổn thôi, cùng lắm em làm xuyên cuối tuần nếu cần.',
            tone: 'casual',
            scoreDelta: 14,
            npcMood: 'concerned',
            npcReaction: 'Please don’t sacrifice your weekend! Let me at least chase the client for final specs today.',
            npcReactionVi: 'Đừng hy sinh cuối tuần chứ! Để chị ít nhất giục khách gửi đặc tả cuối hôm nay.',
            feedbackVi:
              'Chủ động nêu rõ điều cần phối hợp luôn tốt hơn là âm thầm nhận làm quá tải cuối tuần.',
            keyPhrase: {
              phrase: 'It would really help if we could get sign-off by 3 PM.',
              ipa: '/ɪt wʊd ˈrɪəli help ɪf wiː kʊd ɡet ˈsaɪnɒf baɪ θriː piː em/',
              meaningVi: 'Sẽ rất hữu ích nếu mình có được phê duyệt trước 3 giờ chiều.',
              usageNote: 'sign-off = sự duyệt/chốt chính thức.',
            },
            nextNodeId: 'dead-4-confirm',
          },
        ],
      },
      'dead-4-confirm': {
        id: 'dead-4-confirm',
        stepNumber: 4,
        npcLine:
          'Awesome, sounds like a solid plan. Should we document this updated timeline for the whole team?',
        npcLineVi:
          'Tuyệt vời, kế hoạch rất vững. Mình nên ghi chú lại mốc thời gian cập nhật này cho cả nhóm chứ?',
        defaultMood: 'happy',
        contextHintVi: 'Chủ động nhận viết email/tin nhắn tóm tắt xác nhận mốc thời gian rõ ràng.',
        choices: [
          {
            id: 'dead-4-a',
            text: 'Absolutely — I’ll send a brief recap in Slack right away so everyone’s on the same page. Thanks for being so flexible!',
            translationVi: 'Chắc chắn rồi — em sẽ gửi bản tóm tắt ngắn lên Slack ngay để mọi người cùng nắm rõ. Cảm ơn chị đã rất linh hoạt ạ!',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Perfect, appreciate the proactive communication! Talk tomorrow.',
            npcReactionVi: 'Hoàn hảo, rất thích sự giao tiếp chủ động của em! Hẹn trao đổi ngày mai nhé.',
            feedbackVi:
              'Thành ngữ công sở "on the same page" + "send a brief recap" cho thấy sự chuyên nghiệp và đáng tin cậy bậc B2–C1.',
            keyPhrase: {
              phrase: 'I’ll send a brief recap so everyone’s on the same page.',
              ipa: '/aɪl send ə briːf ˈriːkæp soʊ ˈevriwʌnz ɒn ðə seɪm peɪdʒ/',
              meaningVi: 'Tôi sẽ gửi bản tóm tắt ngắn để mọi người cùng thống nhất thông tin.',
              usageNote: 'be on the same page = cùng chung cách hiểu/thông tin.',
            },
            nextNodeId: null,
          },
          {
            id: 'dead-4-b',
            text: 'Sure, you can write it up whenever.',
            translationVi: 'Vâng, lúc nào rảnh chị viết cũng được.',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'neutral',
            npcReaction: 'Okay, I’ll drop a quick note in the channel. Thanks!',
            npcReactionVi: 'Được rồi, để chị nhắn nhanh vào nhóm. Cảm ơn nhé!',
            feedbackVi:
              'Khi chính bạn đề nghị điều chỉnh deadline, chủ động gửi bản recap sẽ tạo độ tin cậy cao hơn nhiều.',
            keyPhrase: {
              phrase: 'Let me follow up with a quick written summary.',
              ipa: '/let miː ˈfɒloʊ ʌp wɪð ə kwɪk ˈrɪtən ˈsʌməri/',
              meaningVi: 'Để tôi gửi kèm một bản tóm tắt ngắn bằng văn bản nhé.',
              usageNote: 'follow up = tiếp nối/cập nhật sau cuộc họp.',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Tranh luận & Phản biện lịch sự trong cuộc họp (B2–C1, en-GB)
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'meeting-debate',
    title: 'Tranh Luận & Phản Biện Lịch Sự',
    subtitleVi: 'Dùng discourse markers tự nhiên (Well, Actually, I mean, Mind you, I see your point, however...)',
    cefrBadge: 'B2–C1',
    accent: 'en-GB',
    locationLabel: 'Strategy Boardroom, Canary Wharf',
    npcName: 'Arthur',
    npcRoleVi: 'Trưởng nhóm Chiến lược Sản phẩm',
    characterTheme: {
      skin: '#f2d3b8',
      hair: '#64748b',
      shirt: '#1e3a8a',
      accentColor: '#3b82f6',
      accessory: 'headset',
    },
    startNodeId: 'deb-1',
    totalTurns: 4,
    nodes: {
      'deb-1': {
        id: 'deb-1',
        stepNumber: 1,
        npcLine:
          'Right, team — I’m convinced we should scrap the free tier entirely next month to boost short-term revenue. What’s your take?',
        npcLineVi:
          'Được rồi cả nhóm — tôi tin chắc mình nên bỏ hẳn gói miễn phí tháng tới để tăng doanh thu ngắn hạn. Ý kiến của bạn sao?',
        defaultMood: 'neutral',
        contextHintVi: 'Ghi nhận mục tiêu doanh thu nhưng phản biện tinh tế bằng "I see your point, however..." hoặc "Well, actually...".',
        choices: [
          {
            id: 'deb-1-a',
            text: 'I see your point about boosting short-term revenue; however, cutting the free tier overnight could dry up our organic word-of-mouth pipeline.',
            translationVi: 'Tôi hiểu quan điểm của anh về việc thúc đẩy doanh thu ngắn hạn; tuy nhiên, cắt gói miễn phí đột ngột có thể làm cạn nguồn tăng trưởng truyền miệng tự nhiên của chúng ta.',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Fair point — I hadn’t weighed the word-of-mouth drop quite as heavily. Do we have numbers on how many free users actually convert?',
            npcReactionVi: 'Có lý đấy — tôi chưa cân nhắc kỹ mức sụt giảm truyền miệng. Mình có số liệu bao nhiêu người dùng miễn phí thực sự nâng cấp không?',
            feedbackVi:
              'Phản biện chuẩn C1! Mở bằng sự đồng cảm ("I see your point...") rồi mới chuyển hướng bằng "; however," giúp đối phương cởi mở lắng nghe.',
            keyPhrase: {
              phrase: 'I see your point; however, we should consider...',
              ipa: '/aɪ siː jɔː pɔɪnt haʊˈevə wiː ʃʊd kənˈsɪdə/',
              meaningVi: 'Tôi hiểu quan điểm của bạn; tuy nhiên, chúng ta nên cân nhắc...',
              usageNote: 'Cấu trúc phản biện học thuật & hội nghị chuẩn mực nhất.',
            },
            nextNodeId: 'deb-2-evidence',
          },
          {
            id: 'deb-1-b',
            text: 'That’s a terrible idea. Everyone will leave if we remove the free tier.',
            translationVi: 'Ý tưởng tệ quá. Ai cũng sẽ bỏ đi nếu mình bỏ gói miễn phí.',
            tone: 'casual',
            scoreDelta: 6,
            npcMood: 'concerned',
            npcReaction: 'Whoa, let’s keep this constructive. Why exactly do you think conversion would suffer?',
            npcReactionVi: 'Khoan đã, hãy thảo luận mang tính xây dựng nào. Chính xác vì sao bạn nghĩ tỉ lệ chuyển đổi sẽ giảm?',
            feedbackVi:
              'Công kích trực diện ("terrible idea") khiến người đối diện rơi vào thế phòng thủ. Hãy thay bằng "I’m not entirely convinced..." hoặc "Well, actually...".',
            keyPhrase: {
              phrase: 'I’m not entirely convinced that’s the safest move.',
              ipa: '/aɪm nɒt ɪnˈtaɪəli kənˈvɪnst ðæts ðə ˈseɪfɪst muːv/',
              meaningVi: 'Tôi chưa hoàn toàn bị thuyết phục đó là bước đi an toàn nhất.',
              usageNote: 'Cách diễn đạt "nói giảm" (understatement) đặc trưng của tiếng Anh Anh.',
            },
            nextNodeId: 'deb-2-evidence',
          },
          {
            id: 'deb-1-c',
            text: 'Well, actually, I mean — revenue matters, mind you, free learners drive nearly 60% of our referrals.',
            translationVi: 'À, thật ra ý tôi là — doanh thu quan trọng đấy, nhưng cần nhớ rằng người học miễn phí mang lại gần 60% lượt giới thiệu.',
            tone: 'polite',
            scoreDelta: 22,
            npcMood: 'happy',
            npcReaction: 'Sixty percent is huge! Mind you, maintaining free servers still costs us every month — how do we balance that?',
            npcReactionVi: '60% là con số lớn đấy! Dù vậy, duy trì máy chủ miễn phí vẫn tốn chi phí hàng tháng — cân bằng sao đây?',
            feedbackVi:
              'Sử dụng loạt discourse markers ("Well", "Actually", "I mean", "Mind you") cực kỳ mượt mà tự nhiên kiểu Anh! Chỉ cần tiết chế không dồn quá 2 cụm đầu câu để mạch nói sắc hơn.',
            keyPhrase: {
              phrase: 'Mind you, free users drive 60% of our referrals.',
              ipa: '/maɪnd juː friː ˈjuːzəz draɪv ˈsɪksti pəˈsent əv ˈaʊə rɪˈfɜːrəlz/',
              meaningVi: 'Nhưng cũng phải nói thêm là người dùng miễn phí mang lại 60% lượt giới thiệu.',
              usageNote: 'Mind you (Anh–Anh) = nhưng mà nói đi cũng phải nói lại / cần lưu ý là.',
            },
            nextNodeId: 'deb-2-evidence',
          },
        ],
      },
      'deb-2-evidence': {
        id: 'deb-2-evidence',
        stepNumber: 2,
        npcLine:
          'Even if free users spread the word, hosting costs are climbing. Doesn’t a paywall solve both cost and revenue in one stroke?',
        npcLineVi:
          'Dù người dùng miễn phí giúp lan tỏa, chi phí vận hành đang tăng. Đặt tường thu phí chẳng phải giải quyết cả chi phí lẫn doanh thu một lượt sao?',
        defaultMood: 'neutral',
        contextHintVi: 'Đưa ra góc nhìn phản biện có sắc thái (nuance) kèm phương án tối ưu hóa chi phí.',
        choices: [
          {
            id: 'deb-2-a',
            text: 'Actually, if we look closely at the server logs, most costs come from heavy media features — not basic flashcards. So, mind you, we could trim costs without killing top-of-funnel growth.',
            translationVi: 'Thật ra nếu nhìn kỹ nhật ký máy chủ, phần lớn chi phí đến từ tính năng đa phương tiện nặng — chứ không phải flashcard cơ bản. Nên cần nhớ là mình có thể cắt chi phí mà không giết chết phễu tăng trưởng.',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Now that’s a sharp insight! Separating high-cost features from our core free loop changes the whole equation.',
            npcReactionVi: 'Đó mới là nhận định sắc bén! Tách tính năng tốn chi phí khỏi vòng lặp miễn phí cốt lõi làm thay đổi cả bài toán.',
            feedbackVi:
              'Tuyệt vời! Dùng "Actually" để đưa dữ kiện chính xác kết hợp "mind you" nhẹ nhàng thuyết phục mà không tạo cảm giác lên lớp.',
            keyPhrase: {
              phrase: 'Actually, if we look closely at the data...',
              ipa: '/ˈæktʃuəli ɪf wiː lʊk ˈkləʊsli æt ðə ˈdeɪtə/',
              meaningVi: 'Thật ra nếu chúng ta nhìn kỹ vào dữ liệu...',
              usageNote: 'Actually (giọng nhẹ nhàng) = thực ra là (chỉnh lại giả định một cách lịch sự).',
            },
            nextNodeId: 'deb-3-proposal',
          },
          {
            id: 'deb-2-b',
            text: 'I mean, maybe you’re right, I don’t really know the hosting numbers.',
            translationVi: 'Ý tôi là có lẽ anh đúng, tôi cũng không rõ số liệu máy chủ lắm.',
            tone: 'casual',
            scoreDelta: 11,
            npcMood: 'neutral',
            npcReaction: 'Let’s pull those numbers before we decide then. Any alternative model you’d consider?',
            npcReactionVi: 'Vậy hãy lấy số liệu đó trước khi quyết nhé. Bạn còn mô hình thay thế nào muốn đề xuất không?',
            feedbackVi:
              'Lui bước hơi sớm. Nếu chưa có số liệu ngay, bạn vẫn có thể nói "I’d suggest auditing the cost drivers before making a permanent cut."',
            keyPhrase: {
              phrase: 'Before making a permanent cut, let’s audit the cost drivers.',
              ipa: '/bɪˈfɔː ˈmeɪkɪŋ ə ˈpɜːmənənt kʌt lets ˈɔːdɪt ðə kɒst ˈdraɪvəz/',
              meaningVi: 'Trước khi cắt vĩnh viễn, hãy kiểm tra nguyên nhân chính gây tốn chi phí.',
              usageNote: 'cost drivers = các yếu tố chính làm phát sinh chi phí.',
            },
            nextNodeId: 'deb-3-proposal',
          },
        ],
      },
      'deb-3-proposal': {
        id: 'deb-3-proposal',
        stepNumber: 3,
        npcLine:
          'Alright, I’m open to an alternative! What concrete experiment could we run in the next 30 days?',
        npcLineVi:
          'Được rồi, tôi cởi mở với phương án khác! Mình có thể chạy thử nghiệm cụ thể nào trong 30 ngày tới?',
        defaultMood: 'happy',
        contextHintVi: 'Đề xuất thử nghiệm A/B nhỏ rủi ro thấp để kiểm chứng cả 2 giả thuyết.',
        choices: [
          {
            id: 'deb-3-a',
            text: 'Well, what if we keep core vocabulary free, gate advanced analytics behind Pro, and run a 30-day A/B test on 20% of new sign-ups?',
            translationVi: 'À, thế nếu mình giữ từ vựng cốt lõi miễn phí, đưa phân tích nâng cao vào gói Pro và chạy thử nghiệm A/B 30 ngày trên 20% người dùng mới thì sao?',
            tone: 'polite',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'That hits the sweet spot — low risk, measurable ROI, and zero backlash from our loyal community.',
            npcReactionVi: 'Quá trúng điểm cân bằng — rủi ro thấp, đo lường hiệu quả rõ và không gây phản ứng từ cộng đồng trung thành.',
            feedbackVi:
              'Mở đầu bằng "Well, what if we..." cực kỳ tự nhiên và mang tính hợp tác (collaborative) ở trình độ C1.',
            keyPhrase: {
              phrase: 'Well, what if we run a small pilot first?',
              ipa: '/wel wɒt ɪf wiː rʌn ə smɔːl ˈpaɪlət fɜːst/',
              meaningVi: 'À, thế nếu chúng ta chạy một thử nghiệm nhỏ trước thì sao?',
              usageNote: 'run a pilot = chạy thử nghiệm quy mô nhỏ.',
            },
            nextNodeId: 'deb-4-consensus',
          },
          {
            id: 'deb-3-b',
            text: 'We must keep everything free forever and just show more ads.',
            translationVi: 'Chúng ta phải giữ miễn phí hết mãi mãi và cứ chèn thêm quảng cáo.',
            tone: 'casual',
            scoreDelta: 12,
            npcMood: 'surprised',
            npcReaction: 'Heavy ads could hurt our clean learning experience, though a light Pro tier is definitely worth testing.',
            npcReactionVi: 'Nhiều quảng cáo có thể làm hỏng trải nghiệm học sạch sẽ, nhưng thử nghiệm gói Pro nhẹ nhàng chắc chắn đáng cân nhắc.',
            feedbackVi:
              'Từ "must" nghe áp đặt khi họp nhóm. Hãy dùng "One option worth exploring is..." để mời mọi người cùng góp ý.',
            keyPhrase: {
              phrase: 'One option worth exploring is a freemium Pro tier.',
              ipa: '/wʌn ˈɒpʃən wɜːθ ɪkˈsplɔːrɪŋ ɪz ə ˈfriːmiəm prəʊ tɪə/',
              meaningVi: 'Một hướng đáng cân nhắc là mô hình Pro đi kèm bản miễn phí.',
              usageNote: 'worth exploring = đáng để khám phá/thử nghiệm.',
            },
            nextNodeId: 'deb-4-consensus',
          },
        ],
      },
      'deb-4-consensus': {
        id: 'deb-4-consensus',
        stepNumber: 4,
        npcLine:
          'Great debate everyone! Looks like we have a clear path forward. Shall we wrap up and align on next steps?',
        npcLineVi:
          'Buổi thảo luận rất chất lượng! Có vẻ mình đã có hướng đi rõ ràng. Chốt lại và thống nhất các bước tiếp theo nhé?',
        defaultMood: 'happy',
        contextHintVi: 'Tổng kết đồng thuận lịch sự và chốt mốc đánh giá lại kết quả.',
        choices: [
          {
            id: 'deb-4-a',
            text: 'Agreed — I mean, it’s great we tested both angles. I’ll draft the A/B test brief by Thursday so we can review the metrics in four weeks.',
            translationVi: 'Nhất trí — ý tôi là thật tuyệt khi mình đã cân nhắc cả hai góc nhìn. Tôi sẽ soạn đề cương thử nghiệm A/B trước thứ Năm để 4 tuần nữa cùng xem lại chỉ số.',
            tone: 'formal',
            scoreDelta: 25,
            npcMood: 'impressed',
            npcReaction: 'Spot on! Really appreciate the thoughtful pushback today — that’s how we make sharper decisions.',
            npcReactionVi: 'Chuẩn xác! Rất trân trọng sự phản biện sâu sắc hôm nay — đó là cách mình đưa ra quyết định sáng suốt hơn.',
            feedbackVi:
              'Khép lại cuộc tranh luận tuyệt đẹp! Khẳng định giá trị của phản biện ("tested both angles") + nhận trách nhiệm hành động cụ thể.',
            keyPhrase: {
              phrase: 'It’s great we weighed both angles before committing.',
              ipa: '/ɪts ɡreɪt wiː weɪd bəʊθ ˈæŋɡəlz bɪˈfɔː kəˈmɪtɪŋ/',
              meaningVi: 'Thật tốt khi chúng ta đã cân nhắc cả hai góc nhìn trước khi chốt.',
              usageNote: 'weigh both angles = cân nhắc thấu đáo cả hai khía cạnh.',
            },
            nextNodeId: null,
          },
          {
            id: 'deb-4-b',
            text: 'Sounds good, glad my idea won!',
            translationVi: 'Nghe ổn đấy, mừng là ý tưởng của tôi thắng!',
            tone: 'casual',
            scoreDelta: 10,
            npcMood: 'surprised',
            npcReaction: 'Haha, it’s a team win! Let’s review the data in a month.',
            npcReactionVi: 'Haha, chiến thắng chung của cả nhóm chứ! Một tháng nữa cùng xem dữ liệu nhé.',
            feedbackVi:
              'Trong môi trường công sở, tránh nói "my idea won" để không làm đồng đội mất thể diện. Luôn quy về "team decision" hoặc "shared plan".',
            keyPhrase: {
              phrase: 'Glad we landed on a balanced plan together.',
              ipa: '/ɡlæd wiː ˈlændɪd ɒn ə ˈbælənst plæn təˈɡeðə/',
              meaningVi: 'Mừng là cả nhóm đã cùng đi đến một kế hoạch cân bằng.',
              usageNote: 'land on a plan = cùng đi đến thống nhất một kế hoạch.',
            },
            nextNodeId: null,
          },
        ],
      },
    },
  },
];

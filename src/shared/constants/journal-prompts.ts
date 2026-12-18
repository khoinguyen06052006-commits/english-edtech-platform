import { CEFRLevel } from '@/core/entities/flashcard.entity';

export interface JournalTargetWord {
  word: string;
  meaningVi: string;
  ipa?: string | null;
}

export interface JournalPromptItem {
  id: string;
  cefrLevel: CEFRLevel;
  topic: string;
  promptEn: string;
  promptVi: string;
  starterHintEn: string;
  fallbackTargetWords: JournalTargetWord[];
}

export const JOURNAL_PROMPTS: JournalPromptItem[] = [
  // A1 (5)
  {
    id: 'jp-a1-1',
    cefrLevel: 'A1',
    topic: 'Thói quen buổi sáng',
    promptEn: 'Write 3–5 sentences about your typical morning routine before work or school.',
    promptVi: 'Viết 3–5 câu kể về thói quen buổi sáng quen thuộc của bạn trước khi đi làm hoặc đi học.',
    starterHintEn: 'Every morning, I usually wake up at...',
    fallbackTargetWords: [
      { word: 'morning', meaningVi: 'buổi sáng' },
      { word: 'breakfast', meaningVi: 'bữa sáng' },
      { word: 'ready', meaningVi: 'sẵn sàng' },
    ],
  },
  {
    id: 'jp-a1-2',
    cefrLevel: 'A1',
    topic: 'Món ăn yêu thích',
    promptEn: 'Describe your favorite meal and who you like to eat it with.',
    promptVi: 'Mô tả món ăn yêu thích nhất của bạn và bạn thường ăn cùng ai.',
    starterHintEn: 'My favorite food is ... because it tastes...',
    fallbackTargetWords: [
      { word: 'delicious', meaningVi: 'ngon miệng' },
      { word: 'family', meaningVi: 'gia đình' },
      { word: 'cook', meaningVi: 'nấu ăn' },
    ],
  },
  {
    id: 'jp-a1-3',
    cefrLevel: 'A1',
    topic: 'Cuối tuần thư giãn',
    promptEn: 'What do you like doing on a sunny weekend?',
    promptVi: 'Bạn thích làm gì vào một ngày cuối tuần trời nắng đẹp?',
    starterHintEn: 'On sunny weekends, I love to...',
    fallbackTargetWords: [
      { word: 'weekend', meaningVi: 'cuối tuần' },
      { word: 'relax', meaningVi: 'thư giãn' },
      { word: 'friend', meaningVi: 'người bạn' },
    ],
  },
  {
    id: 'jp-a1-4',
    cefrLevel: 'A1',
    topic: 'Góc học tập tại nhà',
    promptEn: 'Describe the room or desk where you study English every day.',
    promptVi: 'Miêu tả căn phòng hoặc bàn học nơi bạn học tiếng Anh mỗi ngày.',
    starterHintEn: 'My study corner is small and quiet...',
    fallbackTargetWords: [
      { word: 'quiet', meaningVi: 'yên tĩnh' },
      { word: 'window', meaningVi: 'cửa sổ' },
      { word: 'notebook', meaningVi: 'quyển sổ tay' },
    ],
  },
  {
    id: 'jp-a1-5',
    cefrLevel: 'A1',
    topic: 'Thời tiết hôm nay',
    promptEn: 'Describe today’s weather and how it makes you feel.',
    promptVi: 'Kể về thời tiết hôm nay và cảm xúc của bạn khi ra ngoài.',
    starterHintEn: 'Today the weather outside is...',
    fallbackTargetWords: [
      { word: 'weather', meaningVi: 'thời tiết' },
      { word: 'comfortable', meaningVi: 'thoải mái' },
      { word: 'walk', meaningVi: 'đi bộ' },
    ],
  },

  // A2 (5)
  {
    id: 'jp-a2-1',
    cefrLevel: 'A2',
    topic: 'Chuyến đi đáng nhớ',
    promptEn: 'Write about a short trip or city you enjoyed visiting and why.',
    promptVi: 'Viết về một chuyến đi ngắn hoặc thành phố bạn từng thích ghé thăm và lý do.',
    starterHintEn: 'Last year, I visited ... and I really enjoyed...',
    fallbackTargetWords: [
      { word: 'travel', meaningVi: 'du lịch' },
      { word: 'explore', meaningVi: 'khám phá' },
      { word: 'memory', meaningVi: 'kỷ niệm' },
    ],
  },
  {
    id: 'jp-a2-2',
    cefrLevel: 'A2',
    topic: 'Thói quen tốt mới',
    promptEn: 'What new healthy habit are you trying to build this month?',
    promptVi: 'Thói quen sống khỏe mới nào bạn đang cố gắng xây dựng trong tháng này?',
    starterHintEn: 'This month, I am trying to build a habit of...',
    fallbackTargetWords: [
      { word: 'habit', meaningVi: 'thói quen' },
      { word: 'energy', meaningVi: 'năng lượng' },
      { word: 'improve', meaningVi: 'cải thiện' },
    ],
  },
  {
    id: 'jp-a2-3',
    cefrLevel: 'A2',
    topic: 'Quán cà phê quen thuộc',
    promptEn: 'Describe a cafe or restaurant you would recommend to a friend.',
    promptVi: 'Giới thiệu một quán cà phê hoặc nhà hàng mà bạn muốn gợi ý cho bạn bè.',
    starterHintEn: 'If you want a cozy place to talk, I recommend...',
    fallbackTargetWords: [
      { word: 'cozy', meaningVi: 'ấm cúng' },
      { word: 'service', meaningVi: 'dịch vụ' },
      { word: 'recommend', meaningVi: 'gợi ý, khuyên dùng' },
    ],
  },
  {
    id: 'jp-a2-4',
    cefrLevel: 'A2',
    topic: 'Học một kỹ năng mới',
    promptEn: 'Write about a practical skill you want to learn next year.',
    promptVi: 'Viết về một kỹ năng thực tế bạn muốn học trong năm tới.',
    starterHintEn: 'Next year, I plan to learn ... because...',
    fallbackTargetWords: [
      { word: 'skill', meaningVi: 'kỹ năng' },
      { word: 'practice', meaningVi: 'luyện tập' },
      { word: 'useful', meaningVi: 'hữu ích' },
    ],
  },
  {
    id: 'jp-a2-5',
    cefrLevel: 'A2',
    topic: 'Một ngày làm việc hiệu quả',
    promptEn: 'How did you organize your tasks today to finish your work on time?',
    promptVi: 'Hôm nay bạn đã sắp xếp công việc thế nào để hoàn thành đúng giờ?',
    starterHintEn: 'To stay productive today, I started by...',
    fallbackTargetWords: [
      { word: 'schedule', meaningVi: 'lịch trình' },
      { word: 'finish', meaningVi: 'hoàn thành' },
      { word: 'focus', meaningVi: 'tập trung' },
    ],
  },

  // B1 (5)
  {
    id: 'jp-b1-1',
    cefrLevel: 'B1',
    topic: 'Làm việc từ xa & Công sở',
    promptEn: 'Do you prefer working from home or from an office? Explain your reasons in 3–5 sentences.',
    promptVi: 'Bạn thích làm việc tại nhà hay ở văn phòng hơn? Giải thích lý do trong 3–5 câu.',
    starterHintEn: 'In my opinion, working ... offers a better balance because...',
    fallbackTargetWords: [
      { word: 'flexible', meaningVi: 'linh hoạt' },
      { word: 'communicate', meaningVi: 'giao tiếp' },
      { word: 'productive', meaningVi: 'năng suất' },
    ],
  },
  {
    id: 'jp-b1-2',
    cefrLevel: 'B1',
    topic: 'Vượt qua thử thách',
    promptEn: 'Write briefly about a small obstacle you recently overcame and what you learned.',
    promptVi: 'Viết ngắn về một khó khăn nhỏ bạn vừa vượt qua gần đây và bài học rút ra.',
    starterHintEn: 'Recently, I faced a challenge when ... However, I learned that...',
    fallbackTargetWords: [
      { word: 'challenge', meaningVi: 'thử thách' },
      { word: 'patient', meaningVi: 'kiên nhẫn' },
      { word: 'solution', meaningVi: 'giải pháp' },
    ],
  },
  {
    id: 'jp-b1-3',
    cefrLevel: 'B1',
    topic: 'Giảm thời gian dùng điện thoại',
    promptEn: 'How do you manage screen time to protect your sleep and concentration?',
    promptVi: 'Bạn quản lý thời gian dùng màn hình ra sao để bảo vệ giấc ngủ và sự tập trung?',
    starterHintEn: 'Too much screen time can easily distract us, so I...',
    fallbackTargetWords: [
      { word: 'distract', meaningVi: 'làm xao nhãng' },
      { word: 'routine', meaningVi: 'nếp sinh hoạt' },
      { word: 'limit', meaningVi: 'giới hạn' },
    ],
  },
  {
    id: 'jp-b1-4',
    cefrLevel: 'B1',
    topic: 'Sách hoặc Podcast ấn tượng',
    promptEn: 'Share one key takeaway from a book, article, or podcast you recently enjoyed.',
    promptVi: 'Chia sẻ một ý tưởng đắt giá từ cuốn sách, bài báo hoặc podcast bạn thích gần đây.',
    starterHintEn: 'I recently came across an inspiring idea about...',
    fallbackTargetWords: [
      { word: 'inspire', meaningVi: 'truyền cảm hứng' },
      { word: 'perspective', meaningVi: 'góc nhìn' },
      { word: 'apply', meaningVi: 'áp dụng' },
    ],
  },
  {
    id: 'jp-b1-5',
    cefrLevel: 'B1',
    topic: 'Mục tiêu tiếng Anh 6 tháng tới',
    promptEn: 'Describe your concrete English goal for the next six months and your daily plan.',
    promptVi: 'Mô tả mục tiêu tiếng Anh cụ thể trong 6 tháng tới và kế hoạch mỗi ngày của bạn.',
    starterHintEn: 'Over the next six months, my main objective is to...',
    fallbackTargetWords: [
      { word: 'confident', meaningVi: 'tự tin' },
      { word: 'consistent', meaningVi: 'kiên trì, đều đặn' },
      { word: 'progress', meaningVi: 'sự tiến bộ' },
    ],
  },

  // B2 (5)
  {
    id: 'jp-b2-1',
    cefrLevel: 'B2',
    topic: 'Công nghệ & Học tập suốt đời',
    promptEn: 'How has digital technology changed the way adults learn new skills today?',
    promptVi: 'Công nghệ số đã thay đổi cách người trưởng thành học kỹ năng mới ngày nay ra sao?',
    starterHintEn: 'Digital platforms have transformed lifelong learning by...',
    fallbackTargetWords: [
      { word: 'accessible', meaningVi: 'dễ tiếp cận' },
      { word: 'adapt', meaningVi: 'thích nghi' },
      { word: 'efficiency', meaningVi: 'hiệu suất' },
    ],
  },
  {
    id: 'jp-b2-2',
    cefrLevel: 'B2',
    topic: 'Tiêu dùng bền vững',
    promptEn: 'What realistic daily choices can city residents make to reduce plastic waste?',
    promptVi: 'Những lựa chọn thực tế hàng ngày nào cư dân đô thị có thể làm để giảm rác thải nhựa?',
    starterHintEn: 'Reducing urban waste starts with practical habits such as...',
    fallbackTargetWords: [
      { word: 'sustainable', meaningVi: 'bền vững' },
      { word: 'reduce', meaningVi: 'cắt giảm' },
      { word: 'impact', meaningVi: 'tác động' },
    ],
  },
  {
    id: 'jp-b2-3',
    cefrLevel: 'B2',
    topic: 'Lắng nghe chủ động trong nhóm',
    promptEn: 'Why is active listening often more valuable than speaking first in a team meeting?',
    promptVi: 'Tại sao lắng nghe chủ động thường giá trị hơn việc vội vàng phát biểu trong cuộc họp nhóm?',
    starterHintEn: 'In collaborative teams, active listening builds trust because...',
    fallbackTargetWords: [
      { word: 'collaborate', meaningVi: 'hợp tác' },
      { word: 'feedback', meaningVi: 'phản hồi' },
      { word: 'clarify', meaningVi: 'làm rõ' },
    ],
  },
  {
    id: 'jp-b2-4',
    cefrLevel: 'B2',
    topic: 'Cân bằng sự nghiệp & Đam mê',
    promptEn: 'Should people prioritize financial stability or personal passion when choosing a career?',
    promptVi: 'Mọi người nên ưu tiên ổn định tài chính hay đam mê cá nhân khi chọn sự nghiệp?',
    starterHintEn: 'While financial stability provides peace of mind, passion...',
    fallbackTargetWords: [
      { word: 'prioritize', meaningVi: 'ưu tiên' },
      { word: 'stability', meaningVi: 'sự ổn định' },
      { word: 'fulfill', meaningVi: 'đáp ứng, thỏa mãn' },
    ],
  },
  {
    id: 'jp-b2-5',
    cefrLevel: 'B2',
    topic: 'Sống chậm giữa nhịp đô thị',
    promptEn: 'Reflect on why taking deliberate pauses helps prevent burnout during busy seasons.',
    promptVi: 'Suy ngẫm tại sao việc nghỉ ngơi có chủ đích giúp tránh kiệt sức trong những giai đoạn bận rộn.',
    starterHintEn: 'When deadlines pile up, deliberate rest is not wasted time...',
    fallbackTargetWords: [
      { word: 'burnout', meaningVi: 'kiệt sức' },
      { word: 'deliberate', meaningVi: 'có chủ đích' },
      { word: 'maintain', meaningVi: 'duy trì' },
    ],
  },

  // C1 (5)
  {
    id: 'jp-c1-1',
    cefrLevel: 'C1',
    topic: 'Kinh tế chú ý (Attention Economy)',
    promptEn: 'Discuss how short-form algorithms shape our capacity for deep reading and critical thought.',
    promptVi: 'Bàn luận cách các thuật toán nội dung ngắn tác động đến khả năng đọc sâu và tư duy phản biện.',
    starterHintEn: 'Although short-form media delivers instant stimulation, it gradually...',
    fallbackTargetWords: [
      { word: 'erode', meaningVi: 'xói mòn, bào mòn' },
      { word: 'cultivate', meaningVi: 'trau dồi, nuôi dưỡng' },
      { word: 'scrutinize', meaningVi: 'xem xét kỹ lưỡng' },
    ],
  },
  {
    id: 'jp-c1-2',
    cefrLevel: 'C1',
    topic: 'Quy hoạch không gian xanh đô thị',
    promptEn: 'Argue why public green spaces should be treated as essential urban infrastructure.',
    promptVi: 'Lập luận tại sao không gian xanh công cộng nên được xem là hạ tầng đô thị thiết yếu.',
    starterHintEn: 'Far from being merely decorative, urban parks mitigate...',
    fallbackTargetWords: [
      { word: 'mitigate', meaningVi: 'giảm thiểu' },
      { word: 'resilient', meaningVi: 'kiên cường, chống chịu tốt' },
      { word: 'cohesion', meaningVi: 'sự gắn kết' },
    ],
  },
  {
    id: 'jp-c1-3',
    cefrLevel: 'C1',
    topic: 'Tư duy dài hạn & Quyết định',
    promptEn: 'Explain why short-term convenience often undermines long-term resilience in organizations.',
    promptVi: 'Giải thích vì sao sự tiện lợi ngắn hạn thường làm suy yếu sức bền dài hạn của tổ chức.',
    starterHintEn: 'Pursuing immediate gains without strategic foresight frequently...',
    fallbackTargetWords: [
      { word: 'undermine', meaningVi: 'làm suy yếu' },
      { word: 'foresight', meaningVi: 'tầm nhìn xa' },
      { word: 'incentive', meaningVi: 'động lực, khuyến khích' },
    ],
  },
  {
    id: 'jp-c1-4',
    cefrLevel: 'C1',
    topic: 'Giao thoa văn hóa & Ngôn ngữ',
    promptEn: 'How does learning a second language broaden empathy and nuance in cross-cultural dialogue?',
    promptVi: 'Học ngoại ngữ thứ hai mở rộng sự thấu cảm và độ tinh tế trong đối thoại liên văn hóa như thế nào?',
    starterHintEn: 'Acquiring another language does more than translate vocabulary; it...',
    fallbackTargetWords: [
      { word: 'nuance', meaningVi: 'sắc thái tinh tế' },
      { word: 'empathy', meaningVi: 'sự thấu cảm' },
      { word: 'articulate', meaningVi: 'diễn đạt rõ ràng' },
    ],
  },
  {
    id: 'jp-c1-5',
    cefrLevel: 'C1',
    topic: 'Đạo đức dữ liệu cá nhân',
    promptEn: 'Where should societies draw the line between personalized digital services and user privacy?',
    promptVi: 'Xã hội nên vạch ranh giới ở đâu giữa dịch vụ số cá nhân hóa và quyền riêng tư người dùng?',
    starterHintEn: 'Striking a principled balance between personalization and privacy requires...',
    fallbackTargetWords: [
      { word: 'transparent', meaningVi: 'minh bạch' },
      { word: 'safeguard', meaningVi: 'bảo vệ, che chở' },
      { word: 'consent', meaningVi: 'sự đồng thuận' },
    ],
  },

  // C2 (5)
  {
    id: 'jp-c2-1',
    cefrLevel: 'C2',
    topic: 'Nghịch lý của sự lựa chọn',
    promptEn: 'Reflect concisely on how an abundance of options can paradoxically diminish satisfaction.',
    promptVi: 'Suy ngẫm súc tích về cách sự dư thừa lựa chọn lại nghịch lý làm giảm mức độ hài lòng.',
    starterHintEn: 'Compelling as limitless choice may appear, it often breeds...',
    fallbackTargetWords: [
      { word: 'paradox', meaningVi: 'nghịch lý' },
      { word: 'ephemeral', meaningVi: 'ngắn ngủi, phù du' },
      { word: 'contentment', meaningVi: 'sự mãn nguyện' },
    ],
  },
  {
    id: 'jp-c2-2',
    cefrLevel: 'C2',
    topic: 'Giới hạn sáng tạo',
    promptEn: 'Evaluate the claim that thoughtful constraints catalyze deeper originality than total freedom.',
    promptVi: 'Đánh giá nhận định rằng những ràng buộc có chủ đích xúc tác sự sáng tạo sâu sắc hơn tự do tuyệt đối.',
    starterHintEn: 'Far from stifling imagination, well-crafted constraints compel...',
    fallbackTargetWords: [
      { word: 'catalyze', meaningVi: 'xúc tác thúc đẩy' },
      { word: 'ingenuity', meaningVi: 'sự khéo léo sáng tạo' },
      { word: 'stifle', meaningVi: 'kìm hãm, bóp nghẹt' },
    ],
  },
  {
    id: 'jp-c2-3',
    cefrLevel: 'C2',
    topic: 'Trí tuệ cảm xúc & Phản biện',
    promptEn: 'How can one deliver candid critique while preserving intellectual humility and mutual respect?',
    promptVi: 'Làm thế nào để đưa ra phản biện thẳng thắn mà vẫn giữ sự khiêm tốn trí tuệ và tôn trọng lẫn nhau?',
    starterHintEn: 'Delivering constructive candor hinges upon distinguishing ideas from...',
    fallbackTargetWords: [
      { word: 'candid', meaningVi: 'thẳng thắn, chân thành' },
      { word: 'humility', meaningVi: 'sự khiêm nhường' },
      { word: 'disarm', meaningVi: 'làm dịu căng thẳng' },
    ],
  },
  {
    id: 'jp-c2-4',
    cefrLevel: 'C2',
    topic: 'Giá trị của sự tĩnh lặng',
    promptEn: 'Write a nuanced reflection on why intellectual solitude remains vital in a hyper-connected era.',
    promptVi: 'Viết một suy ngẫm tinh tế về lý do sự tĩnh lặng trí tuệ vẫn thiết yếu trong kỷ nguyên siêu kết nối.',
    starterHintEn: 'Incessant connectivity leaves scarce room for unhurried synthesis...',
    fallbackTargetWords: [
      { word: 'solitude', meaningVi: 'sự tĩnh tại riêng tư' },
      { word: 'incessant', meaningVi: 'không ngớt, triền miên' },
      { word: 'clarity', meaningVi: 'sự sáng tỏ, minh triết' },
    ],
  },
  {
    id: 'jp-c2-5',
    cefrLevel: 'C2',
    topic: 'Di sản & Đổi mới',
    promptEn: 'Discuss how societies reconcile preserving cultural heritage with embracing rapid modernization.',
    promptVi: 'Bàn luận cách xã hội dung hòa giữa bảo tồn di sản văn hóa và đón nhận hiện đại hóa nhanh chóng.',
    starterHintEn: 'Preserving heritage need not imply resisting progress; rather, it...',
    fallbackTargetWords: [
      { word: 'reconcile', meaningVi: 'dung hòa, hòa giải' },
      { word: 'enduring', meaningVi: 'bền bỉ, trường tồn' },
      { word: 'stewardship', meaningVi: 'trách nhiệm gìn giữ' },
    ],
  },
];

export function getDailyPromptForLevel(
  level: CEFRLevel,
  isoDate: string
): JournalPromptItem {
  const bucket = JOURNAL_PROMPTS.filter((p) => p.cefrLevel === level);
  const pool = bucket.length > 0 ? bucket : JOURNAL_PROMPTS;
  let hash = 0;
  for (let i = 0; i < isoDate.length; i += 1) {
    hash = (hash * 31 + isoDate.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

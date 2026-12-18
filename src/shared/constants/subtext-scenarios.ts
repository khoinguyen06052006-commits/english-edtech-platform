export type SubtextCategory =
  | 'same-way-tag'
  | 'negative-question'
  | 'discourse-marker'
  | 'british-hedging';

export interface SubtextScenario {
  id: string;
  category: SubtextCategory;
  accent: 'en-GB' | 'en-US';
  contextVi: string;
  surfaceQuote: string;
  highlightPhrase: string;
  unfilteredThoughtVi: string;
  nuanceTag: string;
  explanationVi: string;
  quizOptions: [string, string, string];
  correctOptionIndex: 0 | 1 | 2;
}

export const SUBTEXT_CATEGORY_META: Record<
  SubtextCategory,
  { labelVi: string; shortLabel: string; emoji: string; badgeClass: string }
> = {
  'same-way-tag': {
    labelVi: 'Same-way Question Tags (Mỉa mai)',
    shortLabel: 'Question Tags',
    emoji: '🤨',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200',
  },
  'negative-question': {
    labelVi: 'Câu hỏi phủ định (Giục giã / Bất ngờ)',
    shortLabel: 'Negative Questions',
    emoji: '⏱️',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  'discourse-marker': {
    labelVi: 'Discourse Markers (Tín hiệu hội thoại)',
    shortLabel: 'Discourse Markers',
    emoji: '💬',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
  },
  'british-hedging': {
    labelVi: 'Nói giảm & Lịch sự ngầm (UK/US)',
    shortLabel: 'Polite Hedging',
    emoji: '🫖',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
};

export const SUBTEXT_SCENARIOS: SubtextScenario[] = [
  // =========================================================================
  // 1. SAME-WAY QUESTION TAGS (6 tình huống)
  // =========================================================================
  {
    id: 'st-01',
    category: 'same-way-tag',
    accent: 'en-GB',
    contextVi: 'Bạn thanh minh rằng mình đã gửi file từ hôm qua, đồng nghiệp nhướng mày đáp:',
    surfaceQuote: 'Oh, you did, did you?',
    highlightPhrase: 'did you?',
    unfilteredThoughtVi: 'Ồ, gửi rồi cơ đấy? Tôi chẳng tin tẹo nào đâu nhé!',
    nuanceTag: 'Mỉa mai & Nghi ngờ',
    explanationVi:
      'Câu hỏi đuôi cùng chiều khẳng định + khẳng định ("you did, did you?") không dùng để hỏi thông tin mà thể hiện sự hoài nghi, châm biếm hoặc thách thức.',
    quizOptions: [
      'Xác nhận lại thông tin một cách thân thiện',
      'Mỉa mai, nghi ngờ lời đối phương vừa nói',
      'Khen ngợi đối phương làm việc rất nhanh',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-02',
    category: 'same-way-tag',
    accent: 'en-GB',
    contextVi: 'Một người mới vào nhóm nhưng ra lệnh cho mọi người, một nhân viên kỳ cựu cười nhạt:',
    surfaceQuote: "So you're the new manager, are you?",
    highlightPhrase: 'are you?',
    unfilteredThoughtVi: 'À ra bạn tự phong làm sếp mới rồi cơ à? Ai cho quyền thế?',
    nuanceTag: 'Châm biếm lạnh lùng',
    explanationVi:
      'Mở đầu bằng "So..." kết hợp đuôi cùng chiều "are you?" cho thấy thái độ không phục, ngầm nhắc đối phương đang vượt quá giới hạn.',
    quizOptions: [
      'Châm biếm, tỏ thái độ không phục trước sự tự phụ',
      'Chào mừng nồng nhiệt vị quản lý mới',
      'Hỏi thăm tên chức danh vì bị quên',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-03',
    category: 'same-way-tag',
    accent: 'en-GB',
    contextVi: 'Bạn đến muộn buổi họp lần thứ 3 trong tuần và nói mình quên đặt báo thức:',
    surfaceQuote: 'You forgot again, did you?',
    highlightPhrase: 'did you?',
    unfilteredThoughtVi: 'Lại "quên" nữa chứ gì? Lý do cũ rích rồi, đừng viện cớ nữa!',
    nuanceTag: 'Trách móc mỉa mai',
    explanationVi:
      'Dạng cùng chiều "forgot..., did you?" nhấn mạnh sự bực bội vì lỗi sai lặp đi lặp lại, không hề mang nghĩa cảm thông.',
    quizOptions: [
      'Thông cảm vì ai cũng có lúc đãng trí',
      'Hỏi để giúp bạn đặt lại đồng hồ báo thức',
      'Trách móc, không tin vào cái cớ lặp lại nhiều lần',
    ],
    correctOptionIndex: 2,
  },
  {
    id: 'st-04',
    category: 'same-way-tag',
    accent: 'en-US',
    contextVi: 'Bạn đùa hơi quá trớn về chiếc áo mới của bạn cùng phòng, cậu ấy nhìn chằm chằm:',
    surfaceQuote: "You think that's funny, do you?",
    highlightPhrase: 'do you?',
    unfilteredThoughtVi: 'Cậu thấy thế là vui lắm hả? Dừng lại ngay trước khi tôi nổi nóng!',
    nuanceTag: 'Cảnh cáo gay gắt',
    explanationVi:
      'Same-way tag với giọng xuống trầm ở cuối ("do you?") là tín hiệu cảnh báo rõ ràng rằng đối phương đang thực sự khó chịu.',
    quizOptions: [
      'Cảnh cáo gay gắt, cho thấy đối phương không hề thấy buồn cười',
      'Muốn nghe bạn kể tiếp câu chuyện cười',
      'Thừa nhận rằng trò đùa thực sự rất hài hước',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-05',
    category: 'same-way-tag',
    accent: 'en-GB',
    contextVi: 'Người bạn kể rằng anh trai hứa sẽ trả nợ vào cuối tuần này:',
    surfaceQuote: 'He promised to pay you back, did he?',
    highlightPhrase: 'did he?',
    unfilteredThoughtVi: 'Ảnh hứa trả thật á? Đợi mùa quýt nhé, tôi chẳng đặt cược đâu!',
    nuanceTag: 'Hoài nghi có cơ sở',
    explanationVi:
      'Đuôi khẳng định "did he?" biểu lộ sự nghi ngờ đầy từng trải vì người nói không tin lời hứa đó sẽ thành hiện thực.',
    quizOptions: [
      'Rất vui mừng vì bạn sắp nhận lại tiền',
      'Hoài nghi, bán tín bán nghi về lời hứa đó',
      'Hỏi xem số tiền cho vay là bao nhiêu',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-06',
    category: 'same-way-tag',
    accent: 'en-GB',
    contextVi: 'Mới 4 giờ chiều mà đồng nghiệp đã thu dọn cặp sách ra về khi nhóm đang chạy deadline:',
    surfaceQuote: "You're heading off early again, are you?",
    highlightPhrase: 'are you?',
    unfilteredThoughtVi: 'Lại chuồn về sớm bỏ mặc cả đội cày deadline đấy à?',
    nuanceTag: 'Nhắc khéo đầy khó chịu',
    explanationVi:
      'Dù câu chữ nghe có vẻ như hỏi lịch trình, "again, are you?" mang sắc thái trách ngầm rất mạnh trong môi trường công sở Anh.',
    quizOptions: [
      'Chúc đồng nghiệp về nhà nghỉ ngơi vui vẻ',
      'Nhắc khéo đầy khó chịu vì đối phương về sớm quá thường xuyên',
      'Xin đi nhờ xe về nhà cùng chiều',
    ],
    correctOptionIndex: 1,
  },

  // =========================================================================
  // 2. NEGATIVE QUESTIONS (6 tình huống)
  // =========================================================================
  {
    id: 'st-07',
    category: 'negative-question',
    accent: 'en-US',
    contextVi: 'Đã quá giờ hẹn 20 phút mà bạn vẫn còn đang soạn slide thuyết trình:',
    surfaceQuote: "Haven't you finished yet?",
    highlightPhrase: "Haven't you",
    unfilteredThoughtVi: 'Sao giờ này vẫn chưa xong nữa?! Làm ơn khẩn trương lên đi!',
    nuanceTag: 'Giục giã & Sốt ruột',
    explanationVi:
      'Câu hỏi phủ định kèm "yet" thể hiện kỳ vọng rằng việc đó LẼ RA phải xong từ lâu rồi — mang cảm giác sốt ruột, thúc giục.',
    quizOptions: [
      'Khuyên bạn cứ thong thả làm, không cần vội',
      'Sốt ruột, giục giã vì lẽ ra việc phải xong rồi',
      'Tò mò muốn biết tiến độ mà không hề gấp',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-08',
    category: 'negative-question',
    accent: 'en-US',
    contextVi: 'Bạn vừa bước vào bãi cỏ có tấm biển lớn "Keep off the grass", bảo vệ gọi với theo:',
    surfaceQuote: "Didn't you see the sign?",
    highlightPhrase: "Didn't you",
    unfilteredThoughtVi: 'Biển cấm to lù lù ngay kia mà không thèm nhìn à? Ra khỏi bãi cỏ ngay!',
    nuanceTag: 'Trách nhẹ / Ngạc nhiên khó chịu',
    explanationVi:
      '"Didn\'t you see...?" không phải câu hỏi kiểm tra thị lực mà là lời nhắc lỗi vi phạm hiển nhiên.',
    quizOptions: [
      'Trách móc vì bỏ qua dấu hiệu/quy định quá rõ ràng',
      'Khảo sát xem cỡ chữ trên biển có dễ đọc không',
      'Khen ngợi bạn quan sát môi trường rất tốt',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-09',
    category: 'negative-question',
    accent: 'en-GB',
    contextVi: 'Trong cuộc họp chiến lược, bạn đề xuất tung bản cập nhật vào tối thứ Sáu mà không test trước:',
    surfaceQuote: "Don't you think that's a bit risky?",
    highlightPhrase: "Don't you think",
    unfilteredThoughtVi: 'Ý tưởng đó liều lĩnh quá mức rồi — tôi hoàn toàn phản đối làm thế!',
    nuanceTag: 'Phản đối mềm mỏng',
    explanationVi:
      'Dùng câu hỏi phủ định "Don\'t you think...?" cộng từ nói giảm "a bit" là cách phản bác cực lịch sự nhưng kiên quyết trong công sở.',
    quizOptions: [
      'Hoàn toàn đồng tình và muốn triển khai ngay',
      'Phản đối nhẹ nhàng nhưng kiên quyết, ngụ ý kế hoạch quá rủi ro',
      'Hỏi xem bạn có cần thêm ngân sách không',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-10',
    category: 'negative-question',
    accent: 'en-US',
    contextVi: 'Bạn định gọi điện cho khách hàng lúc 10 giờ tối, đồng nghiệp ngăn lại:',
    surfaceQuote: "Isn't it a bit late to call them now?",
    highlightPhrase: "Isn't it",
    unfilteredThoughtVi: 'Khuya lắm rồi, đừng có gọi làm phiền khách giờ này nữa!',
    nuanceTag: 'Khuyên ngăn lịch sự',
    explanationVi:
      'Câu hỏi phủ định "Isn\'t it...?" tạo sự đồng thuận ngầm ("chẳng phải quá muộn sao?") để khuyên đối phương dừng ý định mà không cần ra lệnh.',
    quizOptions: [
      'Hỏi xem bây giờ là mấy giờ vì quên xem đồng hồ',
      'Ủng hộ việc gọi điện ngay lập tức',
      'Khuyên ngăn lịch sự, ngụ ý không nên gọi vào giờ khuya',
    ],
    correctOptionIndex: 2,
  },
  {
    id: 'st-11',
    category: 'negative-question',
    accent: 'en-GB',
    contextVi: 'Bạn định đi bộ 40 phút mang giấy tờ sang văn phòng bên kia thay vì gửi bản scan:',
    surfaceQuote: "Wouldn't it be faster to just email it?",
    highlightPhrase: "Wouldn't it be",
    unfilteredThoughtVi: 'Gửi email một phát là xong, việc gì phải lội bộ cho mất công thế?',
    nuanceTag: 'Gợi ý thay thế khéo léo',
    explanationVi:
      '"Wouldn\'t it be + so sánh hơn?" là công thức vàng để đề xuất giải pháp thông minh hơn mà không làm đối phương mất mặt.',
    quizOptions: [
      'Gợi ý phương án tối ưu hơn một cách khéo léo',
      'Chê bai khả năng đi bộ của đối phương',
      'Hỏi xem mạng internet hôm nay có nhanh không',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-12',
    category: 'negative-question',
    accent: 'en-US',
    contextVi: 'Bạn mở nhạc loa ngoài khá lớn trong không gian làm việc chung, người bàn bên quay sang:',
    surfaceQuote: "Can't you use headphones for a bit?",
    highlightPhrase: "Can't you",
    unfilteredThoughtVi: 'Ồn quá không tập trung nổi! Làm ơn đeo tai nghe vào giúp tôi!',
    nuanceTag: 'Yêu cầu kèm bực bội',
    explanationVi:
      'Khác với "Could you...?" (lịch sự), dạng phủ định "Can\'t you...?" mang sắc thái mất kiên nhẫn rõ rệt khi sự phiền toái đã kéo dài.',
    quizOptions: [
      'Tò mò hỏi xem tai nghe của bạn có bị hỏng không',
      'Yêu cầu trực diện kèm sự khó chịu, mất kiên nhẫn',
      'Muốn mượn tai nghe của bạn để nghe nhạc',
    ],
    correctOptionIndex: 1,
  },

  // =========================================================================
  // 3. DISCOURSE MARKERS (7 tình huống)
  // =========================================================================
  {
    id: 'st-13',
    category: 'discourse-marker',
    accent: 'en-US',
    contextVi: 'Bạn hỏi đồng nghiệp xem bản thiết kế mới có sẵn sàng thuyết trình sáng mai chưa:',
    surfaceQuote: 'Well, we still need to fix a few major slides.',
    highlightPhrase: 'Well,',
    unfilteredThoughtVi: 'Nói thẳng là CHƯA xong đâu, đừng kỳ vọng sẽ có ngay sáng mai!',
    nuanceTag: 'Báo hiệu câu trả lời khác kỳ vọng',
    explanationVi:
      '"Well" đầu câu không có nghĩa là "tốt" — đây là miếng đệm tâm lý báo hiệu câu trả lời sắp tới sẽ là "không", có điều kiện hoặc trái kỳ vọng người hỏi.',
    quizOptions: [
      'Báo hiệu tin cực tốt rằng mọi thứ đã hoàn hảo',
      'Mở lời đệm cho một câu trả lời không như kỳ vọng / từ chối nhẹ',
      'Thể hiện người nói đang quên mất câu hỏi',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-14',
    category: 'discourse-marker',
    accent: 'en-GB',
    contextVi: 'Khách khen món bánh bạn làm và nghĩ bạn mua ở tiệm gần nhà:',
    surfaceQuote: 'Actually, I baked it myself this morning.',
    highlightPhrase: 'Actually,',
    unfilteredThoughtVi: 'Thật ra không phải mua đâu nhé — chính tay tôi nướng đấy!',
    nuanceTag: 'Đính chính hiểu lầm (Không phải "hiện tại")',
    explanationVi:
      'Người Việt hay dịch nhầm "actually" thành "hiện tại" (nhầm với tiếng Pháp actuel). Trong giao tiếp, "actually" dùng để đính chính nhẹ một giả định sai của người nghe.',
    quizOptions: [
      'Kể về việc đang xảy ra ngay lúc hiện tại',
      'Đính chính nhẹ nhàng một hiểu lầm / giả định chưa đúng',
      'Từ chối không muốn nói về chiếc bánh',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-15',
    category: 'discourse-marker',
    accent: 'en-GB',
    contextVi: 'Người bạn Anh chê bộ phim hơi dài dòng, rồi bổ sung ngay câu sau:',
    surfaceQuote: 'The plot dragged a bit. Mind you, the soundtrack was brilliant.',
    highlightPhrase: 'Mind you,',
    unfilteredThoughtVi: 'Phim hơi lê thê thật, nhưng nói đi cũng phải nói lại: nhạc phim đỉnh lắm!',
    nuanceTag: 'Nhượng bộ kiểu Anh ("Nói đi cũng phải nói lại")',
    explanationVi:
      '"Mind you" rất đặc trưng trong tiếng Anh-Anh, dùng để đưa ra một ý cân bằng hoặc ngoại lệ đáng chú ý ngay sau lời nhận xét trước đó.',
    quizOptions: [
      'Cảnh báo người nghe phải cẩn thận kẻo gặp nguy hiểm',
      'Đưa ra điểm nhượng bộ/cân bằng ("nói đi cũng phải nói lại")',
      'Yêu cầu người nghe không được ngắt lời',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-16',
    category: 'discourse-marker',
    accent: 'en-US',
    contextVi: 'Bạn vừa lỡ nói "Bài thuyết trình hơi nhàm", thấy đồng nghiệp chùng mặt liền chữa lại:',
    surfaceQuote: 'I mean, the data is solid — it just needs more visuals.',
    highlightPhrase: 'I mean,',
    unfilteredThoughtVi: 'Ý tôi không phải chê dở đâu, chỉ muốn góp ý thêm hình ảnh cho đỡ khô khan thôi!',
    nuanceTag: 'Diễn đạt lại & Làm mềm lời nói',
    explanationVi:
      '"I mean" dùng để giải thích rõ hơn, tự sửa lại hoặc làm dịu một phát ngôn trước đó kẻo người nghe hiểu lầm là gay gắt.',
    quizOptions: [
      'Diễn đạt lại và làm dịu nhận xét trước đó để tránh hiểu lầm',
      'Khẳng định lại lời chê bai một cách nặng nề hơn',
      'Chuyển hẳn sang một chủ đề hoàn toàn khác',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-17',
    category: 'discourse-marker',
    accent: 'en-US',
    contextVi: 'Sau 10 phút tán gẫu lan man về thời tiết và quán cà phê mới mở trong cuộc họp:',
    surfaceQuote: "Anyway, let's get back to the Q3 budget.",
    highlightPhrase: 'Anyway,',
    unfilteredThoughtVi: 'Thôi buôn chuyện đủ rồi, quay lại chuyện chính kẻo trễ giờ!',
    nuanceTag: 'Khép chuyện ngoài lề & Kéo về trọng tâm',
    explanationVi:
      '"Anyway" là tín hiệu chuyển cảnh lịch sự cực mạnh: khép lại đoạn nói lan man và đưa cuộc trò chuyện trở lại chủ đề chính (hoặc báo hiệu sắp tạm biệt).',
    quizOptions: [
      'Khép lại phần nói lan man để quay về nội dung chính',
      'Thể hiện người nói không quan tâm tới ngân sách Q3',
      'Mời mọi người tiếp tục kể thêm chuyện ngoài lề',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-18',
    category: 'discourse-marker',
    accent: 'en-GB',
    contextVi: 'Bạn hỏi ý kiến sếp xem có nên mở thêm chi nhánh mới ngay quý này không:',
    surfaceQuote: "To be honest, I'm not completely sold on the timing.",
    highlightPhrase: 'To be honest,',
    unfilteredThoughtVi: 'Nói thật nhé: thời điểm này dở lắm, tôi không duyệt đâu.',
    nuanceTag: 'Chuẩn bị đưa tin không vui / Không đồng tình',
    explanationVi:
      '"To be honest" (hay "Honestly") thường đứng đầu câu để giảm sốc trước khi bày tỏ sự bất đồng hoặc nhận xét thẳng thắn không chiều lòng người nghe.',
    quizOptions: [
      'Khẳng định trước đó người nói đang nói dối',
      'Làm bước đệm lịch sự trước khi bày tỏ quan điểm trái chiều',
      'Hào hứng tán thành kế hoạch ngay lập tức',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-19',
    category: 'discourse-marker',
    accent: 'en-US',
    contextVi: 'Cuối buổi trò chuyện nhẹ nhàng về kỳ nghỉ, quản lý bỗng thêm một câu trước khi tắt Zoom:',
    surfaceQuote: 'Oh, by the way, did you get a chance to review that contract?',
    highlightPhrase: 'by the way,',
    unfilteredThoughtVi: 'À nhân tiện (thực ra đây mới là việc chính tôi cần nhắc): đọc hợp đồng đi nhé!',
    nuanceTag: 'Nhắc việc quan trọng theo kiểu "tình cờ"',
    explanationVi:
      'Trong giao tiếp công sở, "by the way" hay được dùng để đưa vào một lời nhắc việc quan trọng một cách nhẹ nhàng, tránh cảm giác bị tra hỏi ngay từ đầu.',
    quizOptions: [
      'Hỏi bâng quơ, không cần trả lời cũng được',
      'Lồng ghép lời nhắc việc quan trọng một cách tự nhiên, bớt áp lực',
      'Hỏi thăm đường đi tới văn phòng mới',
    ],
    correctOptionIndex: 1,
  },

  // =========================================================================
  // 4. BRITISH HEDGING, UNDERSTATEMENT & LITOTES (7 tình huống)
  // =========================================================================
  {
    id: 'st-20',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Bạn trình bày một đề xuất dài 15 phút trong cuộc họp ở London, giám đốc gật nhẹ:',
    surfaceQuote: "Thank you, I'll bear that in mind.",
    highlightPhrase: 'bear that in mind',
    unfilteredThoughtVi: 'Cảm ơn đã trình bày, nhưng tôi sẽ quên ngay sau khi bước ra khỏi phòng này.',
    nuanceTag: 'Từ chối khéo kiểu Anh',
    explanationVi:
      'Trên mặt chữ là "tôi sẽ ghi nhớ điều đó", nhưng trong văn hóa công sở Anh, "I\'ll bear that in mind" thường là cách khép lại đề xuất mà không hứa hẹn thực hiện.',
    quizOptions: [
      'Cam kết chắc chắn sẽ thực hiện ý tưởng ngay ngày mai',
      'Từ chối khéo / khép lại đề xuất một cách lịch sự mà không hứa hẹn',
      'Khen ngợi đây là ý tưởng xuất sắc nhất năm',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-21',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Bạn đưa ra một lập luận khá cực đoan và hỏi đối tác người Anh thấy thế nào:',
    surfaceQuote: "That's certainly one way to look at it.",
    highlightPhrase: 'one way to look at it',
    unfilteredThoughtVi: 'Đó là cách nhìn của RIÊNG bạn thôi — chứ theo tôi là sai hoàn toàn!',
    nuanceTag: 'Bất đồng lịch sự sâu cay',
    explanationVi:
      'Gọi ý kiến của ai đó là "one way" (một trong các cách nhìn) là lối nói giảm kinh điển của người Anh để tỏ ý không hề đồng tình nhưng vẫn giữ phép lịch sự tối đa.',
    quizOptions: [
      'Tán thành 100% với góc nhìn của bạn',
      'Không đồng tình chút nào nhưng giữ phép lịch sự tối đa',
      'Khuyên bạn nên nhìn kỹ hơn vào màn hình chiếu',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-22',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Bạn mời người bạn người Anh nếm món phở mới nấu và hỏi có ngon không:',
    surfaceQuote: "Hmm, it's quite good, actually.",
    highlightPhrase: 'quite good',
    unfilteredThoughtVi: '(UK) Cũng tàm tạm, chưa ngon xuất sắc lắm — khác hẳn kiểu Mỹ là "rất ngon"!',
    nuanceTag: 'Bẫy UK vs US ("Quite")',
    explanationVi:
      'Bẫy kinh điển giữa 2 giọng: Ở Anh-Anh, "quite + tính từ thường" = "khá / tàm tạm" (khen dè dặt). Ở Anh-Mỹ, "quite good" lại mang nghĩa tích cực hơn nhiều ("rất ngon")!',
    quizOptions: [
      'Ở giọng Anh-Anh thường chỉ là khen dè dặt ("tàm tạm / cũng ổn")',
      'Ở cả Anh và Mỹ đều có nghĩa là "ngon nhất thế giới"',
      'Có nghĩa là món ăn bị quá mặn không ăn được',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'st-23',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Bạn vừa chơi một bản piano khó không sai nốt nào, thầy giáo người Anh mỉm cười:',
    surfaceQuote: 'Not bad at all!',
    highlightPhrase: 'Not bad at all!',
    unfilteredThoughtVi: 'Tuyệt vời lắm! Chơi xuất sắc ngoài mong đợi luôn đấy!',
    nuanceTag: 'Nói giảm để khen ngợi (Litotes)',
    explanationVi:
      'Phép Litotes (phủ định điều tiêu cực để khen tích cực): Khi người Anh bảo "Not bad at all!" với nụ cười tươi, đó thực sự là lời khen rất cao ("Rất tuyệt!").',
    quizOptions: [
      'Chê bài trình diễn chỉ ở mức trung bình yếu',
      'Khen ngợi rất tích cực thông qua lối nói giảm (Litotes)',
      'Yêu cầu bạn phải tập lại từ đầu vì sai nhiều',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-24',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Trong buổi tranh luận căng thẳng, một đồng nghiệp bắt đầu phát biểu:',
    surfaceQuote: 'With all due respect, I think we missed the core issue.',
    highlightPhrase: 'With all due respect,',
    unfilteredThoughtVi: 'Xin phép nói thẳng: quan điểm vừa rồi hoàn toàn lạc đề rồi!',
    nuanceTag: 'Báo hiệu chuẩn bị phản bác mạnh',
    explanationVi:
      'Nghe có vẻ rất tôn trọng ("với tất cả sự kính trọng"), nhưng cụm này gần như luôn báo hiệu một đòn phản biện sắc bén ngay phía sau.',
    quizOptions: [
      'Chuẩn bị khen ngợi và ủng hộ ý kiến của đối phương',
      'Chuẩn bị đưa ra lời phản bác thẳng thắn, mạnh mẽ',
      'Xin phép rời khỏi cuộc họp sớm hơn dự kiến',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-25',
    category: 'british-hedging',
    accent: 'en-US',
    contextVi: 'Bạn đề xuất kéo dài thời hạn dự án thêm 2 tuần, khách hàng trả lời qua email:',
    surfaceQuote: 'I hear what you are saying, however, our launch date is fixed.',
    highlightPhrase: 'I hear what you are saying, however,',
    unfilteredThoughtVi: 'Tôi đã đọc lý do của bạn rồi, nhưng KHÔNG ĐƯỢC ĐÂU — giữ nguyên deadline!',
    nuanceTag: 'Ghi nhận lịch sự để... bác bỏ',
    explanationVi:
      'Cấu trúc "I hear what you\'re saying, however/but..." là kỹ thuật giao tiếp công sở giúp đối phương cảm thấy được lắng nghe trước khi nhận lời từ chối dứt khoát.',
    quizOptions: [
      'Đồng ý dời ngày ra mắt thêm 2 tuần theo đề xuất',
      'Ghi nhận lý do một cách lịch sự nhưng giữ nguyên quyết định từ chối',
      'Phàn nàn rằng đường truyền âm thanh bị rè không nghe rõ',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'st-26',
    category: 'british-hedging',
    accent: 'en-GB',
    contextVi: 'Bạn khoe với đồng nghiệp Anh rằng mình vừa tự cắt tóc mái ở nhà ngay trước ngày chụp ảnh:',
    surfaceQuote: "Oh! That's very brave of you.",
    highlightPhrase: 'very brave of you',
    unfilteredThoughtVi: 'Trời ơi gan thật đấy... tôi mà là bạn thì chẳng dám làm thế đâu, hơi liều rồi!',
    nuanceTag: 'Khen "dũng cảm" = Ngầm bảo hơi liều',
    explanationVi:
      'Trong tiếng Anh-Anh (nhất là hài hước kiểu Anh), "That\'s very brave" khi nói về một quyết định đời thường hay thiết kế kỳ lạ thường ngụ ý "bạn liều thật / lựa chọn hơi mạo hiểm đấy".',
    quizOptions: [
      'Ca ngợi lòng dũng cảm phi thường như siêu anh hùng',
      'Ngầm nhận xét lựa chọn đó hơi liều lĩnh hoặc kỳ lạ một cách lịch sự',
      'Muốn nhờ bạn cắt tóc hộ cho mình ngay lập tức',
    ],
    correctOptionIndex: 1,
  },
];

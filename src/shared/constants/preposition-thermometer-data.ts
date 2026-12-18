export interface SpatialPrepositionItem {
  id: string;
  prep: string;
  kind: 'static' | 'movement';
  meaningVi: string;
  contrastNoteVi: string;
  exampleEn: string;
  exampleVi: string;
  /** Target position of the glowing orb inside 400x240 SVG sandbox */
  orbX: number;
  orbY: number;
  /** Optional SVG arrow trajectory for movement prepositions */
  pathD?: string;
}

export interface TimePairItem {
  id: string;
  pairTitle: string;
  leftLabel: string;
  leftMeaningVi: string;
  leftExampleEn: string;
  rightLabel: string;
  rightMeaningVi: string;
  rightExampleEn: string;
  tipVi: string;
}

export interface FixedPrepItem {
  id: string;
  expression: string;
  trapType: 'fixed' | 'zero-prep';
  meaningVi: string;
  watchOutVi: string;
  exampleEn: string;
}

export interface PrepReflexQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationVi: string;
}

export interface GradableExtremePair {
  id: string;
  gradable: string;
  gradableVi: string;
  extreme: string;
  extremeVi: string;
  tempLevel: number; // 1..100 for thermometer gauge
  goodGradableEn: string;
  goodExtremeEn: string;
  commonMistakeEn: string;
}

export interface IntensifierQuizItem {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationVi: string;
}

export const SPATIAL_PREPOSITIONS: SpatialPrepositionItem[] = [
  {
    id: 'sp-in',
    prep: 'in',
    kind: 'static',
    meaningVi: 'bên trong một không gian 3 chiều khép kín',
    contrastNoteVi: 'Khác ON (bề mặt 2D) và AT (một điểm tọa độ).',
    exampleEn: 'The glowing orb is safely inside — in the box.',
    exampleVi: 'Quả cầu phát sáng nằm gọn bên trong chiếc hộp.',
    orbX: 195,
    orbY: 138,
  },
  {
    id: 'sp-on',
    prep: 'on',
    kind: 'static',
    meaningVi: 'nằm chạm trực tiếp lên bề mặt',
    contrastNoteVi: 'Có tiếp xúc trực tiếp với mặt phẳng (khác ABOVE/OVER không chạm).',
    exampleEn: 'The glowing orb rests on the top surface of the box.',
    exampleVi: 'Quả cầu đặt chạm ngay lên mặt trên của chiếc hộp.',
    orbX: 195,
    orbY: 94,
  },
  {
    id: 'sp-at',
    prep: 'at',
    kind: 'static',
    meaningVi: 'tại một điểm mốc / vị trí cụ thể',
    contrastNoteVi: 'Dùng khi xem địa điểm như 1 chấm tọa độ (at the door, at the crossroads).',
    exampleEn: 'Wait for me at the corner of the box.',
    exampleVi: 'Chờ mình tại góc điểm mốc của chiếc hộp nhé.',
    orbX: 142,
    orbY: 170,
  },
  {
    id: 'sp-above',
    prep: 'above',
    kind: 'static',
    meaningVi: 'ở cao hơn (theo mức độ/độ cao, không nhất thiết thẳng đứng ngay trên)',
    contrastNoteVi:
      'ABOVE so sánh cao độ (cả lệch sang bên cũng được); OVER thường thẳng đứng bao phủ hoặc chuyển động vắt qua.',
    exampleEn: 'The cloud floats high above the box.',
    exampleVi: 'Đám mây trôi lơ lửng cao hơn chiếc hộp.',
    orbX: 255,
    orbY: 36,
  },
  {
    id: 'sp-over',
    prep: 'over',
    kind: 'movement',
    meaningVi: 'ngay thẳng phía trên / vòng qua bên trên vật cản',
    contrastNoteVi: 'OVER nhấn mạnh vị trí bao phủ trực tiếp hoặc quỹ đạo nhảy vắt qua.',
    exampleEn: 'The orb arcs smoothly over the box.',
    exampleVi: 'Quả cầu vẽ vòng cung bay vắt qua phía trên chiếc hộp.',
    orbX: 195,
    orbY: 46,
    pathD: 'M 120 96 Q 195 16 270 96',
  },
  {
    id: 'sp-under',
    prep: 'under',
    kind: 'static',
    meaningVi: 'ở ngay trực tiếp phía dưới (thường bị vật trên che phủ)',
    contrastNoteVi:
      'UNDER đối xứng với OVER (ngay dưới đáy hộp); BELOW đối xứng với ABOVE (thấp hơn mốc độ cao).',
    exampleEn: 'The orb hides right under the box.',
    exampleVi: 'Quả cầu trốn ngay phía dưới đáy hộp.',
    orbX: 195,
    orbY: 198,
  },
  {
    id: 'sp-below',
    prep: 'below',
    kind: 'static',
    meaningVi: 'ở mức thấp hơn (không cần thẳng đứng ngay dưới)',
    contrastNoteVi: 'Hay dùng cho nhiệt độ (below zero), mực nước biển và vị trí thấp hơn trên trang.',
    exampleEn: 'The temperature dropped far below the baseline.',
    exampleVi: 'Nhiệt độ hạ xuống thấp hơn hẳn đường mốc chuẩn.',
    orbX: 270,
    orbY: 212,
  },
  {
    id: 'sp-between',
    prep: 'between',
    kind: 'static',
    meaningVi: 'nằm chính giữa HAI vật/người tách biệt rõ ràng',
    contrastNoteVi: 'BETWEEN dùng cho 2 mốc riêng biệt; AMONG dùng khi lẫn giữa đám đông (từ 3 trở lên).',
    exampleEn: 'The orb sits neatly between the box and the pillar.',
    exampleVi: 'Quả cầu nằm ngay giữa chiếc hộp và cây cột.',
    orbX: 274,
    orbY: 142,
  },
  {
    id: 'sp-among',
    prep: 'among',
    kind: 'static',
    meaningVi: 'nằm xen lẫn giữa một nhóm đông (3+ vật xung quanh)',
    contrastNoteVi: 'Không tách rõ 2 bên trái-phải mà được vây quanh bởi nhiều phần tử.',
    exampleEn: 'The orb glows softly among the cluster of crystal stones.',
    exampleVi: 'Quả cầu phát sáng dịu giữa cụm nhiều viên đá pha lê.',
    orbX: 344,
    orbY: 148,
  },
  {
    id: 'sp-behind',
    prep: 'behind',
    kind: 'static',
    meaningVi: 'ở phía sau lưng / bị che khuất một phần phía sau',
    contrastNoteVi: 'Đối lập với IN FRONT OF (phía trước mặt).',
    exampleEn: 'The orb peeks out from behind the box.',
    exampleVi: 'Quả cầu lấp ló ở phía sau chiếc hộp.',
    orbX: 234,
    orbY: 108,
  },
  {
    id: 'sp-in-front-of',
    prep: 'in front of',
    kind: 'static',
    meaningVi: 'ở phía trước mặt (gần người quan sát hơn)',
    contrastNoteVi: 'Đừng nhầm với OPPOSITE (đối mặt nhau qua con đường/cái bàn).',
    exampleEn: 'The orb hovers directly in front of the box.',
    exampleVi: 'Quả cầu lơ lửng ngay phía trước chiếc hộp.',
    orbX: 165,
    orbY: 178,
  },
  {
    id: 'sp-next-to',
    prep: 'next to',
    kind: 'static',
    meaningVi: 'ngay sát bên cạnh (kề liền nhau)',
    contrastNoteVi: 'Tương đương "beside" — không có vật gì chen vào giữa.',
    exampleEn: 'The orb stays right next to the left wall of the box.',
    exampleVi: 'Quả cầu đứng ngay sát bên cạnh thành trái của chiếc hộp.',
    orbX: 122,
    orbY: 142,
  },
  {
    id: 'sp-opposite',
    prep: 'opposite',
    kind: 'static',
    meaningVi: 'đối diện nhau qua một khoảng ngăn (con đường, mặt bàn)',
    contrastNoteVi: 'IN FRONT OF là đứng trước lưng/mặt cùng phía; OPPOSITE là hai bên nhìn đối diện nhau.',
    exampleEn: 'The cafe stands opposite the glass box across the lane.',
    exampleVi: 'Quán cà phê nằm đối diện chiếc hộp kính bên kia lối đi.',
    orbX: 72,
    orbY: 142,
  },
  {
    id: 'sp-along',
    prep: 'along',
    kind: 'movement',
    meaningVi: 'đi dọc theo chiều dài (con đường, bờ sông, hàng cây)',
    contrastNoteVi: 'ALONG chạy song song theo chiều dài; ACROSS cắt ngang từ mép này sang mép kia.',
    exampleEn: 'The orb glides along the straight glowing lane.',
    exampleVi: 'Quả cầu trượt dọc theo con đường thẳng phát sáng.',
    orbX: 205,
    orbY: 224,
    pathD: 'M 40 224 L 350 224',
  },
  {
    id: 'sp-across',
    prep: 'across',
    kind: 'movement',
    meaningVi: 'băng ngang qua trên BỀ MẶT mở (đường, cầu, cánh đồng)',
    contrastNoteVi:
      'Cặp dễ nhầm nhất! ACROSS đi TRÊN bề mặt phẳng mở; THROUGH đi XUYÊN BÊN TRONG ống/đường hầm/rừng.',
    exampleEn: 'The orb dashes across the open rooftop.',
    exampleVi: 'Quả cầu lướt băng ngang qua bề mặt mở.',
    orbX: 200,
    orbY: 84,
    pathD: 'M 110 84 L 290 84',
  },
  {
    id: 'sp-through',
    prep: 'through',
    kind: 'movement',
    meaningVi: 'đi xuyên thẳng BÊN TRONG không gian 3D (đường hầm, ống, đám đông)',
    contrastNoteVi: 'Có điểm chui vào một đầu và chui ra đầu bên kia xuyên lòng vật thể.',
    exampleEn: 'The orb shoots straight through the glowing tunnel.',
    exampleVi: 'Quả cầu phóng xuyên thẳng qua bên trong đường hầm phát sáng.',
    orbX: 195,
    orbY: 140,
    pathD: 'M 88 140 L 302 140',
  },
  {
    id: 'sp-into',
    prep: 'into',
    kind: 'movement',
    meaningVi: 'di chuyển từ ngoài đi VÀO BÊN TRONG',
    contrastNoteVi: 'IN = trạng thái tĩnh đã ở trong; INTO = hành động chui từ ngoài vào trong.',
    exampleEn: 'The orb dives into the open box.',
    exampleVi: 'Quả cầu lao từ bên ngoài vào trong chiếc hộp mở.',
    orbX: 195,
    orbY: 132,
    pathD: 'M 130 56 Q 178 72 195 132',
  },
  {
    id: 'sp-onto',
    prep: 'onto',
    kind: 'movement',
    meaningVi: 'nhảy/di chuyển đáp LÊN TRÊN bề mặt',
    contrastNoteVi: 'ON = đã nằm yên trên mặt; ONTO = chuyển động đáp lên bề mặt đó.',
    exampleEn: 'The cat leaped onto the top of the box.',
    exampleVi: 'Chú mèo nhảy vọt đáp lên mặt trên của chiếc hộp.',
    orbX: 195,
    orbY: 94,
    pathD: 'M 98 128 Q 140 54 195 94',
  },
  {
    id: 'sp-out-of',
    prep: 'out of',
    kind: 'movement',
    meaningVi: 'thoát từ bên trong đi RA NGOÀI',
    contrastNoteVi: 'Trái ngược trực tiếp với INTO.',
    exampleEn: 'The orb pops out of the box toward the sky.',
    exampleVi: 'Quả cầu bật từ bên trong chiếc hộp bay ra ngoài.',
    orbX: 266,
    orbY: 66,
    pathD: 'M 195 136 Q 218 82 266 66',
  },
  {
    id: 'sp-past',
    prep: 'past',
    kind: 'movement',
    meaningVi: 'đi ngang qua vượt qua một mốc mà không dừng lại',
    contrastNoteVi: 'Vượt qua bên cạnh mục tiêu trên đường đi tiếp.',
    exampleEn: 'The orb zoomed past the box without slowing down.',
    exampleVi: 'Quả cầu vụt đi ngang qua chiếc hộp mà không giảm tốc.',
    orbX: 316,
    orbY: 194,
    pathD: 'M 78 194 L 316 194',
  },
  {
    id: 'sp-around',
    prep: 'around',
    kind: 'movement',
    meaningVi: 'chuyển động vòng quanh bao quanh vật thể',
    contrastNoteVi: 'Vẽ quỹ đạo tròn/elip bao bọc xung quanh trung tâm.',
    exampleEn: 'The orb orbits gently around the glass box.',
    exampleVi: 'Quả cầu quay vòng quanh chiếc hộp kính.',
    orbX: 256,
    orbY: 120,
    pathD: 'M 135 140 A 64 52 0 1 1 255 140 A 64 52 0 1 1 135 140',
  },
];

export const CONFUSABLE_TIME_PAIRS: TimePairItem[] = [
  {
    id: 'tp-01',
    pairTitle: 'on time vs in time',
    leftLabel: 'on time',
    leftMeaningVi: 'Đúng giờ theo lịch hẹn (không sớm, không muộn dù 1 phút)',
    leftExampleEn: 'The Shinkansen train departed right on time at 08:00.',
    rightLabel: 'in time',
    rightMeaningVi: 'Kịp giờ trước khi quá muộn (còn dư chút thời gian xoay xở)',
    rightExampleEn: 'We reached the gate just in time before boarding closed.',
    tipVi: 'ON time = đúng lịch đồng hồ; IN time = kịp trước lúc hỏng việc!',
  },
  {
    id: 'tp-02',
    pairTitle: 'at the end vs in the end',
    leftLabel: 'at the end (of ...)',
    leftMeaningVi: 'Vào thời điểm kết thúc của một sự vật/thời đoạn cụ thể',
    leftExampleEn: 'There is a surprise twist at the end of the movie.',
    rightLabel: 'in the end',
    rightMeaningVi: 'Cuối cùng thì (= finally / eventually — không có "of")',
    rightExampleEn: 'We argued for an hour, but in the end we agreed.',
    tipVi: 'Có "of + danh từ" → luôn dùng AT the end of. Đứng độc lập nghĩa "rốt cuộc" → IN the end.',
  },
  {
    id: 'tp-03',
    pairTitle: 'for vs since vs from',
    leftLabel: 'for + khoảng / since + mốc (HTHT)',
    leftMeaningVi: 'FOR + độ dài (for 3 years); SINCE + mốc bắt đầu kéo tới nay (since 2022)',
    leftExampleEn: 'I have lived here for five years, since 2021.',
    rightLabel: 'from ... to / until',
    rightMeaningVi: 'FROM dùng đánh dấu điểm đầu của khoảng (nhiều thì, không riêng HTHT)',
    rightExampleEn: 'The library is open from 8 a.m. to 9 p.m.',
    tipVi: 'Không dùng "from 2021" với Hiện tại hoàn thành để chỉ tới nay — phải dùng SINCE!',
  },
  {
    id: 'tp-04',
    pairTitle: 'during vs while',
    leftLabel: 'during + Danh từ',
    leftMeaningVi: 'Trong suốt một sự kiện/khoảng thời gian (sau DURING là Noun)',
    leftExampleEn: 'Please silence your phone during the exam.',
    rightLabel: 'while + Mệnh đề (S + V) / V-ing',
    rightMeaningVi: 'Trong lúc ai đó đang làm gì (sau WHILE là mệnh đề hoặc V-ing)',
    rightExampleEn: 'I listened to a podcast while I was cooking dinner.',
    tipVi: 'Gặp Danh từ → DURING; gặp Chủ ngữ + Động từ → WHILE!',
  },
  {
    id: 'tp-05',
    pairTitle: 'by vs until',
    leftLabel: 'by (Hạn chót — Deadline)',
    leftMeaningVi: 'Chậm nhất là trước mốc đó (hành động xảy ra 1 lần trước deadline)',
    leftExampleEn: 'Please submit your essay by Friday at 5 p.m.',
    rightLabel: 'until (Kéo dài liên tục tới mốc)',
    rightMeaningVi: 'Duy trì trạng thái liên tục cho đến tận thời điểm đó mới dừng',
    rightExampleEn: 'I will stay at the office until 5 p.m.',
    tipVi: 'BY = nộp xong trước hạn chót; UNTIL = tiếp tục làm miết cho tới giờ đó!',
  },
  {
    id: 'tp-06',
    pairTitle: 'at the weekend (UK) vs on the weekend (US) & ago',
    leftLabel: 'at / on the weekend',
    leftMeaningVi: 'Anh–Anh nói "at the weekend"; Anh–Mỹ nói "on the weekend" — cả 2 đều chuẩn!',
    leftExampleEn: 'UK: See you at the weekend! · US: See you on the weekend!',
    rightLabel: 'khoảng thời gian + ago',
    rightMeaningVi: 'AGO đứng SAU khoảng thời gian và đi với Quá khứ đơn (two days ago)',
    rightExampleEn: 'She graduated from university three years ago.',
    tipVi: 'Cấm kỵ: KHÔNG dùng in/on/at trước last, next, this, every, yesterday, tomorrow, today, tonight!',
  },
];

export const FIXED_PREPOSITIONS_LIST: FixedPrepItem[] = [
  { id: 'fp-01', expression: 'depend on', trapType: 'fixed', meaningVi: 'phụ thuộc vào', watchOutVi: 'Tránh dịch từ Việt thành "depend in / of".', exampleEn: 'Your progress depends on daily consistency.' },
  { id: 'fp-02', expression: 'married to', trapType: 'fixed', meaningVi: 'kết hôn với ai', watchOutVi: 'KHÔNG dùng "married with"! (nhưng "marry" là ngoại động từ không giới từ).', exampleEn: 'She has been married to her high school sweetheart for ten years.' },
  { id: 'fp-03', expression: 'good at', trapType: 'fixed', meaningVi: 'giỏi về mảng gì', watchOutVi: 'KHÔNG dùng "good in" khi nói kỹ năng!', exampleEn: 'He is surprisingly good at explaining complex grammar.' },
  { id: 'fp-04', expression: 'interested in', trapType: 'fixed', meaningVi: 'hứng thú với', watchOutVi: 'Luôn đi kèm IN + Noun/V-ing.', exampleEn: 'Are you interested in joining our weekend book club?' },
  { id: 'fp-05', expression: 'afraid of', trapType: 'fixed', meaningVi: 'sợ hãi điều gì', watchOutVi: 'Cả afraid of, scared of, frightened of đều đi với OF.', exampleEn: 'Do not be afraid of making small mistakes when speaking.' },
  { id: 'fp-06', expression: 'famous for', trapType: 'fixed', meaningVi: 'nổi tiếng về điều gì', watchOutVi: 'Dùng FOR (lý do nổi tiếng), không dùng "famous with".', exampleEn: 'Hoi An is famous for its glowing lanterns at night.' },
  { id: 'fp-07', expression: 'arrive in / arrive at', trapType: 'fixed', meaningVi: 'đến thành phố/quốc gia (in) · đến tòa nhà/sân bay (at)', watchOutVi: 'KHÔNG BAO GIỜ nói "arrive to"!', exampleEn: 'We arrived in London at noon and arrived at the hotel an hour later.' },
  { id: 'fp-08', expression: 'listen to', trapType: 'fixed', meaningVi: 'lắng nghe ai/cái gì', watchOutVi: 'Có tân ngữ phía sau bắt buộc có TO (khác "hear" không cần to).', exampleEn: 'I listen to English podcasts on the train every morning.' },
  { id: 'fp-09', expression: 'wait for', trapType: 'fixed', meaningVi: 'chờ đợi ai/cái gì', watchOutVi: 'Không bỏ quên FOR trước tân ngữ!', exampleEn: 'Thank you for waiting for me in the rain.' },
  { id: 'fp-10', expression: 'explain [sth] to [sb]', trapType: 'fixed', meaningVi: 'giải thích điều gì cho ai', watchOutVi: 'KHÔNG nói "explain me"! Phải nói "explain it to me".', exampleEn: 'Could you explain this preposition rule to me again?' },
  { id: 'fp-11', expression: 'discuss [NO about]', trapType: 'zero-prep', meaningVi: 'thảo luận về vấn đề gì', watchOutVi: 'BẪY KINH ĐIỂN: KHÔNG thêm "about" sau động từ discuss! (Chỉ "a discussion about").', exampleEn: 'Let us discuss the new project timeline tomorrow.' },
  { id: 'fp-12', expression: 'enter [NO into]', trapType: 'zero-prep', meaningVi: 'bước vào phòng/tòa nhà', watchOutVi: 'Không thêm "into" khi nói bước vào phòng vật lý ("enter the room").', exampleEn: 'She smiled warmly as she entered the studio.' },
  { id: 'fp-13', expression: 'despite [NO of]', trapType: 'zero-prep', meaningVi: 'mặc dù (+ Danh từ/V-ing)', watchOutVi: 'Hoặc "despite", hoặc "in spite of" — tuyệt đối KHÔNG viết "despite of"!', exampleEn: 'We went hiking despite the chilly morning fog.' },
  { id: 'fp-14', expression: 'marry [NO with]', trapType: 'zero-prep', meaningVi: 'cưới ai đó', watchOutVi: 'Động từ chủ động "marry" không có giới từ: "She married Tom."', exampleEn: 'He married his best friend after five years together.' },
  { id: 'fp-15', expression: 'apologize to [sb] for [sth]', trapType: 'fixed', meaningVi: 'xin lỗi ai vì việc gì', watchOutVi: 'TO người, FOR lỗi sai.', exampleEn: 'He apologized to the team for arriving late.' },
  { id: 'fp-16', expression: 'belong to', trapType: 'fixed', meaningVi: 'thuộc về ai', watchOutVi: 'Không chia tiếp diễn và không dùng "belong with/of".', exampleEn: 'Does this blue umbrella belong to you?' },
  { id: 'fp-17', expression: 'consist of', trapType: 'fixed', meaningVi: 'bao gồm các thành phần', watchOutVi: 'Không dùng dạng bị động "is consisted of".', exampleEn: 'The exam consists of four short sections.' },
  { id: 'fp-18', expression: 'insist on', trapType: 'fixed', meaningVi: 'khăng khăng đòi làm gì', watchOutVi: 'Luôn dùng ON + V-ing/Noun.', exampleEn: 'My grandmother insisted on packing extra snacks for the trip.' },
  { id: 'fp-19', expression: 'keen on', trapType: 'fixed', meaningVi: 'rất thích, say mê (rất hay dùng ở Anh)', watchOutVi: 'Đi kèm ON + Noun/V-ing.', exampleEn: 'She is really keen on learning jazz piano.' },
  { id: 'fp-20', expression: 'proud of', trapType: 'fixed', meaningVi: 'tự hào về', watchOutVi: 'Luôn đi kèm OF, không dùng "proud about".', exampleEn: 'You should be proud of your 30-day learning streak!' },
  { id: 'fp-21', expression: 'responsible for', trapType: 'fixed', meaningVi: 'chịu trách nhiệm cho', watchOutVi: 'Đi kèm FOR + Noun/V-ing.', exampleEn: 'Who is responsible for updating the weekly schedule?' },
  { id: 'fp-22', expression: 'suffer from', trapType: 'fixed', meaningVi: 'chịu đựng (căn bệnh, chứng mất ngủ)', watchOutVi: 'Luôn đi kèm FROM.', exampleEn: 'Many students suffer from exam anxiety before finals.' },
  { id: 'fp-23', expression: 'contact / call [NO with]', trapType: 'zero-prep', meaningVi: 'liên hệ / gọi cho ai', watchOutVi: 'Động từ "contact sb" không thêm "with" (chỉ "in contact with").', exampleEn: 'Please contact our support desk if you have any questions.' },
  { id: 'fp-24', expression: 'emphasize [NO on]', trapType: 'zero-prep', meaningVi: 'nhấn mạnh điều gì', watchOutVi: 'Không thêm "on" sau động từ emphasize (chỉ "put emphasis on").', exampleEn: 'The coach emphasized the importance of clear pronunciation.' },
];

export const TIME_PREP_QUIZ: PrepReflexQuestion[] = [
  {
    id: 'tpq-01',
    prompt: 'The movie starts at 7:30, so we rushed to arrive just ___ time to grab popcorn.',
    options: ['on', 'in', 'at', 'by'],
    correctIndex: 1,
    explanationVi: '"in time" = kịp giờ trước khi bắt đầu (còn đủ thời gian mua bắp!).',
  },
  {
    id: 'tpq-02',
    prompt: 'Please send me the revised slides ___ Friday at 5 p.m. at the latest.',
    options: ['until', 'during', 'by', 'since'],
    correctIndex: 2,
    explanationVi: '"by + mốc giờ" chỉ hạn chót (deadline) phải hoàn thành xong trước mốc đó.',
  },
  {
    id: 'tpq-03',
    prompt: 'I fell asleep ___ the boring documentary.',
    options: ['while', 'during', 'for', 'since'],
    correctIndex: 1,
    explanationVi: 'Phía sau là cụm danh từ ("the boring documentary") → dùng DURING (còn WHILE đi với mệnh đề S+V).',
  },
  {
    id: 'tpq-04',
    prompt: 'Let us meet again ___ next Tuesday afternoon.',
    options: ['on', 'in', 'at', '(không dùng giới từ)'],
    correctIndex: 3,
    explanationVi: 'Tuyệt đối KHÔNG dùng in/on/at trước "last, next, this, every, yesterday, tomorrow, today".',
  },
  {
    id: 'tpq-05',
    prompt: 'Could you explain this tricky rule ___ me one more time?',
    options: ['for', 'to', 'with', '(không dùng giới từ)'],
    correctIndex: 1,
    explanationVi: 'Cấu trúc chuẩn: "explain something TO someone" (không nói "explain me").',
  },
  {
    id: 'tpq-06',
    prompt: 'Our team needs to discuss ___ the marketing budget before lunch.',
    options: ['about', 'on', 'over', '(không dùng giới từ)'],
    correctIndex: 3,
    explanationVi: 'Bẫy Vietlish kinh điển: động từ "discuss" KHÔNG đi với "about"!',
  },
  {
    id: 'tpq-07',
    prompt: 'She has been married ___ an architect since 2019.',
    options: ['with', 'to', 'for', 'at'],
    correctIndex: 1,
    explanationVi: 'Tính từ "married" luôn đi với TO ("be married to someone"), không dùng "with".',
  },
  {
    id: 'tpq-08',
    prompt: 'Our flight finally arrived ___ Tokyo after twelve hours in the air.',
    options: ['to', 'at', 'in', 'into'],
    correctIndex: 2,
    explanationVi: '"arrive IN" dùng cho thành phố/quốc gia lớn (Tokyo), "arrive AT" cho tòa nhà/sân bay, KHÔNG dùng "arrive to".',
  },
  {
    id: 'tpq-09',
    prompt: 'We tried three different routes, and ___ the end we made it home safely.',
    options: ['at', 'on', 'in', 'by'],
    correctIndex: 2,
    explanationVi: '"in the end" đứng độc lập mang nghĩa "cuối cùng thì / rốt cuộc" (= finally).',
  },
  {
    id: 'tpq-10',
    prompt: '___ the heavy rain, the outdoor jazz festival continued happily.',
    options: ['Despite of', 'Despite', 'In spite', 'Although'],
    correctIndex: 1,
    explanationVi: 'Dùng "Despite + Noun" (KHÔNG có "of"), hoặc "In spite of + Noun".',
  },
  {
    id: 'tpq-11',
    prompt: 'The café stays open ___ midnight on Saturdays.',
    options: ['by', 'until', 'during', 'since'],
    correctIndex: 1,
    explanationVi: 'Trạng thái mở cửa kéo dài liên tục tới nửa đêm mới đóng → dùng UNTIL.',
  },
  {
    id: 'tpq-12',
    prompt: 'My sister is really good ___ remembering names and faces.',
    options: ['in', 'on', 'at', 'with'],
    correctIndex: 2,
    explanationVi: 'Cụm cố định: "good AT + Noun / V-ing" (giỏi làm việc gì).',
  },
];

export const GRADABLE_EXTREME_PAIRS: GradableExtremePair[] = [
  { id: 'ge-01', gradable: 'cold', gradableVi: 'lạnh', extreme: 'freezing', extremeVi: 'lạnh cóng', tempLevel: 8, goodGradableEn: 'It is very cold today.', goodExtremeEn: 'It is absolutely freezing today!', commonMistakeEn: 'very freezing' },
  { id: 'ge-02', gradable: 'hot', gradableVi: 'nóng', extreme: 'boiling', extremeVi: 'nóng như thiêu', tempLevel: 96, goodGradableEn: 'The kitchen is really hot.', goodExtremeEn: 'The kitchen is completely boiling!', commonMistakeEn: 'very boiling' },
  { id: 'ge-03', gradable: 'tired', gradableVi: 'mệt', extreme: 'exhausted', extremeVi: 'kiệt sức', tempLevel: 84, goodGradableEn: 'I feel fairly tired after gym.', goodExtremeEn: 'I feel utterly exhausted after the marathon.', commonMistakeEn: 'very exhausted' },
  { id: 'ge-04', gradable: 'angry', gradableVi: 'tức giận', extreme: 'furious', extremeVi: 'giận điên lên', tempLevel: 92, goodGradableEn: 'He was quite angry about the delay.', goodExtremeEn: 'He was absolutely furious about the scam.', commonMistakeEn: 'very furious' },
  { id: 'ge-05', gradable: 'big', gradableVi: 'to lớn', extreme: 'enormous', extremeVi: 'khổng lồ', tempLevel: 88, goodGradableEn: 'They live in a very big house.', goodExtremeEn: 'They built an absolutely enormous stadium.', commonMistakeEn: 'very enormous' },
  { id: 'ge-06', gradable: 'small', gradableVi: 'nhỏ', extreme: 'tiny', extremeVi: 'tí hon', tempLevel: 18, goodGradableEn: 'The balcony is rather small.', goodExtremeEn: 'The font on this receipt is totally tiny!', commonMistakeEn: 'very tiny' },
  { id: 'ge-07', gradable: 'bad', gradableVi: 'tệ', extreme: 'terrible / awful', extremeVi: 'kinh khủng', tempLevel: 15, goodGradableEn: 'The traffic was pretty bad.', goodExtremeEn: 'The weather was absolutely awful all week.', commonMistakeEn: 'very terrible' },
  { id: 'ge-08', gradable: 'good', gradableVi: 'tốt, hay', extreme: 'brilliant', extremeVi: 'xuất sắc tuyệt đỉnh', tempLevel: 90, goodGradableEn: 'Her speech was very good.', goodExtremeEn: 'Her solution was absolutely brilliant!', commonMistakeEn: 'very brilliant' },
  { id: 'ge-09', gradable: 'tasty', gradableVi: 'ngon miệng', extreme: 'delicious', extremeVi: 'ngon tuyệt hảo', tempLevel: 86, goodGradableEn: 'This pho is really tasty.', goodExtremeEn: 'This pho is absolutely delicious!', commonMistakeEn: 'very delicious' },
  { id: 'ge-10', gradable: 'dirty', gradableVi: 'bẩn', extreme: 'filthy', extremeVi: 'bẩn kinh khủng', tempLevel: 22, goodGradableEn: 'My sneakers got quite dirty.', goodExtremeEn: 'After the mud run, my shoes were completely filthy.', commonMistakeEn: 'very filthy' },
  { id: 'ge-11', gradable: 'clean', gradableVi: 'sạch sẽ', extreme: 'spotless', extremeVi: 'sạch không tì vết', tempLevel: 76, goodGradableEn: 'The studio is very clean.', goodExtremeEn: 'The hotel suite was completely spotless.', commonMistakeEn: 'very spotless' },
  { id: 'ge-12', gradable: 'hungry', gradableVi: 'đói', extreme: 'starving', extremeVi: 'đói cồn cào', tempLevel: 80, goodGradableEn: 'I am getting fairly hungry.', goodExtremeEn: 'I skipped lunch — I am absolutely starving!', commonMistakeEn: 'very starving' },
  { id: 'ge-13', gradable: 'scared', gradableVi: 'sợ', extreme: 'terrified', extremeVi: 'khiếp đảm', tempLevel: 89, goodGradableEn: 'She was very scared of heights.', goodExtremeEn: 'He was utterly terrified during the turbulence.', commonMistakeEn: 'very terrified' },
  { id: 'ge-14', gradable: 'surprised', gradableVi: 'ngạc nhiên', extreme: 'astonished', extremeVi: 'kinh ngạc sững sờ', tempLevel: 82, goodGradableEn: 'We were quite surprised by the news.', goodExtremeEn: 'We were completely astonished by the magic trick.', commonMistakeEn: 'very astonished' },
  { id: 'ge-15', gradable: 'funny', gradableVi: 'vui nhộn', extreme: 'hilarious', extremeVi: 'cười vỡ bụng', tempLevel: 94, goodGradableEn: 'That cat meme is pretty funny.', goodExtremeEn: 'That comedy special was absolutely hilarious!', commonMistakeEn: 'very hilarious' },
  { id: 'ge-16', gradable: 'happy', gradableVi: 'vui', extreme: 'thrilled', extremeVi: 'vui sướng vỡ òa', tempLevel: 95, goodGradableEn: 'I am very happy with my score.', goodExtremeEn: 'She was absolutely thrilled to win the scholarship!', commonMistakeEn: 'very thrilled' },
];

export const INTENSIFIER_QUIZ: IntensifierQuizItem[] = [
  {
    id: 'iq-01',
    prompt: 'This ramen broth is ___ delicious — best bowl I have tasted all year!',
    options: ['very', 'absolutely', 'fairly', 'slightly'],
    correctIndex: 1,
    explanationVi: '"delicious" là tính từ cực đại (extreme) → dùng ABSOLUTELY (tránh lỗi "very delicious").',
  },
  {
    id: 'iq-02',
    prompt: 'Put on a thick parka — it is ___ freezing outside at -12°C!',
    options: ['very', 'fairly', 'absolutely', 'a bit'],
    correctIndex: 2,
    explanationVi: '"freezing" = cực kỳ lạnh (extreme) → phải ghép với ABSOLUTELY / COMPLETELY, không dùng "very".',
  },
  {
    id: 'iq-03',
    prompt: 'Chọn câu ĐÚNG trật tự mạo từ "a" với trạng từ chỉ mức độ:',
    options: [
      'It was a quite long journey.',
      'It was quite a long journey.',
      'It was fairly a long journey.',
      'It was pretty a long journey.',
    ],
    correctIndex: 1,
    explanationVi: 'Quy tắc vàng: "quite a / rather a + adj + N", nhưng "a fairly / a pretty + adj + N"!',
  },
  {
    id: 'iq-04',
    prompt: 'Khi một người Anh (UK) nói "The film was quite good", họ thường có hàm ý gì?',
    options: [
      'Bộ phim cực kỳ đỉnh cao không thể tin nổi',
      'Khá ổn thôi, tạm được (nhạt hơn cách nói "quite good" của người Mỹ)',
      'Bộ phim quá tệ không xem nổi',
      'Bộ phim hoàn toàn bất khả thi',
    ],
    correctIndex: 1,
    explanationVi: 'Trong tiếng Anh-Anh (BrE), "quite + gradable" thường mang nghĩa dè dặt ("tạm ổn"), nhạt hơn Anh-Mỹ (AmE: "rất hay").',
  },
  {
    id: 'iq-05',
    prompt: 'Khi "quite" đứng trước tính từ không chia cấp độ như "quite impossible" hoặc "quite right", nó mang nghĩa gì?',
    options: ['Hơi hơi một chút', 'Hoàn toàn (completely / 100%)', 'Gần như không', 'Khá thất vọng'],
    correctIndex: 1,
    explanationVi: 'Với tính từ non-gradable (impossible, right, sure, finished), "quite" đổi hẳn thành nghĩa COMPLETELY (100%)!',
  },
  {
    id: 'iq-06',
    prompt: 'Chọn trạng từ mạnh hơn "fairly" và hay mang sắc thái hơi chê hoặc bất ngờ tiêu cực:',
    options: ['fairly', 'rather', 'slightly', 'almost'],
    correctIndex: 1,
    explanationVi: '"rather" mạnh hơn "fairly" và rất hay dùng cho nhận xét tiêu cực hoặc bất ngờ ("rather expensive", "rather disappointed").',
  },
  {
    id: 'iq-07',
    prompt: 'After running a full marathon, Maya felt ___ exhausted.',
    options: ['very', 'completely', 'a fairly', 'moderately'],
    correctIndex: 1,
    explanationVi: '"exhausted" là extreme adjective → ghép với COMPLETELY / UTTERLY / ABSOLUTELY.',
  },
  {
    id: 'iq-08',
    prompt: 'Chọn câu tự nhiên nhất khi dùng "pretty" (thân mật) kèm danh từ đếm được số ít:',
    options: [
      'He is pretty a fast learner.',
      'He is a pretty fast learner.',
      'He is pretty an fast learner.',
      'He is a quite fast learner.',
    ],
    correctIndex: 1,
    explanationVi: '"pretty" và "fairly" luôn đứng SAU mạo từ "a": "a pretty fast learner", "a fairly easy test".',
  },
];

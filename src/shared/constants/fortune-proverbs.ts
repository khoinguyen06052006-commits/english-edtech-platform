export type CatFortuneMood = 'lucky' | 'sleepy' | 'scholar' | 'chaotic';

export type FortuneAccentColor =
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'sky'
  | 'rose'
  | 'teal';

export interface FortuneProverbItem {
  id: string;
  proverb: string;
  ipaHint: string;
  literalVi: string;
  meaningVi: string;
  originFunFactVi: string;
  tarotTitle: string;
  tarotNumeral: string;
  catFortuneVi: string;
  accentColor: FortuneAccentColor;
  catMood: CatFortuneMood;
}

export const FORTUNE_PROVERBS: FortuneProverbItem[] = [
  {
    id: 'ft-01',
    proverb: 'Every cloud has a silver lining',
    ipaHint: '/ˈev.ri klaʊd hæz ə ˈsɪl.vər ˈlaɪ.nɪŋ/',
    literalVi: 'Đám mây nào cũng có một đường viền màu bạc.',
    meaningVi: 'Trong cái rủi luôn có cái may; chuyện khó khăn nào cũng ẩn chứa tia hy vọng.',
    originFunFactVi:
      'Nhà thơ Anh John Milton viết hình ảnh này năm 1634 khi tả ánh trăng viền bạc sau đám mây đen.',
    tarotTitle: 'The Silver Cloud',
    tarotNumeral: 'I',
    catFortuneVi:
      'Hôm nay lỡ quên vài từ cũ đừng buồn — chính những từ từng quên sẽ là từ bạn nhớ dai nhất tuần này!',
    accentColor: 'sky',
    catMood: 'lucky',
  },
  {
    id: 'ft-02',
    proverb: 'Rome wasn’t built in a day',
    ipaHint: '/roʊm ˈwʌz.ənt bɪlt ɪn ə deɪ/',
    literalVi: 'Thành Rome không được xây xong chỉ trong một ngày.',
    meaningVi: 'Thành quả lớn cần thời gian và sự kiên trì mỗi ngày, không thể nóng vội.',
    originFunFactVi:
      'Câu gốc xuất hiện bằng tiếng Pháp cổ thế kỷ 12 rồi du nhập vào tuyển tập tục ngữ Anh năm 1546.',
    tarotTitle: 'The Patient Mason',
    tarotNumeral: 'II',
    catFortuneVi:
      'Chỉ cần 10 thẻ Flashcard hôm nay thôi cũng đã đặt thêm một viên gạch cực chắc cho "thành Rome" tiếng Anh của bạn.',
    accentColor: 'amber',
    catMood: 'scholar',
  },
  {
    id: 'ft-03',
    proverb: 'The early bird catches the worm',
    ipaHint: '/ði ˈɜːr.li bɜːrd ˈkætʃ.ɪz ðə wɜːrm/',
    literalVi: 'Con chim dậy sớm sẽ bắt được sâu.',
    meaningVi: 'Người chủ động bắt đầu sớm sẽ nắm lợi thế và gặt hái cơ hội trước.',
    originFunFactVi:
      'Xuất hiện lần đầu trong sách tục ngữ Anh năm 1605; người Mỹ còn hay đùa vế sau: "nhưng con chuột thứ hai mới ăn được phô mai".',
    tarotTitle: 'The Dawn Hunter',
    tarotNumeral: 'III',
    catFortuneVi:
      'Mèo bói thấy năng lượng học tập của bạn hôm nay cực nhạy vào khung giờ đầu ngày — mở 1 vòng ôn nhanh ngay nhé!',
    accentColor: 'emerald',
    catMood: 'lucky',
  },
  {
    id: 'ft-04',
    proverb: 'Practice makes progress, not just perfection',
    ipaHint: '/ˈpræk.tɪs meɪks ˈprɑː.ɡres/',
    literalVi: 'Luyện tập tạo ra sự tiến bộ, không chỉ sự hoàn hảo.',
    meaningVi: 'Mỗi lần luyện tập đều giúp bạn giỏi hơn hôm qua, đừng đợi hoàn hảo mới dám nói.',
    originFunFactVi:
      'Phát triển từ câu Latin cổ "Uses promptos facit" (thực hành tạo sự nhanh nhạy) rất phổ biến trong lớp học ngôn ngữ hiện đại.',
    tarotTitle: 'The Steady Paw',
    tarotNumeral: 'IV',
    catFortuneVi:
      'Hôm nay cứ mạnh dạn bấm mic đọc to 3 câu dù hơi vấp — Mèo chấm 10 điểm can đảm!',
    accentColor: 'teal',
    catMood: 'scholar',
  },
  {
    id: 'ft-05',
    proverb: 'A stitch in time saves nine',
    ipaHint: '/ə stɪtʃ ɪn taɪm seɪvz naɪn/',
    literalVi: 'Một mũi khâu đúng lúc giúp tiết kiệm chín mũi sau này.',
    meaningVi: 'Xử lý việc nhỏ kịp thời sẽ tránh rắc rối lớn về sau.',
    originFunFactVi:
      'Câu này xuất phát từ nghề may vá thế kỷ 18: vá ngay lỗ rách nhỏ sẽ không phải khâu lại cả mảng to.',
    tarotTitle: 'The Golden Thread',
    tarotNumeral: 'V',
    catFortuneVi:
      'Quẻ nhắc nhẹ: dọn sạch mục "Từ cần ôn hôm nay" ngay kẻo ngày mai thẻ đến hạn chất chồng gấp chín!',
    accentColor: 'amber',
    catMood: 'scholar',
  },
  {
    id: 'ft-06',
    proverb: 'Curiosity killed the cat — but satisfaction brought it back',
    ipaHint: '/ˌkjʊr.iˈɑː.sə.t̬i kɪld ðə kæt/',
    literalVi: 'Sự tò mò hại con mèo — nhưng niềm vui khám phá đã mang nó trở lại.',
    meaningVi: 'Tò mò đúng cách là động lực tuyệt vời để học hỏi điều mới mẻ.',
    originFunFactVi:
      'Vế đầu ban đầu là "Care killed the cat" (lo âu quá mức hại mèo) thời Shakespeare; vế sau được thêm vào đầu thế kỷ 20.',
    tarotTitle: 'The Curious Whisker',
    tarotNumeral: 'VI',
    catFortuneVi:
      'Tính tò mò hôm nay sẽ dẫn bạn gặp một từ vựng cực thú vị trong Bài Đọc hoặc Đố Vui Trivia đấy!',
    accentColor: 'violet',
    catMood: 'chaotic',
  },
  {
    id: 'ft-07',
    proverb: 'Don’t cry over spilled milk',
    ipaHint: '/doʊnt kraɪ ˈoʊ.vər spɪld mɪlk/',
    literalVi: 'Đừng khóc vì ly sữa đã đổ.',
    meaningVi: 'Đừng dằn vặt quá lâu về sai lầm đã qua, hãy rút kinh nghiệm và bước tiếp.',
    originFunFactVi:
      'Ghi nhận từ năm 1659 bởi nhà sử học James Howell; sữa đã đổ xuống sàn đất thời xưa không thể múc lại được.',
    tarotTitle: 'The Spilled Saucer',
    tarotNumeral: 'VII',
    catFortuneVi:
      'Lỡ mất chuỗi Streak hay gõ sai 1 chữ chính tả? Mèo liếm sạch đĩa rồi — hôm nay bắt đầu chuỗi mới đẹp hơn nữa!',
    accentColor: 'sky',
    catMood: 'sleepy',
  },
  {
    id: 'ft-08',
    proverb: 'Hit the nail on the head',
    ipaHint: '/hɪt ðə neɪl ɑːn ðə hed/',
    literalVi: 'Đóng trúng phóc đầu chiếc đinh.',
    meaningVi: 'Nói hoặc đoán trúng trọng tâm vấn đề một cách cực kỳ chuẩn xác.',
    originFunFactVi:
      'Bắt nguồn từ nghề mộc Anh thế kỷ 16: đóng lệch đầu đinh sẽ cong đinh, còn đóng trúng tâm thì một búa là ăn ngay.',
    tarotTitle: 'The Bullseye Hammer',
    tarotNumeral: 'VIII',
    catFortuneVi:
      'Trực giác chọn đáp án hôm nay sắc bén lạ thường — thử vào Bắn Mục Tiêu hoặc Giải mã Tiêu đề xem sao!',
    accentColor: 'rose',
    catMood: 'lucky',
  },
  {
    id: 'ft-09',
    proverb: 'Break a leg',
    ipaHint: '/breɪk ə leɡ/',
    literalVi: 'Gãy một cái chân nhé!',
    meaningVi: 'Chúc may mắn thật nhiều (đặc biệt trước buổi thi, thuyết trình hoặc biểu diễn).',
    originFunFactVi:
      'Giới sân khấu xưa kiêng nói thẳng "Good luck" vì sợ xui, nên chúc ngược lại; "leg" còn ám chỉ rèm cánh gà sân khấu.',
    tarotTitle: 'The Encore Cat',
    tarotNumeral: 'IX',
    catFortuneVi:
      'Mèo gửi bạn lời chúc "Break a leg!" cho mọi thử thách học tập và công việc trong ngày hôm nay!',
    accentColor: 'emerald',
    catMood: 'chaotic',
  },
  {
    id: 'ft-10',
    proverb: 'A penny for your thoughts',
    ipaHint: '/ə ˈpen.i fɔːr jʊr θɔːts/',
    literalVi: 'Một đồng xu để đổi lấy suy nghĩ của bạn.',
    meaningVi: 'Bạn đang nghĩ gì thế? Kể cho mình nghe với nào!',
    originFunFactVi:
      'Xuất hiện lần đầu năm 1522 trong tác phẩm của Thomas More — khi ấy 1 penny mua được cả ổ bánh mì.',
    tarotTitle: 'The Quiet Dreamer',
    tarotNumeral: 'X',
    catFortuneVi:
      'Đầu óc hôm nay có nhiều ý tưởng hay lắm — mở Nhật Ký Viết Ngắn viết 3 câu tiếng Anh lưu lại ngay nhé.',
    accentColor: 'violet',
    catMood: 'sleepy',
  },
  {
    id: 'ft-11',
    proverb: 'Actions speak louder than words',
    ipaHint: '/ˈæk.ʃənz spiːk ˈlaʊ.dər ðæn wɜːrdz/',
    literalVi: 'Hành động nói to hơn lời nói.',
    meaningVi: 'Việc làm thực tế có sức thuyết phục lớn hơn mọi lời hứa suông.',
    originFunFactVi:
      'Abraham Lincoln từng dùng câu này trong diễn văn năm 1856, đưa nó trở thành châm ngôn kinh điển nước Mỹ.',
    tarotTitle: 'The Kinetic Paw',
    tarotNumeral: 'XI',
    catFortuneVi:
      'Đừng chỉ lên kế hoạch học — bấm mở đúng 1 bộ thẻ trong 3 phút thôi là bạn đã thắng bản thân hôm qua rồi.',
    accentColor: 'emerald',
    catMood: 'scholar',
  },
  {
    id: 'ft-12',
    proverb: 'Better late than never',
    ipaHint: '/ˈbet̬.ər leɪt ðæn ˈnev.ər/',
    literalVi: 'Thà muộn còn hơn không bao giờ.',
    meaningVi: 'Bắt đầu trễ một chút vẫn tốt hơn rất nhiều so với việc bỏ cuộc hẳn.',
    originFunFactVi:
      'Nhà thơ Geoffrey Chaucer đã dùng câu này trong "The Canterbury Tales" từ tận năm 1386!',
    tarotTitle: 'The Midnight Owl-Cat',
    tarotNumeral: 'XII',
    catFortuneVi:
      'Dù bây giờ đã khuya hay bạn vừa nghỉ vài ngày, mở app lên lúc này vẫn là thời điểm hoàn hảo nhất!',
    accentColor: 'sky',
    catMood: 'sleepy',
  },
  {
    id: 'ft-13',
    proverb: 'Kill two birds with one stone',
    ipaHint: '/kɪl tuː bɜːrdz wɪð wʌn stoʊn/',
    literalVi: 'Một hòn đá hạ hai con chim.',
    meaningVi: 'Một công đôi việc — làm một hành động mà đạt được hai lợi ích cùng lúc.',
    originFunFactVi:
      'Ghi nhận trong văn bản Anh năm 1656; tương đương câu "Nhất tiễn song điêu" của phương Đông.',
    tarotTitle: 'The Twin Star',
    tarotNumeral: 'XIII',
    catFortuneVi:
      'Hôm nay thử đọc 1 bài đọc ngắn kèm bật loa nghe — một công đôi việc luyện cả Từ vựng lẫn Nghe hiểu!',
    accentColor: 'teal',
    catMood: 'lucky',
  },
  {
    id: 'ft-14',
    proverb: 'Piece of cake',
    ipaHint: '/piːs əv keɪk/',
    literalVi: 'Một miếng bánh ngọt.',
    meaningVi: 'Dễ như ăn bánh, việc cực kỳ đơn giản.',
    originFunFactVi:
      'Phổ biến từ thập niên 1930 ở Mỹ nhờ nhà thơ Ogden Nash: ăn một miếng bánh ngọt là chuyện chẳng tốn chút sức nào.',
    tarotTitle: 'The Sweet Slice',
    tarotNumeral: 'XIV',
    catFortuneVi:
      'Bài ôn hôm nay dễ như ăn bánh với bạn — đừng bất ngờ nếu đạt độ chính xác trên 90% nhé!',
    accentColor: 'amber',
    catMood: 'lucky',
  },
  {
    id: 'ft-15',
    proverb: 'Once in a blue moon',
    ipaHint: '/wʌns ɪn ə bluː muːn/',
    literalVi: 'Một lần vào kỳ trăng xanh.',
    meaningVi: 'Rất hiếm khi xảy ra, năm thì mười họa mới có một lần.',
    originFunFactVi:
      'Hiện tượng 2 lần trăng tròn trong cùng một tháng dương lịch ("blue moon") chỉ xảy ra khoảng 2,7 năm một lần.',
    tarotTitle: 'The Blue Moon',
    tarotNumeral: 'XV',
    catFortuneVi:
      'Cơ hội gặp một lá Tarot Trăng Xanh rất hiếm — hôm nay vận may ghi nhớ từ khó C1/C2 của bạn đang bật tối đa!',
    accentColor: 'violet',
    catMood: 'lucky',
  },
  {
    id: 'ft-16',
    proverb: 'When pigs fly',
    ipaHint: '/wen pɪɡz flaɪ/',
    literalVi: 'Khi nào đàn lợn biết bay.',
    meaningVi: 'Không đời nào xảy ra, chuyện phi lý không tưởng.',
    originFunFactVi:
      'Ghi nhận từ thế kỷ 17 tại Scotland; người Việt mình cũng có câu tương tự kiểu "đến mùa quýt".',
    tarotTitle: 'The Winged Trickster',
    tarotNumeral: 'XVI',
    catFortuneVi:
      'Mèo cá rằng bạn sẽ lười học hôm nay "when pigs fly" — vì bạn đã mở trang học lên rồi kìa!',
    accentColor: 'rose',
    catMood: 'chaotic',
  },
  {
    id: 'ft-17',
    proverb: 'Slow and steady wins the race',
    ipaHint: '/sloʊ ænd ˈsted.i wɪnz ðə reɪs/',
    literalVi: 'Chậm mà chắc sẽ thắng cuộc đua.',
    meaningVi: 'Sự đều đặn bền bỉ luôn đánh bại sự bốc đồng chạy nhanh rồi bỏ cuộc.',
    originFunFactVi:
      'Đúc kết từ truyện ngụ ngôn "Rùa và Thỏ" của Aesop tồn tại hơn 2.500 năm.',
    tarotTitle: 'The Turtle Knight',
    tarotNumeral: 'XVII',
    catFortuneVi:
      'Không cần nhồi 100 từ một lúc — giữ đều 15 từ mỗi ngày mới là bí kíp vô địch đường dài của FSRS!',
    accentColor: 'emerald',
    catMood: 'scholar',
  },
  {
    id: 'ft-18',
    proverb: 'Burn the midnight oil',
    ipaHint: '/bɜːrn ðə ˈmɪd.naɪt ɔɪl/',
    literalVi: 'Đốt dầu lúc nửa đêm.',
    meaningVi: 'Thức khuya học bài hoặc làm việc rất chăm chỉ.',
    originFunFactVi:
      'Trước khi có bóng đèn điện, học giả thế kỷ 17 phải thắp đèn dầu đến tận khuya để đọc sách.',
    tarotTitle: 'The Lantern Scholar',
    tarotNumeral: 'XVIII',
    catFortuneVi:
      'Chăm học rất đáng khen, nhưng nhớ ngủ đủ giấc để não bộ củng cố trí nhớ dài hạn cho các thẻ vừa ôn nhé!',
    accentColor: 'violet',
    catMood: 'sleepy',
  },
  {
    id: 'ft-19',
    proverb: 'Bite off more than you can chew',
    ipaHint: '/baɪt ɔːf mɔːr ðæn juː kæn tʃuː/',
    literalVi: 'Cắn miếng to hơn mức mình có thể nhai.',
    meaningVi: 'Ôm đồm quá nhiều việc vượt quá sức mình trong cùng một lúc.',
    originFunFactVi:
      'Bắt nguồn từ thói quen nhai thuốc lá hoặc cắt miếng bánh lớn ở miền Tây nước Mỹ cuối thế kỷ 19.',
    tarotTitle: 'The Greedy Kitten',
    tarotNumeral: 'XIX',
    catFortuneVi:
      'Hôm nay cứ chọn phiên Timebox 5 phút hoặc 12 phút vừa sức thôi — vừa vui vừa giữ nguyên động lực!',
    accentColor: 'amber',
    catMood: 'chaotic',
  },
  {
    id: 'ft-20',
    proverb: 'Fortune favors the bold',
    ipaHint: '/ˈfɔːr.tʃən ˈfeɪ.vərz ðə boʊld/',
    literalVi: 'Vận may luôn ưu ái người táo bạo.',
    meaningVi: 'Dám thử thách và bước ra khỏi vùng an toàn sẽ mang lại cơ hội bất ngờ.',
    originFunFactVi:
      'Bắt nguồn từ câu Latin "Audentes Fortuna iuvat" của thi hào Virgil thế kỷ 1 TCN.',
    tarotTitle: 'The Bold Lion-Cat',
    tarotNumeral: 'XX',
    catFortuneVi:
      'Hôm nay thử nâng lên 1 bậc CEFR cao hơn trong Phòng Đọc hoặc chế độ Tử Thần xem giới hạn mới của bạn ở đâu!',
    accentColor: 'rose',
    catMood: 'lucky',
  },
  {
    id: 'ft-21',
    proverb: 'A journey of a thousand miles begins with a single step',
    ipaHint: '/ə ˈdʒɜːr.ni əv ə ˈθaʊ.zənd maɪlz bɪˈɡɪnz wɪð ə ˈsɪŋ.ɡəl step/',
    literalVi: 'Hành trình vạn dặm bắt đầu từ một bước chân đầu tiên.',
    meaningVi: 'Mọi mục tiêu vĩ đại đều khởi nguồn từ hành động nhỏ nhất ngay lúc này.',
    originFunFactVi:
      'Dịch sang tiếng Anh từ câu nổi tiếng trong Đạo Đức Kinh của Lão Tử và trở thành châm ngôn toàn cầu.',
    tarotTitle: 'The First Pawprint',
    tarotNumeral: 'XXI',
    catFortuneVi:
      'Dấu chân đầu tiên hôm nay đã in rồi — cứ bước tiếp nhẹ nhàng thêm 1 phiên ngắn là ngày hôm nay trọn vẹn.',
    accentColor: 'teal',
    catMood: 'scholar',
  },
  {
    id: 'ft-22',
    proverb: 'Don’t put all your eggs in one basket',
    ipaHint: '/doʊnt pʊt ɔːl jʊr eɡz ɪn wʌn ˈbæs.kɪt/',
    literalVi: 'Đừng bỏ hết trứng vào chung một cái giỏ.',
    meaningVi: 'Đừng dồn toàn bộ nguồn lực hay hy vọng vào duy nhất một cách làm.',
    originFunFactVi:
      'Xuất hiện từ tiểu thuyết "Don Quixote" thế kỷ 17 rồi phổ biến mạnh trong giới đầu tư và giáo dục.',
    tarotTitle: 'The Four Baskets',
    tarotNumeral: 'XXII',
    catFortuneVi:
      'Đừng chỉ học thuộc mặt chữ — hôm nay thử kết hợp cả Nghe (Shadowing), Đọc và Gõ để nhớ sâu đa giác quan!',
    accentColor: 'amber',
    catMood: 'scholar',
  },
  {
    id: 'ft-23',
    proverb: 'Look on the bright side',
    ipaHint: '/lʊk ɑːn ðə braɪt saɪd/',
    literalVi: 'Hãy nhìn vào phía tươi sáng.',
    meaningVi: 'Giữ góc nhìn lạc quan và tìm điểm tích cực trong mọi tình huống.',
    originFunFactVi:
      'Câu này trở nên siêu phổ biến toàn cầu nhờ ca khúc hài hước "Always Look on the Bright Side of Life" (1979).',
    tarotTitle: 'The Sunbeam Nap',
    tarotNumeral: 'XXIII',
    catFortuneVi:
      'Như chú mèo luôn biết tìm đúng ô nắng ấm để nằm — hôm nay hãy tự thưởng nụ cười cho mỗi câu bạn làm đúng!',
    accentColor: 'amber',
    catMood: 'sleepy',
  },
  {
    id: 'ft-24',
    proverb: 'Speak of the devil',
    ipaHint: '/spiːk əv ðə ˈdev.əl/',
    literalVi: 'Vừa nhắc tới ác quỷ.',
    meaningVi: 'Thiêng thật đấy! Vừa nhắc tới ai là người đó xuất hiện ngay lập tức.',
    originFunFactVi:
      'Câu gốc thời Trung Cổ là "Speak of the devil and he shall appear", nay chỉ dùng vui vẻ khi nhắc ai đó.',
    tarotTitle: 'The Telepathic Cat',
    tarotNumeral: 'XXIV',
    catFortuneVi:
      'Đừng ngạc nhiên nếu từ vựng bạn vừa ôn hôm nay đột ngột xuất hiện trong phim, bài báo hay tin nhắn tối nay!',
    accentColor: 'rose',
    catMood: 'chaotic',
  },
  {
    id: 'ft-25',
    proverb: 'The pen is mightier than the sword',
    ipaHint: '/ðə pen ɪz ˈmaɪ.t̬i.ər ðæn ðə sɔːrd/',
    literalVi: 'Cây bút mạnh hơn thanh gươm.',
    meaningVi: 'Sức mạnh của tri thức, ngôn từ và giao tiếp có sức ảnh hưởng lớn hơn vũ lực.',
    originFunFactVi:
      'Do nhà văn Anh Edward Bulwer-Lytton sáng tác năm 1839 cho vở kịch lịch sử "Richelieu".',
    tarotTitle: 'The Ink Scribe',
    tarotNumeral: 'XXV',
    catFortuneVi:
      'Một bức thư gửi tương lai hay vài dòng nhật ký hôm nay có sức mạnh giữ động lực lớn hơn bạn nghĩ đấy!',
    accentColor: 'teal',
    catMood: 'scholar',
  },
  {
    id: 'ft-26',
    proverb: 'Cat got your tongue?',
    ipaHint: '/kæt ɡɑːt jʊr tʌŋ/',
    literalVi: 'Con mèo tha mất lưỡi bạn rồi à?',
    meaningVi: 'Sao tự nhiên im re không nói gì thế? (hỏi trêu vui vẻ khi ai đó ngại nói).',
    originFunFactVi:
      'Cụm từ xuất hiện trên báo chí Mỹ từ thập niên 1880 và đến nay vẫn cực thông dụng trong hội thoại tự nhiên.',
    tarotTitle: 'The Cheeky Tabby',
    tarotNumeral: 'XXVI',
    catFortuneVi:
      'Đừng để mèo tha mất giọng nhé — hôm nay mở Roleplay hoặc Speaking nói vài câu tiếng Anh cho nóng máy nào!',
    accentColor: 'rose',
    catMood: 'chaotic',
  },
  {
    id: 'ft-27',
    proverb: 'Two heads are better than one',
    ipaHint: '/tuː hedz ɑːr ˈbet̬.ər ðæn wʌn/',
    literalVi: 'Hai cái đầu tốt hơn một cái đầu.',
    meaningVi: 'Cùng nhau bàn bạc, học nhóm hoặc thi đua sẽ thông minh và hiệu quả hơn làm một mình.',
    originFunFactVi:
      'Đã xuất hiện trong sách tục ngữ Anh của John Heywood từ năm 1546 — gần 500 năm tuổi!',
    tarotTitle: 'The Twin Cats',
    tarotNumeral: 'XXVII',
    catFortuneVi:
      'Hôm nay thử rủ bạn bè mở 1 phòng Đối kháng 1v1 mã 4 ký tự xem ai phản xạ từ nhanh hơn nhé!',
    accentColor: 'sky',
    catMood: 'lucky',
  },
  {
    id: 'ft-28',
    proverb: 'Strike while the iron is hot',
    ipaHint: '/straɪk waɪl ði ˈaɪ.ərn ɪz hɑːt/',
    literalVi: 'Hãy rèn khi thanh sắt còn đang nóng đỏ.',
    meaningVi: 'Chớp lấy thời cơ thuận lợi ngay khi cảm hứng hoặc cơ hội đang ở đỉnh cao.',
    originFunFactVi:
      'Từ nghề rèn truyền thống: sắt nguội sẽ cứng đơ không uốn được, phải đập ngay lúc vừa ra khỏi lò.',
    tarotTitle: 'The Forge Spark',
    tarotNumeral: 'XXVIII',
    catFortuneVi:
      'Cảm hứng học đang nóng hổi thế này thì quất ngay một chuỗi Combo Flashcard liền mạch nhé!',
    accentColor: 'amber',
    catMood: 'lucky',
  },
  {
    id: 'ft-29',
    proverb: 'You can’t judge a book by its cover',
    ipaHint: '/juː kænt dʒʌdʒ ə bʊk baɪ ɪts ˈkʌv.ər/',
    literalVi: 'Bạn không thể đánh giá một cuốn sách chỉ qua tấm bìa.',
    meaningVi: 'Đừng vội đánh giá người khác hay sự việc chỉ qua vẻ bề ngoài.',
    originFunFactVi:
      'Phổ biến trong tiếng Anh từ tiểu thuyết "The Mill on the Floss" (1860) của George Eliot.',
    tarotTitle: 'The Hidden Grimoire',
    tarotNumeral: 'XXIX',
    catFortuneVi:
      'Những từ nhìn tưởng dài và khó nhằn thực ra chỉ là 3 mảnh LEGO gốc từ đơn giản ghép lại thôi — thử tách ở Etymology LEGO nhé!',
    accentColor: 'violet',
    catMood: 'scholar',
  },
  {
    id: 'ft-30',
    proverb: 'When in Rome, do as the Romans do',
    ipaHint: '/wen ɪn roʊm duː æz ðə ˈroʊ.mənz duː/',
    literalVi: 'Khi ở Rome, hãy làm như người Rome làm.',
    meaningVi: 'Nhập gia tùy tục — hòa nhập với văn hóa, phong cách ứng xử nơi mình đến.',
    originFunFactVi:
      'Gắn liền với lời khuyên của Thánh Ambrose gửi Thánh Augustine vào thế kỷ thứ 4 về tập quán địa phương.',
    tarotTitle: 'The Traveler Cat',
    tarotNumeral: 'XXX',
    catFortuneVi:
      'Học tiếng Anh không chỉ là dịch từ Việt sang Anh mà là nghĩ theo văn hóa bản xứ — thử ghé Subtext Lab hôm nay nhé!',
    accentColor: 'sky',
    catMood: 'scholar',
  },
  {
    id: 'ft-31',
    proverb: 'Let the cat out of the bag',
    ipaHint: '/let ðə kæt aʊt əv ðə bæɡ/',
    literalVi: 'Thả con mèo ra khỏi cái bao.',
    meaningVi: 'Vô tình làm lộ bí mật.',
    originFunFactVi:
      'Truyền thuyết chợ xưa kể rằng lái buôn gian lận giấu mèo thay vì lợn con trong bao — mở bao ra là lộ ngay!',
    tarotTitle: 'The Secret Bag',
    tarotNumeral: 'XXXI',
    catFortuneVi:
      'Mèo bật mí bí mật nhỏ: ôn lại từ ngay trước khi đi ngủ giúp não lưu ký ức tốt hơn đến 30% đấy!',
    accentColor: 'rose',
    catMood: 'chaotic',
  },
  {
    id: 'ft-32',
    proverb: 'Where there’s a will, there’s a way',
    ipaHint: '/wer ðerz ə wɪl ðerz ə weɪ/',
    literalVi: 'Ở đâu có ý chí, ở đó có con đường.',
    meaningVi: 'Có chí thì nên — quyết tâm đủ lớn sẽ luôn tìm ra giải pháp.',
    originFunFactVi:
      'Nhà thơ George Herbert đã ghi nhận biến thể đầu tiên từ năm 1640: "To him that will, ways are not wanting."',
    tarotTitle: 'The Compass Star',
    tarotNumeral: 'XXXII',
    catFortuneVi:
      'Mục tiêu IELTS, TOEIC hay giao tiếp trôi chảy của bạn đều có đường đi rõ ràng — chỉ cần bạn tiếp tục bước!',
    accentColor: 'emerald',
    catMood: 'lucky',
  },
  {
    id: 'ft-33',
    proverb: 'Take it with a pinch of salt',
    ipaHint: '/teɪk ɪt wɪð ə pɪntʃ əv sɔːlt/',
    literalVi: 'Tiếp nhận nó cùng một nhúm muối.',
    meaningVi: 'Nghe có chọn lọc, giữ chút hoài nghi chứ đừng tin 100% ngay lập tức.',
    originFunFactVi:
      'Xuất phát từ nhà tự nhiên học La Mã Pliny the Elder (năm 77 SCN): ông ghi công thức thuốc giải độc kèm "một nhúm muối".',
    tarotTitle: 'The Crystal Grain',
    tarotNumeral: 'XXXIII',
    catFortuneVi:
      'Hôm nay đọc tin tiếng Anh nhớ kiểm tra sắc thái tiêu đề báo (Headlinese) — đừng tin nghĩa đen 100% nhé!',
    accentColor: 'teal',
    catMood: 'scholar',
  },
  {
    id: 'ft-34',
    proverb: 'A blessing in disguise',
    ipaHint: '/ə ˈbles.ɪŋ ɪn dɪsˈɡaɪz/',
    literalVi: 'Một phước lành đang cải trang.',
    meaningVi: 'Chuyện thoạt nhìn tưởng là điều xui xẻo nhưng hóa ra lại mang tới kết quả tốt đẹp.',
    originFunFactVi:
      'Do nhà thơ Anh James Hervey viết lần đầu trong bài thơ năm 1746.',
    tarotTitle: 'The Masked Gift',
    tarotNumeral: 'XXXIV',
    catFortuneVi:
      'Một câu làm sai trong bài Test chính là "a blessing in disguise" — phát hiện sớm ở đây để đi thi thật không bao giờ vấp nữa!',
    accentColor: 'violet',
    catMood: 'lucky',
  },
  {
    id: 'ft-35',
    proverb: 'Take a catnap and recharge',
    ipaHint: '/teɪk ə ˈkæt.næp ænd ˌriːˈtʃɑːrdʒ/',
    literalVi: 'Làm một giấc ngủ ngắn kiểu mèo để nạp lại năng lượng.',
    meaningVi: 'Nghỉ giải lao ngắn 10–15 phút để đầu óc tỉnh táo và tiếp thu hiệu quả hơn.',
    originFunFactVi:
      'Từ "catnap" xuất hiện đầu thế kỷ 19 vì loài mèo nổi tiếng với những giấc ngủ ngắn 15–20 phút cực nhẹ nhàng.',
    tarotTitle: 'The Cozy Blanket',
    tarotNumeral: 'XXXV',
    catFortuneVi:
      'Mèo nhắc bạn: uống một ngụm nước, vươn vai 30 giây rồi hãy tiếp tục — học thư thái mới nhớ lâu!',
    accentColor: 'sky',
    catMood: 'sleepy',
  },
  {
    id: 'ft-36',
    proverb: 'Shoot for the moon; even if you miss, you’ll land among the stars',
    ipaHint: '/ʃuːt fɔːr ðə muːn/',
    literalVi: 'Hãy nhắm tới mặt trăng; dù trượt, bạn vẫn sẽ đáp giữa muôn vàn vì sao.',
    meaningVi: 'Đặt mục tiêu cao giúp bạn tiến xa hơn rất nhiều so với giới hạn an toàn ban đầu.',
    originFunFactVi:
      'Câu nói truyền cảm hứng nổi tiếng gắn liền với tác giả Norman Vincent Peale và nhà diễn thuyết Les Brown.',
    tarotTitle: 'The Aurora Galaxy',
    tarotNumeral: 'XXXVI',
    catFortuneVi:
      'Hôm nay là ngày đẹp để mở Vũ Trụ Từ Vựng hoặc đặt mục tiêu mới thật táo bạo cho tháng này!',
    accentColor: 'emerald',
    catMood: 'lucky',
  },
];

export function getDailyFortuneByDate(dateIso: string): FortuneProverbItem {
  let hash = 2166136261;
  for (let i = 0; i < dateIso.length; i += 1) {
    hash ^= dateIso.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % FORTUNE_PROVERBS.length;
  return FORTUNE_PROVERBS[index] ?? FORTUNE_PROVERBS[0]!;
}

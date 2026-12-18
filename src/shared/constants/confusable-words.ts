export interface ConfusableWordEntry {
  word: string;
  ipa: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'preposition' | 'conjunction';
  meaningVi: string;
}

export interface ConfusableContextQuestion {
  sentence: string;
  translationVi: string;
  correctWord: string;
}

export interface ConfusableWordSet {
  id: string;
  title: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  category: 'IELTS / Học thuật' | 'TOEIC / Công sở' | 'Giao tiếp dễ nhầm';
  entries: ConfusableWordEntry[];
  explanationVi: string;
  questions: ConfusableContextQuestion[];
}

export const CONFUSABLE_WORD_SETS: ConfusableWordSet[] = [
  {
    id: 'affect-effect',
    title: 'affect vs effect',
    level: 'B1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'affect', ipa: '/əˈfekt/', partOfSpeech: 'verb', meaningVi: 'tác động đến, làm ảnh hưởng' },
      { word: 'effect', ipa: '/ɪˈfekt/', partOfSpeech: 'noun', meaningVi: 'hiệu ứng, tác động, kết quả' },
    ],
    explanationVi:
      'Mẹo nhớ chữ cái đầu: **A**ffect là **A**ction (động từ: tác động lên ai/cái gì), còn **E**ffect thường là danh từ (tác động/kết quả, hay đi với "have an effect on").',
    questions: [
      {
        sentence: 'Lack of sleep can seriously ________ your concentration at work.',
        translationVi: 'Thiếu ngủ có thể ảnh hưởng nghiêm trọng đến sự tập trung của bạn khi làm việc.',
        correctWord: 'affect',
      },
      {
        sentence: 'The new tax policy had an immediate ________ on small businesses.',
        translationVi: 'Chính sách thuế mới đã có tác động tức thì lên các doanh nghiệp nhỏ.',
        correctWord: 'effect',
      },
    ],
  },
  {
    id: 'accept-except',
    title: 'accept vs except',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'accept', ipa: '/əkˈsept/', partOfSpeech: 'verb', meaningVi: 'chấp nhận, đồng ý nhận' },
      { word: 'except', ipa: '/ɪkˈsept/', partOfSpeech: 'preposition', meaningVi: 'ngoại trừ, trừ ra' },
    ],
    explanationVi:
      '"Accept" là động từ mang nghĩa đồng ý/chấp nhận lời mời hay sự thật; "Except" là giới từ mang nghĩa ngoại trừ phần còn lại.',
    questions: [
      {
        sentence: 'She was thrilled to ________ the scholarship offer from Melbourne University.',
        translationVi: 'Cô ấy rất vui mừng khi chấp nhận lời mời học bổng từ Đại học Melbourne.',
        correctWord: 'accept',
      },
      {
        sentence: 'The museum is open every day ________ Monday for maintenance.',
        translationVi: 'Bảo tàng mở cửa tất cả các ngày ngoại trừ thứ Hai để bảo trì.',
        correctWord: 'except',
      },
    ],
  },
  {
    id: 'principle-principal',
    title: 'principle vs principal',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'principle', ipa: '/ˈprɪn.sə.pəl/', partOfSpeech: 'noun', meaningVi: 'nguyên tắc, nguyên lý' },
      { word: 'principal', ipa: '/ˈprɪn.sə.pəl/', partOfSpeech: 'adjective', meaningVi: 'hiệu trưởng (n.); chính, chủ yếu (adj.)' },
    ],
    explanationVi:
      'Mẹo nhớ: "Princip**al**" kết thúc bằng **al** như hiệu trưởng là người (**pal** = bạn/người), hoặc nghĩa "chính, chủ yếu"; còn "Princip**le**" kết thúc bằng **le** giống "ru**le**" (quy tắc, nguyên lý).',
    questions: [
      {
        sentence: 'Honesty is a core ________ that guides every decision our team makes.',
        translationVi: 'Sự trung thực là một nguyên tắc cốt lõi định hướng mọi quyết định của nhóm chúng tôi.',
        correctWord: 'principle',
      },
      {
        sentence: 'Tourism is the ________ source of income for many coastal towns.',
        translationVi: 'Du lịch là nguồn thu nhập chính đối với nhiều thị trấn ven biển.',
        correctWord: 'principal',
      },
    ],
  },
  {
    id: 'stationary-stationery',
    title: 'stationary vs stationery',
    level: 'B2',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'stationary', ipa: '/ˈsteɪ.ʃən.ər.i/', partOfSpeech: 'adjective', meaningVi: 'đứng yên, bất động' },
      { word: 'stationery', ipa: '/ˈsteɪ.ʃən.ər.i/', partOfSpeech: 'noun', meaningVi: 'văn phòng phẩm (giấy, bút, phong bì)' },
    ],
    explanationVi:
      'Mẹo nhớ chữ cái: Station**e**ry có chữ **e** giống **e**nvelope (phong bì) -> văn phòng phẩm; còn Station**a**ry có **a** giống st**a**nd (đứng yên).',
    questions: [
      {
        sentence: 'The train remained ________ at the platform for twenty minutes due to fog.',
        translationVi: 'Đoàn tàu đứng yên tại sân ga suốt hai mươi phút vì sương mù.',
        correctWord: 'stationary',
      },
      {
        sentence: 'Please order more office ________, including notebooks, pens, and folders.',
        translationVi: 'Vui lòng đặt thêm văn phòng phẩm, bao gồm sổ tay, bút và bìa hồ sơ.',
        correctWord: 'stationery',
      },
    ],
  },
  {
    id: 'imply-infer',
    title: 'imply vs infer',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'imply', ipa: '/ɪmˈplaɪ/', partOfSpeech: 'verb', meaningVi: 'ngụ ý, ám chỉ (người nói)' },
      { word: 'infer', ipa: '/ɪnˈfɜːr/', partOfSpeech: 'verb', meaningVi: 'suy luận, hiểu ngầm (người nghe)' },
    ],
    explanationVi:
      'Người nói/tác giả **imply** (ngụ ý một điều gì đó), còn người nghe/người đọc **infer** (suy luận ra điều đó từ dữ kiện).',
    questions: [
      {
        sentence: 'Are you trying to ________ that the project deadline cannot be met?',
        translationVi: 'Bạn đang cố ngụ ý rằng không thể kịp hạn chót của dự án sao?',
        correctWord: 'imply',
      },
      {
        sentence: 'From his nervous tone, we could ________ that something had gone wrong.',
        translationVi: 'Từ giọng điệu lo lắng của anh ấy, chúng tôi có thể suy ra rằng đã có chuyện không ổn.',
        correctWord: 'infer',
      },
    ],
  },
  {
    id: 'allusion-illusion',
    title: 'allusion vs illusion',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'allusion', ipa: '/əˈluː.ʒən/', partOfSpeech: 'noun', meaningVi: 'sự ám chỉ, điển tích gián tiếp' },
      { word: 'illusion', ipa: '/ɪˈluː.ʒən/', partOfSpeech: 'noun', meaningVi: 'ảo giác, ảo tưởng' },
    ],
    explanationVi:
      '"Allusion" là nhắc khéo/ám chỉ gián tiếp đến một tác phẩm hay sự kiện; "Illusion" là ảo giác thị giác hoặc ảo tưởng sai lệch với thực tế.',
    questions: [
      {
        sentence: 'The speech contained a subtle ________ to Shakespearean tragedy.',
        translationVi: 'Bài phát biểu chứa đựng một sự ám chỉ tinh tế tới bi kịch của Shakespeare.',
        correctWord: 'allusion',
      },
      {
        sentence: 'Mirrors can create the ________ of a much larger living room.',
        translationVi: 'Gương có thể tạo ra ảo giác về một phòng khách rộng lớn hơn nhiều.',
        correctWord: 'illusion',
      },
    ],
  },
  {
    id: 'adopt-adapt',
    title: 'adopt vs adapt',
    level: 'B1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'adopt', ipa: '/əˈdɒpt/', partOfSpeech: 'verb', meaningVi: 'áp dụng (phương pháp); nhận nuôi' },
      { word: 'adapt', ipa: '/əˈdæpt/', partOfSpeech: 'verb', meaningVi: 'thích nghi; điều chỉnh cho phù hợp' },
    ],
    explanationVi:
      'Mẹo nhớ chữ cái: Ad**o**pt có chữ **o** (ch**o**ose — chọn áp dụng chính sách mới hoặc nhận con nuôi); Ad**a**pt có chữ **a** (ch**a**nge — thay đổi để thích nghi với môi trường mới).',
    questions: [
      {
        sentence: 'The company decided to ________ a flexible hybrid-work policy next quarter.',
        translationVi: 'Công ty quyết định áp dụng chính sách làm việc kết hợp linh hoạt vào quý tới.',
        correctWord: 'adopt',
      },
      {
        sentence: 'It took several months for the team to ________ to the new software.',
        translationVi: 'Nhóm đã mất vài tháng để thích nghi với phần mềm mới.',
        correctWord: 'adapt',
      },
    ],
  },
  {
    id: 'economic-economical',
    title: 'economic vs economical',
    level: 'B2',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'economic', ipa: '/ˌek.əˈnɒm.ɪk/', partOfSpeech: 'adjective', meaningVi: 'thuộc về nền kinh tế' },
      { word: 'economical', ipa: '/ˌek.əˈnɒm.ɪ.kəl/', partOfSpeech: 'adjective', meaningVi: 'tiết kiệm, ít tốn kém' },
    ],
    explanationVi:
      '"Economic" liên quan đến hệ thống kinh tế vĩ mô/vi mô (economic growth, economic crisis). "Economical" khen một sản phẩm hay cách làm giúp tiết kiệm tiền/nhiên liệu.',
    questions: [
      {
        sentence: 'Rising inflation poses a serious challenge to global ________ stability.',
        translationVi: 'Lạm phát gia tăng đặt ra thách thức nghiêm trọng cho sự ổn định kinh tế toàn cầu.',
        correctWord: 'economic',
      },
      {
        sentence: 'Small hybrid cars are far more ________ on fuel for city commuting.',
        translationVi: 'Xe hybrid nhỏ tiết kiệm nhiên liệu hơn nhiều cho việc đi lại trong thành phố.',
        correctWord: 'economical',
      },
    ],
  },
  {
    id: 'historic-historical',
    title: 'historic vs historical',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'historic', ipa: '/hɪˈstɒr.ɪk/', partOfSpeech: 'adjective', meaningVi: 'mang tính bước ngoặt lịch sử, trọng đại' },
      { word: 'historical', ipa: '/hɪˈstɒr.ɪ.kəl/', partOfSpeech: 'adjective', meaningVi: 'thuộc về lịch sử, có thật trong quá khứ' },
    ],
    explanationVi:
      '"Historic" nhấn mạnh sự kiện/công trình nổi tiếng làm thay đổi lịch sử (historic victory). "Historical" chỉ chung mọi thứ thuộc về nghiên cứu hoặc bối cảnh quá khứ (historical novel, historical records).',
    questions: [
      {
        sentence: 'Signing the peace treaty marked a ________ moment for the entire region.',
        translationVi: 'Việc ký hiệp ước hòa bình đánh dấu một khoảnh khắc lịch sử trọng đại cho cả khu vực.',
        correctWord: 'historic',
      },
      {
        sentence: 'Her thesis relies heavily on ________ documents from the 19th century.',
        translationVi: 'Luận văn của cô ấy dựa nhiều vào các tài liệu lịch sử từ thế kỷ 19.',
        correctWord: 'historical',
      },
    ],
  },
  {
    id: 'raise-rise',
    title: 'raise vs rise',
    level: 'B1',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'raise', ipa: '/reɪz/', partOfSpeech: 'verb', meaningVi: 'nâng lên, tăng cái gì (cần tân ngữ)' },
      { word: 'rise', ipa: '/raɪz/', partOfSpeech: 'verb', meaningVi: 'tự tăng lên, mọc lên (không cần tân ngữ)' },
    ],
    explanationVi:
      '"Raise" là ngoại động từ — phải có tân ngữ đi kèm (raise funds, raise prices, raise your hand). "Rise" (rose - risen) là nội động từ — tự nó tăng lên hoặc mặt trời mọc.',
    questions: [
      {
        sentence: 'The charity hopes to ________ over $50,000 for rural libraries.',
        translationVi: 'Tổ chức từ thiện hy vọng sẽ gây quỹ hơn 50.000 đô la cho các thư viện nông thôn.',
        correctWord: 'raise',
      },
      {
        sentence: 'Sea temperatures continue to ________ steadily each decade.',
        translationVi: 'Nhiệt độ nước biển tiếp tục tăng đều qua mỗi thập kỷ.',
        correctWord: 'rise',
      },
    ],
  },
  {
    id: 'lay-lie',
    title: 'lay vs lie',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'lay', ipa: '/leɪ/', partOfSpeech: 'verb', meaningVi: 'đặt, để vật gì xuống (cần tân ngữ)' },
      { word: 'lie', ipa: '/laɪ/', partOfSpeech: 'verb', meaningVi: 'nằm xuống; nói dối (không cần tân ngữ)' },
    ],
    explanationVi:
      '"Lay" (laid - laid) luôn cần tân ngữ theo sau ("đặt cái gì xuống bàn"). "Lie" (lay - lain) nghĩa là tự nằm nghỉ ngơi, KHÔNG đi với tân ngữ trực tiếp.',
    questions: [
      {
        sentence: 'Please ________ the signed contract neatly on the director’s desk.',
        translationVi: 'Vui lòng đặt bản hợp đồng đã ký gọn gàng trên bàn của giám đốc.',
        correctWord: 'lay',
      },
      {
        sentence: 'After a twelve-hour flight, I just want to ________ down and sleep.',
        translationVi: 'Sau chuyến bay dài 12 tiếng, tôi chỉ muốn nằm xuống và ngủ một giấc.',
        correctWord: 'lie',
      },
    ],
  },
  {
    id: 'site-sight-cite',
    title: 'site vs sight vs cite',
    level: 'B1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'site', ipa: '/saɪt/', partOfSpeech: 'noun', meaningVi: 'địa điểm, công trường, trang web' },
      { word: 'sight', ipa: '/saɪt/', partOfSpeech: 'noun', meaningVi: 'thị lực, cảnh tượng, tầm nhìn' },
      { word: 'cite', ipa: '/saɪt/', partOfSpeech: 'verb', meaningVi: 'trích dẫn nguồn/ví dụ' },
    ],
    explanationVi:
      'Ba từ đồng âm /saɪt/: **site** = địa điểm (construction site, website); **sight** = tầm nhìn/cảnh đẹp (lose sight); **cite** = động từ trích dẫn tài liệu học thuật.',
    questions: [
      {
        sentence: 'Engineers inspected the construction ________ before pouring concrete.',
        translationVi: 'Các kỹ sư đã kiểm tra công trường xây dựng trước khi đổ bê tông.',
        correctWord: 'site',
      },
      {
        sentence: 'The sunset over Ha Long Bay is an unforgettable ________.',
        translationVi: 'Hoàng hôn trên Vịnh Hạ Long là một cảnh tượng khó quên.',
        correctWord: 'sight',
      },
      {
        sentence: 'Academic essays require you to ________ reliable peer-reviewed sources.',
        translationVi: 'Bài luận học thuật yêu cầu bạn phải trích dẫn các nguồn đã qua phản biện đáng tin cậy.',
        correctWord: 'cite',
      },
    ],
  },
  {
    id: 'council-counsel',
    title: 'council vs counsel',
    level: 'C1',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'council', ipa: '/ˈkaʊn.səl/', partOfSpeech: 'noun', meaningVi: 'hội đồng, ban quản trị' },
      { word: 'counsel', ipa: '/ˈkaʊn.səl/', partOfSpeech: 'noun', meaningVi: 'lời khuyên, cố vấn pháp lý (n./v.)' },
    ],
    explanationVi:
      '"Council" chỉ một tập thể hội đồng (city council, student council). "Counsel" chỉ lời khuyên sáng suốt hoặc luật sư/chuyên viên tư vấn (legal counsel).',
    questions: [
      {
        sentence: 'The city ________ voted unanimously to expand the public bike lanes.',
        translationVi: 'Hội đồng thành phố đã bỏ phiếu nhất trí mở rộng làn đường xe đạp công cộng.',
        correctWord: 'council',
      },
      {
        sentence: 'Before signing the merger deal, our CEO sought legal ________.',
        translationVi: 'Trước khi ký thỏa thuận sáp nhập, CEO của chúng tôi đã tìm đến cố vấn pháp lý.',
        correctWord: 'counsel',
      },
    ],
  },
  {
    id: 'discreet-discrete',
    title: 'discreet vs discrete',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'discreet', ipa: '/dɪˈskriːt/', partOfSpeech: 'adjective', meaningVi: 'kín đáo, thận trọng, tế nhị' },
      { word: 'discrete', ipa: '/dɪˈskriːt/', partOfSpeech: 'adjective', meaningVi: 'riêng biệt, tách rời nhau' },
    ],
    explanationVi:
      'Mẹo nhớ: "Discr**ee**t" có hai chữ **e** đứng cạnh nhau như đang thì thầm kín đáo, thận trọng; còn "Discr**e**t**e**" bị chữ **t** ngăn cách hai chữ **e** nên mang nghĩa tách biệt, rời rạc!',
    questions: [
      {
        sentence: 'The HR manager made a ________ inquiry so no rumors would spread.',
        translationVi: 'Quản lý nhân sự đã hỏi thăm một cách kín đáo để tin đồn không lan rộng.',
        correctWord: 'discreet',
      },
      {
        sentence: 'The training course is divided into five ________ modules.',
        translationVi: 'Khóa đào tạo được chia thành năm học phần riêng biệt.',
        correctWord: 'discrete',
      },
    ],
  },
  {
    id: 'peace-piece',
    title: 'peace vs piece',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'peace', ipa: '/piːs/', partOfSpeech: 'noun', meaningVi: 'hòa bình, sự yên bình' },
      { word: 'piece', ipa: '/piːs/', partOfSpeech: 'noun', meaningVi: 'mảnh, miếng, mẩu, tác phẩm' },
    ],
    explanationVi:
      'Mẹo nhớ: "P**ie**ce" chứa chữ **pie** (một miếng bánh — a piece of pie); còn "P**ea**ce" mang nghĩa hòa bình, yên tĩnh (peace of mind).',
    questions: [
      {
        sentence: 'Living near the pine forest brings a deep sense of inner ________.',
        translationVi: 'Sống gần rừng thông mang lại cảm giác bình yên sâu thẳm trong tâm hồn.',
        correctWord: 'peace',
      },
      {
        sentence: 'Could you hand me a blank ________ of paper to sketch the diagram?',
        translationVi: 'Bạn có thể đưa giúp tôi một tờ giấy trắng để phác thảo sơ đồ không?',
        correctWord: 'piece',
      },
    ],
  },
  {
    id: 'personal-personnel',
    title: 'personal vs personnel',
    level: 'B1',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'personal', ipa: '/ˈpɜː.sən.əl/', partOfSpeech: 'adjective', meaningVi: 'thuộc cá nhân, riêng tư' },
      { word: 'personnel', ipa: '/ˌpɜː.səˈnel/', partOfSpeech: 'noun', meaningVi: 'nhân sự, đội ngũ nhân viên' },
    ],
    explanationVi:
      '"Personal" là tính từ (trọng âm 1): personal email, personal opinion. "Personnel" là danh từ chỉ đội ngũ nhân viên/phòng nhân sự (trọng âm 3).',
    questions: [
      {
        sentence: 'Please avoid storing ________ photos on shared company laptops.',
        translationVi: 'Vui lòng tránh lưu trữ ảnh cá nhân trên máy tính xách tay dùng chung của công ty.',
        correctWord: 'personal',
      },
      {
        sentence: 'Only authorized ________ are allowed to enter the server room.',
        translationVi: 'Chỉ những nhân sự được ủy quyền mới được phép vào phòng máy chủ.',
        correctWord: 'personnel',
      },
    ],
  },
  {
    id: 'moral-morale',
    title: 'moral vs morale',
    level: 'B2',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'moral', ipa: '/ˈmɒr.əl/', partOfSpeech: 'adjective', meaningVi: 'thuộc đạo đức; bài học (n.)' },
      { word: 'morale', ipa: '/məˈrɑːl/', partOfSpeech: 'noun', meaningVi: 'tinh thần, sĩ khí của tập thể' },
    ],
    explanationVi:
      '"Moral" nói về chuẩn mực đạo đức đúng/sai hoặc bài học luân lý. "Morale" là danh từ chỉ tinh thần, nhuệ khí làm việc (boost team morale).',
    questions: [
      {
        sentence: 'Whistleblowers often act out of a strong sense of ________ duty.',
        translationVi: 'Người tố giác sai phạm thường hành động vì ý thức trách nhiệm đạo đức mạnh mẽ.',
        correctWord: 'moral',
      },
      {
        sentence: 'Celebrating small milestones helped lift employee ________ during a busy quarter.',
        translationVi: 'Ăn mừng các cột mốc nhỏ đã giúp nâng cao tinh thần nhân viên trong quý bận rộn.',
        correctWord: 'morale',
      },
    ],
  },
  {
    id: 'hear-here',
    title: 'hear vs here',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'hear', ipa: '/hɪər/', partOfSpeech: 'verb', meaningVi: 'nghe thấy (có "ear" = tai)' },
      { word: 'here', ipa: '/hɪər/', partOfSpeech: 'adverb', meaningVi: 'ở đây, tại đây' },
    ],
    explanationVi:
      'Mẹo nhớ cực nhanh: H**ear** chứa chữ **ear** (cái tai -> nghe thấy); H**ere** giống th**ere** (địa điểm -> ở đây / ở kia).',
    questions: [
      {
        sentence: 'Speak a little louder—I can barely ________ you over the wind.',
        translationVi: 'Nói to hơn chút nhé — tôi hầu như không nghe thấy bạn giữa tiếng gió.',
        correctWord: 'hear',
      },
      {
        sentence: 'Put your luggage right ________ beside the reception counter.',
        translationVi: 'Hãy đặt hành lý của bạn ngay tại đây cạnh quầy lễ tân.',
        correctWord: 'here',
      },
    ],
  },
  {
    id: 'complement-compliment',
    title: 'complement vs compliment',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'complement', ipa: '/ˈkɒm.plɪ.mənt/', partOfSpeech: 'verb', meaningVi: 'bổ sung cho hoàn hảo; phần bổ sung' },
      { word: 'compliment', ipa: '/ˈkɒm.plɪ.mənt/', partOfSpeech: 'noun', meaningVi: 'lời khen ngợi (n./v.)' },
    ],
    explanationVi:
      'Mẹo nhớ chữ cái: Compl**e**ment = **c**ompl**e**te (làm cho đầy đủ, hài hòa với nhau). Compl**i**ment = "**I** praise you" (lời khen tặng lịch sự).',
    questions: [
      {
        sentence: 'Fresh basil and olive oil beautifully ________ the roasted tomatoes.',
        translationVi: 'Húng quế tươi và dầu ô liu bổ trợ tuyệt vời cho món cà chua nướng.',
        correctWord: 'complement',
      },
      {
        sentence: 'My supervisor paid me a generous ________ on my presentation slides.',
        translationVi: 'Quản lý đã dành cho tôi một lời khen hào phóng về các trang trình chiếu.',
        correctWord: 'compliment',
      },
    ],
  },
  {
    id: 'past-passed',
    title: 'past vs passed',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'past', ipa: '/pɑːst/', partOfSpeech: 'preposition', meaningVi: 'quá khứ (n.); ngang qua, quá (prep./adj.)' },
      { word: 'passed', ipa: '/pɑːst/', partOfSpeech: 'verb', meaningVi: 'đã vượt qua, đã thi đỗ, đã truyền qua (V2 của pass)' },
    ],
    explanationVi:
      '"Passed" luôn là động từ thì quá khứ/phân từ của "pass" (passed the exam). "Past" dùng làm danh từ (quá khứ), tính từ (past events), hoặc giới từ chỉ chuyển động đi ngang qua (walked past the café).',
    questions: [
      {
        sentence: 'Luckily, every student in our study group ________ the IELTS mock test.',
        translationVi: 'May mắn thay, mọi học viên trong nhóm học đều đã vượt qua bài thi thử IELTS.',
        correctWord: 'passed',
      },
      {
        sentence: 'Walk ________ the post office and turn left at the traffic lights.',
        translationVi: 'Hãy đi ngang qua bưu điện rồi rẽ trái ở đèn giao thông.',
        correctWord: 'past',
      },
    ],
  },
  {
    id: 'lose-loose',
    title: 'lose vs loose',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'lose', ipa: '/luːz/', partOfSpeech: 'verb', meaningVi: 'làm mất, đánh mất, thua cuộc' },
      { word: 'loose', ipa: '/luːs/', partOfSpeech: 'adjective', meaningVi: 'lỏng lẻo, rộng thùng thình' },
    ],
    explanationVi:
      '"Lose" (đọc /luːz/, 1 chữ o) là động từ mất/thua (lose keys, lose weight). "Loose" (đọc /luːs/, 2 chữ o) là tính từ nghĩa là lỏng lẻo, không chặt.',
    questions: [
      {
        sentence: 'Make sure you back up your files so you never ________ important notes.',
        translationVi: 'Hãy đảm bảo bạn sao lưu tệp để không bao giờ làm mất các ghi chú quan trọng.',
        correctWord: 'lose',
      },
      {
        sentence: 'Tighten the ________ screws on the chair before anyone sits down.',
        translationVi: 'Hãy vặn chặt những con ốc bị lỏng trên ghế trước khi có ai ngồi xuống.',
        correctWord: 'loose',
      },
    ],
  },
  {
    id: 'weather-whether',
    title: 'weather vs whether',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'weather', ipa: '/ˈweð.ər/', partOfSpeech: 'noun', meaningVi: 'thời tiết' },
      { word: 'whether', ipa: '/ˈweð.ər/', partOfSpeech: 'conjunction', meaningVi: 'liệu rằng... hay không' },
    ],
    explanationVi:
      '"Weather" là danh từ chỉ thời tiết nắng/mưa. "Whether" là liên từ mở đầu mệnh đề lựa chọn ("whether ... or not" = liệu có hay không).',
    questions: [
      {
        sentence: 'The coastal ________ was mild and sunny throughout the weekend.',
        translationVi: 'Thời tiết vùng ven biển rất ôn hòa và đầy nắng suốt dịp cuối tuần.',
        correctWord: 'weather',
      },
      {
        sentence: 'She hasn’t decided ________ to accept the job in Singapore or stay here.',
        translationVi: 'Cô ấy vẫn chưa quyết định liệu có nhận công việc ở Singapore hay ở lại đây.',
        correctWord: 'whether',
      },
    ],
  },
  {
    id: 'quiet-quite',
    title: 'quiet vs quite',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'quiet', ipa: '/ˈkwaɪ.ət/', partOfSpeech: 'adjective', meaningVi: 'yên tĩnh, im lặng' },
      { word: 'quite', ipa: '/kwaɪt/', partOfSpeech: 'adverb', meaningVi: 'khá là, hoàn toàn' },
    ],
    explanationVi:
      'Mẹo nhìn đuôi từ: Qui**et** kết thúc bằng chữ **t** (như silen**t** -> yên tĩnh). Qui**te** kết thúc bằng **te** là trạng từ bổ nghĩa cho tính từ/động từ ("khá là").',
    questions: [
      {
        sentence: 'Students love the ________ study corners on the third floor of the library.',
        translationVi: 'Sinh viên rất thích những góc học tập yên tĩnh trên tầng ba của thư viện.',
        correctWord: 'quiet',
      },
      {
        sentence: 'The pronunciation drill was ________ challenging at first, yet very rewarding.',
        translationVi: 'Bài luyện phát âm ban đầu khá thử thách nhưng mang lại hiệu quả rất tốt.',
        correctWord: 'quite',
      },
    ],
  },
  {
    id: 'lead-led',
    title: 'lead vs led',
    level: 'B1',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'lead', ipa: '/liːd/', partOfSpeech: 'verb', meaningVi: 'dẫn dắt (V1: /liːd/); kim loại chì (n.: /led/)' },
      { word: 'led', ipa: '/led/', partOfSpeech: 'verb', meaningVi: 'đã dẫn dắt, đã dẫn đến (V2/V3 của lead)' },
    ],
    explanationVi:
      'Rất hay viết nhầm quá khứ của động từ "lead" (/liːd/) thành "lead"! Quá khứ đúng của "lead" là **led** (/led/). Chỉ viết "lead" khi là hiện tại hoặc danh từ "chì/đầu mối".',
    questions: [
      {
        sentence: 'Careful market research ________ the company to launch an eco-friendly line.',
        translationVi: 'Nghiên cứu thị trường kỹ lưỡng đã dẫn công ty đến quyết định ra mắt dòng sản phẩm thân thiện môi trường.',
        correctWord: 'led',
      },
      {
        sentence: 'Next semester, Tuan will ________ the campus debate club.',
        translationVi: 'Học kỳ tới, Tuấn sẽ dẫn dắt câu lạc bộ tranh biện của trường.',
        correctWord: 'lead',
      },
    ],
  },
  {
    id: 'desert-dessert',
    title: 'desert vs dessert',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'desert', ipa: '/ˈdez.ət/', partOfSpeech: 'noun', meaningVi: 'sa mạc (n.); bỏ rơi (v.: /dɪˈzɜːt/)' },
      { word: 'dessert', ipa: '/dɪˈzɜːt/', partOfSpeech: 'noun', meaningVi: 'món tráng miệng (2 chữ s)' },
    ],
    explanationVi:
      'Mẹo nhớ kinh điển: Mọi người đều muốn ăn hai phần **s**weet (tráng miệng) nên **dessert** có **2 chữ s**; sa mạc (**desert**) khô cằn chỉ có **1 chữ s**.',
    questions: [
      {
        sentence: 'Camels can survive harsh temperatures across the Sahara ________.',
        translationVi: 'Lạc đà có thể sống sót qua nền nhiệt khắc nghiệt khắp sa mạc Sahara.',
        correctWord: 'desert',
      },
      {
        sentence: 'For ________, the chef served warm apple tart with vanilla ice cream.',
        translationVi: 'Đối với món tráng miệng, đầu bếp phục vụ bánh táo nướng ấm kèm kem vani.',
        correctWord: 'dessert',
      },
    ],
  },
  {
    id: 'breath-breathe',
    title: 'breath vs breathe',
    level: 'B1',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'breath', ipa: '/breθ/', partOfSpeech: 'noun', meaningVi: 'hơi thở (danh từ, tận cùng âm /θ/)' },
      { word: 'breathe', ipa: '/briːð/', partOfSpeech: 'verb', meaningVi: 'hít thở, thở (động từ, có chữ e cuối)' },
    ],
    explanationVi:
      '"Breath" (không có e) là danh từ "hơi thở" (take a deep breath). Thêm chữ **e** ở cuối thành động từ "breathe" (/briːð/ — hít thở không khí).',
    questions: [
      {
        sentence: 'Take a deep ________ before stepping onto the stage for your speech.',
        translationVi: 'Hãy hít một hơi thật sâu trước khi bước lên sân khấu cho bài diễn thuyết của bạn.',
        correctWord: 'breath',
      },
      {
        sentence: 'Opening the windows lets everyone ________ fresh morning air.',
        translationVi: 'Mở cửa sổ giúp mọi người hít thở bầu không khí buổi sáng trong lành.',
        correctWord: 'breathe',
      },
    ],
  },
  {
    id: 'bare-bear',
    title: 'bare vs bear',
    level: 'B1',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'bare', ipa: '/beər/', partOfSpeech: 'adjective', meaningVi: 'trần trụi, trống không, tối thiểu' },
      { word: 'bear', ipa: '/beər/', partOfSpeech: 'verb', meaningVi: 'chịu đựng, gánh chịu (v.); con gấu (n.)' },
    ],
    explanationVi:
      '"Bare" là tính từ mang nghĩa trần, không che phủ (bare feet, bare essentials). "Bear" là động từ chịu đựng/mang trách nhiệm (bear the cost) hoặc danh từ con gấu.',
    questions: [
      {
        sentence: 'Walking in ________ feet on warm beach sand feels wonderfully relaxing.',
        translationVi: 'Đi chân trần trên cát biển ấm áp mang lại cảm giác thư giãn tuyệt vời.',
        correctWord: 'bare',
      },
      {
        sentence: 'Under the warranty, the manufacturer must ________ all repair costs.',
        translationVi: 'Theo chính sách bảo hành, nhà sản xuất phải chịu toàn bộ chi phí sửa chữa.',
        correctWord: 'bear',
      },
    ],
  },
  {
    id: 'brake-break',
    title: 'brake vs break',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'brake', ipa: '/breɪk/', partOfSpeech: 'noun', meaningVi: 'cái phanh xe (n.); hãm phanh (v.)' },
      { word: 'break', ipa: '/breɪk/', partOfSpeech: 'verb', meaningVi: 'làm vỡ, phá vỡ; giờ giải lao (n.)' },
    ],
    explanationVi:
      '"Brake" luôn liên quan tới phanh/thắng xe cộ để giảm tốc. "Break" dùng cho làm gãy/vỡ, vi phạm quy tắc hoặc nghỉ giải lao (coffee break).',
    questions: [
      {
        sentence: 'The cyclist pressed the front ________ gently to avoid skidding on wet asphalt.',
        translationVi: 'Người đi xe đạp bóp nhẹ phanh trước để tránh trượt trên mặt đường nhựa ướt.',
        correctWord: 'brake',
      },
      {
        sentence: 'After two hours of intense reading, let’s take a ten-minute ________.',
        translationVi: 'Sau hai giờ đọc căng thẳng, hãy cùng nghỉ giải lao mười phút nhé.',
        correctWord: 'break',
      },
    ],
  },
  {
    id: 'disinterested-uninterested',
    title: 'disinterested vs uninterested',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'disinterested', ipa: '/dɪˈsɪn.trəs.tɪd/', partOfSpeech: 'adjective', meaningVi: 'công tâm, vô tư, không vụ lợi' },
      { word: 'uninterested', ipa: '/ʌnˈɪn.trəs.tɪd/', partOfSpeech: 'adjective', meaningVi: 'thờ ơ, không hứng thú, chán' },
    ],
    explanationVi:
      'Một trong những cặp dễ nhầm nhất cấp C1: **Disinterested** nghĩa là trung lập, khách quan vì không có lợi ích riêng (trọng tài cần disinterested); còn **Uninterested** nghĩa là buồn chán, không quan tâm!',
    questions: [
      {
        sentence: 'A fair mediator must remain completely ________ and favor neither side.',
        translationVi: 'Một người hòa giải công bằng phải luôn hoàn toàn khách quan vô tư và không thiên vị bên nào.',
        correctWord: 'disinterested',
      },
      {
        sentence: 'Half the audience looked ________ and kept checking their phones.',
        translationVi: 'Một nửa khán giả trông có vẻ chẳng hứng thú và cứ liên tục nhìn điện thoại.',
        correctWord: 'uninterested',
      },
    ],
  },
  {
    id: 'elicit-illicit',
    title: 'elicit vs illicit',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'elicit', ipa: '/iˈlɪs.ɪt/', partOfSpeech: 'verb', meaningVi: 'khơi gợi, moi được (câu trả lời, phản ứng)' },
      { word: 'illicit', ipa: '/ɪˈlɪs.ɪt/', partOfSpeech: 'adjective', meaningVi: 'bất hợp pháp, phi pháp' },
    ],
    explanationVi:
      '"Elicit" (bắt đầu bằng **e**) là động từ khơi gợi cảm xúc/thông tin từ người khác. "Illicit" (chứa **ill**) là tính từ nghĩa là trái pháp luật, lậu.',
    questions: [
      {
        sentence: 'Open-ended questions help teachers ________ thoughtful answers from shy students.',
        translationVi: 'Câu hỏi mở giúp giáo viên khơi gợi những câu trả lời sâu sắc từ học sinh rụt rè.',
        correctWord: 'elicit',
      },
      {
        sentence: 'Customs officers intercepted an ________ shipment of rare timber at the port.',
        translationVi: 'Nhân viên hải quan đã chặn đứng một lô hàng gỗ quý bất hợp pháp tại cảng.',
        correctWord: 'illicit',
      },
    ],
  },
  {
    id: 'advice-advise',
    title: 'advice vs advise',
    level: 'A2',
    category: 'Giao tiếp dễ nhầm',
    entries: [
      { word: 'advice', ipa: '/ədˈvaɪs/', partOfSpeech: 'noun', meaningVi: 'lời khuyên (danh từ không đếm được)' },
      { word: 'advise', ipa: '/ədˈvaɪz/', partOfSpeech: 'verb', meaningVi: 'khuyên bảo, tư vấn (động từ)' },
    ],
    explanationVi:
      '"Advice" tận cùng **-ce** đọc /s/ là danh từ (không thêm s: a piece of advice). "Advise" tận cùng **-se** đọc /z/ là động từ khuyên ai làm gì.',
    questions: [
      {
        sentence: 'Always ask a trusted mentor for ________ before changing career paths.',
        translationVi: 'Hãy luôn hỏi lời khuyên từ một người cố vấn đáng tin cậy trước khi chuyển hướng nghề nghiệp.',
        correctWord: 'advice',
      },
      {
        sentence: 'Doctors strongly ________ patients to stay hydrated during summer heatwaves.',
        translationVi: 'Các bác sĩ khuyên mạnh mẽ bệnh nhân nên bổ sung đủ nước trong các đợt nắng nóng mùa hè.',
        correctWord: 'advise',
      },
    ],
  },
  {
    id: 'ensure-insure-assure',
    title: 'ensure vs insure vs assure',
    level: 'B2',
    category: 'TOEIC / Công sở',
    entries: [
      { word: 'ensure', ipa: '/ɪnˈʃʊər/', partOfSpeech: 'verb', meaningVi: 'đảm bảo (một kết quả chắc chắn xảy ra)' },
      { word: 'insure', ipa: '/ɪnˈʃʊər/', partOfSpeech: 'verb', meaningVi: 'mua/cấp bảo hiểm tài chính' },
      { word: 'assure', ipa: '/əˈʃʊər/', partOfSpeech: 'verb', meaningVi: 'trấn an, cam đoan với ai đó' },
    ],
    explanationVi:
      '**Assure** luôn đi với người để trấn an nỗi lo ("assure you"). **Ensure** đi với việc/hành động để đảm bảo chắc chắn ("ensure safety"). **Insure** nói riêng về hợp đồng bảo hiểm.',
    questions: [
      {
        sentence: 'Double-checking addresses helps ________ that parcels arrive on time.',
        translationVi: 'Kiểm tra lại địa chỉ giúp đảm bảo các bưu kiện được giao đúng hẹn.',
        correctWord: 'ensure',
      },
      {
        sentence: 'Don’t worry—I can ________ you that your luggage is safely stored.',
        translationVi: 'Đừng lo lắng — tôi có thể cam đoan với bạn rằng hành lý của bạn được cất giữ an toàn.',
        correctWord: 'assure',
      },
      {
        sentence: 'It is wise to ________ expensive camera gear before traveling abroad.',
        translationVi: 'Thật khôn ngoan khi mua bảo hiểm cho thiết bị máy ảnh đắt tiền trước khi ra nước ngoài.',
        correctWord: 'insure',
      },
    ],
  },
  {
    id: 'conscience-conscious',
    title: 'conscience vs conscious',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'conscience', ipa: '/ˈkɒn.ʃəns/', partOfSpeech: 'noun', meaningVi: 'lương tâm, lương tri' },
      { word: 'conscious', ipa: '/ˈkɒn.ʃəs/', partOfSpeech: 'adjective', meaningVi: 'tỉnh táo, có ý thức về điều gì' },
    ],
    explanationVi:
      '"Conscience" là danh từ chỉ **lương tâm** (guilty conscience — cắn rứt lương tâm). "Conscious" là tính từ nghĩa là **tỉnh táo / có nhận thức** (conscious of the risks).',
    questions: [
      {
        sentence: 'He returned the lost wallet because he wanted a clear ________.',
        translationVi: 'Anh ấy trả lại chiếc ví bị mất vì muốn có một lương tâm thanh thản.',
        correctWord: 'conscience',
      },
      {
        sentence: 'Young shoppers are becoming increasingly ________ of sustainable packaging.',
        translationVi: 'Người tiêu dùng trẻ ngày càng có ý thức hơn về bao bì bền vững.',
        correctWord: 'conscious',
      },
    ],
  },
  {
    id: 'emigrate-immigrate',
    title: 'emigrate vs immigrate',
    level: 'B2',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'emigrate', ipa: '/ˈem.ɪ.ɡreɪt/', partOfSpeech: 'verb', meaningVi: 'di cư RỜI KHỎI quê hương (Exit -> from)' },
      { word: 'immigrate', ipa: '/ˈɪm.ɪ.ɡreɪt/', partOfSpeech: 'verb', meaningVi: 'nhập cư VÀO quốc gia mới (In -> to)' },
    ],
    explanationVi:
      'Mẹo nhớ 2 chữ cái đầu: **E**migrate = **E**xit (rời khỏi nước cũ, hay đi với "from"); **I**mmigrate = **I**n (đi vào sống ở nước mới, hay đi với "to").',
    questions: [
      {
        sentence: 'Many skilled artisans chose to ________ from Europe in the early 1900s.',
        translationVi: 'Nhiều nghệ nhân lành nghề đã chọn rời bỏ châu Âu di cư sang nơi khác vào đầu thập niên 1900.',
        correctWord: 'emigrate',
      },
      {
        sentence: 'Her grandparents decided to ________ to Canada to start a family bakery.',
        translationVi: 'Ông bà cô ấy quyết định nhập cư vào Canada để mở tiệm bánh gia đình.',
        correctWord: 'immigrate',
      },
    ],
  },
  {
    id: 'continual-continuous',
    title: 'continual vs continuous',
    level: 'C1',
    category: 'IELTS / Học thuật',
    entries: [
      { word: 'continual', ipa: '/kənˈtɪn.ju.əl/', partOfSpeech: 'adjective', meaningVi: 'lặp đi lặp lại nhiều lần (có ngắt quãng)' },
      { word: 'continuous', ipa: '/kənˈtɪn.ju.əs/', partOfSpeech: 'adjective', meaningVi: 'liên tục không ngừng nghỉ (không gián đoạn)' },
    ],
    explanationVi:
      '"Continual" là lặp lại hết lần này tới lần khác (có khoảng dừng giữa các lần, ví dụ chuông điện thoại reo liên hồi). "Continuous" là mạch liền liên tục không đứt quãng (dòng sông chảy hoặc tiếng ồn máy móc không tắt).',
    questions: [
      {
        sentence: 'His ________ interruptions during the meeting annoyed every teammate.',
        translationVi: 'Những lần ngắt lời lặp đi lặp lại của anh ta trong cuộc họp làm mọi đồng đội khó chịu.',
        correctWord: 'continual',
      },
      {
        sentence: 'The backup generator provides a ________ supply of electricity for 48 hours.',
        translationVi: 'Máy phát điện dự phòng cung cấp nguồn điện liên tục không gián đoạn suốt 48 giờ.',
        correctWord: 'continuous',
      },
    ],
  },
];

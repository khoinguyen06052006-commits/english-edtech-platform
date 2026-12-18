export type HeadlineSection =
  | 'World'
  | 'Tech'
  | 'Economy'
  | 'Climate'
  | 'Society'
  | 'Culture';

export interface HeadlineChoice {
  textVi: string;
  isCorrect: boolean;
}

export interface HeadlineEditorToken {
  text: string;
  keep: boolean;
}

export interface HeadlinePuzzle {
  id: string;
  section: HeadlineSection;
  cefrLevel: 'B1' | 'B2' | 'C1';
  headline: string;
  newsroomKeyword: {
    word: string;
    meaningVi: string;
  };
  literalJokeVi: string;
  realMeaningVi: string;
  expandedEnglish: string;
  compressedRules: string[];
  choices: [HeadlineChoice, HeadlineChoice, HeadlineChoice];
  editorTokens: HeadlineEditorToken[];
}

export const HEADLINE_SECTION_META: Record<
  HeadlineSection,
  { labelVi: string; badgeClass: string }
> = {
  World: {
    labelVi: 'Thế giới',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200 border-sky-200 dark:border-sky-400/40',
  },
  Tech: {
    labelVi: 'Công nghệ',
    badgeClass:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200 border-indigo-200 dark:border-indigo-400/40',
  },
  Economy: {
    labelVi: 'Kinh tế',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 border-amber-200 dark:border-amber-400/40',
  },
  Climate: {
    labelVi: 'Khí hậu',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 border-emerald-200 dark:border-emerald-400/40',
  },
  Society: {
    labelVi: 'Xã hội',
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200 border-rose-200 dark:border-rose-400/40',
  },
  Culture: {
    labelVi: 'Văn hóa',
    badgeClass:
      'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200 border-purple-200 dark:border-purple-400/40',
  },
};

export const HEADLINE_PUZZLES: HeadlinePuzzle[] = [
  {
    id: 'hl-01',
    section: 'Economy',
    cefrLevel: 'B2',
    headline: 'Rate rise fears grow',
    newsroomKeyword: { word: 'rate rise', meaningVi: 'đợt tăng lãi suất' },
    literalJokeVi:
      'Dịch từng chữ nghe như: "Nỗi sợ mọc lên của tỷ lệ đang lớn lên như cây" 🌱.',
    realMeaningVi:
      'Lo ngại về việc tăng lãi suất đang ngày càng gia tăng.',
    expandedEnglish:
      'Fears about an upcoming interest rate rise are growing rapidly.',
    compressedRules: [
      'Lược bỏ mạo từ (an) và giới từ (about) rồi xếp chồng 3 danh từ: rate + rise + fears.',
      'Rút gọn thì hiện tại tiếp diễn (are growing) thành hiện tại đơn (grow) cho ngắn gọn.',
    ],
    choices: [
      {
        textVi: 'Lo ngại về việc tăng lãi suất đang ngày càng gia tăng.',
        isCorrect: true,
      },
      {
        textVi: 'Ngân hàng trung ương vừa giảm lãi suất để trấn an thị trường.',
        isCorrect: false,
      },
      {
        textVi: 'Tốc độ tăng trưởng dân số khiến các nhà kinh tế lo ngại.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'growing', keep: false },
      { text: 'rate', keep: true },
      { text: 'rise', keep: true },
      { text: 'fears', keep: true },
      { text: 'continue', keep: false },
      { text: 'to', keep: false },
      { text: 'grow', keep: true },
      { text: 'across', keep: false },
      { text: 'markets', keep: true },
    ],
  },
  {
    id: 'hl-02',
    section: 'Climate',
    cefrLevel: 'B1',
    headline: 'PM signs climate deal',
    newsroomKeyword: { word: 'signs', meaningVi: 'đã ký kết (hiện tại đơn chỉ quá khứ)' },
    literalJokeVi:
      'Nhìn thì hiện tại đơn dễ tưởng: "Thủ tướng ngày nào sáng ra cũng ký thỏa thuận khí hậu như thói quen" ✍️.',
    realMeaningVi:
      'Thủ tướng vừa chính thức ký kết thỏa thuận khí hậu.',
    expandedEnglish:
      'The Prime Minister has officially signed a landmark climate deal.',
    compressedRules: [
      'Báo chí dùng thì Hiện tại đơn (signs) để tường thuật sự kiện VỪA XẢY RA cho sống động.',
      'Viết tắt chức danh (The Prime Minister → PM) và bỏ mạo từ (a).',
    ],
    choices: [
      {
        textVi: 'Thủ tướng dự định sẽ ký thỏa thuận khí hậu vào năm tới.',
        isCorrect: false,
      },
      {
        textVi: 'Thủ tướng vừa chính thức ký kết thỏa thuận khí hậu.',
        isCorrect: true,
      },
      {
        textVi: 'Thủ tướng từ chối ký thỏa thuận khí hậu vì chi phí cao.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'PM', keep: true },
      { text: 'has', keep: false },
      { text: 'officially', keep: false },
      { text: 'signs', keep: true },
      { text: 'a', keep: false },
      { text: 'historic', keep: true },
      { text: 'climate', keep: true },
      { text: 'deal', keep: true },
      { text: 'today', keep: false },
    ],
  },
  {
    id: 'hl-03',
    section: 'Climate',
    cefrLevel: 'B1',
    headline: 'City to ban single-use cups',
    newsroomKeyword: { word: 'to ban', meaningVi: 'sắp/sẽ cấm (to-V chỉ tương lai)' },
    literalJokeVi:
      'Tưởng như thiếu động từ chính: "Thành phố để cấm những chiếc cốc dùng một lần"... rồi sao nữa? ☕',
    realMeaningVi:
      'Chính quyền thành phố sắp ban hành lệnh cấm cốc nhựa dùng một lần.',
    expandedEnglish:
      'The city council is going to ban single-use plastic cups next month.',
    compressedRules: [
      'Cấu trúc "to + V nguyên mẫu" (to ban) là viết tắt chuẩn báo chí cho "is going to / will + V" (tương lai gần).',
      'Lược bỏ mạo từ "The" và từ bổ nghĩa thừa "council / next month".',
    ],
    choices: [
      {
        textVi: 'Thành phố sắp ban hành lệnh cấm cốc dùng một lần.',
        isCorrect: true,
      },
      {
        textVi: 'Thành phố vừa dỡ bỏ lệnh cấm cốc nhựa tại quán cà phê.',
        isCorrect: false,
      },
      {
        textVi: 'Người dân kêu gọi thành phố sản xuất thêm cốc dùng một lần.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'City', keep: true },
      { text: 'is', keep: false },
      { text: 'going', keep: false },
      { text: 'to', keep: true },
      { text: 'ban', keep: true },
      { text: 'all', keep: false },
      { text: 'single-use', keep: true },
      { text: 'plastic', keep: false },
      { text: 'cups', keep: true },
    ],
  },
  {
    id: 'hl-04',
    section: 'Tech',
    cefrLevel: 'B2',
    headline: 'Tech job cut wave hits startups',
    newsroomKeyword: { word: 'job cut wave', meaningVi: 'làn sóng cắt giảm nhân sự' },
    literalJokeVi:
      'Nghe như: "Cơn sóng biển có nghề cắt công việc đập vào mấy công ty khởi nghiệp" 🌊✂️.',
    realMeaningVi:
      'Làn sóng sa thải trong ngành công nghệ đang giáng mạnh vào các công ty khởi nghiệp.',
    expandedEnglish:
      'A wave of job cuts in the technology sector has hit startups hard.',
    compressedRules: [
      'Chồng 4 danh từ liên tiếp (Tech + job + cut + wave) để nén cả cụm giới từ "a wave of job cuts in the tech sector".',
      'Dùng "hits" ở hiện tại đơn thay cho "has hit".',
    ],
    choices: [
      {
        textVi: 'Các startup công nghệ đang ồ ạt tuyển dụng hàng nghìn kỹ sư mới.',
        isCorrect: false,
      },
      {
        textVi: 'Làn sóng cắt giảm việc làm công nghệ đang giáng mạnh vào các startup.',
        isCorrect: true,
      },
      {
        textVi: 'Bão lớn làm gián đoạn đường truyền internet của các công ty công nghệ.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'tech', keep: true },
      { text: 'job', keep: true },
      { text: 'cut', keep: true },
      { text: 'wave', keep: true },
      { text: 'has', keep: false },
      { text: 'recently', keep: false },
      { text: 'hits', keep: true },
      { text: 'many', keep: false },
      { text: 'startups', keep: true },
    ],
  },
  {
    id: 'hl-05',
    section: 'World',
    cefrLevel: 'B2',
    headline: 'Unions back four-day workweek trial',
    newsroomKeyword: { word: 'back', meaningVi: 'ủng hộ, hậu thuẫn (= support)' },
    literalJokeVi:
      'Dịch "back" thành "cái lưng": "Công đoàn cho mượn cái lưng ở phiên tòa 4 ngày" 😅.',
    realMeaningVi:
      'Các nghiệp đoàn lao động bày tỏ sự ủng hộ với chương trình thử nghiệm làm việc 4 ngày/tuần.',
    expandedEnglish:
      'Labor unions have voiced their support for a four-day workweek trial.',
    compressedRules: [
      'Động từ báo chí ngắn "back" (4 chữ cái) thay thế cho "support / endorse".',
      'Bỏ mạo từ "a" trước "four-day workweek trial".',
    ],
    choices: [
      {
        textVi: 'Các nghiệp đoàn rút lui khỏi chương trình làm việc 4 ngày/tuần.',
        isCorrect: false,
      },
      {
        textVi: 'Các nghiệp đoàn ủng hộ chương trình thử nghiệm tuần làm việc 4 ngày.',
        isCorrect: true,
      },
      {
        textVi: 'Công nhân bị đau lưng do phải làm việc 4 ngày liên tiếp.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Major', keep: false },
      { text: 'unions', keep: true },
      { text: 'strongly', keep: false },
      { text: 'back', keep: true },
      { text: 'a', keep: false },
      { text: 'new', keep: false },
      { text: 'four-day', keep: true },
      { text: 'workweek', keep: true },
      { text: 'trial', keep: true },
      { text: 'program', keep: false },
    ],
  },
  {
    id: 'hl-06',
    section: 'Society',
    cefrLevel: 'B2',
    headline: 'Mayor vows tough action on noise',
    newsroomKeyword: { word: 'vow', meaningVi: 'cam kết mạnh mẽ (= promise firmly)' },
    literalJokeVi:
      'Nghe hơi kịch tính như đám cưới: "Thị trưởng đọc lời thề hôn ước cứng rắn với tiếng ồn" 💍🔊.',
    realMeaningVi:
      'Thị trưởng cam kết sẽ xử lý mạnh tay tình trạng ô nhiễm tiếng ồn.',
    expandedEnglish:
      'The mayor has promised to take strict action against city noise pollution.',
    compressedRules: [
      'Động từ báo chí "vow" ngắn gọn và giàu sức nặng hơn "promise / pledge".',
      'Lược mạo từ "The" và nén "against city noise pollution" thành "on noise".',
    ],
    choices: [
      {
        textVi: 'Thị trưởng cam kết sẽ có biện pháp mạnh tay xử lý tiếng ồn.',
        isCorrect: true,
      },
      {
        textVi: 'Thị trưởng thừa nhận không thể kiểm soát tiếng ồn đô thị.',
        isCorrect: false,
      },
      {
        textVi: 'Người dân kiến nghị thị trưởng tổ chức lễ hội âm nhạc lớn hơn.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'mayor', keep: true },
      { text: 'vows', keep: true },
      { text: 'very', keep: false },
      { text: 'tough', keep: true },
      { text: 'action', keep: true },
      { text: 'on', keep: true },
      { text: 'urban', keep: false },
      { text: 'noise', keep: true },
      { text: 'levels', keep: false },
    ],
  },
  {
    id: 'hl-07',
    section: 'Economy',
    cefrLevel: 'C1',
    headline: 'Rail strike looms as talks stall',
    newsroomKeyword: { word: 'loom / stall', meaningVi: 'đang cận kề đe dọa / bị đình trệ' },
    literalJokeVi:
      'Dịch thô dễ hiểu nhầm thành: "Khung cửi đường sắt khi quầy hàng nói chuyện" 🚂🧵.',
    realMeaningVi:
      'Nguy cơ đình công ngành đường sắt đang cận kề khi các cuộc đàm phán rơi vào bế tắc.',
    expandedEnglish:
      'A railway strike is threatening to happen soon because negotiations have stalled.',
    compressedRules: [
      '"Loom" (lù lù xuất hiện/cận kề) thường dùng cho khủng hoảng hoặc đình công sắp nổ ra.',
      '"Talks" = negotiations (đàm phán); "stall" = ngừng tiến triển/bế tắc.',
    ],
    choices: [
      {
        textVi: 'Ngành đường sắt sắp mở thêm gian hàng trò chuyện trên tàu.',
        isCorrect: false,
      },
      {
        textVi: 'Nguy cơ đình công đường sắt cận kề khi đàm phán lâm vào bế tắc.',
        isCorrect: true,
      },
      {
        textVi: 'Cuộc đình công đường sắt đã kết thúc sau khi hai bên đạt thỏa thuận.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'rail', keep: true },
      { text: 'strike', keep: true },
      { text: 'looms', keep: true },
      { text: 'as', keep: true },
      { text: 'wage', keep: false },
      { text: 'talks', keep: true },
      { text: 'completely', keep: false },
      { text: 'stall', keep: true },
    ],
  },
  {
    id: 'hl-08',
    section: 'World',
    cefrLevel: 'B2',
    headline: 'Ministers clash over border rules',
    newsroomKeyword: { word: 'clash', meaningVi: 'tranh cãi gay gắt, bất đồng (= argue strongly)' },
    literalJokeVi:
      'Tưởng hai bộ trưởng mặc áo lệch màu đụng nhau hay cầm kiếm đấu nhau ngoài biên giới ⚔️.',
    realMeaningVi:
      'Các bộ trưởng xảy ra bất đồng gay gắt xoay quanh các quy định về biên giới.',
    expandedEnglish:
      'Government ministers have clashed fiercely over the new border regulations.',
    compressedRules: [
      '"Clash" tạo cảm giác kịch tính và ngắn hơn nhiều so với "strongly disagree".',
      'Thay "regulations" dài 11 chữ bằng "rules" chỉ 5 chữ.',
    ],
    choices: [
      {
        textVi: 'Các bộ trưởng đồng thuận hoàn toàn về quy định biên giới mới.',
        isCorrect: false,
      },
      {
        textVi: 'Các bộ trưởng xảy ra bất đồng gay gắt về quy định biên giới.',
        isCorrect: true,
      },
      {
        textVi: 'Hai đoàn xe của bộ trưởng va chạm gần trạm kiểm soát biên giới.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Senior', keep: false },
      { text: 'ministers', keep: true },
      { text: 'clash', keep: true },
      { text: 'over', keep: true },
      { text: 'the', keep: false },
      { text: 'proposed', keep: false },
      { text: 'border', keep: true },
      { text: 'rules', keep: true },
    ],
  },
  {
    id: 'hl-09',
    section: 'Society',
    cefrLevel: 'B2',
    headline: 'Schools seek to curb phone use',
    newsroomKeyword: { word: 'curb', meaningVi: 'kiềm chế, hạn chế (= restrict/control)' },
    literalJokeVi:
      'Tưởng: "Trường học tìm cách đẩy điện thoại ra lề đường (curb)" 📱🛣️.',
    realMeaningVi:
      'Các trường học đang tìm cách hạn chế việc học sinh sử dụng điện thoại.',
    expandedEnglish:
      'Schools are seeking ways to restrict students from using mobile phones.',
    compressedRules: [
      'Động từ "curb" (4 chữ) là từ ruột của báo chí để chỉ "kiểm soát/hạn chế điều tiêu cực".',
      'Lược chủ thể dễ hiểu (students) và rút "mobile phones" thành "phone use".',
    ],
    choices: [
      {
        textVi: 'Các trường học muốn trang bị thêm điện thoại cho học sinh.',
        isCorrect: false,
      },
      {
        textVi: 'Các trường học đang tìm cách hạn chế việc sử dụng điện thoại.',
        isCorrect: true,
      },
      {
        textVi: 'Trường học sửa lại vỉa hè để học sinh đi bộ an toàn hơn.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Many', keep: false },
      { text: 'schools', keep: true },
      { text: 'seek', keep: true },
      { text: 'to', keep: true },
      { text: 'curb', keep: true },
      { text: 'student', keep: false },
      { text: 'phone', keep: true },
      { text: 'use', keep: true },
      { text: 'in', keep: false },
      { text: 'class', keep: false },
    ],
  },
  {
    id: 'hl-10',
    section: 'Economy',
    cefrLevel: 'C1',
    headline: 'Airline launches $2bn takeover bid',
    newsroomKeyword: { word: 'bid', meaningVi: 'nỗ lực mua lại / đề nghị thầu (= attempt/offer)' },
    literalJokeVi:
      'Nghe như hãng bay vừa phóng tên lửa đi đấu giá món đồ cổ trị giá 2 tỷ đô 🚀.',
    realMeaningVi:
      'Một hãng hàng không vừa chính thức phát động thương vụ hỏi mua lại trị giá 2 tỷ USD.',
    expandedEnglish:
      'A major airline has launched a $2 billion bid to take over a rival company.',
    compressedRules: [
      '"Bid" dùng rất rộng trên báo: vừa là "đề nghị mua lại", vừa là "nỗ lực làm gì".',
      'Nén "billion" thành "bn" và bỏ mạo từ "A".',
    ],
    choices: [
      {
        textVi: 'Hãng hàng không phát động thương vụ đề nghị mua lại trị giá 2 tỷ USD.',
        isCorrect: true,
      },
      {
        textVi: 'Hãng hàng không bị phạt 2 tỷ USD vì chậm chuyến hàng loạt.',
        isCorrect: false,
      },
      {
        textVi: 'Hãng hàng không bán đấu giá máy bay cũ lấy 2 tỷ USD.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'major', keep: false },
      { text: 'airline', keep: true },
      { text: 'launches', keep: true },
      { text: '$2bn', keep: true },
      { text: 'takeover', keep: true },
      { text: 'bid', keep: true },
      { text: 'for', keep: false },
      { text: 'rival', keep: false },
    ],
  },
  {
    id: 'hl-11',
    section: 'Tech',
    cefrLevel: 'C1',
    headline: 'Streaming giant axes 500 studio jobs',
    newsroomKeyword: { word: 'axe', meaningVi: 'cắt giảm mạnh tay, khai tử (= cut/cancel)' },
    literalJokeVi:
      'Nghe giật mình tưởng ông khổng lồ vác 500 chiếc rìu chạy vào trường quay 🪓🎬.',
    realMeaningVi:
      'Ông lớn phát trực tuyến vừa mạnh tay cắt giảm 500 vị trí việc làm tại hãng phim.',
    expandedEnglish:
      'The streaming giant has eliminated 500 jobs at its production studio.',
    compressedRules: [
      'Động từ báo chí "axe" (3 chữ) mạnh và gọn hơn rất nhiều so với "eliminate / cancel / dismiss".',
      'Hiện tại đơn "axes" tường thuật hành động vừa diễn ra.',
    ],
    choices: [
      {
        textVi: 'Nền tảng phát trực tuyến tuyển thêm 500 nhân sự làm phim hành động.',
        isCorrect: false,
      },
      {
        textVi: 'Ông lớn phát trực tuyến mạnh tay cắt giảm 500 việc làm tại hãng phim.',
        isCorrect: true,
      },
      {
        textVi: 'Hãng phim mua 500 đạo cụ thời trung cổ cho loạt phim mới.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'streaming', keep: true },
      { text: 'giant', keep: true },
      { text: 'axes', keep: true },
      { text: 'over', keep: false },
      { text: '500', keep: true },
      { text: 'studio', keep: true },
      { text: 'jobs', keep: true },
      { text: 'this', keep: false },
      { text: 'week', keep: false },
    ],
  },
  {
    id: 'hl-12',
    section: 'Economy',
    cefrLevel: 'B2',
    headline: 'Automaker eyes battery plant in Asia',
    newsroomKeyword: { word: 'eye', meaningVi: 'đang nhắm tới, cân nhắc (= consider/target)' },
    literalJokeVi:
      'Tưởng: "Hãng xe đứng trợn mắt nhìn chằm chằm cái cây pin ở châu Á" 👀🔋🌱.',
    realMeaningVi:
      'Hãng sản xuất ô tô đang nhắm tới việc xây dựng một nhà máy sản xuất pin tại châu Á.',
    expandedEnglish:
      'The automaker is considering building a new battery factory in Asia.',
    compressedRules: [
      'Động từ "eye" (3 chữ) thay cho "consider / have its sights on".',
      '"Plant" trong báo kinh tế luôn là "nhà máy", không phải "cây cối".',
    ],
    choices: [
      {
        textVi: 'Hãng xe đang cân nhắc đặt nhà máy sản xuất pin tại châu Á.',
        isCorrect: true,
      },
      {
        textVi: 'Hãng xe đóng cửa nhà máy pin cuối cùng ở khu vực châu Á.',
        isCorrect: false,
      },
      {
        textVi: 'Hãng xe nghiên cứu công nghệ nhận diện mắt người lái tại châu Á.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'automaker', keep: true },
      { text: 'eyes', keep: true },
      { text: 'a', keep: false },
      { text: 'new', keep: false },
      { text: 'battery', keep: true },
      { text: 'plant', keep: true },
      { text: 'in', keep: true },
      { text: 'Asia', keep: true },
    ],
  },
  {
    id: 'hl-13',
    section: 'Culture',
    cefrLevel: 'C1',
    headline: 'Museum hit by ticket price row',
    newsroomKeyword: { word: 'row', meaningVi: 'vụ tranh cãi nảy lửa (/raʊ/, không phải hàng ghế)' },
    literalJokeVi:
      'Dịch "row" thành "hàng ghế" hay "chèo thuyền": "Bảo tàng bị hàng giá vé đập trúng" 🚣‍♂️🎟️.',
    realMeaningVi:
      'Bảo tàng đang hứng chịu một cuộc tranh cãi gay gắt liên quan đến giá vé.',
    expandedEnglish:
      'The museum has been hit by an angry public dispute over its ticket prices.',
    compressedRules: [
      'Trong báo Anh (UK), danh từ "row" (/raʊ/) nghĩa là "cuộc tranh cãi ồn ào" (khác hoàn toàn "row" /roʊ/ = hàng ngang).',
      'Lược trợ động từ bị động: "has been hit" → "hit" (V3 đứng ngay sau chủ ngữ).',
    ],
    choices: [
      {
        textVi: 'Khách xếp hàng dài trước bảo tàng để mua vé giảm giá.',
        isCorrect: false,
      },
      {
        textVi: 'Bảo tàng đang vướng vào cuộc tranh cãi gay gắt về giá vé.',
        isCorrect: true,
      },
      {
        textVi: 'Bảo tàng khai trương triển lãm về nghệ thuật chèo thuyền cổ.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'National', keep: false },
      { text: 'museum', keep: true },
      { text: 'is', keep: false },
      { text: 'hit', keep: true },
      { text: 'by', keep: true },
      { text: 'a', keep: false },
      { text: 'ticket', keep: true },
      { text: 'price', keep: true },
      { text: 'row', keep: true },
    ],
  },
  {
    id: 'hl-14',
    section: 'Climate',
    cefrLevel: 'B1',
    headline: 'Storm leaves 50,000 without power',
    newsroomKeyword: { word: 'leaves ... without', meaningVi: 'khiến ... rơi vào cảnh mất điện' },
    literalJokeVi:
      'Nghe như cơn bão có ý thức: "Cơn bão bỏ đi, để lại 50.000 người không có quyền lực" 🌪️.',
    realMeaningVi:
      'Trận bão đã khiến 50.000 hộ dân/người bị mất điện.',
    expandedEnglish:
      'A severe storm has left 50,000 residents without electricity.',
    compressedRules: [
      '"Power" trên báo ngắn hơn "electricity" và mang nghĩa "nguồn điện".',
      'Lược danh từ "residents / homes" sau con số 50,000 vì ngữ cảnh đã rõ.',
    ],
    choices: [
      {
        textVi: 'Trận bão khiến 50.000 người/hộ rơi vào cảnh mất điện.',
        isCorrect: true,
      },
      {
        textVi: 'Trận bão làm 50.000 quan chức mất quyền điều hành.',
        isCorrect: false,
      },
      {
        textVi: 'Điện lực khôi phục nguồn điện cho 50.000 hộ trước khi bão tới.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'severe', keep: false },
      { text: 'storm', keep: true },
      { text: 'leaves', keep: true },
      { text: '50,000', keep: true },
      { text: 'residents', keep: false },
      { text: 'without', keep: true },
      { text: 'power', keep: true },
      { text: 'overnight', keep: false },
    ],
  },
  {
    id: 'hl-15',
    section: 'Tech',
    cefrLevel: 'B2',
    headline: 'Watchdog probes app data leak',
    newsroomKeyword: { word: 'watchdog / probe', meaningVi: 'cơ quan giám sát / điều tra' },
    literalJokeVi:
      'Nghe như phim hoạt hình: "Con chó giữ nhà chọc ngoáy vào vết rò rỉ nước của ứng dụng" 🐶💧.',
    realMeaningVi:
      'Cơ quan giám sát quản lý đang mở cuộc điều tra vụ rò rỉ dữ liệu của ứng dụng.',
    expandedEnglish:
      'The regulatory watchdog is investigating a major mobile app data leak.',
    compressedRules: [
      '"Watchdog" = cơ quan giám sát/thanh tra độc lập; "probe" = investigate (điều tra).',
      'Chồng danh từ "app data leak" thay cho "the leak of data from the app".',
    ],
    choices: [
      {
        textVi: 'Cơ quan giám sát đang điều tra vụ rò rỉ dữ liệu của ứng dụng.',
        isCorrect: true,
      },
      {
        textVi: 'Ứng dụng theo dõi thú cưng vừa ra mắt tính năng chống nước.',
        isCorrect: false,
      },
      {
        textVi: 'Cơ quan giám sát khẳng định ứng dụng không hề bị rò rỉ dữ liệu.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'privacy', keep: false },
      { text: 'watchdog', keep: true },
      { text: 'probes', keep: true },
      { text: 'a', keep: false },
      { text: 'major', keep: false },
      { text: 'app', keep: true },
      { text: 'data', keep: true },
      { text: 'leak', keep: true },
    ],
  },
  {
    id: 'hl-16',
    section: 'Economy',
    cefrLevel: 'B2',
    headline: 'Housing sales slump to five-year low',
    newsroomKeyword: { word: 'slump', meaningVi: 'lao dốc mạnh, sụt giảm sâu (= drop sharply)' },
    literalJokeVi:
      'Nghe như mấy ngôi nhà mệt quá ngồi thụp xuống ghế suốt 5 năm 🏠😴.',
    realMeaningVi:
      'Doanh số bán nhà lao dốc xuống mức thấp nhất trong vòng 5 năm qua.',
    expandedEnglish:
      'Housing sales have fallen sharply to their lowest level in five years.',
    compressedRules: [
      '"Slump" mô tả sự sụt giảm mạnh và đột ngột trên biểu đồ kinh tế.',
      'Nén "their lowest level in five years" thành cụm tính-danh từ "five-year low".',
    ],
    choices: [
      {
        textVi: 'Giá nhà tăng vọt lên mức kỷ lục trong 5 năm gần đây.',
        isCorrect: false,
      },
      {
        textVi: 'Doanh số bán nhà lao dốc xuống mức thấp nhất trong 5 năm.',
        isCorrect: true,
      },
      {
        textVi: 'Chính phủ gia hạn gói vay mua nhà lên thời hạn 5 năm.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'National', keep: false },
      { text: 'housing', keep: true },
      { text: 'sales', keep: true },
      { text: 'slump', keep: true },
      { text: 'to', keep: true },
      { text: 'a', keep: false },
      { text: 'five-year', keep: true },
      { text: 'low', keep: true },
    ],
  },
  {
    id: 'hl-17',
    section: 'Climate',
    cefrLevel: 'B1',
    headline: 'Solar power output soars in Europe',
    newsroomKeyword: { word: 'soar', meaningVi: 'tăng vọt mạnh mẽ (= rise rapidly)' },
    literalJokeVi:
      'Tưởng mấy tấm pin năng lượng mặt trời mọc cánh bay vút lên bầu trời châu Âu 🦅☀️.',
    realMeaningVi:
      'Sản lượng điện mặt trời tại châu Âu tăng vọt ấn tượng.',
    expandedEnglish:
      'Solar power output has increased dramatically across Europe this summer.',
    compressedRules: [
      '"Soar" (tăng vút lên như chim bay) là cặp đối lập quen thuộc với "slump" trong báo kinh tế - năng lượng.',
      'Lược trạng từ "dramatically" và mốc thời gian "this summer".',
    ],
    choices: [
      {
        textVi: 'Sản lượng điện mặt trời tại châu Âu tăng vọt mạnh mẽ.',
        isCorrect: true,
      },
      {
        textVi: 'Chi phí lắp đặt điện mặt trời tại châu Âu bị cắt giảm một nửa.',
        isCorrect: false,
      },
      {
        textVi: 'Châu Âu tạm dừng các dự án điện mặt trời do thiếu nắng.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Clean', keep: false },
      { text: 'solar', keep: true },
      { text: 'power', keep: true },
      { text: 'output', keep: true },
      { text: 'soars', keep: true },
      { text: 'across', keep: false },
      { text: 'in', keep: true },
      { text: 'Europe', keep: true },
    ],
  },
  {
    id: 'hl-18',
    section: 'Society',
    cefrLevel: 'B2',
    headline: 'Hospital chief quizzed over wait times',
    newsroomKeyword: { word: 'quizzed', meaningVi: 'bị chất vấn / thẩm vấn (= questioned)' },
    literalJokeVi:
      'Nghe vui tai như giám đốc bệnh viện đang ngồi chơi đố vui có thưởng về đồng hồ bấm giờ 🎤⏱️.',
    realMeaningVi:
      'Giám đốc bệnh viện bị chất vấn gay gắt về thời gian bệnh nhân phải chờ đợi quá lâu.',
    expandedEnglish:
      'The hospital chief was formally questioned about long patient wait times.',
    compressedRules: [
      'Trong Headlinese, "quiz" không phải chơi đố vui mà là "chất vấn/thẩm vấn".',
      'Rút gọn bị động "was questioned" → phân từ "quizzed" đứng ngay sau chủ ngữ.',
    ],
    choices: [
      {
        textVi: 'Giám đốc bệnh viện tổ chức cuộc thi đố vui cho bệnh nhân đang chờ khám.',
        isCorrect: false,
      },
      {
        textVi: 'Giám đốc bệnh viện bị chất vấn về thời gian chờ khám kéo dài.',
        isCorrect: true,
      },
      {
        textVi: 'Bệnh viện rút ngắn một nửa thời gian chờ nhờ ứng dụng đặt lịch.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'hospital', keep: true },
      { text: 'chief', keep: true },
      { text: 'was', keep: false },
      { text: 'quizzed', keep: true },
      { text: 'over', keep: true },
      { text: 'long', keep: false },
      { text: 'wait', keep: true },
      { text: 'times', keep: true },
    ],
  },
  {
    id: 'hl-19',
    section: 'Culture',
    cefrLevel: 'B1',
    headline: 'Rare painting found in attic sold',
    newsroomKeyword: { word: 'found ... sold', meaningVi: 'bị động rút gọn (was found / has been sold)' },
    literalJokeVi:
      'Nếu không biết bị động rút gọn dễ đọc nhầm: "Bức tranh hiếm tự đi tìm gác mái rồi bán nó" 🖼️.',
    realMeaningVi:
      'Bức tranh quý hiếm được tìm thấy trên gác mái vừa được bán đi.',
    expandedEnglish:
      'A rare painting that was found in an attic has been sold at auction.',
    compressedRules: [
      'Lược bỏ toàn bộ mệnh đề quan hệ và trợ động từ bị động: "that was found" → "found", "has been sold" → "sold".',
      'Lược mạo từ "A" và "an".',
    ],
    choices: [
      {
        textVi: 'Bức tranh quý tìm thấy trên gác mái vừa được bán đi.',
        isCorrect: true,
      },
      {
        textVi: 'Chủ nhà từ chối bán bức tranh quý vừa tìm thấy trên gác mái.',
        isCorrect: false,
      },
      {
        textVi: 'Một bức tranh quý vừa bị đánh cắp khỏi gác mái bảo tàng.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'rare', keep: true },
      { text: 'painting', keep: true },
      { text: 'that', keep: false },
      { text: 'was', keep: false },
      { text: 'found', keep: true },
      { text: 'in', keep: true },
      { text: 'an', keep: false },
      { text: 'attic', keep: true },
      { text: 'sold', keep: true },
    ],
  },
  {
    id: 'hl-20',
    section: 'Tech',
    cefrLevel: 'B2',
    headline: 'Chip maker pledges $5bn green fund',
    newsroomKeyword: { word: 'pledge', meaningVi: 'cam kết đóng góp/tài trợ (= commit)' },
    literalJokeVi:
      'Dịch "chip" thành khoai tây chiên: "Hãng khoai tây chiên hứa tặng quỹ màu xanh 5 tỷ đô" 🍟💚.',
    realMeaningVi:
      'Hãng sản xuất chip bán dẫn cam kết lập quỹ phát triển xanh trị giá 5 tỷ USD.',
    expandedEnglish:
      'The semiconductor chip maker has pledged $5 billion to a green sustainability fund.',
    compressedRules: [
      '"Pledge" dùng rất nhiều trong tin tài trợ, cam kết ngân sách hoặc môi trường.',
      '"Green" trên báo kinh tế là tính từ ngắn gọn chỉ "thân thiện môi trường / bền vững".',
    ],
    choices: [
      {
        textVi: 'Hãng sản xuất chip cam kết lập quỹ phát triển xanh trị giá 5 tỷ USD.',
        isCorrect: true,
      },
      {
        textVi: 'Hãng khoai tây chiên đầu tư 5 tỷ USD mở trang trại rau xanh.',
        isCorrect: false,
      },
      {
        textVi: 'Hãng sản xuất chip rút 5 tỷ USD khỏi các dự án năng lượng sạch.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Leading', keep: false },
      { text: 'chip', keep: true },
      { text: 'maker', keep: true },
      { text: 'pledges', keep: true },
      { text: '$5bn', keep: true },
      { text: 'for', keep: false },
      { text: 'a', keep: false },
      { text: 'green', keep: true },
      { text: 'fund', keep: true },
    ],
  },
  {
    id: 'hl-21',
    section: 'Society',
    cefrLevel: 'B2',
    headline: 'New parking fees spark driver anger',
    newsroomKeyword: { word: 'spark', meaningVi: 'châm ngòi, làm bùng phát (= trigger/provoke)' },
    literalJokeVi:
      'Nghe như biển báo thu phí đỗ xe tự bắn tia lửa điện trúng tài xế ⚡🚗.',
    realMeaningVi:
      'Mức phí đỗ xe mới đã làm bùng phát làn sóng bức xúc từ giới tài xế.',
    expandedEnglish:
      'The new city parking fees have triggered widespread anger among drivers.',
    compressedRules: [
      'Động từ "spark" (tia lửa → châm ngòi) ngắn gọn và giàu hình ảnh hơn "cause / trigger".',
      'Ghép danh từ "driver anger" thay cho "anger among drivers".',
    ],
    choices: [
      {
        textVi: 'Tài xế hoan nghênh mức phí đỗ xe mới vì giúp giảm kẹt xe.',
        isCorrect: false,
      },
      {
        textVi: 'Mức phí đỗ xe mới làm bùng phát sự phẫn nộ trong giới tài xế.',
        isCorrect: true,
      },
      {
        textVi: 'Trạm sạc xe điện tại bãi đỗ gặp sự cố phát ra tia lửa.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'new', keep: true },
      { text: 'parking', keep: true },
      { text: 'fees', keep: true },
      { text: 'spark', keep: true },
      { text: 'widespread', keep: false },
      { text: 'driver', keep: true },
      { text: 'anger', keep: true },
    ],
  },
  {
    id: 'hl-22',
    section: 'World',
    cefrLevel: 'C1',
    headline: 'Flood aid package cleared by senate',
    newsroomKeyword: { word: 'cleared', meaningVi: 'được thông qua, phê duyệt (= approved)' },
    literalJokeVi:
      'Dịch "cleared" thành "dọn sạch": "Thượng viện dọn sạch mất gói cứu trợ lũ lụt" 🧹?!',
    realMeaningVi:
      'Gói viện trợ khắc phục lũ lụt đã được Thượng viện chính thức phê duyệt.',
    expandedEnglish:
      'An emergency flood aid package has been approved by the Senate.',
    compressedRules: [
      '"Clear" trong chính trị/pháp lý nghĩa là "cho phép thông qua / dỡ bỏ rào cản phê duyệt".',
      'Lược trợ động từ "has been" và chồng danh từ "flood aid package".',
    ],
    choices: [
      {
        textVi: 'Thượng viện hủy bỏ gói cứu trợ lũ lụt vì thiếu ngân sách.',
        isCorrect: false,
      },
      {
        textVi: 'Gói cứu trợ lũ lụt đã được Thượng viện chính thức phê duyệt.',
        isCorrect: true,
      },
      {
        textVi: 'Thượng viện điều động lực lượng dọn sạch bùn đất sau lũ.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Emergency', keep: false },
      { text: 'flood', keep: true },
      { text: 'aid', keep: true },
      { text: 'package', keep: true },
      { text: 'is', keep: false },
      { text: 'cleared', keep: true },
      { text: 'by', keep: true },
      { text: 'the', keep: false },
      { text: 'senate', keep: true },
    ],
  },
  {
    id: 'hl-23',
    section: 'Economy',
    cefrLevel: 'C1',
    headline: 'Coffee chain trims store expansion plans',
    newsroomKeyword: { word: 'trim', meaningVi: 'thu hẹp, cắt giảm nhẹ (= scale back)' },
    literalJokeVi:
      'Tưởng chuỗi cà phê cầm kéo tỉa tóc gọn gàng cho bản vẽ cửa hàng ✂️☕.',
    realMeaningVi:
      'Chuỗi cà phê quyết định thu hẹp kế hoạch mở rộng hệ thống cửa hàng.',
    expandedEnglish:
      'The coffee chain is scaling back its ambitious plans to open new stores.',
    compressedRules: [
      '"Trim" (tỉa bớt) nhẹ nhàng hơn "axe" (khai tử), thường dùng khi doanh nghiệp giảm quy mô kế hoạch.',
      'Chồng danh từ "store expansion plans" thay cho "plans for expanding stores".',
    ],
    choices: [
      {
        textVi: 'Chuỗi cà phê thu hẹp kế hoạch mở rộng hệ thống cửa hàng.',
        isCorrect: true,
      },
      {
        textVi: 'Chuỗi cà phê tăng gấp đôi tốc độ mở chi nhánh mới trong năm nay.',
        isCorrect: false,
      },
      {
        textVi: 'Chuỗi cà phê mở thêm dịch vụ cắt tỉa cây cảnh trong quán.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'coffee', keep: true },
      { text: 'chain', keep: true },
      { text: 'trims', keep: true },
      { text: 'its', keep: false },
      { text: 'store', keep: true },
      { text: 'expansion', keep: true },
      { text: 'plans', keep: true },
    ],
  },
  {
    id: 'hl-24',
    section: 'Culture',
    cefrLevel: 'B2',
    headline: 'Bookshop boom defies digital shift',
    newsroomKeyword: { word: 'boom / defy', meaningVi: 'sự bùng nổ / đi ngược lại xu thế' },
    literalJokeVi:
      'Nghe như hiệu sách phát nổ cái "bùm" thách thức nút Shift trên bàn phím 💥⌨️.',
    realMeaningVi:
      'Làn sóng bùng nổ các hiệu sách giấy đang đi ngược lại xu hướng chuyển dịch số.',
    expandedEnglish:
      'A boom in independent bookshops is defying the wider shift toward digital reading.',
    compressedRules: [
      '"Boom" (4 chữ) = giai đoạn tăng trưởng bùng nổ.',
      '"Defy" (bất chấp / đi ngược lại) rất hay dùng khi thực tế ngược với dự đoán.',
    ],
    choices: [
      {
        textVi: 'Nhiều hiệu sách giấy phải đóng cửa vì độc giả chuyển sang đọc sách điện tử.',
        isCorrect: false,
      },
      {
        textVi: 'Sự bùng nổ của hiệu sách giấy đang đi ngược lại xu hướng số hóa.',
        isCorrect: true,
      },
      {
        textVi: 'Các hiệu sách đồng loạt chuyển sang bán sách điện tử 100%.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'bookshop', keep: true },
      { text: 'boom', keep: true },
      { text: 'defies', keep: true },
      { text: 'the', keep: false },
      { text: 'wider', keep: false },
      { text: 'digital', keep: true },
      { text: 'shift', keep: true },
    ],
  },
  {
    id: 'hl-25',
    section: 'World',
    cefrLevel: 'B2',
    headline: 'Envoys in last-ditch truce push',
    newsroomKeyword: { word: 'last-ditch / push', meaningVi: 'nỗ lực giờ chót / chiến dịch thúc đẩy' },
    literalJokeVi:
      'Dịch đen nghe kỳ cục: "Các đặc phái viên đứng trong cái rãnh cuối cùng đẩy nhau" 🕳️.',
    realMeaningVi:
      'Các đặc phái viên đang thực hiện nỗ lực vào phút chót nhằm thúc đẩy thỏa thuận ngừng bắn.',
    expandedEnglish:
      'Diplomatic envoys are making a final desperate attempt to secure a truce.',
    compressedRules: [
      'Lược hẳn động từ "to be" (are) — tiêu đề chỉ gồm chủ ngữ + cụm giới từ "in ... push".',
      '"Last-ditch" = nỗ lực cuối cùng trước hạn chót; "push" (danh từ) = nỗ lực thúc đẩy.',
    ],
    choices: [
      {
        textVi: 'Các đặc phái viên đang thực hiện nỗ lực phút chót để đạt thỏa thuận ngừng bắn.',
        isCorrect: true,
      },
      {
        textVi: 'Các đặc phái viên quyết định rời khỏi bàn đàm phán sớm hơn dự kiến.',
        isCorrect: false,
      },
      {
        textVi: 'Hai bên đã ký hiệp ước hòa bình lâu dài từ tuần trước.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Senior', keep: false },
      { text: 'envoys', keep: true },
      { text: 'are', keep: false },
      { text: 'in', keep: true },
      { text: 'a', keep: false },
      { text: 'last-ditch', keep: true },
      { text: 'truce', keep: true },
      { text: 'push', keep: true },
    ],
  },
  {
    id: 'hl-26',
    section: 'Tech',
    cefrLevel: 'B2',
    headline: 'City to trial driverless night buses',
    newsroomKeyword: { word: 'trial', meaningVi: 'chạy thử nghiệm (động từ báo chí)' },
    literalJokeVi:
      'Dịch "trial" là "xét xử": "Thành phố đưa xe buýt đêm không người lái ra tòa xét xử" ⚖️🚌.',
    realMeaningVi:
      'Thành phố sắp triển khai chạy thử nghiệm tuyến xe buýt đêm tự lái.',
    expandedEnglish:
      'The city is going to test driverless night buses on selected routes.',
    compressedRules: [
      '"to + V" (to trial) diễn tả kế hoạch tương lai gần.',
      '"Trial" được dùng như một động từ (thử nghiệm) rất phổ biến ở báo chí Anh-Úc.',
    ],
    choices: [
      {
        textVi: 'Thành phố sắp chạy thử nghiệm xe buýt đêm tự lái.',
        isCorrect: true,
      },
      {
        textVi: 'Xe buýt tự lái bị kiện ra tòa vì chạy quá tốc độ ban đêm.',
        isCorrect: false,
      },
      {
        textVi: 'Thành phố ngừng toàn bộ tuyến xe buýt đêm để tiết kiệm ngân sách.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'The', keep: false },
      { text: 'city', keep: true },
      { text: 'will', keep: false },
      { text: 'to', keep: true },
      { text: 'trial', keep: true },
      { text: 'driverless', keep: true },
      { text: 'night', keep: true },
      { text: 'buses', keep: true },
      { text: 'soon', keep: false },
    ],
  },
  {
    id: 'hl-27',
    section: 'Economy',
    cefrLevel: 'C1',
    headline: 'Fuel tax hike sparks haulage outcry',
    newsroomKeyword: { word: 'hike / outcry', meaningVi: 'đợt tăng vọt / làn sóng phản đối dữ dội' },
    literalJokeVi:
      'Nghe như thuế xăng rủ nhau đi leo núi dã ngoại (hike) rồi ai đó đứng khóc ngoài trời 🥾⛽.',
    realMeaningVi:
      'Đợt tăng thuế nhiên liệu đã làm dấy lên làn sóng phản đối dữ dội từ ngành vận tải hàng hóa.',
    expandedEnglish:
      'A sharp rise in fuel taxes has provoked a loud protest from the haulage industry.',
    compressedRules: [
      '"Hike" trên báo kinh tế nghĩa là "đợt tăng mạnh về giá/thuế/lãi suất", không phải đi bộ leo núi.',
      '"Outcry" = phản ứng phản đối dữ dội của công chúng hoặc một ngành nghề.',
    ],
    choices: [
      {
        textVi: 'Ngành vận tải được miễn thuế nhiên liệu cho các chuyến đường dài.',
        isCorrect: false,
      },
      {
        textVi: 'Đợt tăng thuế nhiên liệu gây ra làn sóng phản đối dữ dội từ ngành vận tải.',
        isCorrect: true,
      },
      {
        textVi: 'Hiệp hội leo núi kêu gọi giảm giá xăng dầu vào dịp cuối tuần.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'A', keep: false },
      { text: 'fuel', keep: true },
      { text: 'tax', keep: true },
      { text: 'hike', keep: true },
      { text: 'sparks', keep: true },
      { text: 'loud', keep: false },
      { text: 'haulage', keep: true },
      { text: 'outcry', keep: true },
    ],
  },
  {
    id: 'hl-28',
    section: 'Climate',
    cefrLevel: 'B2',
    headline: 'Heatwave forces early harvest across Spain',
    newsroomKeyword: { word: 'forces', meaningVi: 'buộc phải (hiện tại đơn mô tả kết quả hiện tại)' },
    literalJokeVi:
      'Nghe như cơn sóng nóng có cánh tay cầm liềm ép nông dân đi gặt sớm 🌾🔥.',
    realMeaningVi:
      'Đợt nắng nóng gay gắt buộc nông dân khắp Tây Ban Nha phải thu hoạch mùa màng sớm hơn dự kiến.',
    expandedEnglish:
      'An intense heatwave has forced farmers across Spain to harvest crops earlier than usual.',
    compressedRules: [
      'Lược tân ngữ dễ đoán ("farmers") và chuyển động từ thành danh từ ("early harvest").',
      'Hiện tại đơn "forces" thay cho "has forced".',
    ],
    choices: [
      {
        textVi: 'Đợt nắng nóng buộc nông dân khắp Tây Ban Nha phải thu hoạch sớm.',
        isCorrect: true,
      },
      {
        textVi: 'Nông dân Tây Ban Nha hoãn vụ thu hoạch vì trời mưa kéo dài.',
        isCorrect: false,
      },
      {
        textVi: 'Tây Ban Nha tổ chức lễ hội mùa gặt sớm để thu hút du khách.',
        isCorrect: false,
      },
    ],
    editorTokens: [
      { text: 'Intense', keep: false },
      { text: 'heatwave', keep: true },
      { text: 'forces', keep: true },
      { text: 'an', keep: false },
      { text: 'early', keep: true },
      { text: 'harvest', keep: true },
      { text: 'across', keep: true },
      { text: 'Spain', keep: true },
    ],
  },
];

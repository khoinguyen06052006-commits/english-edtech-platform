export type RealiaCategory = 'menus' | 'medicine_care' | 'signs' | 'housing_jobs';

export interface RealiaHotspot {
  id: string;
  label: string;
  subLabel?: string;
  meaningVi: string;
  ukUsContrastVi?: string;
  exampleEn: string;
}

export interface RealiaDocumentItem {
  id: string;
  category: RealiaCategory;
  title: string;
  subtitleVi: string;
  regionTag: 'UK' | 'US' | 'UK / US';
  artworkType:
    | 'menu-course'
    | 'menu-dietary'
    | 'menu-steak'
    | 'menu-bill'
    | 'med-bottle'
    | 'med-warning'
    | 'food-dates'
    | 'care-wash'
    | 'care-iron'
    | 'sign-road'
    | 'sign-tube'
    | 'sign-diversion'
    | 'sign-notice'
    | 'ad-rental'
    | 'ad-property'
    | 'ad-job'
    | 'ad-contract';
  hotspots: RealiaHotspot[];
}

export interface RealiaFieldQuizQuestion {
  id: string;
  category: RealiaCategory;
  scenarioVi: string;
  documentSnippet: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationVi: string;
}

export const REALIA_CATEGORY_META: Record<
  RealiaCategory,
  { labelVi: string; emoji: string; badgeClass: string }
> = {
  menus: {
    labelVi: 'Thực đơn nhà hàng',
    emoji: '🍽️',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200',
  },
  medicine_care: {
    labelVi: 'Nhãn thuốc & Tem giặt ủi',
    emoji: '💊',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  signs: {
    labelVi: 'Biển báo đường phố & Ga tàu',
    emoji: '🚧',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200',
  },
  housing_jobs: {
    labelVi: 'Tin thuê nhà & Tuyển dụng',
    emoji: '🏠',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200',
  },
};

export const REALIA_DOCUMENTS: RealiaDocumentItem[] = [
  // === 1. MENUS (4 cards) ===
  {
    id: 'rl-menu-01',
    category: 'menus',
    title: 'Bistro Menu · Starters, Entrée & Puddings',
    subtitleVi: 'Phân biệt tên các phần món ăn & cái bẫy "Entrée" Anh–Mỹ',
    regionTag: 'UK / US',
    artworkType: 'menu-course',
    hotspots: [
      {
        id: 'hs-starters',
        label: 'Starters / Appetizers',
        meaningVi: 'Món khai vị nhẹ đầu bữa (súp, salad, bánh mì tỏi).',
        ukUsContrastVi: 'UK thường gọi "Starters"; US chuộng gọi "Appetizers".',
        exampleEn: 'Shall we share two starters before our main course?',
      },
      {
        id: 'hs-entree',
        label: 'Entrée ⚠️',
        meaningVi: 'MÓN CHÍNH ở Mỹ, nhưng lại là MÓN KHAI VỊ ở Anh/Pháp/Úc!',
        ukUsContrastVi:
          'Bẫy siêu kinh điển: Ở Mỹ "Entrée" = Main course (món chính); ở Anh/Úc/Pháp "Entrée" = Starter (khai vị)!',
        exampleEn: 'In the United States, the salmon is listed under entrees as a main dish.',
      },
      {
        id: 'hs-mains-sides',
        label: 'Mains & Sides',
        meaningVi: 'Mains = món chính; Sides = món ăn kèm gọi thêm (khoai tây, rau nướng).',
        exampleEn: 'Does this main come with any sides, or should we order them separately?',
      },
      {
        id: 'hs-puddings',
        label: 'Puddings (UK) vs Desserts (US)',
        meaningVi: 'Món tráng miệng nói chung (kem, bánh ngọt, bánh táo).',
        ukUsContrastVi:
          'Ở Anh, mục "Puddings" trên thực đơn chỉ TẤT CẢ món tráng miệng (không chỉ bánh pudding mềm!).',
        exampleEn: 'Let us save room for pudding after dinner in London.',
      },
    ],
  },
  {
    id: 'rl-menu-02',
    category: 'menus',
    title: 'Allergy & Dietary Symbols · GF / V / VG / DF',
    subtitleVi: 'Đọc nhanh ký hiệu dị ứng & chế độ ăn kiêng trên thực đơn Tây',
    regionTag: 'UK / US',
    artworkType: 'menu-dietary',
    hotspots: [
      {
        id: 'hs-gf',
        label: 'GF (Gluten-Free)',
        meaningVi: 'Không chứa gluten (an toàn cho người dị ứng lúa mì / bệnh Celiac).',
        exampleEn: 'Could I have the gluten-free pasta instead of regular spaghetti?',
      },
      {
        id: 'hs-v',
        label: 'V (Vegetarian)',
        meaningVi: 'Ăn chay có thể dùng trứng & sữa (không thịt, không cá).',
        ukUsContrastVi: 'Cẩn thận đừng nhầm V (ăn chay thường) với VG (thuần chay 100% thực vật)!',
        exampleEn: 'Every soup marked with a green V is suitable for vegetarians.',
      },
      {
        id: 'hs-vg',
        label: 'VG / VE (Vegan)',
        meaningVi: 'Thuần chay hoàn toàn (không thịt, cá, trứng, sữa, bơ, mật ong).',
        exampleEn: 'Our mushroom risotto is marked VG and made with oat cream.',
      },
      {
        id: 'hs-df-nuts',
        label: 'DF & Contains Nuts',
        meaningVi: 'DF = Dairy-Free (không sữa bò/bơ/phô mai); Nuts = có chứa hạt (đậu phộng/hạnh nhân).',
        exampleEn: 'Please let your server know if you have a nut or dairy allergy.',
      },
    ],
  },
  {
    id: 'rl-menu-03',
    category: 'menus',
    title: 'Steakhouse Grill · Mức Độ Chín Bít Tết',
    subtitleVi: 'Gọi đúng độ chín bít tết không bao giờ bị sống quá hay khô quá',
    regionTag: 'UK / US',
    artworkType: 'menu-steak',
    hotspots: [
      {
        id: 'hs-rare',
        label: 'Rare',
        meaningVi: 'Tái đỏ — bên ngoài xém nhanh, lòng trong còn đỏ mềm và mọng nước (~52°C).',
        exampleEn: 'He prefers his ribeye steak cooked rare.',
      },
      {
        id: 'hs-med-rare',
        label: 'Medium-Rare',
        meaningVi: 'Tái vừa — chuẩn ngon nhất đầu bếp khuyên dùng: lòng hồng ấm, mọng mềm (~57°C).',
        exampleEn: 'I would like the sirloin medium-rare, please.',
      },
      {
        id: 'hs-medium',
        label: 'Medium',
        meaningVi: 'Chín vừa — chỉ còn dải hồng nhạt ở tâm, thịt chắc hơn (~63°C).',
        exampleEn: 'Could you cook my steak medium with peppercorn sauce?',
      },
      {
        id: 'hs-well-done',
        label: 'Well-Done',
        meaningVi: 'Chín kỹ 100% — không còn màu hồng bên trong (~71°C+).',
        exampleEn: 'She always orders her burger well-done.',
      },
    ],
  },
  {
    id: 'rl-menu-04',
    category: 'menus',
    title: 'Restaurant Receipt · Service Charge, Tip & Takeaway',
    subtitleVi: 'Giải mã hóa đơn, đồ miễn phí & văn hóa tiền tip Anh–Mỹ',
    regionTag: 'UK / US',
    artworkType: 'menu-bill',
    hotspots: [
      {
        id: 'hs-service',
        label: 'Optional Service Charge (12.5%)',
        meaningVi: 'Phí phục vụ tự động cộng sẵn vào hóa đơn (rất phổ biến ở London — nếu đã có rồi thì KHÔNG cần tip thêm!).',
        ukUsContrastVi: 'Ở Anh thường cộng sẵn 10–12.5%; ở Mỹ hiếm khi cộng sẵn (trừ nhóm đông) nên khách tự tip 18–20%.',
        exampleEn: 'Is the service charge already included on the bill?',
      },
      {
        id: 'hs-comp',
        label: 'Complimentary',
        meaningVi: 'Miễn phí (do nhà hàng tặng kèm: bánh mì, trà, nước lọc) — KHÔNG phải "khen ngợi" (compliment)!',
        exampleEn: 'Fresh sourdough bread and olive oil are complimentary.',
      },
      {
        id: 'hs-takeaway',
        label: 'Takeaway (UK) / To go (US)',
        meaningVi: 'Gói mang về ăn ngoài quán.',
        ukUsContrastVi: 'Ở Anh nói "takeaway"; ở Mỹ nói "to go" hoặc "takeout" (hộp gói đồ ăn thừa: "doggy bag / to-go box").',
        exampleEn: 'Could I get a flat white to go, please?',
      },
    ],
  },

  // === 2. MEDICINE & CARE LABELS (5 cards) ===
  {
    id: 'rl-med-01',
    category: 'medicine_care',
    title: 'Pharmacy Prescription · Liều Lượng Dùng Thuốc',
    subtitleVi: 'Đọc chuẩn hướng dẫn uống thuốc trên vỏ hộp/lọ thuốc',
    regionTag: 'UK / US',
    artworkType: 'med-bottle',
    hotspots: [
      {
        id: 'hs-dosage',
        label: 'Take 2 tablets twice daily after meals',
        meaningVi: 'Uống 2 viên mỗi lần, ngày 2 lần (tổng 4 viên/ngày), uống sau bữa ăn.',
        exampleEn: 'Take two tablets twice daily after meals with plenty of water.',
      },
      {
        id: 'hs-exceed',
        label: 'Do not exceed stated dose',
        meaningVi: 'Không được uống quá liều lượng đã ghi trên nhãn.',
        exampleEn: 'Never exceed the stated dose within twenty-four hours.',
      },
      {
        id: 'hs-course',
        label: 'Complete the full course',
        meaningVi: 'Uống hết trọn liệu trình (đặc biệt kháng sinh), dù thấy đỡ sớm cũng không tự ý ngưng.',
        exampleEn: 'The doctor told me to complete the full seven-day course.',
      },
    ],
  },
  {
    id: 'rl-med-02',
    category: 'medicine_care',
    title: 'Safety Warnings · Cảnh Báo Tác Dụng Phụ',
    subtitleVi: 'Những dòng cảnh báo sống còn trên hộp thuốc & mỹ phẩm',
    regionTag: 'UK / US',
    artworkType: 'med-warning',
    hotspots: [
      {
        id: 'hs-drowsy',
        label: 'May cause drowsiness',
        meaningVi: 'Có thể gây buồn ngủ (tuyệt đối không lái xe hay vận hành máy móc sau khi uống!).',
        exampleEn: 'This allergy medicine may cause drowsiness — do not drive.',
      },
      {
        id: 'hs-external',
        label: 'For external use only',
        meaningVi: 'Chỉ dùng bôi ngoài da — tuyệt đối không uống hay nhỏ mắt!',
        exampleEn: 'This antiseptic cream is strictly for external use only.',
      },
      {
        id: 'hs-children',
        label: 'Keep out of reach of children',
        meaningVi: 'Để xa tầm với của trẻ em.',
        exampleEn: 'Store all medicine cabinets locked and out of reach of children.',
      },
    ],
  },
  {
    id: 'rl-med-03',
    category: 'medicine_care',
    title: 'Supermarket Dates · Use By vs Best Before',
    subtitleVi: 'Phân biệt hạn AN TOÀN thực phẩm vs hạn CHẤT LƯỢNG ngon nhất',
    regionTag: 'UK / US',
    artworkType: 'food-dates',
    hotspots: [
      {
        id: 'hs-use-by',
        label: 'USE BY (Hạn an toàn!)',
        meaningVi: 'Hạn sử dụng BẮT BUỘC về mặt an toàn (thịt, cá, sữa tươi) — quá ngày này KHÔNG ĐƯỢC ĂN dù nhìn/ngửi vẫn bình thường!',
        exampleEn: 'Never eat raw chicken past its use-by date.',
      },
      {
        id: 'hs-best-before',
        label: 'BEST BEFORE (Hạn ngon nhất)',
        meaningVi: 'Hạn chất lượng hương vị (bánh quy, mì khô, gạo) — quá ngày này vẫn AN TOÀN để ăn, chỉ bớt giòn/thơm một chút.',
        exampleEn: 'These biscuits are past their best-before date, yet still safe to eat.',
      },
    ],
  },
  {
    id: 'rl-care-01',
    category: 'medicine_care',
    title: 'Clothing Care Tag · Giặt, Tẩy & Sấy (ISO SVG)',
    subtitleVi: 'Giải mã biểu tượng giặt ủi để không làm co hỏng áo yêu thích',
    regionTag: 'UK / US',
    artworkType: 'care-wash',
    hotspots: [
      {
        id: 'hs-wash-cold',
        label: 'Wash cold (30°C)',
        meaningVi: 'Giặt nước lạnh tối đa 30°C (tránh co rút và phai màu vải).',
        exampleEn: 'Always wash wool sweaters cold on a gentle cycle.',
      },
      {
        id: 'hs-no-bleach',
        label: 'Do not bleach',
        meaningVi: 'Tam giác gạch chéo = Không dùng thuốc tẩy Javel/clo.',
        exampleEn: 'Check the triangle symbol — do not bleach dark denim.',
      },
      {
        id: 'hs-tumble-low',
        label: 'Tumble dry low',
        meaningVi: 'Hình vuông có vòng tròn 1 chấm = Chỉ sấy máy ở nhiệt độ thấp (gạch chéo = cấm sấy máy!).',
        exampleEn: 'Tumble dry low to prevent your cotton hoodie from shrinking.',
      },
    ],
  },
  {
    id: 'rl-care-02',
    category: 'medicine_care',
    title: 'Delicate Garment Tag · Giặt Khô & Là Ủi',
    subtitleVi: 'Ký hiệu vòng tròn (Dry clean) & bàn là mặt trái vải',
    regionTag: 'UK / US',
    artworkType: 'care-iron',
    hotspots: [
      {
        id: 'hs-dry-clean',
        label: 'Dry clean only',
        meaningVi: 'Biểu tượng hình tròn trơn/chữ P = Chỉ giặt khô ngoài tiệm, không ngâm giặt nước ở nhà!',
        exampleEn: 'My tailored wool blazer is dry clean only.',
      },
      {
        id: 'hs-iron-reverse',
        label: 'Iron on reverse',
        meaningVi: 'Lộn mặt trái áo ra để ủi (tránh làm bóng vải hoặc chảy hình in mặt trước).',
        exampleEn: 'Turn printed T-shirts inside out and iron on reverse.',
      },
    ],
  },

  // === 3. SIGNS (4 cards) ===
  {
    id: 'rl-sign-01',
    category: 'signs',
    title: 'Road Traffic Signs · Give Way, Yield & Keep Clear',
    subtitleVi: 'Biển báo giao thông đường bộ Anh vs Mỹ',
    regionTag: 'UK / US',
    artworkType: 'sign-road',
    hotspots: [
      {
        id: 'hs-give-way',
        label: 'Give Way (UK) / Yield (US)',
        meaningVi: 'Nhường đường cho xe đang đi trên đường ưu tiên phía trước.',
        ukUsContrastVi: 'Anh–Úc ghi "Give Way"; Mỹ–Canada ghi "Yield" (cùng tam giác ngược viền đỏ!).',
        exampleEn: 'Slow down and give way to traffic approaching from the right.',
      },
      {
        id: 'hs-no-overtaking',
        label: 'No Overtaking',
        meaningVi: 'Cấm vượt xe khác trên đoạn đường này (US: "No Passing").',
        exampleEn: 'No overtaking is permitted across the narrow mountain bridge.',
      },
      {
        id: 'hs-keep-clear',
        label: 'Keep Clear',
        meaningVi: 'Giữ lối đi thông thoáng — cấm dừng/đỗ xe chặn cổng, ngã rẽ hoặc cửa thoát hiểm.',
        exampleEn: 'Please keep the emergency exit clear at all times.',
      },
    ],
  },
  {
    id: 'rl-sign-02',
    category: 'signs',
    title: 'London Underground & Rail · Mind the Gap',
    subtitleVi: 'Những biển báo mang tính biểu tượng tại ga tàu điện ngầm',
    regionTag: 'UK',
    artworkType: 'sign-tube',
    hotspots: [
      {
        id: 'hs-mind-gap',
        label: 'Mind the Gap',
        meaningVi: 'Cẩn thận khe hở giữa toa tàu và mép sân ga khi bước lên/xuống!',
        exampleEn: 'Please mind the gap between the train and the platform.',
      },
      {
        id: 'hs-queue-here',
        label: 'Queue Here',
        meaningVi: 'Xếp hàng tại đây (US thường ghi "Line Forms Here").',
        ukUsContrastVi: 'UK dùng "queue" (cả danh từ & động từ); US chuộng "line / wait in line".',
        exampleEn: 'Passengers without a seat reservation should queue here.',
      },
      {
        id: 'hs-mind-head',
        label: 'Mind Your Head',
        meaningVi: 'Cẩn thận đụng đầu (trần thấp, cửa hầm tàu cổ).',
        ukUsContrastVi: 'US thường ghi "Watch Your Head" hoặc "Low Clearance".',
        exampleEn: 'Mind your head as you step down into the historic cellar.',
      },
    ],
  },
  {
    id: 'rl-sign-03',
    category: 'signs',
    title: 'Navigation & Roadworks · Diversion vs Detour',
    subtitleVi: 'Đường vòng tránh thi công & ngõ cụt không thông',
    regionTag: 'UK / US',
    artworkType: 'sign-diversion',
    hotspots: [
      {
        id: 'hs-diversion',
        label: 'Diversion (UK) / Detour (US)',
        meaningVi: 'Đường vòng tạm thời do phía trước đang sửa đường hoặc sự cố.',
        ukUsContrastVi: 'Anh ghi biển vàng "Diversion"; Mỹ ghi biển cam "Detour".',
        exampleEn: 'Follow the yellow diversion signs around the roadworks.',
      },
      {
        id: 'hs-dead-end',
        label: 'No Through Road (UK) / Dead End (US)',
        meaningVi: 'Đường cụt — đi vào không có lối thông sang đường khác.',
        exampleEn: 'The GPS led us straight into a quiet no through road.',
      },
    ],
  },
  {
    id: 'rl-sign-04',
    category: 'signs',
    title: 'Public Notices · Concessions & Out of Order',
    subtitleVi: 'Đọc bảng giá vé bảo tàng và thông báo máy hỏng',
    regionTag: 'UK / US',
    artworkType: 'sign-notice',
    hotspots: [
      {
        id: 'hs-concessions',
        label: 'Concessions (£6)',
        meaningVi: 'Vé giảm giá ưu đãi (cho sinh viên, người cao tuổi, trẻ em) ở Anh — còn ở rạp phim Mỹ "Concessions" lại là quầy bán bắp nước!',
        ukUsContrastVi: 'Cực dễ nhầm: UK "Concessions" = vé ưu đãi; US "Concession stand" = quầy bán đồ ăn nhẹ!',
        exampleEn: 'Tickets are £12 for adults and £6 for concessions with student ID.',
      },
      {
        id: 'hs-out-of-order',
        label: 'Out of Order',
        meaningVi: 'Đang hỏng, tạm ngừng hoạt động (thang máy, máy bán vé, máy ATM).',
        exampleEn: 'Sorry, the ticket machine on Platform 2 is temporarily out of order.',
      },
    ],
  },

  // === 4. HOUSING & JOB ADS (4 cards) ===
  {
    id: 'rl-ad-01',
    category: 'housing_jobs',
    title: 'Flat Rental Ad · PCM, PW, En-suite & Bills',
    subtitleVi: 'Đọc chuẩn tin cho thuê phòng ở Anh/Úc không bị sốc tiền hóa đơn',
    regionTag: 'UK',
    artworkType: 'ad-rental',
    hotspots: [
      {
        id: 'hs-pcm-pw',
        label: '£1,150 PCM (£265 PW)',
        meaningVi: 'PCM = Per Calendar Month (tiền thuê mỗi tháng dương lịch); PW = Per Week (mỗi tuần).',
        ukUsContrastVi: 'Cảnh giác: nhân tiền PW × 52 ÷ 12 mới ra PCM chuẩn (không chỉ nhân 4)!',
        exampleEn: 'The sunlit studio apartment rents for £1,150 PCM.',
      },
      {
        id: 'hs-ensuite',
        label: 'En-suite',
        meaningVi: 'Phòng ngủ có nhà vệ sinh & phòng tắm khép kín riêng bên trong.',
        exampleEn: 'She prefers a double en-suite room rather than sharing a bathroom.',
      },
      {
        id: 'hs-bills',
        label: 'Bills inc. / excl.',
        meaningVi: 'inc. = đã bao gồm điện, nước, Wi-Fi; excl. = CHƯA bao gồm hóa đơn tiện ích.',
        exampleEn: 'Always check whether heating and Wi-Fi bills are included.',
      },
      {
        id: 'hs-furnished',
        label: 'Furnished / Unfurnished',
        meaningVi: 'Furnished = có sẵn giường tủ bàn ghế; Unfurnished = nhà trống không nội thất.',
        exampleEn: 'Most student flats come fully furnished.',
      },
    ],
  },
  {
    id: 'rl-ad-02',
    category: 'housing_jobs',
    title: 'Classifieds & Property · O.N.O. & EPC Rating',
    subtitleVi: 'Mặc cả mua đồ cũ & chỉ số tiết kiệm năng lượng nhà ở',
    regionTag: 'UK',
    artworkType: 'ad-property',
    hotspots: [
      {
        id: 'hs-ono',
        label: '£250 O.N.O.',
        meaningVi: 'Or Nearest Offer = Hoặc mức giá trả gần nhất (cho phép bạn thương lượng/mặc cả!).',
        ukUsContrastVi: 'Mỹ hay viết "O.B.O." (Or Best Offer).',
        exampleEn: 'Selling my road bike for £250 O.N.O. — barely ridden!',
      },
      {
        id: 'hs-epc',
        label: 'EPC Rating: B',
        meaningVi: 'Energy Performance Certificate (A–G): Chứng chỉ hiệu suất năng lượng (càng gần A càng cách nhiệt tốt, ít tốn tiền sưởi!).',
        exampleEn: 'An apartment with EPC rating B stays warm in winter for less.',
      },
    ],
  },
  {
    id: 'rl-ad-03',
    category: 'housing_jobs',
    title: 'Career Listing · Hybrid, OTE & Pro Rata',
    subtitleVi: 'Giải mã thuật ngữ lương thưởng trong JD tuyển dụng quốc tế',
    regionTag: 'UK / US',
    artworkType: 'ad-job',
    hotspots: [
      {
        id: 'hs-hybrid',
        label: 'Hybrid / Remote / On-site',
        meaningVi: 'Hybrid = kết hợp lên văn phòng vài ngày + làm từ xa; Remote = 100% từ xa; On-site = lên văn phòng toàn thời gian.',
        exampleEn: 'This product role is hybrid, with two office days per week.',
      },
      {
        id: 'hs-ote',
        label: '£45,000 OTE',
        meaningVi: 'On-Target Earnings = Tổng thu nhập dự kiến NẾU ĐẠT KPI/hoa hồng (lương cứng thực tế sẽ thấp hơn con số OTE!).',
        exampleEn: 'Make sure you ask how much of the OTE is guaranteed base salary.',
      },
      {
        id: 'hs-prorata',
        label: '£32,000 Pro Rata',
        meaningVi: 'Tính theo tỷ lệ thời gian làm việc thực tế (VD làm part-time 50% giờ thì nhận 50% của £32,000 = £16,000/năm).',
        exampleEn: 'For three days a week, the salary is £32,000 pro rata.',
      },
    ],
  },
  {
    id: 'rl-ad-04',
    category: 'housing_jobs',
    title: 'Employment Contract · Notice Period & Zero-Hours',
    subtitleVi: 'Hiểu rõ điều khoản nghỉ việc và hợp đồng giờ linh hoạt',
    regionTag: 'UK / US',
    artworkType: 'ad-contract',
    hotspots: [
      {
        id: 'hs-notice',
        label: 'Notice period: 1 month',
        meaningVi: 'Thời hạn báo trước khi muốn nghỉ việc (hoặc khi công ty chấm dứt hợp đồng).',
        exampleEn: 'I have a one-month notice period at my current job.',
      },
      {
        id: 'hs-zero-hours',
        label: 'Zero-hours contract',
        meaningVi: 'Hợp đồng không cam kết số giờ tối thiểu — công ty gọi khi cần ca làm, và bạn cũng có quyền từ chối ca.',
        exampleEn: 'Many students work weekend shifts on a flexible zero-hours contract.',
      },
    ],
  },
];

export const REALIA_FIELD_QUIZ: RealiaFieldQuizQuestion[] = [
  {
    id: 'rfq-01',
    category: 'menus',
    scenarioVi:
      'Bạn ăn thuần chay hoàn toàn (không trứng/sữa) VÀ bị dị ứng gluten. Bạn nên gọi món nào trên thực đơn?',
    documentSnippet:
      'A. Cream of Mushroom Soup (V, GF)  |  B. Chickpea Curry Bowl (VG, GF)  |  C. Avocado Toast (VG)  |  D. Grilled Salmon (GF, DF)',
    options: [
      'A. Cream of Mushroom Soup (V, GF)',
      'B. Chickpea Curry Bowl (VG, GF)',
      'C. Avocado Toast (VG)',
      'D. Grilled Salmon (GF, DF)',
    ],
    correctIndex: 1,
    explanationVi:
      'Thuần chay = VG (không dùng V vì có thể có kem sữa!) và không gluten = GF → chỉ có món B thỏa cả hai!',
  },
  {
    id: 'rfq-02',
    category: 'menus',
    scenarioVi:
      'Bạn đang ăn tối tại một nhà hàng ở New York (Mỹ) và muốn gọi MÓN CHÍNH. Bạn sẽ tìm ở mục nào?',
    documentSnippet: 'MENU SECTIONS: Appetizers · Entrées · Sides · Desserts',
    options: ['Appetizers', 'Entrées', 'Sides', 'Puddings'],
    correctIndex: 1,
    explanationVi:
      'Ở Mỹ, "Entrées" là MÓN CHÍNH (ngược với ở Anh/Pháp nơi "Entrée" là món khai vị)!',
  },
  {
    id: 'rfq-03',
    category: 'medicine_care',
    scenarioVi:
      'Trên tem chiếc áo len có biểu tượng hình vuông chứa vòng tròn bị gạch chéo (❌) và chữ "Dry clean only". Bạn có thể cho vào máy sấy nóng không?',
    documentSnippet: 'CARE TAG: [X Tumble Dry] · [Dry clean only] · [Iron on reverse]',
    options: [
      'Có, sấy nóng 60°C để diệt khuẩn',
      'Không! Phải tránh sấy máy và mang ra tiệm giặt khô',
      'Giặt nước nóng bằng tay rồi vắt thật mạnh',
      'Dùng thuốc tẩy clo ngâm trước khi phơi',
    ],
    correctIndex: 1,
    explanationVi:
      '"Dry clean only" = chỉ giặt khô ngoài tiệm, biểu tượng sấy gạch chéo = tuyệt đối cấm sấy máy kẻo hỏng dáng len!',
  },
  {
    id: 'rfq-04',
    category: 'medicine_care',
    scenarioVi:
      'Hộp bánh quy ghi "Best before 10 Dec" còn hộp thịt gà tươi ghi "Use by 10 Dec". Hôm nay là 12 Dec — bạn xử lý thế nào?',
    documentSnippet: 'Biscuits: Best before 10 Dec  |  Fresh Chicken: Use by 10 Dec',
    options: [
      'Bỏ cả hai vì đều đã gây ngộ độc',
      'Ăn cả hai bình thường nếu để trong tủ lạnh',
      'Bỏ ngay thịt gà (quá Use by), còn bánh quy vẫn có thể ăn an toàn (chỉ hơi bớt giòn)',
      'Bỏ bánh quy và nấu kỹ thịt gà lên ăn',
    ],
    correctIndex: 2,
    explanationVi:
      'USE BY là giới hạn an toàn bắt buộc (quá hạn phải bỏ); BEST BEFORE chỉ nói về độ ngon/giòn tối ưu!',
  },
  {
    id: 'rfq-05',
    category: 'medicine_care',
    scenarioVi:
      'Lọ thuốc cảm ghi: "Take 2 tablets twice daily after meals. May cause drowsiness." Điều nào sau đây ĐÚNG?',
    documentSnippet: 'RX LABEL: 2 tablets × 2/day after meals · May cause drowsiness',
    options: [
      'Uống tổng 2 viên/ngày lúc đói bụng rồi lái xe đi làm',
      'Uống tổng 4 viên/ngày sau ăn và tránh lái xe vì thuốc dễ gây buồn ngủ',
      'Chỉ dùng để bôi ngoài da vào buổi tối',
      'Uống 4 viên cùng 1 lúc trước khi ăn sáng',
    ],
    correctIndex: 1,
    explanationVi:
      '2 tablets × twice daily = 4 viên/ngày (2 lần × 2 viên), uống sau ăn, và "drowsiness" = cơn buồn ngủ → tránh lái xe!',
  },
  {
    id: 'rfq-06',
    category: 'signs',
    scenarioVi:
      'Bạn là sinh viên đi tham quan bảo tàng ở London và thấy bảng giá: "Adults £15 · Concessions £8". Bạn cần mua loại vé nào?',
    documentSnippet: 'ADMISSION: Adults £15 · Concessions £8 (ID required)',
    options: [
      'Adults £15 vì Concessions là tiền mua bắp nước',
      'Concessions £8 kèm xuất trình thẻ sinh viên',
      'Không cần mua vé vì Concessions nghĩa là miễn phí',
      'Chỉ người già trên 70 tuổi mới mua được Concessions',
    ],
    correctIndex: 1,
    explanationVi:
      'Ở Anh, "Concessions" là vé giảm giá ưu đãi cho sinh viên, trẻ em và người cao tuổi (khác Mỹ là quầy đồ ăn nhẹ!).',
  },
  {
    id: 'rfq-07',
    category: 'signs',
    scenarioVi:
      'Đang lái xe ở Anh bạn gặp biển tam giác ngược viền đỏ ghi "Give Way" và biển vàng ghi "Diversion". Nghĩa là gì?',
    documentSnippet: 'SIGNS: [▽ GIVE WAY] · [DIVERSION →]',
    options: [
      'Tăng tốc vượt xe trước và đi thẳng vào công trường',
      'Nhường đường cho xe ưu tiên và đi theo đường vòng tránh sửa đường',
      'Cấm rẽ phải và dừng hẳn động cơ',
      'Đường cụt không có lối thoát ở phía trước',
    ],
    correctIndex: 1,
    explanationVi:
      'Give Way (UK) = Yield (US) = nhường đường; Diversion (UK) = Detour (US) = tuyến đường vòng tạm thời.',
  },
  {
    id: 'rfq-08',
    category: 'housing_jobs',
    scenarioVi:
      'Tin thuê phòng ở London ghi: "Double En-suite · £950 PCM (bills excl.) · Unfurnished". Thông tin nào đúng?',
    documentSnippet: 'FLATSHARE: Double En-suite · £950 PCM · bills excl. · Unfurnished',
    options: [
      'Phòng 950 bảng/tuần, có sẵn đầy đủ giường tủ và miễn phí điện nước',
      'Phòng 950 bảng/tháng, có nhà vệ sinh riêng, CHƯA gồm điện nước và KHÔNG có sẵn nội thất',
      'Phòng phải dùng chung nhà vệ sinh, đã bao gồm hóa đơn Wi-Fi',
      'Chỉ cho phép thuê theo hợp đồng không cố định giờ',
    ],
    correctIndex: 1,
    explanationVi:
      'PCM = mỗi tháng; En-suite = có WC riêng; bills excl. = chưa gồm hóa đơn; Unfurnished = nhà trống không nội thất.',
  },
  {
    id: 'rfq-09',
    category: 'housing_jobs',
    scenarioVi:
      'Tin tuyển dụng vị trí Sales ghi: "Salary: £50,000 OTE · Hybrid". Bạn nên hiểu con số £50,000 thế nào?',
    documentSnippet: 'JOB AD: Account Executive · £50,000 OTE · Hybrid (2 days in office)',
    options: [
      'Lương cứng chắc chắn 100% là £50,000 không cần doanh số',
      'Tổng thu nhập dự kiến (lương cứng + thưởng KPI nếu đạt chỉ tiêu), làm kết hợp văn phòng & từ xa',
      'Mức lương chỉ tính cho nửa năm đầu thử việc',
      'Làm 100% online không bao giờ cần tới văn phòng',
    ],
    correctIndex: 1,
    explanationVi:
      'OTE (On-Target Earnings) gồm lương cơ bản + hoa hồng khi đạt mục tiêu; Hybrid = kết hợp lên văn phòng & làm từ xa.',
  },
  {
    id: 'rfq-10',
    category: 'housing_jobs',
    scenarioVi:
      'Bạn thấy tin bán chiếc đàn guitar cũ ghi "£180 O.N.O." và hợp đồng làm thêm ghi "Notice period: 2 weeks". Hiểu đúng là gì?',
    documentSnippet: 'Guitar £180 O.N.O.  |  Contract Notice period: 2 weeks',
    options: [
      'Đàn bán đúng giá cấm mặc cả; nghỉ việc phải báo trước 2 tháng',
      'Đàn có thể thương lượng giá gần £180; muốn nghỉ việc phải báo trước 2 tuần',
      'Đàn chỉ bán online; công việc kéo dài tối đa 2 tuần',
      'Đàn được tặng miễn phí; nghỉ việc không cần báo trước',
    ],
    correctIndex: 1,
    explanationVi:
      'O.N.O. = Or Nearest Offer (cho phép trả giá hợp lý); Notice period = thời gian báo trước khi nghỉ việc.',
  },
];

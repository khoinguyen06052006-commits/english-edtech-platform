import { CEFRLevel, LearningGoal } from '@/core/entities/flashcard.entity';

export type MindmapBranchId =
  | 'nature-food'
  | 'human-health'
  | 'home-lifestyle'
  | 'city-travel'
  | 'career-business'
  | 'tech-arts'
  | 'society-science'
  | 'grammar-idioms';

export interface MindmapBranchColorScheme {
  stroke: string;
  strokeSoft: string;
  nodeBg: string;
  nodeBorder: string;
  badgeBg: string;
  badgeText: string;
  pillHover: string;
  progressFill: string;
  accentHex: string;
}

export interface MindmapLeafTopic {
  slug: string;
  title: string;
  cefrLevel: CEFRLevel;
  goal: LearningGoal;
  branchId: MindmapBranchId;
  subBranchId: string;
  keywords: string[];
  targetWordCount: number;
}

export interface MindmapSubBranch {
  id: string;
  branchId: MindmapBranchId;
  title: string;
  emoji: string;
  leaves: MindmapLeafTopic[];
}

export interface MindmapMainBranch {
  id: MindmapBranchId;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  emoji: string;
  color: MindmapBranchColorScheme;
  subBranches: MindmapSubBranch[];
}

function leaf(
  slug: string,
  title: string,
  cefrLevel: CEFRLevel,
  goal: LearningGoal,
  branchId: MindmapBranchId,
  subBranchId: string,
  targetWordCount: number,
  keywords: string[]
): MindmapLeafTopic {
  return {
    slug: `mm-${slug}`,
    title,
    cefrLevel,
    goal,
    branchId,
    subBranchId,
    keywords,
    targetWordCount,
  };
}

export const VOCABULARY_MINDMAP_BRANCHES: MindmapMainBranch[] = [
  // =========================================================================
  // 1. NHÁNH 1: THẾ GIỚI TỰ NHIÊN & ẨM THỰC (16 LÁ — 4 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'nature-food',
    order: 1,
    title: 'Thế Giới Tự Nhiên & Ẩm Thực',
    shortTitle: 'Tự nhiên & Ẩm thực',
    description: 'Trái cây, nấu nướng, động thực vật, thời tiết và khí hậu Trái Đất.',
    emoji: '🌿',
    color: {
      stroke: '#10b981',
      strokeSoft: '#a7f3d0',
      nodeBg: 'bg-emerald-50 dark:bg-emerald-950/80',
      nodeBorder: 'border-emerald-300 dark:border-emerald-400/50',
      badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20',
      badgeText: 'text-emerald-800 dark:text-emerald-200',
      pillHover: 'hover:border-emerald-400 hover:bg-emerald-50/70 dark:hover:border-emerald-400/70 dark:hover:bg-emerald-950/60',
      progressFill: 'bg-emerald-500',
      accentHex: '#059669',
    },
    subBranches: [
      {
        id: 'nf-culinary-basics',
        branchId: 'nature-food',
        title: 'Ẩm thực & Bếp núc',
        emoji: '🥗',
        leaves: [
          leaf('fruits', 'Trái cây (Fruits)', 'A1', 'vocabulary', 'nature-food', 'nf-culinary-basics', 60, ['fruit', 'apple', 'mango', 'berry', 'trái cây']),
          leaf('vegetables-spices', 'Rau củ & Gia vị (Vegetables & Spices)', 'A2', 'vocabulary', 'nature-food', 'nf-culinary-basics', 55, ['vegetable', 'herb', 'spice', 'garlic', 'rau củ']),
          leaf('food-cooking', 'Đồ ăn & Phương pháp nấu nướng (Food & Cooking)', 'B1', 'vocabulary', 'nature-food', 'nf-culinary-basics', 65, ['cook', 'simmer', 'roast', 'grill', 'nấu ăn']),
          leaf('drinks-cafe', 'Đồ uống & Quán cà phê (Drinks & Cafe)', 'A2', 'vocabulary', 'nature-food', 'nf-culinary-basics', 35, ['drink', 'coffee', 'espresso', 'beverage', 'cà phê']),
        ],
      },
      {
        id: 'nf-dining-sensory',
        branchId: 'nature-food',
        title: 'Nhà hàng & Hương vị',
        emoji: '🍽️',
        leaves: [
          leaf('restaurant-dining', 'Nhà hàng & Gọi món (Restaurant & Dining Out)', 'B1', 'vocabulary', 'nature-food', 'nf-dining-sensory', 30, ['restaurant', 'menu', 'waiter', 'reservation', 'nhà hàng']),
          leaf('smells-tastes', 'Mùi hương & Hương vị chi tiết (Smells & Tastes)', 'B2', 'vocabulary', 'nature-food', 'nf-dining-sensory', 28, ['aroma', 'savory', 'bitter', 'tangy', 'hương vị']),
        ],
      },
      {
        id: 'nf-flora-fauna',
        branchId: 'nature-food',
        title: 'Động thực vật',
        emoji: '🦊',
        leaves: [
          leaf('animals-marine', 'Động vật & Sinh vật biển (Animals & Marine Life)', 'A1', 'vocabulary', 'nature-food', 'nf-flora-fauna', 70, ['animal', 'whale', 'dolphin', 'coral', 'động vật']),
          leaf('flowers-plants', 'Hoa, Cây cối & Làm vườn (Flowers & Plants)', 'A2', 'vocabulary', 'nature-food', 'nf-flora-fauna', 40, ['flower', 'blossom', 'soil', 'garden', 'cây cối']),
          leaf('insects-bugs', 'Côn trùng & Loài bò sát nhỏ (Insects & Bugs)', 'B1', 'vocabulary', 'nature-food', 'nf-flora-fauna', 25, ['insect', 'butterfly', 'beetle', 'reptile', 'côn trùng']),
          leaf('birds-wildlife', 'Các loài chim & Động vật hoang dã (Birds & Wildlife)', 'B2', 'vocabulary', 'nature-food', 'nf-flora-fauna', 35, ['bird', 'eagle', 'predator', 'habitat', 'hoang dã']),
        ],
      },
      {
        id: 'nf-earth-climate',
        branchId: 'nature-food',
        title: 'Trái đất & Khí hậu',
        emoji: '🌍',
        leaves: [
          leaf('weather-climate', 'Thời tiết & Khí hậu (Weather & Climate)', 'A2', 'vocabulary', 'nature-food', 'nf-earth-climate', 40, ['weather', 'humid', 'breeze', 'forecast', 'thời tiết']),
          leaf('nature-environment', 'Thiên nhiên & Môi trường (Nature & Environment)', 'B1', 'exam_prep', 'nature-food', 'nf-earth-climate', 38, ['ecosystem', 'pollution', 'conservation', 'môi trường']),
          leaf('landforms-geography', 'Địa hình & Kỳ quan địa lý (Landforms & Geography)', 'B2', 'vocabulary', 'nature-food', 'nf-earth-climate', 32, ['glacier', 'canyon', 'peninsula', 'plateau', 'địa hình']),
          leaf('natural-disasters', 'Thiên tai & Cứu hộ khẩn cấp (Natural Disasters)', 'B2', 'exam_prep', 'nature-food', 'nf-earth-climate', 28, ['earthquake', 'hurricane', 'flood', 'evacuate', 'thiên tai']),
          leaf('water-sky', 'Chuyển động của nước & Khí quyển (Water & Sky)', 'B2', 'vocabulary', 'nature-food', 'nf-earth-climate', 25, ['tide', 'current', 'evaporate', 'atmosphere', 'khí quyển']),
          leaf('clean-energy', 'Năng lượng tái tạo & Biến đổi khí hậu (Clean Energy)', 'C1', 'exam_prep', 'nature-food', 'nf-earth-climate', 32, ['solar', 'renewable', 'emissions', 'sustainable', 'năng lượng']),
        ],
      },
    ],
  },

  // =========================================================================
  // 2. NHÁNH 2: CON NGƯỜI, CƠ THỂ & SỨC KHỎE (16 LÁ — 4 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'human-health',
    order: 2,
    title: 'Con Người, Cơ Thể & Sức Khỏe',
    shortTitle: 'Cơ thể & Sức khỏe',
    description: 'Giải phẫu, cảm xúc, quan hệ xã hội và chăm sóc y tế chuyên sâu.',
    emoji: '❤️‍🩹',
    color: {
      stroke: '#f43f5e',
      strokeSoft: '#fecdd3',
      nodeBg: 'bg-rose-50 dark:bg-rose-950/80',
      nodeBorder: 'border-rose-300 dark:border-rose-400/50',
      badgeBg: 'bg-rose-100 dark:bg-rose-500/20',
      badgeText: 'text-rose-800 dark:text-rose-200',
      pillHover: 'hover:border-rose-400 hover:bg-rose-50/70 dark:hover:border-rose-400/70 dark:hover:bg-rose-950/60',
      progressFill: 'bg-rose-500',
      accentHex: '#e11d48',
    },
    subBranches: [
      {
        id: 'hh-body-appearance',
        branchId: 'human-health',
        title: 'Cơ thể & Ngoại hình',
        emoji: '🧍',
        leaves: [
          leaf('external-body', 'Các bộ phận cơ thể bên ngoài (External Body Parts)', 'A1', 'vocabulary', 'human-health', 'hh-body-appearance', 55, ['shoulder', 'elbow', 'ankle', 'wrist', 'cơ thể']),
          leaf('internal-organs-senses', 'Cơ quan nội tạng & Giác quan (Internal Organs & Senses)', 'B1', 'vocabulary', 'human-health', 'hh-body-appearance', 28, ['liver', 'lung', 'nerve', 'vision', 'nội tạng']),
          leaf('appearance-hairstyles', 'Ngoại hình & Kiểu tóc (Appearance & Hairstyles)', 'A2', 'vocabulary', 'human-health', 'hh-body-appearance', 32, ['curly', 'freckle', 'slender', 'beard', 'ngoại hình']),
          leaf('body-language', 'Ngôn ngữ cơ thể & Biểu cảm khuôn mặt (Body Language)', 'B2', 'vocabulary', 'human-health', 'hh-body-appearance', 30, ['frown', 'nod', 'shrug', 'posture', 'biểu cảm']),
        ],
      },
      {
        id: 'hh-psychology-mind',
        branchId: 'human-health',
        title: 'Tâm lý & Tính cách',
        emoji: '🧠',
        leaves: [
          leaf('emotions-moods', 'Cảm xúc & Tâm trạng (Emotions & Moods)', 'A2', 'vocabulary', 'human-health', 'hh-psychology-mind', 60, ['anxious', 'thrilled', 'frustrated', 'grateful', 'cảm xúc']),
          leaf('personality-traits', 'Tính cách con người (Personality Traits)', 'B1', 'vocabulary', 'human-health', 'hh-psychology-mind', 60, ['ambitious', 'sincere', 'stubborn', 'empathetic', 'tính cách']),
          leaf('psychology-habits', 'Tâm lý học & Thói quen (Psychology & Habits)', 'C1', 'exam_prep', 'human-health', 'hh-psychology-mind', 32, ['cognition', 'resilience', 'impulse', 'mindset', 'tâm lý']),
        ],
      },
      {
        id: 'hh-relationships-social',
        branchId: 'human-health',
        title: 'Quan hệ & Giao tiếp',
        emoji: '🤝',
        leaves: [
          leaf('relationships-marriage', 'Tình bạn, Hẹn hò & Hôn nhân (Relationships & Marriage)', 'B1', 'vocabulary', 'human-health', 'hh-relationships-social', 32, ['fiance', 'affection', 'compromise', 'bond', 'hôn nhân']),
          leaf('etiquette-politeness', 'Xin lỗi, Cảm ơn & Phép xã giao (Etiquette & Politeness)', 'A2', 'vocabulary', 'human-health', 'hh-relationships-social', 28, ['apologize', 'courtesy', 'gratitude', 'manners', 'xã giao']),
          leaf('secrets-subtle-talk', 'Bí mật, Tin đồn & Giao tiếp tinh tế (Secrets & Subtle Talk)', 'B2', 'vocabulary', 'human-health', 'hh-relationships-social', 24, ['rumor', 'confide', 'hint', 'gossip', 'bí mật']),
        ],
      },
      {
        id: 'hh-medical-fitness',
        branchId: 'human-health',
        title: 'Y tế & Thể chất',
        emoji: '🩺',
        leaves: [
          leaf('illnesses-symptoms', 'Bệnh tật & Triệu chứng thường gặp (Illnesses & Symptoms)', 'B1', 'vocabulary', 'human-health', 'hh-medical-fitness', 42, ['fever', 'nausea', 'allergy', 'migraine', 'triệu chứng']),
          leaf('hospital-medical', 'Bệnh viện & Thiết bị y tế (Hospital & Medical)', 'B2', 'vocabulary', 'human-health', 'hh-medical-fitness', 35, ['prescription', 'stethoscope', 'diagnosis', 'clinic', 'bệnh viện']),
          leaf('first-aid-injuries', 'Sơ cứu & Chấn thương (First Aid & Injuries)', 'B1', 'vocabulary', 'human-health', 'hh-medical-fitness', 25, ['bandage', 'sprain', 'bruise', 'fracture', 'sơ cứu']),
          leaf('dental-care', 'Nha khoa & Chăm sóc răng miệng (Dental Care)', 'B1', 'vocabulary', 'human-health', 'hh-medical-fitness', 20, ['cavity', 'enamel', 'gum', 'braces', 'nha khoa']),
          leaf('eye-care-vision', 'Chăm sóc mắt & Thị lực (Eye Care & Vision)', 'B2', 'vocabulary', 'human-health', 'hh-medical-fitness', 20, ['lens', 'pupil', 'nearsighted', 'retina', 'thị lực']),
          leaf('fitness-wellness', 'Thể thao, Gym & Lối sống lành mạnh (Fitness & Wellness)', 'B1', 'vocabulary', 'human-health', 'hh-medical-fitness', 38, ['cardio', 'stamina', 'metabolism', 'posture', 'gym']),
        ],
      },
    ],
  },

  // =========================================================================
  // 3. NHÁNH 3: GIA ĐÌNH, NHÀ CỬA & ĐỜI SỐNG (14 LÁ — 4 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'home-lifestyle',
    order: 3,
    title: 'Gia Đình, Nhà Cửa & Đời Sống',
    shortTitle: 'Gia đình & Đời sống',
    description: 'Người thân, nội thất, dụng cụ gia đình, thời trang và cảm quan.',
    emoji: '🏡',
    color: {
      stroke: '#f59e0b',
      strokeSoft: '#fde68a',
      nodeBg: 'bg-amber-50 dark:bg-amber-950/80',
      nodeBorder: 'border-amber-300 dark:border-amber-400/50',
      badgeBg: 'bg-amber-100 dark:bg-amber-500/20',
      badgeText: 'text-amber-900 dark:text-amber-200',
      pillHover: 'hover:border-amber-400 hover:bg-amber-50/70 dark:hover:border-amber-400/70 dark:hover:bg-amber-950/60',
      progressFill: 'bg-amber-500',
      accentHex: '#d97706',
    },
    subBranches: [
      {
        id: 'hl-family-life',
        branchId: 'home-lifestyle',
        title: 'Gia đình & Cuộc đời',
        emoji: '👨‍👩‍👧‍👦',
        leaves: [
          leaf('family-relatives', 'Gia đình & Họ hàng (Family & Relatives)', 'A1', 'vocabulary', 'home-lifestyle', 'hl-family-life', 35, ['sibling', 'cousin', 'nephew', 'spouse', 'gia đình']),
          leaf('life-stages', 'Các giai đoạn cuộc đời (Life Stages & Milestones)', 'B1', 'vocabulary', 'home-lifestyle', 'hl-family-life', 25, ['childhood', 'adolescence', 'maturity', 'retirement', 'cuộc đời']),
        ],
      },
      {
        id: 'hl-home-spaces',
        branchId: 'home-lifestyle',
        title: 'Không gian & Thiết bị nhà',
        emoji: '🛋️',
        leaves: [
          leaf('living-bedroom', 'Phòng khách & Phòng ngủ (Living Room & Bedroom)', 'A1', 'vocabulary', 'home-lifestyle', 'hl-home-spaces', 38, ['cushion', 'curtain', 'mattress', 'wardrobe', 'phòng ngủ']),
          leaf('kitchen-utensils', 'Nhà bếp & Dụng cụ ăn uống (Kitchen & Utensils)', 'A2', 'vocabulary', 'home-lifestyle', 'hl-home-spaces', 40, ['spatula', 'kettle', 'colander', 'apron', 'nhà bếp']),
          leaf('bathroom-toiletries', 'Phòng tắm & Chăm sóc cá nhân (Bathroom & Toiletries)', 'A1', 'vocabulary', 'home-lifestyle', 'hl-home-spaces', 28, ['towel', 'shampoo', 'razor', 'faucet', 'phòng tắm']),
          leaf('home-appliances', 'Thiết bị gia dụng thông minh (Home Appliances)', 'A2', 'vocabulary', 'home-lifestyle', 'hl-home-spaces', 32, ['blender', 'vacuum', 'thermostat', 'dishwasher', 'gia dụng']),
        ],
      },
      {
        id: 'hl-tools-maintenance',
        branchId: 'home-lifestyle',
        title: 'Dụng cụ & Bảo trì',
        emoji: '🛠️',
        leaves: [
          leaf('tools-hardware', 'Dụng cụ sửa chữa & Cơ khí (Tools & Hardware)', 'B1', 'vocabulary', 'home-lifestyle', 'hl-tools-maintenance', 28, ['wrench', 'screwdriver', 'hammer', 'pliers', 'dụng cụ']),
          leaf('household-maintenance', 'Sự cố trong nhà & Bảo trì (Household Maintenance)', 'B2', 'vocabulary', 'home-lifestyle', 'hl-tools-maintenance', 24, ['leak', 'plumbing', 'wiring', 'renovate', 'bảo trì']),
          leaf('crafts-diy', 'Công cụ & Đồ thủ công (Crafts & DIY)', 'B1', 'vocabulary', 'home-lifestyle', 'hl-tools-maintenance', 28, ['glue gun', 'fabric', 'stitch', 'carve', 'thủ công']),
        ],
      },
      {
        id: 'hl-fashion-sensory',
        branchId: 'home-lifestyle',
        title: 'Thời trang & Cảm quan',
        emoji: '👗',
        leaves: [
          leaf('clothes-footwear', 'Quần áo & Giày dép (Clothes & Footwear)', 'A1', 'vocabulary', 'home-lifestyle', 'hl-fashion-sensory', 55, ['jacket', 'sneakers', 'sweater', 'sleeve', 'quần áo']),
          leaf('accessories-jewelry', 'Phụ kiện & Trang sức (Accessories & Jewelry)', 'A2', 'vocabulary', 'home-lifestyle', 'hl-fashion-sensory', 28, ['bracelet', 'necklace', 'buckle', 'scarf', 'trang sức']),
          leaf('colors-shapes-materials', 'Màu sắc, Hình khối & Chất liệu (Colors, Shapes & Materials)', 'B1', 'vocabulary', 'home-lifestyle', 'hl-fashion-sensory', 42, ['velvet', 'cotton', 'cylinder', 'crimson', 'chất liệu']),
          leaf('sounds-noises', 'Âm thanh & Tiếng động sống động (Sounds & Noises)', 'B2', 'vocabulary', 'home-lifestyle', 'hl-fashion-sensory', 28, ['whisper', 'rustle', 'echo', 'clang', 'âm thanh']),
          leaf('light-visuals', 'Ánh sáng, Bóng tối & Thị giác (Light & Visuals)', 'B2', 'vocabulary', 'home-lifestyle', 'hl-fashion-sensory', 25, ['glare', 'dim', 'sparkle', 'shadow', 'ánh sáng']),
        ],
      },
    ],
  },

  // =========================================================================
  // 4. NHÁNH 4: THÀNH PHỐ, DI CHUYỂN & DỊCH VỤ (13 LÁ — 3 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'city-travel',
    order: 4,
    title: 'Thành Phố, Di Chuyển & Dịch Vụ',
    shortTitle: 'Thành phố & Dịch vụ',
    description: 'Giao thông, du lịch, đô thị, an toàn, mua sắm và tài chính cá nhân.',
    emoji: '🏙️',
    color: {
      stroke: '#0ea5e9',
      strokeSoft: '#bae6fd',
      nodeBg: 'bg-sky-50 dark:bg-sky-950/80',
      nodeBorder: 'border-sky-300 dark:border-sky-400/50',
      badgeBg: 'bg-sky-100 dark:bg-sky-500/20',
      badgeText: 'text-sky-800 dark:text-sky-200',
      pillHover: 'hover:border-sky-400 hover:bg-sky-50/70 dark:hover:border-sky-400/70 dark:hover:bg-sky-950/60',
      progressFill: 'bg-sky-500',
      accentHex: '#0284c7',
    },
    subBranches: [
      {
        id: 'ct-transport-travel',
        branchId: 'city-travel',
        title: 'Giao thông & Du lịch',
        emoji: '✈️',
        leaves: [
          leaf('transportation', 'Phương tiện giao thông (Transportation)', 'A1', 'vocabulary', 'city-travel', 'ct-transport-travel', 38, ['subway', 'ferry', 'tram', 'commute', 'giao thông']),
          leaf('cars-driving', 'Xe hơi, Lái xe & Bảo dưỡng (Cars & Driving)', 'B1', 'vocabulary', 'city-travel', 'ct-transport-travel', 32, ['brake', 'steering', 'tire', 'fuel', 'lái xe']),
          leaf('directions-navigation', 'Chỉ đường & Vị trí (Directions & Navigation)', 'A2', 'vocabulary', 'city-travel', 'ct-transport-travel', 22, ['intersection', 'roundabout', 'turn', 'route', 'chỉ đường']),
          leaf('hotels-resorts', 'Hàng không, Khách sạn & Nghỉ dưỡng (Hotels & Resorts)', 'B1', 'vocabulary', 'city-travel', 'ct-transport-travel', 36, ['boarding', 'baggage', 'itinerary', 'concierge', 'du lịch']),
        ],
      },
      {
        id: 'ct-urban-spaces',
        branchId: 'city-travel',
        title: 'Không gian đô thị',
        emoji: '🏛️',
        leaves: [
          leaf('places-in-town', 'Địa điểm trong thành phố (Places in Town)', 'A1', 'vocabulary', 'city-travel', 'ct-urban-spaces', 40, ['pharmacy', 'bakery', 'library', 'stadium', 'địa điểm']),
          leaf('urban-life', 'Đô thị hóa & Đời sống thành phố (Urban Life)', 'B2', 'exam_prep', 'city-travel', 'ct-urban-spaces', 30, ['congestion', 'suburb', 'infrastructure', 'pedestrian', 'đô thị']),
          leaf('architecture-buildings', 'Kiến trúc & Xây dựng (Architecture & Buildings)', 'B2', 'vocabulary', 'city-travel', 'ct-urban-spaces', 30, ['concrete', 'facade', 'blueprint', 'skyscraper', 'kiến trúc']),
          leaf('emergency-safety', 'Khẩn cấp, Cứu hỏa & An toàn (Emergency & Safety)', 'B1', 'vocabulary', 'city-travel', 'ct-urban-spaces', 28, ['extinguisher', 'evacuation', 'siren', 'hazard', 'an toàn']),
        ],
      },
      {
        id: 'ct-shopping-finance',
        branchId: 'city-travel',
        title: 'Mua sắm & Tài chính cá nhân',
        emoji: '💳',
        leaves: [
          leaf('shopping-supermarket', 'Mua sắm & Siêu thị (Shopping & Supermarket)', 'A1', 'vocabulary', 'city-travel', 'ct-shopping-finance', 40, ['receipt', 'aisle', 'discount', 'checkout', 'mua sắm']),
          leaf('banking-money', 'Ngân hàng & Tiền tệ (Banking & Money)', 'B1', 'vocabulary', 'city-travel', 'ct-shopping-finance', 32, ['deposit', 'withdrawal', 'mortgage', 'currency', 'ngân hàng']),
          leaf('personal-finance', 'Quản lý chi tiêu & Tiết kiệm cá nhân (Personal Finance)', 'B2', 'vocabulary', 'city-travel', 'ct-shopping-finance', 28, ['budget', 'expense', 'allowance', 'debt', 'chi tiêu']),
          leaf('ecommerce-logistics', 'Thương mại điện tử & Vận chuyển (E-commerce & Logistics)', 'B1', 'exam_prep', 'city-travel', 'ct-shopping-finance', 30, ['parcel', 'tracking', 'shipment', 'warehouse', 'vận chuyển']),
          leaf('customer-service', 'Dịch vụ khách hàng & Khiếu nại (Customer Service)', 'B2', 'exam_prep', 'city-travel', 'ct-shopping-finance', 28, ['refund', 'warranty', 'complaint', 'exchange', 'khiếu nại']),
        ],
      },
    ],
  },

  // =========================================================================
  // 5. NHÁNH 5: HỌC TẬP, SỰ NGHIỆP & KINH DOANH (13 LÁ — 3 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'career-business',
    order: 5,
    title: 'Học Tập, Sự Nghiệp & Kinh Doanh',
    shortTitle: 'Học tập & Kinh doanh',
    description: 'Giáo dục, số đếm, học thuật, nghề nghiệp công sở và chiến lược kinh doanh.',
    emoji: '💼',
    color: {
      stroke: '#6366f1',
      strokeSoft: '#c7d2fe',
      nodeBg: 'bg-indigo-50 dark:bg-indigo-950/80',
      nodeBorder: 'border-indigo-300 dark:border-indigo-400/50',
      badgeBg: 'bg-indigo-100 dark:bg-indigo-500/20',
      badgeText: 'text-indigo-800 dark:text-indigo-200',
      pillHover: 'hover:border-indigo-400 hover:bg-indigo-50/70 dark:hover:border-indigo-400/70 dark:hover:bg-indigo-950/60',
      progressFill: 'bg-indigo-500',
      accentHex: '#4f46e5',
    },
    subBranches: [
      {
        id: 'cb-education',
        branchId: 'career-business',
        title: 'Giáo dục & Học thuật',
        emoji: '🎓',
        leaves: [
          leaf('school-subjects', 'Trường học & Môn học (School & Subjects)', 'A1', 'vocabulary', 'career-business', 'cb-education', 42, ['biology', 'chemistry', 'syllabus', 'tuition', 'trường học']),
          leaf('numbers-measurements', 'Số đếm, Thứ tự & Đơn vị đo lường (Numbers & Measurements)', 'A1', 'vocabulary', 'career-business', 'cb-education', 35, ['dozen', 'kilometer', 'milligram', 'ordinal', 'đo lường']),
          leaf('books-literature', 'Sách, Văn học & Đọc hiểu (Books & Literature)', 'B2', 'vocabulary', 'career-business', 'cb-education', 32, ['novel', 'metaphor', 'chapter', 'narrator', 'văn học']),
          leaf('essay-writing', 'Viết luận & Bố cục văn bản (Essay Writing)', 'B2', 'exam_prep', 'career-business', 'cb-education', 32, ['thesis', 'coherent', 'cite', 'paragraph', 'viết luận']),
          leaf('math-statistics', 'Toán học, Hình học & Biểu đồ số liệu (Math & Statistics)', 'B2', 'exam_prep', 'career-business', 'cb-education', 34, ['fraction', 'average', 'peak', 'fluctuate', 'số liệu']),
        ],
      },
      {
        id: 'cb-workplace',
        branchId: 'career-business',
        title: 'Nghề nghiệp & Công sở',
        emoji: '🏢',
        leaves: [
          leaf('jobs-professions', 'Nghề nghiệp & Nơi làm việc (Jobs & Professions)', 'A2', 'vocabulary', 'career-business', 'cb-workplace', 65, ['architect', 'accountant', 'surgeon', 'intern', 'nghề nghiệp']),
          leaf('office-supplies', 'Đồ dùng văn phòng (Office Supplies & Equipment)', 'A2', 'vocabulary', 'career-business', 'cb-workplace', 28, ['stapler', 'folder', 'printer', 'stationery', 'văn phòng']),
          leaf('job-interviews', 'Phỏng vấn xin việc & CV (Job Interviews & Resume)', 'B1', 'exam_prep', 'career-business', 'cb-workplace', 35, ['candidate', 'qualification', 'salary', 'recruit', 'phỏng vấn']),
          leaf('teamwork-projects', 'Làm việc nhóm & Quản lý dự án (Teamwork & Projects)', 'B2', 'exam_prep', 'career-business', 'cb-workplace', 38, ['deadline', 'milestone', 'delegate', 'collaborate', 'dự án']),
        ],
      },
      {
        id: 'cb-business',
        branchId: 'career-business',
        title: 'Kinh doanh & Đầu tư',
        emoji: '📈',
        leaves: [
          leaf('marketing-sales', 'Marketing & Bán hàng (Marketing & Sales)', 'B2', 'exam_prep', 'career-business', 'cb-business', 36, ['campaign', 'brand', 'conversion', 'audience', 'marketing']),
          leaf('startups-entrepreneurship', 'Khởi nghiệp & Gọi vốn (Startups & Entrepreneurship)', 'C1', 'exam_prep', 'career-business', 'cb-business', 28, ['founder', 'venture', 'pitch', 'scale', 'khởi nghiệp']),
          leaf('investing-real-estate', 'Đầu tư, Chứng khoán & Bất động sản (Investing & Real Estate)', 'C1', 'exam_prep', 'career-business', 'cb-business', 32, ['portfolio', 'dividend', 'equity', 'tenant', 'đầu tư']),
          leaf('debating-opinions', 'Tranh luận, Quan điểm & Thuyết phục (Debating & Opinions)', 'B2', 'exam_prep', 'career-business', 'cb-business', 32, ['persuade', 'counterargument', 'stance', 'valid', 'tranh luận']),
        ],
      },
    ],
  },

  // =========================================================================
  // 6. NHÁNH 6: CÔNG NGHỆ, GIẢI TRÍ & NGHỆ THUẬT (11 LÁ — 3 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'tech-arts',
    order: 6,
    title: 'Công Nghệ, Giải Trí & Nghệ Thuật',
    shortTitle: 'Công nghệ & Nghệ thuật',
    description: 'Thế giới số, an toàn mạng, điện ảnh, âm nhạc và thể thao.',
    emoji: '🎨',
    color: {
      stroke: '#8b5cf6',
      strokeSoft: '#ddd6fe',
      nodeBg: 'bg-violet-50 dark:bg-violet-950/80',
      nodeBorder: 'border-violet-300 dark:border-violet-400/50',
      badgeBg: 'bg-violet-100 dark:bg-violet-500/20',
      badgeText: 'text-violet-800 dark:text-violet-200',
      pillHover: 'hover:border-violet-400 hover:bg-violet-50/70 dark:hover:border-violet-400/70 dark:hover:bg-violet-950/60',
      progressFill: 'bg-violet-500',
      accentHex: '#7c3aed',
    },
    subBranches: [
      {
        id: 'ta-digital-media',
        branchId: 'tech-arts',
        title: 'Thế giới số & Truyền thông',
        emoji: '💻',
        leaves: [
          leaf('computers-gadgets', 'Máy tính & Thiết bị số (Computers & Gadgets)', 'A2', 'vocabulary', 'tech-arts', 'ta-digital-media', 38, ['keyboard', 'hardware', 'storage', 'processor', 'máy tính']),
          leaf('internet-cybersecurity', 'Internet & An toàn mạng (Internet & Cybersecurity)', 'B2', 'vocabulary', 'tech-arts', 'ta-digital-media', 30, ['encryption', 'phishing', 'firewall', 'malware', 'bảo mật']),
          leaf('social-media', 'Mạng xã hội & Truyền thông (Social Media)', 'B1', 'vocabulary', 'tech-arts', 'ta-digital-media', 32, ['algorithm', 'viral', 'influencer', 'follower', 'mạng xã hội']),
          leaf('video-production', 'Quay phim, Dựng video & Sáng tạo nội dung (Video Production)', 'B2', 'vocabulary', 'tech-arts', 'ta-digital-media', 28, ['subtitle', 'frame', 'render', 'script', 'dựng video']),
        ],
      },
      {
        id: 'ta-arts-entertainment',
        branchId: 'tech-arts',
        title: 'Nghệ thuật & Giải trí',
        emoji: '🎬',
        leaves: [
          leaf('movies-tv', 'Phim ảnh & Truyền hình (Movies & TV Shows)', 'A2', 'vocabulary', 'tech-arts', 'ta-arts-entertainment', 34, ['director', 'sequel', 'soundtrack', 'premiere', 'phim ảnh']),
          leaf('music-instruments', 'Âm nhạc & Nhạc cụ (Music & Instruments)', 'B1', 'vocabulary', 'tech-arts', 'ta-arts-entertainment', 34, ['melody', 'rhythm', 'violin', 'orchestra', 'âm nhạc']),
          leaf('photography-art', 'Nhiếp ảnh & Hội họa (Photography & Art)', 'B2', 'vocabulary', 'tech-arts', 'ta-arts-entertainment', 30, ['canvas', 'portrait', 'aperture', 'sketch', 'hội họa']),
          leaf('hobbies-leisure', 'Sở thích & Hoạt động cuối tuần (Hobbies & Leisure)', 'A2', 'vocabulary', 'tech-arts', 'ta-arts-entertainment', 32, ['camping', 'baking', 'gardening', 'cycling', 'sở thích']),
        ],
      },
      {
        id: 'ta-sports-games',
        branchId: 'tech-arts',
        title: 'Thể thao & Trò chơi',
        emoji: '⚽',
        leaves: [
          leaf('football-team-sports', 'Bóng đá & Thể thao đồng đội (Football & Team Sports)', 'A2', 'vocabulary', 'tech-arts', 'ta-sports-games', 35, ['referee', 'penalty', 'tournament', 'goalkeeper', 'bóng đá']),
          leaf('outdoor-sports', 'Bơi lội & Thể thao ngoài trời (Outdoor Sports)', 'B1', 'vocabulary', 'tech-arts', 'ta-sports-games', 35, ['kayak', 'marathon', 'trail', 'surf', 'ngoài trời']),
          leaf('board-games-puzzles', 'Cờ vua & Trò chơi trí tuệ (Board Games & Puzzles)', 'B1', 'vocabulary', 'tech-arts', 'ta-sports-games', 22, ['chess', 'strategy', 'dice', 'riddle', 'trò chơi']),
        ],
      },
    ],
  },

  // =========================================================================
  // 7. NHÁNH 7: XÃ HỘI, KHOA HỌC & THẾ GIỚI QUAN (11 LÁ — 3 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'society-science',
    order: 7,
    title: 'Xã Hội, Khoa Học & Thế Giới Quan',
    shortTitle: 'Xã hội & Khoa học',
    description: 'Vũ trụ, phát minh, quốc gia, lịch sử văn hóa, pháp luật và đạo đức.',
    emoji: '🔭',
    color: {
      stroke: '#14b8a6',
      strokeSoft: '#99f6e4',
      nodeBg: 'bg-teal-50 dark:bg-teal-950/80',
      nodeBorder: 'border-teal-300 dark:border-teal-400/50',
      badgeBg: 'bg-teal-100 dark:bg-teal-500/20',
      badgeText: 'text-teal-800 dark:text-teal-200',
      pillHover: 'hover:border-teal-400 hover:bg-teal-50/70 dark:hover:border-teal-400/70 dark:hover:bg-teal-950/60',
      progressFill: 'bg-teal-500',
      accentHex: '#0d9488',
    },
    subBranches: [
      {
        id: 'ss-science-space',
        branchId: 'society-science',
        title: 'Khoa học & Vũ trụ',
        emoji: '🪐',
        leaves: [
          leaf('space-astronomy', 'Vũ trụ & Thiên văn học (Space & Astronomy)', 'B2', 'vocabulary', 'society-science', 'ss-science-space', 25, ['galaxy', 'orbit', 'gravity', 'eclipse', 'vũ trụ']),
          leaf('science-inventions', 'Khoa học & Phát minh (Science & Inventions)', 'B2', 'exam_prep', 'society-science', 'ss-science-space', 34, ['hypothesis', 'experiment', 'breakthrough', 'patent', 'khoa học']),
        ],
      },
      {
        id: 'ss-culture-history',
        branchId: 'society-science',
        title: 'Văn hóa, Lịch sử & Thời gian',
        emoji: '🏺',
        leaves: [
          leaf('countries-nationalities', 'Quốc gia, Quốc tịch & Ngôn ngữ (Countries & Nationalities)', 'A1', 'vocabulary', 'society-science', 'ss-culture-history', 42, ['vietnamese', 'japanese', 'continent', 'capital', 'quốc gia']),
          leaf('history-archaeology', 'Lịch sử & Khảo cổ (History & Archaeology)', 'B2', 'exam_prep', 'society-science', 'ss-culture-history', 30, ['dynasty', 'artifact', 'civilization', 'excavate', 'lịch sử']),
          leaf('culture-festivals', 'Văn hóa & Lễ hội thế giới (Culture & Festivals)', 'B1', 'vocabulary', 'society-science', 'ss-culture-history', 30, ['tradition', 'lantern', 'parade', 'ritual', 'lễ hội']),
          leaf('mythology-heritage', 'Tín ngưỡng, Thần thoại & Di sản (Mythology & Heritage)', 'C1', 'vocabulary', 'society-science', 'ss-culture-history', 25, ['legend', 'temple', 'folklore', 'sacred', 'di sản']),
          leaf('time-schedules', 'Thời gian, Lịch trình & Tần suất (Time & Schedules)', 'A2', 'vocabulary', 'society-science', 'ss-culture-history', 28, ['decade', 'punctual', 'interval', 'schedule', 'thời gian']),
        ],
      },
      {
        id: 'ss-law-community',
        branchId: 'society-science',
        title: 'Pháp luật & Cộng đồng',
        emoji: '⚖️',
        leaves: [
          leaf('law-justice', 'Pháp luật & Quy định (Law & Justice)', 'C1', 'exam_prep', 'society-science', 'ss-law-community', 34, ['verdict', 'witness', 'legislation', 'penalty', 'pháp luật']),
          leaf('politics-civics', 'Chính trị, Bầu cử & Quyền công dân (Politics & Civics)', 'C1', 'exam_prep', 'society-science', 'ss-law-community', 30, ['election', 'democracy', 'policy', 'parliament', 'chính trị']),
          leaf('journalism-news', 'Báo chí & Truyền thông tin tức (Journalism & News)', 'B2', 'exam_prep', 'society-science', 'ss-law-community', 28, ['headline', 'editorial', 'broadcast', 'correspondent', 'báo chí']),
          leaf('philosophy-ethics', 'Triết học, Đạo đức & Giá trị sống (Philosophy & Ethics)', 'C1', 'exam_prep', 'society-science', 'ss-law-community', 26, ['morality', 'virtue', 'integrity', 'dilemma', 'đạo đức']),
        ],
      },
    ],
  },

  // =========================================================================
  // 8. NHÁNH 8: HỆ THỐNG LOẠI TỪ & CỤM TỪ THỰC CHIẾN (20 LÁ — 4 NHÁNH PHỤ)
  // =========================================================================
  {
    id: 'grammar-idioms',
    order: 8,
    title: 'Hệ Thống Loại Từ & Cụm Từ Thực Chiến',
    shortTitle: 'Loại từ & Cụm từ',
    description: 'Giới từ, từ nối, trạng từ, tính từ nâng cao, phrasal verbs và idioms.',
    emoji: '🧩',
    color: {
      stroke: '#d946ef',
      strokeSoft: '#f5d0fe',
      nodeBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/80',
      nodeBorder: 'border-fuchsia-300 dark:border-fuchsia-400/50',
      badgeBg: 'bg-fuchsia-100 dark:bg-fuchsia-500/20',
      badgeText: 'text-fuchsia-800 dark:text-fuchsia-200',
      pillHover: 'hover:border-fuchsia-400 hover:bg-fuchsia-50/70 dark:hover:border-fuchsia-400/70 dark:hover:bg-fuchsia-950/60',
      progressFill: 'bg-fuchsia-500',
      accentHex: '#c026d3',
    },
    subBranches: [
      {
        id: 'gi-prepositions-connectors',
        branchId: 'grammar-idioms',
        title: 'Giới từ, Từ nối & Lượng từ',
        emoji: '🔗',
        leaves: [
          leaf('prepositions-place', 'Giới từ chỉ nơi chốn & phương hướng (Prepositions of Place)', 'A2', 'grammar', 'grammar-idioms', 'gi-prepositions-connectors', 50, ['between', 'beneath', 'across', 'toward', 'giới từ']),
          leaf('prepositions-time-cause', 'Giới từ chỉ thời gian & nguyên nhân (Prepositions of Time & Cause)', 'B1', 'grammar', 'grammar-idioms', 'gi-prepositions-connectors', 28, ['during', 'since', 'until', 'despite', 'nguyên nhân']),
          leaf('complex-prepositions', 'Giới từ kép & Cụm giới từ học thuật (Complex Prepositions)', 'B2', 'grammar', 'grammar-idioms', 'gi-prepositions-connectors', 24, ['according to', 'due to', 'regardless of', 'in spite of', 'giới từ kép']),
          leaf('linking-conjunctions', 'Từ nối & Liên từ học thuật (Linking Words & Conjunctions)', 'B2', 'grammar', 'grammar-idioms', 'gi-prepositions-connectors', 36, ['although', 'whereas', 'unless', 'moreover', 'liên từ']),
          leaf('determiners-quantifiers', 'Đại từ, Từ hạn định & Lượng từ (Determiners & Quantifiers)', 'B1', 'grammar', 'grammar-idioms', 'gi-prepositions-connectors', 24, ['several', 'neither', 'every', 'few', 'lượng từ']),
        ],
      },
      {
        id: 'gi-adverbs-adjectives',
        branchId: 'grammar-idioms',
        title: 'Trạng từ & Tính từ',
        emoji: '✨',
        leaves: [
          leaf('adverbs-manner', 'Trạng từ chỉ cách thức (Adverbs of Manner)', 'B1', 'grammar', 'grammar-idioms', 'gi-adverbs-adjectives', 60, ['meticulously', 'fluently', 'cautiously', 'eagerly', 'trạng từ']),
          leaf('adverbs-frequency-degree', 'Trạng từ chỉ tần suất & mức độ (Adverbs of Frequency & Degree)', 'A2', 'grammar', 'grammar-idioms', 'gi-adverbs-adjectives', 34, ['seldom', 'frequently', 'extremely', 'barely', 'tần suất']),
          leaf('adverbs-time-certainty', 'Trạng từ thời gian & độ chắc chắn (Adverbs of Time & Certainty)', 'B2', 'grammar', 'grammar-idioms', 'gi-adverbs-adjectives', 32, ['already', 'eventually', 'undoubtedly', 'presumably', 'chắc chắn']),
          leaf('descriptive-adjectives', 'Tính từ miêu tả kích thước & chất lượng (Descriptive Adjectives)', 'A2', 'vocabulary', 'grammar-idioms', 'gi-adverbs-adjectives', 42, ['enormous', 'tiny', 'durable', 'fragile', 'tính từ']),
          leaf('advanced-adjectives', 'Tính từ nâng cao (Advanced Adjectives B2–C1)', 'C1', 'exam_prep', 'grammar-idioms', 'gi-adverbs-adjectives', 45, ['ubiquitous', 'pragmatic', 'resilient', 'obsolete', 'tính từ B2 C1']),
        ],
      },
      {
        id: 'gi-verbs-confusing',
        branchId: 'grammar-idioms',
        title: 'Động từ & Cặp từ dễ nhầm',
        emoji: '⚡',
        leaves: [
          leaf('action-movement-verbs', 'Động từ chuyển động & hành động tay (Action & Movement Verbs)', 'A2', 'vocabulary', 'grammar-idioms', 'gi-verbs-confusing', 42, ['grab', 'toss', 'crawl', 'leap', 'hành động']),
          leaf('speaking-expression-verbs', 'Động từ giao tiếp & biểu cảm (Speaking & Expression Verbs)', 'B1', 'vocabulary', 'grammar-idioms', 'gi-verbs-confusing', 40, ['whisper', 'mutter', 'exclaim', 'persuade', 'giao tiếp']),
          leaf('cognitive-verbs', 'Động từ chỉ tư duy & nhận thức (Cognitive Verbs)', 'B2', 'vocabulary', 'grammar-idioms', 'gi-verbs-confusing', 36, ['analyze', 'assume', 'deduce', 'contemplate', 'tư duy']),
          leaf('confusing-words', 'Các cặp từ tiếng Anh dễ nhầm lẫn (Confusing Words)', 'B2', 'exam_prep', 'grammar-idioms', 'gi-verbs-confusing', 24, ['affect', 'effect', 'complement', 'compliment', 'dễ nhầm']),
        ],
      },
      {
        id: 'gi-phrases-idioms',
        branchId: 'grammar-idioms',
        title: 'Cụm từ & Thành ngữ',
        emoji: '💬',
        leaves: [
          leaf('work-study-phrasal-verbs', 'Cụm động từ công sở & học tập (Work & Study Phrasal Verbs)', 'B1', 'vocabulary', 'grammar-idioms', 'gi-phrases-idioms', 60, ['follow up', 'carry out', 'hand in', 'catch up', 'phrasal verb']),
          leaf('social-phrasal-verbs', 'Cụm động từ giao tiếp & cảm xúc (Social Phrasal Verbs)', 'B1', 'vocabulary', 'grammar-idioms', 'gi-phrases-idioms', 55, ['get along', 'cheer up', 'calm down', 'fall out', 'giao tiếp']),
          leaf('everyday-idioms', 'Thành ngữ giao tiếp thông dụng (Everyday Idioms)', 'B2', 'vocabulary', 'grammar-idioms', 'gi-phrases-idioms', 65, ['piece of cake', 'break a leg', 'on cloud nine', 'thành ngữ']),
          leaf('work-money-idioms', 'Thành ngữ về tiền bạc & công việc (Work Idioms)', 'B2', 'vocabulary', 'grammar-idioms', 'gi-phrases-idioms', 36, ['burn the midnight oil', 'cut corners', 'call it a day', 'công việc']),
          leaf('nature-animal-idioms', 'Thành ngữ về động vật & thiên nhiên (Nature Idioms)', 'C1', 'vocabulary', 'grammar-idioms', 'gi-phrases-idioms', 30, ['under the weather', 'once in a blue moon', 'elephant in the room']),
          leaf('essential-collocations', 'Cụm từ cố định (Essential Collocations)', 'B2', 'exam_prep', 'grammar-idioms', 'gi-phrases-idioms', 70, ['make a decision', 'take responsibility', 'pay attention', 'collocation']),
        ],
      },
    ],
  },
];

export const ALL_MINDMAP_SUB_BRANCHES: MindmapSubBranch[] =
  VOCABULARY_MINDMAP_BRANCHES.flatMap((b) => b.subBranches);

export const ALL_MINDMAP_LEAF_TOPICS: MindmapLeafTopic[] =
  ALL_MINDMAP_SUB_BRANCHES.flatMap((sb) => sb.leaves);

export const HEAVY_TOPIC_WORD_THRESHOLD = 45;

export const MINDMAP_TOTAL_COUNTS = {
  branches: VOCABULARY_MINDMAP_BRANCHES.length, // 8
  subBranches: ALL_MINDMAP_SUB_BRANCHES.length, // 28
  leaves: ALL_MINDMAP_LEAF_TOPICS.length, // 114
  standardWordsBaseline: 3404, // Exact seeded card sum across all 114 standard Mindmap decks
  targetTotalWords: ALL_MINDMAP_LEAF_TOPICS.reduce(
    (sum, item) => sum + item.targetWordCount,
    0
  ),
} as const;

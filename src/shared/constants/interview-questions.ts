export type InterviewCategoryId =
  | 'tech-product'
  | 'business-office'
  | 'scholarship-abroad'
  | 'elevator-pitch';

export interface InterviewQuestionItem {
  id: string;
  category: InterviewCategoryId;
  cefrLevel: 'B1' | 'B2' | 'C1';
  targetSeconds: 60 | 90 | 120;
  questionEn: string;
  questionVi: string;
  starPrompts: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  powerPhrases: Array<{ en: string; vi: string }>;
  sampleAnswerEn: string;
}

export const INTERVIEW_CATEGORY_META: Record<
  InterviewCategoryId,
  { labelVi: string; shortDescVi: string }
> = {
  'tech-product': {
    labelVi: 'Công nghệ / Sản phẩm',
    shortDescVi: 'Phỏng vấn Kỹ sư, Product, Data & xử lý sự cố thực chiến',
  },
  'business-office': {
    labelVi: 'Kinh doanh & Công sở',
    shortDescVi: 'Phỏng vấn hành vi, đàm phán, làm việc nhóm & lãnh đạo',
  },
  'scholarship-abroad': {
    labelVi: 'Học bổng / Du học',
    shortDescVi: 'Phỏng vấn học bổng Chevening, Erasmus, đại học quốc tế',
  },
  'elevator-pitch': {
    labelVi: 'Elevator Pitch 60s',
    shortDescVi: 'Giới thiệu bản thân, ý tưởng & dự án sắc nét trong 1 phút',
  },
};

export const INTERVIEW_QUESTIONS: readonly InterviewQuestionItem[] = [
  // ── 1. TECH & PRODUCT (7) ──
  {
    id: 'tech-01',
    category: 'tech-product',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Tell me about a challenging bug or outage you resolved under tight time pressure.',
    questionVi:
      'Kể về một lỗi nghiêm trọng hoặc sự cố hệ thống bạn đã xử lý dưới áp lực thời gian gấp.',
    starPrompts: {
      situation: 'Hệ thống gặp sự cố nào và ảnh hưởng tới ai?',
      task: 'Vai trò trực tiếp của bạn trong tình huống đó là gì?',
      action: 'Bạn khoanh vùng nguyên nhân gốc và sửa lỗi theo các bước nào?',
      result: 'Thời gian khắc phục bao lâu và bạn ngăn tái diễn ra sao?',
    },
    powerPhrases: [
      { en: 'isolated the root cause', vi: 'khoanh vùng nguyên nhân gốc' },
      { en: 'rolled out a hotfix', vi: 'triển khai bản vá nóng' },
      { en: 'minimized user downtime', vi: 'giảm thiểu thời gian gián đoạn' },
      { en: 'added automated regression tests', vi: 'bổ sung kiểm thử chống tái lỗi' },
    ],
    sampleAnswerEn:
      'Last quarter, our checkout API started timing out during a flash sale, affecting roughly fifteen percent of users. As the on-call engineer, I needed to restore service quickly without losing pending orders. I checked our latency logs, isolated the root cause to an unindexed database query, and rolled out a targeted index along with a short-term cache. Within twenty-five minutes, response times returned to normal, and I later added automated load checks so the issue would not happen again.',
  },
  {
    id: 'tech-02',
    category: 'tech-product',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'How do you prioritize features when stakeholders have conflicting demands?',
    questionVi:
      'Bạn ưu tiên tính năng thế nào khi các bên liên quan đưa ra yêu cầu mâu thuẫn nhau?',
    starPrompts: {
      situation: 'Bối cảnh có 2+ nhóm đều yêu cầu làm tính năng gấp.',
      task: 'Cần chốt roadmap minh bạch trong nguồn lực có hạn.',
      action: 'Dùng dữ liệu người dùng, ma trận Impact/Effort & họp đồng thuận.',
      result: 'Các bên đồng thuận và chỉ số sản phẩm tăng rõ rệt.',
    },
    powerPhrases: [
      { en: 'aligned stakeholders around user impact', vi: 'thống nhất các bên theo tác động người dùng' },
      { en: 'evaluated effort versus value', vi: 'đánh giá công sức so với giá trị' },
      { en: 'transparent trade-offs', vi: 'các đánh đổi minh bạch' },
      { en: 'delivered the highest-leverage item first', vi: 'ưu tiên hạng mục tác động lớn nhất trước' },
    ],
    sampleAnswerEn:
      'During a major release, our sales and support teams pushed for two competing features in the same sprint. My responsibility was to keep the roadmap focused without eroding trust. I gathered support ticket volume and revenue impact for both requests, then facilitated a brief alignment session showing transparent trade-offs. Everyone agreed to ship the onboarding fix first, which reduced support tickets by thirty percent, while scheduling the sales dashboard for the following sprint.',
  },
  {
    id: 'tech-03',
    category: 'tech-product',
    cefrLevel: 'C1',
    targetSeconds: 120,
    questionEn:
      'Describe a technical decision you later realized was suboptimal. What did you learn?',
    questionVi:
      'Kể về một quyết định kỹ thuật sau này bạn nhận ra chưa tối ưu và bài học rút ra.',
    starPrompts: {
      situation: 'Dự án và quyết định công nghệ ban đầu bạn chọn.',
      task: 'Mục tiêu ban đầu bạn muốn đạt (tốc độ, quy mô...).',
      action: 'Khi thấy nút thắt, bạn thừa nhận và tái cấu trúc từng phần thế nào?',
      result: 'Kết quả cải thiện và nguyên tắc bạn áp dụng về sau.',
    },
    powerPhrases: [
      { en: 'in hindsight, I over-engineered', vi: 'nhìn lại, tôi đã thiết kế quá phức tạp' },
      { en: 'created unnecessary maintenance overhead', vi: 'tạo gánh nặng bảo trì không cần thiết' },
      { en: 'migrated incrementally', vi: 'chuyển đổi từng bước an toàn' },
      { en: 'validate complexity against real traffic', vi: 'kiểm chứng độ phức tạp theo lưu lượng thật' },
    ],
    sampleAnswerEn:
      'Early on a side project, I split a modest web app into four microservices anticipating massive traffic. In hindsight, I over-engineered the architecture, which slowed down local debugging and deployments. Once I noticed the maintenance overhead, I consolidated two tightly coupled services back into a modular monolith incrementally. That experience taught me to optimize for team velocity first and scale out only when real bottlenecks appear.',
  },
  {
    id: 'tech-04',
    category: 'tech-product',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Walk me through a project where you improved performance or user experience measurably.',
    questionVi:
      'Trình bày một dự án bạn đã cải thiện hiệu năng hoặc trải nghiệm người dùng có số liệu đo lường.',
    starPrompts: {
      situation: 'Trang/luồng nào bị chậm hoặc người dùng bỏ cuộc nhiều?',
      task: 'Chỉ số mục tiêu cần kéo lên (tốc độ tải, tỷ lệ hoàn tất...).',
      action: 'Đo profile, tối ưu cụ thể (lazy-load, giảm query, làm rõ UI).',
      result: 'Con số trước và sau cải thiện.',
    },
    powerPhrases: [
      { en: 'profiled the bottleneck', vi: 'đo đạc điểm nghẽn thực tế' },
      { en: 'cut initial load time in half', vi: 'giảm một nửa thời gian tải đầu' },
      { en: 'streamlined the user flow', vi: 'tinh gọn luồng thao tác người dùng' },
      { en: 'measurable uplift in retention', vi: 'mức tăng giữ chân người dùng đo được' },
    ],
    sampleAnswerEn:
      'Our mobile dashboard was taking over four seconds to become interactive, causing high drop-off on slower networks. I profiled the JavaScript bundle, lazy-loaded heavy chart libraries, and deduplicated two redundant API calls. As a result, time to interactive dropped by forty-eight percent, and daily session completion rose noticeably over the next month.',
  },
  {
    id: 'tech-05',
    category: 'tech-product',
    cefrLevel: 'B1',
    targetSeconds: 60,
    questionEn:
      'How do you explain a complex technical concept to a non-technical teammate?',
    questionVi:
      'Bạn giải thích một khái niệm kỹ thuật phức tạp cho đồng nghiệp không chuyên kỹ thuật ra sao?',
    starPrompts: {
      situation: 'Cuộc trao đổi với bộ phận kinh doanh/thiết kế/khách hàng.',
      task: 'Giúp họ hiểu tác động thực tế để cùng ra quyết định.',
      action: 'Bỏ thuật ngữ nặng, dùng ví dụ đời thường và khung hình ảnh.',
      result: 'Họ hiểu ngay và chốt phương án nhanh chóng.',
    },
    powerPhrases: [
      { en: 'strip away unnecessary jargon', vi: 'lược bỏ thuật ngữ không cần thiết' },
      { en: 'anchor it to business outcomes', vi: 'gắn liền với kết quả kinh doanh' },
      { en: 'use a concrete everyday analogy', vi: 'dùng phép so sánh đời thường cụ thể' },
      { en: 'check for shared understanding', vi: 'kiểm tra sự hiểu thống nhất' },
    ],
    sampleAnswerEn:
      'Whenever I explain technical constraints to non-technical teammates, I start with the user impact rather than the code. For instance, I compared database caching to keeping frequently used ingredients on the kitchen counter instead of walking to the pantry every time. That analogy helped our marketing lead immediately understand why a small cache investment would make campaign pages load much faster.',
  },
  {
    id: 'tech-06',
    category: 'tech-product',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Describe a time you disagreed with a senior teammate during a code or design review.',
    questionVi:
      'Kể về lần bạn bất đồng quan điểm với đồng nghiệp cấp cao hơn trong buổi review code hoặc thiết kế.',
    starPrompts: {
      situation: 'Buổi review cụ thể và điểm khác biệt giữa 2 phương án.',
      task: 'Bảo vệ chất lượng sản phẩm nhưng vẫn giữ tinh thần tôn trọng.',
      action: 'Chuẩn bị dữ liệu/benchmark nhỏ, đặt câu hỏi mở thay vì đối đầu.',
      result: 'Hai bên chọn được giải pháp tốt hơn và giữ quan hệ tốt.',
    },
    powerPhrases: [
      { en: 'approached it with curiosity', vi: 'tiếp cận với tinh thần tò mò học hỏi' },
      { en: 'backed my concern with a quick benchmark', vi: 'chứng minh lo ngại bằng phép đo nhanh' },
      { en: 'focused on the product rather than ego', vi: 'tập trung vào sản phẩm thay vì cái tôi' },
      { en: 'reached a stronger hybrid solution', vi: 'đạt được giải pháp dung hòa tốt hơn' },
    ],
    sampleAnswerEn:
      'During a design review, a senior engineer proposed polling our server every three seconds for live updates. I was concerned about mobile battery drain and server load, so I approached it with curiosity and ran a quick benchmark comparing polling against event-driven updates. Seeing the numbers, we agreed on a lightweight fallback approach that cut server requests by eighty percent while keeping the code simple.',
  },
  {
    id: 'tech-07',
    category: 'tech-product',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'How do you stay up to date with rapidly evolving tools without getting distracted?',
    questionVi:
      'Bạn cập nhật công nghệ thay đổi nhanh bằng cách nào mà không bị phân tâm?',
    starPrompts: {
      situation: 'Thực tế công nghệ mới xuất hiện liên tục mỗi tuần.',
      task: 'Cân bằng giữa học cái mới và đào sâu nền tảng cốt lõi.',
      action: 'Chọn lọc nguồn tin cậy + thử nghiệm nhỏ vào cuối tuần cho bài toán thật.',
      result: 'Ứng dụng trúng công nghệ hữu ích vào dự án thực tế.',
    },
    powerPhrases: [
      { en: 'separate hype from durable fundamentals', vi: 'tách biệt trào lưu khỏi nền tảng bền vững' },
      { en: 'build small time-boxed prototypes', vi: 'làm bản thử nghiệm nhỏ giới hạn thời gian' },
      { en: 'curated release notes', vi: 'ghi chú phát hành có chọn lọc' },
      { en: 'apply what solves a real bottleneck', vi: 'chỉ áp dụng thứ giải quyết nút thắt thật' },
    ],
    sampleAnswerEn:
      'I focus on strong fundamentals first and treat new tools with selective curiosity. Each week I skim release notes from the core ecosystem I work in, and if a tool addresses a real bottleneck we face, I spend two hours building a small prototype. That habit keeps me sharp without chasing every passing trend.',
  },

  // ── 2. BUSINESS & OFFICE (7) ──
  {
    id: 'biz-01',
    category: 'business-office',
    cefrLevel: 'B1',
    targetSeconds: 60,
    questionEn: 'Tell me about yourself and what draws you to this role.',
    questionVi: 'Hãy giới thiệu ngắn gọn về bản thân và điều gì thu hút bạn ở vị trí này.',
    starPrompts: {
      situation: 'Hiện tại bạn đang làm gì và thế mạnh nổi bật nhất là gì?',
      task: 'Một thành tựu tiêu biểu chứng minh năng lực của bạn.',
      action: 'Kỹ năng đó liên kết trực tiếp với nhu cầu công ty ra sao?',
      result: 'Mục tiêu đóng góp của bạn trong 6–12 tháng tới.',
    },
    powerPhrases: [
      { en: 'over the past three years, I have focused on', vi: 'trong 3 năm qua, tôi tập trung vào' },
      { en: 'a highlight of my recent work was', vi: 'một điểm sáng gần đây của tôi là' },
      { en: 'what excites me most about this role is', vi: 'điều khiến tôi hào hứng nhất ở vị trí này là' },
      { en: 'hit the ground running', vi: 'nhanh chóng bắt nhịp và tạo giá trị' },
    ],
    sampleAnswerEn:
      'I am an operations analyst with three years of experience helping e-commerce teams streamline fulfillment and reduce delivery delays. A highlight of my recent work was redesigning our weekly inventory report, which cut stockouts by twenty percent. What excites me most about this role is your expansion into regional logistics, where I can apply my data skills right away.',
  },
  {
    id: 'biz-02',
    category: 'business-office',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Describe a time you had to deliver bad news to a client or manager.',
    questionVi:
      'Kể về lần bạn phải báo tin xấu (trễ hạn, vượt ngân sách...) cho khách hàng hoặc sếp.',
    starPrompts: {
      situation: 'Sự cố phát sinh ảnh hưởng đến cam kết ban đầu.',
      task: 'Thông báo sớm, trung thực nhưng không gây hoang mang.',
      action: 'Mang sẵn 2 phương án khắc phục kèm mốc thời gian mới cụ thể.',
      result: 'Khách hàng/sếp đánh giá cao sự minh bạch và giữ niềm tin.',
    },
    powerPhrases: [
      { en: 'flagged the risk proactively', vi: 'cảnh báo rủi ro chủ động từ sớm' },
      { en: 'came prepared with two recovery options', vi: 'chuẩn bị sẵn 2 phương án khắc phục' },
      { en: 'took full ownership without excuses', vi: 'nhận trách nhiệm thẳng thắn không đổ lỗi' },
      { en: 'preserved long-term client trust', vi: 'giữ vững niềm tin lâu dài của khách hàng' },
    ],
    sampleAnswerEn:
      'When a key vendor delayed our printing batch by five days, I knew our campaign launch was at risk. Instead of waiting until the last minute, I flagged the risk proactively to the client and came prepared with two recovery options: launching digital assets first or splitting shipment to key stores. They chose the phased rollout and thanked our team for being transparent early.',
  },
  {
    id: 'biz-03',
    category: 'business-office',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Give an example of when you resolved a conflict inside your team.',
    questionVi: 'Nêu một ví dụ bạn đã hòa giải xung đột trong đội nhóm.',
    starPrompts: {
      situation: 'Bất đồng giữa các thành viên (tiến độ, cách làm, trách nhiệm).',
      task: 'Đưa cả nhóm quay lại mục tiêu chung mà không thiên vị.',
      action: 'Lắng nghe riêng từng phía, làm rõ tiêu chí đánh giá khách quan.',
      result: 'Nhóm phối hợp trơn tru và hoàn thành dự án đúng hạn.',
    },
    powerPhrases: [
      { en: 'listened to both perspectives objectively', vi: 'lắng nghe khách quan cả hai phía' },
      { en: 'reframed the debate around shared goals', vi: 'đưa cuộc tranh luận về mục tiêu chung' },
      { en: 'clarified ownership and handoffs', vi: 'làm rõ trách nhiệm và điểm bàn giao' },
      { en: 'restored team momentum', vi: 'khôi phục nhịp phối hợp của nhóm' },
    ],
    sampleAnswerEn:
      'Two teammates clashed over whether to prioritize visual polish or faster campaign turnaround. I met briefly with each person to understand their concerns, then reframed the discussion around our shared launch goal. By defining a clear checklist for "good enough to ship" and reserving polish for top-performing ads, both felt heard and we hit our deadline cleanly.',
  },
  {
    id: 'biz-04',
    category: 'business-office',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn: 'What is your biggest weakness, and how are you actively working on it?',
    questionVi: 'Điểm yếu lớn nhất của bạn là gì và bạn đang chủ động khắc phục nó ra sao?',
    starPrompts: {
      situation: 'Nêu 1 điểm yếu thật (không sáo rỗng kiểu "quá cầu toàn").',
      task: 'Tác động nhỏ trước đây của điểm yếu này lên công việc.',
      action: 'Hệ thống/thói quen cụ thể bạn đang áp dụng để cải thiện.',
      result: 'Sự tiến bộ rõ ràng gần đây.',
    },
    powerPhrases: [
      { en: 'an area I have been deliberately improving is', vi: 'một khía cạnh tôi đang chủ động cải thiện là' },
      { en: 'used to over-prepare before speaking up', vi: 'từng chuẩn bị quá kỹ trước khi dám phát biểu' },
      { en: 'built a concrete habit to counter this', vi: 'xây dựng thói quen cụ thể để khắc phục' },
      { en: 'noticed much faster feedback loops', vi: 'nhận thấy vòng phản hồi nhanh hơn hẳn' },
    ],
    sampleAnswerEn:
      'An area I have been deliberately improving is delegating earlier instead of trying to polish every detail myself. Earlier in my career, holding onto tasks too long created bottlenecks during busy weeks. Now I write a clear brief upfront, align on checkpoints, and trust my teammates with execution, which has freed me to focus on higher-level planning.',
  },
  {
    id: 'biz-05',
    category: 'business-office',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Tell me about a time you had to persuade others to adopt a new idea or process.',
    questionVi: 'Kể về lần bạn thuyết phục mọi người áp dụng một ý tưởng hoặc quy trình mới.',
    starPrompts: {
      situation: 'Quy trình cũ gây tốn thời gian hoặc sai sót lặp lại.',
      task: 'Thuyết phục đội ngũ vốn ngại thay đổi thử cách làm mới.',
      action: 'Chạy thí điểm quy mô nhỏ 2 tuần để chứng minh kết quả thực tế.',
      result: 'Cả phòng ban áp dụng chính thức, tiết kiệm giờ làm mỗi tuần.',
    },
    powerPhrases: [
      { en: 'proposed a low-risk two-week pilot', vi: 'đề xuất thử nghiệm ít rủi ro trong 2 tuần' },
      { en: 'let the results speak for themselves', vi: 'để kết quả thực tế tự lên tiếng' },
      { en: 'addressed skepticism with concrete data', vi: 'giải tỏa nghi ngại bằng dữ liệu cụ thể' },
      { en: 'saved four hours per week', vi: 'tiết kiệm 4 giờ làm việc mỗi tuần' },
    ],
    sampleAnswerEn:
      'Our team spent every Friday afternoon manually compiling weekly metrics into slides. Because people were hesitant to switch tools, I proposed a low-risk two-week pilot using a shared automated template for just one project. Once everyone saw it cut reporting time from three hours to twenty minutes, the entire department adopted it.',
  },
  {
    id: 'biz-06',
    category: 'business-office',
    cefrLevel: 'B1',
    targetSeconds: 60,
    questionEn: 'How do you manage multiple urgent deadlines at the same time?',
    questionVi: 'Bạn quản lý nhiều deadline gấp cùng lúc như thế nào?',
    starPrompts: {
      situation: 'Giai đoạn cao điểm có 3–4 đầu việc đổ dồn cùng tuần.',
      task: 'Đảm bảo việc quan trọng nhất không bị trễ và không kiệt sức.',
      action: 'Phân loại theo tác động, chia khối thời gian tập trung, trao đổi sớm nếu cần dời lịch.',
      result: 'Hoàn thành đúng hẹn các hạng mục cốt lõi.',
    },
    powerPhrases: [
      { en: 'rank tasks by business impact and urgency', vi: 'xếp hạng việc theo tác động và độ gấp' },
      { en: 'time-block deep focus sessions', vi: 'chặn khung giờ tập trung sâu' },
      { en: 'renegotiate non-critical scope early', vi: 'thương lượng sớm các phần chưa cấp bách' },
      { en: 'keep stakeholders updated proactively', vi: 'cập nhật chủ động cho các bên liên quan' },
    ],
    sampleAnswerEn:
      'When several deadlines collide, I spend ten minutes listing every deliverable and ranking them by true business impact rather than whoever messaged last. I time-block focused hours for the top priority and communicate realistic delivery times upfront for secondary items. That keeps surprises off everyone’s radar and protects quality.',
  },
  {
    id: 'biz-07',
    category: 'business-office',
    cefrLevel: 'C1',
    targetSeconds: 120,
    questionEn:
      'Describe a project that failed or missed its target. How did you respond?',
    questionVi: 'Kể về một dự án thất bại hoặc không đạt chỉ tiêu và cách bạn phản ứng.',
    starPrompts: {
      situation: 'Mục tiêu dự án và lý do thực tế khiến kết quả chưa đạt.',
      task: 'Đánh giá trung thực, tránh đổ lỗi và rút bài học có ích.',
      action: 'Tổ chức buổi rút kinh nghiệm không đổ lỗi, điều chỉnh chiến lược vòng sau.',
      result: 'Chiến dịch/dự án kế tiếp vượt mục tiêu nhờ bài học đó.',
    },
    powerPhrases: [
      { en: 'fell short of our initial target', vi: 'chưa đạt mục tiêu ban đầu' },
      { en: 'conducted a blameless post-mortem', vi: 'rút kinh nghiệm khách quan không đổ lỗi' },
      { en: 'pinpointed a flawed assumption', vi: 'chỉ ra giả định sai lệch ban đầu' },
      { en: 'applied those insights to the next launch', vi: 'áp dụng bài học đó vào đợt ra mắt kế tiếp' },
    ],
    sampleAnswerEn:
      'A webinar series I organized last year fell short of our attendance target by forty percent. Rather than brushing it off, I ran a blameless post-mortem and surveyed registrants. We discovered our topic was too broad and the timing clashed with local work hours. Applying those insights, we narrowed the next session to a practical workshop at lunchtime and exceeded our sign-up goal by thirty-five percent.',
  },

  // ── 3. SCHOLARSHIP & STUDY ABROAD (7) ──
  {
    id: 'sch-01',
    category: 'scholarship-abroad',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Why did you choose this specific university and program over other options?',
    questionVi: 'Vì sao bạn chọn đúng trường đại học và chương trình học này thay vì các lựa chọn khác?',
    starPrompts: {
      situation: 'Nền tảng học thuật/công việc hiện tại của bạn.',
      task: 'Khoảng trống kiến thức bạn muốn lấp đầy.',
      action: '2 điểm đặc thù của chương trình (môn học, phòng lab, giáo sư).',
      result: 'Chương trình này mở đường cho mục tiêu dài hạn ra sao.',
    },
    powerPhrases: [
      { en: 'uniquely bridges theory and applied practice', vi: 'kết nối độc đáo giữa lý thuyết và thực tiễn' },
      { en: 'drawn specifically to the module on', vi: 'đặc biệt bị thu hút bởi học phần về' },
      { en: 'aligns directly with my research focus', vi: 'khớp trực tiếp với hướng nghiên cứu của tôi' },
      { en: 'translate these frameworks back home', vi: 'ứng dụng các mô hình này tại quê nhà' },
    ],
    sampleAnswerEn:
      'What sets this program apart for me is how it bridges public policy theory with applied data analytics. Having worked on urban transit projects for two years, I realized I need stronger econometric modeling skills. I am particularly drawn to your Sustainable Cities lab, which will equip me to design evidence-based transport initiatives when I return to Vietnam.',
  },
  {
    id: 'sch-02',
    category: 'scholarship-abroad',
    cefrLevel: 'C1',
    targetSeconds: 120,
    questionEn:
      'How will your studies contribute to your home community after graduation?',
    questionVi: 'Việc học của bạn sẽ đóng góp thiết thực gì cho cộng đồng quê nhà sau khi tốt nghiệp?',
    starPrompts: {
      situation: 'Vấn đề thực tế bạn nhìn thấy tại Việt Nam/cộng đồng.',
      task: 'Vai trò cụ thể bạn muốn đảm nhận sau khi về nước.',
      action: 'Kế hoạch ngắn hạn (1–2 năm) và dài hạn (5 năm) rõ ràng.',
      result: 'Tác động đo lường được cho xã hội/ngành nghề.',
    },
    powerPhrases: [
      { en: 'in the short term, I aim to', vi: 'trong ngắn hạn, tôi đặt mục tiêu' },
      { en: 'address a pressing local gap', vi: 'giải quyết một khoảng trống cấp thiết tại địa phương' },
      { en: 'build cross-border partnerships', vi: 'xây dựng cầu nối hợp tác xuyên biên giới' },
      { en: 'create a ripple effect', vi: 'tạo hiệu ứng lan tỏa lâu dài' },
    ],
    sampleAnswerEn:
      'In Vietnam, small agricultural cooperatives still struggle to meet international sustainability standards for export. In the short term after graduating, I aim to join a regional agri-tech advisory team to help farmers adopt traceable low-carbon practices. Over five years, I plan to build an open training toolkit in Vietnamese so rural communities can access global markets fairly.',
  },
  {
    id: 'sch-03',
    category: 'scholarship-abroad',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Tell us about a leadership experience where you motivated people without formal authority.',
    questionVi: 'Kể về một trải nghiệm lãnh đạo khi bạn truyền cảm hứng cho nhóm mà không có chức danh chính thức.',
    starPrompts: {
      situation: 'Dự án cộng đồng, CLB sinh viên hoặc nhóm liên phòng ban.',
      task: 'Gắn kết các tình nguyện viên khi mọi người bắt đầu nản.',
      action: 'Lắng nghe động lực cá nhân, chia nhỏ mốc thắng nhanh và làm gương.',
      result: 'Hoàn thành chiến dịch và duy trì được đội ngũ kế cận.',
    },
    powerPhrases: [
      { en: 'led through influence rather than title', vi: 'dẫn dắt bằng sức ảnh hưởng thay vì chức danh' },
      { en: 'connected tasks to each member’s strengths', vi: 'gắn nhiệm vụ với thế mạnh từng thành viên' },
      { en: 'celebrated early milestones', vi: 'ghi nhận kịp thời các cột mốc nhỏ' },
      { en: 'sustained volunteer engagement', vi: 'duy trì nhiệt huyết của tình nguyện viên' },
    ],
    sampleAnswerEn:
      'While co-organizing a free weekend English club for high schoolers, volunteer attendance began to drop midway through the semester. Without any formal authority, I spoke individually with our mentors to learn what excited them, paired each person with topics they loved, and introduced short weekly reflection huddles. Participation bounced back above ninety percent, and we supported over eighty students through exams.',
  },
  {
    id: 'sch-04',
    category: 'scholarship-abroad',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'How do you plan to adapt to cultural differences and academic pressure abroad?',
    questionVi: 'Bạn dự định thích nghi thế nào với khác biệt văn hóa và áp lực học tập ở nước ngoài?',
    starPrompts: {
      situation: 'Nhận thức thực tế về cú sốc văn hóa và phương pháp học tự lập.',
      task: 'Giữ vững kết quả học tập và sức khỏe tinh thần.',
      action: 'Chủ động tham gia nhóm học, giờ tiếp sinh viên của giảng viên & sinh hoạt cân bằng.',
      result: 'Biến đa văn hóa thành lợi thế mở rộng góc nhìn.',
    },
    powerPhrases: [
      { en: 'embrace cultural differences with openness', vi: 'đón nhận khác biệt văn hóa bằng tâm thế cởi mở' },
      { en: 'seek early academic feedback', vi: 'chủ động xin phản hồi học thuật từ sớm' },
      { en: 'build a supportive peer network', vi: 'xây dựng mạng lưới bạn học hỗ trợ nhau' },
      { en: 'maintain a steady weekly rhythm', vi: 'duy trì nhịp sinh hoạt ổn định mỗi tuần' },
    ],
    sampleAnswerEn:
      'Moving to a new academic system definitely comes with an adjustment period, especially around seminar debate and independent writing. I plan to use university writing centers early, attend professor office hours proactively, and join one student society outside my major to build friendships across cultures. Staying structured yet open-minded has always helped me thrive in new environments.',
  },
  {
    id: 'sch-05',
    category: 'scholarship-abroad',
    cefrLevel: 'C1',
    targetSeconds: 90,
    questionEn:
      'What makes you a strong ambassador for this scholarship network?',
    questionVi: 'Điều gì khiến bạn trở thành đại sứ xứng đáng cho mạng lưới học bổng này?',
    starPrompts: {
      situation: 'Những hoạt động kết nối cộng đồng bạn đã làm từ trước.',
      task: 'Chứng minh bạn không chỉ nhận học bổng mà còn đóng góp lại cho mạng lưới.',
      action: 'Chia sẻ kinh nghiệm, kết nối cựu sinh viên & hỗ trợ thế hệ sau.',
      result: 'Cam kết đồng hành dài hạn sau tốt nghiệp.',
    },
    powerPhrases: [
      { en: 'a bridge between alumni and emerging talent', vi: 'cầu nối giữa cựu học giả và thế hệ trẻ' },
      { en: 'proven track record of mentoring', vi: 'bề dày kinh nghiệm hướng dẫn thực tế' },
      { en: 'give back to the scholar community', vi: 'đóng góp ngược lại cho cộng đồng học bổng' },
      { en: 'amplify shared values', vi: 'lan tỏa những giá trị chung' },
    ],
    sampleAnswerEn:
      'To me, a scholarship is not just financial support—it is a lifelong responsibility to lift others. Over the past two years, I have mentored twelve undergraduates on research writing and career planning. Joining this network, I would actively share cross-cultural perspectives on campus and later serve as a local mentor connecting Vietnamese applicants with alumni.',
  },
  {
    id: 'sch-06',
    category: 'scholarship-abroad',
    cefrLevel: 'B2',
    targetSeconds: 90,
    questionEn:
      'Describe an obstacle you overcame that shaped who you are today.',
    questionVi: 'Kể về một trở ngại lớn bạn đã vượt qua và nó đã định hình con người bạn hôm nay thế nào.',
    starPrompts: {
      situation: 'Khó khăn thực tế bạn từng đối mặt (tài chính, ngôn ngữ, thất bại đầu tiên...).',
      task: 'Quyết tâm vượt qua thay vì bỏ cuộc.',
      action: 'Những bước đi bền bỉ hàng ngày giúp bạn lật ngược tình thế.',
      result: 'Kết quả đạt được và phẩm chất bền bỉ hình thành từ đó.',
    },
    powerPhrases: [
      { en: 'a turning point in my resilience', vi: 'một bước ngoặt rèn bản lĩnh kiên cường' },
      { en: 'broke an overwhelming barrier into daily habits', vi: 'chia nhỏ rào cản lớn thành thói quen mỗi ngày' },
      { en: 'stayed disciplined despite setbacks', vi: 'giữ kỷ luật bất chấp trở ngại' },
      { en: 'shaped my empathy and grit', vi: 'hun đúc sự thấu cảm và bền bỉ của tôi' },
    ],
    sampleAnswerEn:
      'Growing up in a rural province with limited English resources, I struggled badly during my first semester of university lectures in English. Instead of withdrawing, I broke the barrier into daily habits—shadowing podcasts for twenty minutes every morning and joining peer study groups. Within a year, I went from barely following lectures to presenting my team’s capstone research in English.',
  },
  {
    id: 'sch-07',
    category: 'scholarship-abroad',
    cefrLevel: 'B2',
    targetSeconds: 60,
    questionEn:
      'Why do you want to pursue this degree now rather than two years later?',
    questionVi: 'Tại sao bạn muốn theo học chương trình này ngay lúc này chứ không phải 2 năm nữa?',
    starPrompts: {
      situation: 'Những trải nghiệm thực tiễn bạn đã tích lũy đủ đến thời điểm này.',
      task: 'Chỉ ra điểm chín muồi để học chuyên sâu.',
      action: 'Mối liên kết giữa câu hỏi thực tế đang gặp và kiến thức chương trình.',
      result: 'Thời điểm vàng để tăng tốc tác động nghề nghiệp.',
    },
    powerPhrases: [
      { en: 'reached an inflection point in my career', vi: 'chạm đúng điểm bước ngoặt trong sự nghiệp' },
      { en: 'hands-on context to ask sharper questions', vi: 'nền tảng thực chiến để đặt câu hỏi sắc bén hơn' },
      { en: 'the timing is critical because', vi: 'thời điểm này đặc biệt quan trọng vì' },
      { en: 'maximize the return on this degree', vi: 'tối đa hóa giá trị từ tấm bằng này' },
    ],
    sampleAnswerEn:
      'Three years of hands-on work have given me enough real-world context to know exactly which questions I want to solve, while keeping me agile enough to pivot into leadership. Right now my industry is undergoing a rapid green transition, so gaining specialized skills this year will let me contribute while the standards are still being shaped.',
  },

  // ── 4. ELEVATOR PITCH 60 SECONDS (7) ──
  {
    id: 'pitch-01',
    category: 'elevator-pitch',
    cefrLevel: 'B1',
    targetSeconds: 60,
    questionEn:
      'Give a 60-second elevator pitch introducing yourself at an international networking event.',
    questionVi:
      'Giới thiệu bản thân ấn tượng trong 60 giây tại một sự kiện kết nối quốc tế.',
    starPrompts: {
      situation: 'Hook mở đầu: Bạn là ai và giúp ai giải quyết việc gì?',
      task: '1 con số hoặc dự án chứng minh năng lực thật.',
      action: 'Điều bạn đang tìm kiếm/quan tâm tại sự kiện hôm nay.',
      result: 'Câu mở lời tự nhiên mời đối phương trao đổi tiếp.',
    },
    powerPhrases: [
      { en: 'I help teams turn complex data into', vi: 'tôi giúp các đội nhóm biến dữ liệu phức tạp thành' },
      { en: 'most recently, I led', vi: 'gần đây nhất, tôi đã dẫn dắt' },
      { en: 'I am here to connect with people working on', vi: 'tôi tới đây để kết nối với những người làm về' },
      { en: 'what brings you to the event today?', vi: 'điều gì đưa bạn tới sự kiện hôm nay?' },
    ],
    sampleAnswerEn:
      'Hi, I am Minh, a product designer who helps education startups turn complex study workflows into simple daily habits. Most recently, I redesigned a mobile onboarding experience that lifted first-week retention by twenty-two percent. Today I am eager to meet founders and educators exploring accessible learning tools—what brings you to the summit?',
  },
  {
    id: 'pitch-02',
    category: 'elevator-pitch',
    cefrLevel: 'B2',
    targetSeconds: 60,
    questionEn:
      'Pitch a mobile app or digital product idea to an investor in 60 seconds.',
    questionVi: 'Thuyết trình ý tưởng một ứng dụng/sản phẩm số cho nhà đầu tư trong 60 giây.',
    starPrompts: {
      situation: 'Nỗi đau rõ ràng của thị trường (Problem).',
      task: 'Giải pháp khác biệt của bạn (Solution).',
      action: 'Tín hiệu thực tế hoặc cách kiếm tiền bền vững (Traction).',
      result: 'Lời kêu gọi hành động gọn gàng (Ask).',
    },
    powerPhrases: [
      { en: 'here is the core pain point', vi: 'đây là nỗi đau cốt lõi' },
      { en: 'unlike existing alternatives, our product', vi: 'khác với lựa chọn hiện có, sản phẩm của chúng tôi' },
      { en: 'early pilot users showed', vi: 'người dùng thử nghiệm sớm cho thấy' },
      { en: 'we would love to share a quick demo', vi: 'chúng tôi rất muốn gửi bạn bản demo nhanh' },
    ],
    sampleAnswerEn:
      'Millions of busy commuters want to practice spoken English, yet most apps require staring at a screen for thirty minutes. Our platform offers five-minute hands-free audio drills tailored to real workplace scenarios like meetings and interviews. In our early pilot with three hundred learners, seventy percent kept a two-week streak. I would love to show you a two-minute demo after this session.',
  },
  {
    id: 'pitch-03',
    category: 'elevator-pitch',
    cefrLevel: 'B2',
    targetSeconds: 60,
    questionEn:
      'Summarize your latest project update for an executive who only has one minute.',
    questionVi: 'Tóm tắt tiến độ dự án mới nhất cho lãnh đạo cấp cao chỉ có đúng 1 phút.',
    starPrompts: {
      situation: 'Kết luận chính trước (Bottom Line Up Front — xanh/vàng/đỏ).',
      task: '2 mốc quan trọng vừa hoàn thành.',
      action: '1 rủi ro cần lưu ý và cách đội đang xử lý.',
      result: 'Quyết định hoặc hỗ trợ duy nhất bạn cần từ sếp.',
    },
    powerPhrases: [
      { en: 'the bottom line is we are on track', vi: 'tóm lại là chúng ta đang đúng tiến độ' },
      { en: 'two key milestones are complete', vi: 'hai cột mốc quan trọng đã hoàn tất' },
      { en: 'the single risk on our radar is', vi: 'rủi ro duy nhất đang theo sát là' },
      { en: 'the only decision we need today is', vi: 'quyết định duy nhất cần hôm nay là' },
    ],
    sampleAnswerEn:
      'The bottom line is our Q3 launch is on track for October fifteenth. Two key milestones are complete: security review passed with zero blockers, and onboarding copy is finalized. The single risk on our radar is partner API testing, which we are mitigating with a mock sandbox. The only sign-off I need from you today is approving the soft-launch email list.',
  },
  {
    id: 'pitch-04',
    category: 'elevator-pitch',
    cefrLevel: 'B2',
    targetSeconds: 60,
    questionEn:
      'Pitch why your company should adopt a 4-hour weekly "No-Meeting Deep Work" block.',
    questionVi: 'Thuyết phục công ty áp dụng khung 4 giờ "Không họp — Tập trung sâu" mỗi tuần trong 60 giây.',
    starPrompts: {
      situation: 'Chi phí ẩn của lịch họp vụn làm đứt mạch tập trung.',
      task: 'Đề xuất cụ thể: chiều thứ Tư không họp nội bộ.',
      action: 'Đo lường bằng tốc độ hoàn thành công việc & khảo sát nhân viên sau 1 tháng.',
      result: 'Đề nghị thử nghiệm 4 tuần không tốn ngân sách.',
    },
    powerPhrases: [
      { en: 'context switching quietly drains', vi: 'việc nhảy qua lại giữa các việc âm thầm bào mòn' },
      { en: 'a simple zero-cost experiment', vi: 'một thử nghiệm đơn giản 0 chi phí' },
      { en: 'protect uninterrupted focus time', vi: 'bảo vệ khung giờ tập trung liền mạch' },
      { en: 'review the results after four weeks', vi: 'đánh giá lại kết quả sau 4 tuần' },
    ],
    sampleAnswerEn:
      'Right now, fragmented calendars mean our team rarely gets two uninterrupted hours to tackle deep work. I am proposing a zero-cost experiment: designating Wednesday afternoons as a company-wide no-meeting focus block. Client calls remain exempt, while internal updates move to brief written check-ins. Let us pilot this for four weeks and measure sprint throughput and team satisfaction.',
  },
  {
    id: 'pitch-05',
    category: 'elevator-pitch',
    cefrLevel: 'B1',
    targetSeconds: 60,
    questionEn:
      'Present a book, podcast, or habit that noticeably upgraded your productivity.',
    questionVi: 'Giới thiệu 1 cuốn sách, podcast hoặc thói quen giúp bạn nâng hiệu suất rõ rệt trong 60 giây.',
    starPrompts: {
      situation: 'Vấn đề bạn từng gặp trước khi biết thói quen/cuốn sách này.',
      task: 'Ý tưởng cốt lõi hấp dẫn nhất của nó là gì?',
      action: 'Cách bạn áp dụng vào 10 phút mỗi ngày.',
      result: 'Thay đổi cụ thể và lời gợi ý cho người nghe.',
    },
    powerPhrases: [
      { en: 'one small shift that transformed my week', vi: 'một thay đổi nhỏ giúp cả tuần tôi khác hẳn' },
      { en: 'the core takeaway is surprisingly simple', vi: 'bài học cốt lõi đơn giản đến bất ngờ' },
      { en: 'instead of relying on willpower', vi: 'thay vì trông chờ vào ý chí' },
      { en: 'if you try one thing this week', vi: 'nếu tuần này bạn thử đúng 1 điều' },
    ],
    sampleAnswerEn:
      'One small shift that transformed my week came from Atomic Habits: shrinking a goal until it feels effortless to start. I used to skip English practice whenever I did not have a full hour. Now I commit to just five minutes right after morning coffee. Because starting is frictionless, five minutes usually turns into twenty—and my consistency has tripled.',
  },
  {
    id: 'pitch-06',
    category: 'elevator-pitch',
    cefrLevel: 'B2',
    targetSeconds: 60,
    questionEn:
      'Pitch yourself for a career switch into a new industry without direct prior titles.',
    questionVi: 'Tự giới thiệu khi chuyển ngành mà chưa từng giữ chức danh trực tiếp trước đó (60 giây).',
    starPrompts: {
      situation: 'Nền tảng ngành cũ mang lại góc nhìn lợi thế nào?',
      task: 'Kỹ năng chuyển đổi được (transferable skills) khớp ngành mới.',
      action: 'Dự án thực tế/chứng chỉ chứng minh bạn đã chủ động chuẩn bị.',
      result: 'Giá trị khác biệt khi kết hợp 2 lĩnh vực.',
    },
    powerPhrases: [
      { en: 'bring a cross-functional advantage', vi: 'mang lại lợi thế liên ngành' },
      { en: 'directly transferable to this field', vi: 'chuyển giao trực tiếp sang lĩnh vực này' },
      { en: 'built a hands-on portfolio project', vi: 'tự xây dựng dự án thực tế chứng minh' },
      { en: 'bridge both worlds effectively', vi: 'kết nối hiệu quả cả hai mảng' },
    ],
    sampleAnswerEn:
      'Although my background is in customer success, that experience is my biggest asset moving into product management. Over four years of interviewing hundreds of clients, I learned to uncover hidden user pain points quickly. To bridge into product, I led two beta feedback cycles and built a hands-on case study—so I can connect customer voice directly with engineering execution.',
  },
  {
    id: 'pitch-07',
    category: 'elevator-pitch',
    cefrLevel: 'C1',
    targetSeconds: 60,
    questionEn:
      'Deliver a compelling 60-second closing statement at the end of a final-round interview.',
    questionVi: 'Trình bày 60 giây chốt ấn tượng cuối vòng phỏng vấn chung kết.',
    starPrompts: {
      situation: 'Cảm ơn ngắn gọn và nhắc lại 1 điểm ấn tượng từ buổi trò chuyện.',
      task: 'Khẳng định lại 2 thế mạnh khớp nhất với bài toán của công ty.',
      action: 'Cho thấy năng lượng sẵn sàng đồng hành.',
      result: 'Đặt 1 câu hỏi sắc sảo về kỳ vọng 90 ngày đầu.',
    },
    powerPhrases: [
      { en: 'our conversation today reinforced my excitement', vi: 'buổi trò chuyện hôm nay càng củng cố sự hào hứng của tôi' },
      { en: 'aligns closely with what I enjoy solving', vi: 'khớp sát với những bài toán tôi thích giải quyết' },
      { en: 'what would success look like in the first 90 days?', vi: 'thành công trong 90 ngày đầu sẽ trông như thế nào?' },
      { en: 'look forward to contributing to the team', vi: 'mong được đóng góp cùng đội ngũ' },
    ],
    sampleAnswerEn:
      'Thank you both for such a thoughtful discussion. Hearing about your plan to localize the platform across Southeast Asia really reinforced my excitement for this role, because cross-market launches are exactly what I love solving. Between my analytics track record and bilingual communication skills, I am confident I can add value early. Before we wrap up, what would great performance look like in the first ninety days?',
  },
];

import type { EssayTaskType } from '@/domain/writing/academic-essay-analyzer';

export type Task1ChartKind = 'line' | 'bar' | 'pie' | 'process';

export interface LineBarSeries {
  name: string;
  color: string;
  values: number[];
}

export interface PieSliceData {
  label: string;
  percent: number;
  color: string;
}

export interface ProcessStageData {
  step: number;
  title: string;
  detail: string;
}

export interface Task1ChartSpec {
  kind: Task1ChartKind;
  unit: string;
  yMax?: number;
  labels?: string[];
  series?: LineBarSeries[];
  slices?: PieSliceData[];
  stages?: ProcessStageData[];
}

export interface EssayPromptItem {
  id: string;
  taskType: EssayTaskType;
  categoryLabel: string;
  cefrLevel: 'B1' | 'B2' | 'C1';
  recommendedMinutes: 20 | 40;
  minWords: 150 | 250;
  titleEn: string;
  titleVi: string;
  promptEn: string;
  promptVi: string;
  chart?: Task1ChartSpec;
  vocabChips: string[];
  outlineSteps: Array<{ section: string; guideVi: string }>;
}

export const TASK1_ESSAY_PROMPTS: readonly EssayPromptItem[] = [
  {
    id: 't1-line-renewable',
    taskType: 'task1',
    categoryLabel: 'Biểu đồ đường (Line)',
    cefrLevel: 'B2',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'Renewable Energy Share in Electricity Generation (2005–2025)',
    titleVi: 'Tỷ trọng năng lượng tái tạo trong sản xuất điện (2005–2025)',
    promptEn:
      'The line graph below compares the percentage of electricity generated from renewable sources in three countries (Germany, Vietnam, and Australia) between 2005 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    promptVi:
      'Biểu đồ đường so sánh tỷ lệ điện sản xuất từ năng lượng tái tạo tại Đức, Việt Nam và Úc giai đoạn 2005–2025. Tóm tắt xu hướng chính và so sánh nổi bật.',
    chart: {
      kind: 'line',
      unit: '%',
      yMax: 60,
      labels: ['2005', '2010', '2015', '2020', '2025'],
      series: [
        { name: 'Germany', color: '#10B981', values: [11, 18, 30, 44, 54] },
        { name: 'Vietnam', color: '#0EA5E9', values: [22, 24, 28, 39, 46] },
        { name: 'Australia', color: '#F59E0B', values: [8, 10, 15, 25, 38] },
      ],
    },
    vocabChips: [
      'surged dramatically',
      'rose steadily',
      'outpaced',
      'accounted for',
      'upward trajectory',
      'more than quadrupled',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Paraphrase lại đề bài (tỷ trọng điện tái tạo ở 3 quốc gia, 2005–2025).' },
      { section: 'Overview', guideVi: 'Nêu 2 điểm lớn nhất: cả 3 nước đều tăng mạnh; Đức vươn lên dẫn đầu từ 2015.' },
      { section: 'Body 1', guideVi: 'So sánh giai đoạn đầu 2005–2015 (Việt Nam khởi đầu cao nhất 22%, Đức bứt phá).' },
      { section: 'Body 2', guideVi: 'Phân tích giai đoạn tăng tốc 2015–2025 (Đức đạt 54%, Úc tăng vọt lên 38%).' },
    ],
  },
  {
    id: 't1-line-internet',
    taskType: 'task1',
    categoryLabel: 'Biểu đồ đường (Line)',
    cefrLevel: 'B2',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'Urban vs. Rural Broadband Internet Access (2010–2025)',
    titleVi: 'Tỷ lệ truy cập Internet băng rộng Thành thị vs Nông thôn (2010–2025)',
    promptEn:
      'The line chart illustrates the proportion of households with broadband internet access in urban and rural areas of a developing nation from 2010 to 2025. Summarise the key trends and highlight the narrowing gap.',
    promptVi:
      'Biểu đồ đường minh họa tỷ lệ hộ gia đình có Internet băng rộng ở thành thị và nông thôn từ 2010 đến 2025. Nêu xu hướng chính và sự thu hẹp khoảng cách.',
    chart: {
      kind: 'line',
      unit: '%',
      yMax: 100,
      labels: ['2010', '2014', '2018', '2022', '2025'],
      series: [
        { name: 'Urban', color: '#6366F1', values: [42, 61, 78, 89, 93] },
        { name: 'Rural', color: '#10B981', values: [9, 19, 36, 58, 72] },
      ],
    },
    vocabChips: [
      'narrowed considerably',
      'plateaued near',
      'witnessed rapid growth',
      'initial disparity',
      'climbed sharply',
      'nearly universal',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Viết lại đề: tỷ lệ kết nối Internet hộ gia đình thành thị và nông thôn.' },
      { section: 'Overview', guideVi: 'Cả 2 khu vực đều tăng; thành thị dần bão hòa còn nông thôn tăng tốc thu hẹp khoảng cách.' },
      { section: 'Body 1', guideVi: 'Phân tích số liệu khu vực Thành thị (42% → 93%, tốc độ chậm lại sau 2022).' },
      { section: 'Body 2', guideVi: 'Phân tích khu vực Nông thôn (tăng gấp 8 lần từ 9% lên 72%) và so sánh độ chênh lệch.' },
    ],
  },
  {
    id: 't1-bar-leisure',
    taskType: 'task1',
    categoryLabel: 'Biểu đồ cột (Bar)',
    cefrLevel: 'B1',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'Weekly Hours Spent on Leisure Activities by Age Group',
    titleVi: 'Số giờ giải trí mỗi tuần theo nhóm tuổi',
    promptEn:
      'The bar chart compares the average number of hours per week spent on three leisure activities (streaming/video, outdoor sports, and reading books) across three age groups in 2025.',
    promptVi:
      'Biểu đồ cột so sánh số giờ trung bình mỗi tuần dành cho xem video, thể thao ngoài trời và đọc sách giữa 3 nhóm tuổi năm 2025.',
    chart: {
      kind: 'bar',
      unit: 'h/wk',
      yMax: 20,
      labels: ['18–29', '30–49', '50+'],
      series: [
        { name: 'Streaming', color: '#6366F1', values: [16, 11, 8] },
        { name: 'Sports', color: '#10B981', values: [6, 5, 7] },
        { name: 'Reading', color: '#F59E0B', values: [3, 6, 12] },
      ],
    },
    vocabChips: [
      'by contrast',
      'dominated leisure time',
      'remained relatively stable',
      'four times higher than',
      'reverse pattern',
      'devoted to',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Paraphrase biểu đồ so sánh thời gian giải trí theo 3 nhóm tuổi.' },
      { section: 'Overview', guideVi: 'Người trẻ ưu tiên Streaming, người trên 50 ưu tiên Đọc sách; Thể thao khá đều.' },
      { section: 'Body 1', guideVi: 'So sánh đối lập giữa Streaming (16h → 8h) và Reading (3h → 12h).' },
      { section: 'Body 2', guideVi: 'Báo cáo nhóm Sports ổn định quanh mức 5–7 giờ/tuần ở mọi lứa tuổi.' },
    ],
  },
  {
    id: 't1-bar-graduates',
    taskType: 'task1',
    categoryLabel: 'Biểu đồ cột (Bar)',
    cefrLevel: 'B2',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'University Graduates by Major in Four Countries (%)',
    titleVi: 'Tỷ lệ sinh viên tốt nghiệp theo khối ngành ở 4 quốc gia (%)',
    promptEn:
      'The bar chart shows the percentage of university graduates in STEM, Business, and Humanities across four countries (Singapore, South Korea, UK, and France) in 2024.',
    promptVi:
      'Biểu đồ cột thể hiện tỷ lệ sinh viên tốt nghiệp khối STEM, Kinh doanh và Nhân văn tại 4 nước năm 2024.',
    chart: {
      kind: 'bar',
      unit: '%',
      yMax: 50,
      labels: ['Singapore', 'S. Korea', 'UK', 'France'],
      series: [
        { name: 'STEM', color: '#10B981', values: [42, 39, 28, 31] },
        { name: 'Business', color: '#0EA5E9', values: [34, 29, 32, 27] },
        { name: 'Humanities', color: '#8B5CF6', values: [14, 22, 30, 32] },
      ],
    },
    vocabChips: [
      'led the chart',
      'accounted for the largest share',
      'a more balanced distribution',
      'lagged behind',
      'exceeded',
      'marginally higher',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Paraphrase đề bài: cơ cấu sinh viên tốt nghiệp 3 khối ngành ở 4 nước.' },
      { section: 'Overview', guideVi: 'Các nước châu Á (Singapore, Hàn Quốc) nghiêng mạnh về STEM; Anh và Pháp phân bổ cân bằng hơn.' },
      { section: 'Body 1', guideVi: 'Chi tiết nhóm STEM & Business (Singapore dẫn đầu STEM 42%, Business 34%).' },
      { section: 'Body 2', guideVi: 'Chi tiết nhóm Humanities (Pháp 32%, Anh 30% cao hơn gấp đôi Singapore 14%).' },
    ],
  },
  {
    id: 't1-pie-electricity',
    taskType: 'task1',
    categoryLabel: 'Biểu đồ tròn (Pie)',
    cefrLevel: 'B1',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'Average Household Electricity Consumption Breakdown (2025)',
    titleVi: 'Cơ cấu tiêu thụ điện năng trung bình của hộ gia đình (2025)',
    promptEn:
      'The pie chart illustrates how an average urban household divides its annual electricity usage across five major appliance categories in 2025.',
    promptVi:
      'Biểu đồ tròn minh họa cơ cấu tiêu thụ điện hằng năm của một hộ gia đình thành thị theo 5 nhóm thiết bị chính năm 2025.',
    chart: {
      kind: 'pie',
      unit: '%',
      slices: [
        { label: 'Heating & Cooling', percent: 38, color: '#10B981' },
        { label: 'Water Heating', percent: 22, color: '#0EA5E9' },
        { label: 'Kitchen & Fridge', percent: 18, color: '#6366F1' },
        { label: 'Lighting', percent: 12, color: '#F59E0B' },
        { label: 'Electronics & Other', percent: 10, color: '#EC4899' },
      ],
    },
    vocabChips: [
      'accounted for',
      'constituted nearly two-fifths',
      'followed closely by',
      'represented the smallest portion',
      'combined share',
      'just over a fifth',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Giới thiệu biểu đồ phân bổ điện năng tiêu thụ theo 5 hạng mục.' },
      { section: 'Overview', guideVi: 'Điều hòa/sưởi ấm và làm nóng nước chiếm tới 60% tổng lượng điện; thiết bị điện tử ít nhất.' },
      { section: 'Body 1', guideVi: 'Nhóm tiêu thụ lớn: Heating & Cooling (38%) + Water Heating (22%).' },
      { section: 'Body 2', guideVi: 'Nhóm còn lại: Kitchen & Fridge (18%), Lighting (12%) và Electronics (10%).' },
    ],
  },
  {
    id: 't1-process-recycling',
    taskType: 'task1',
    categoryLabel: 'Sơ đồ quy trình (Process)',
    cefrLevel: 'B2',
    recommendedMinutes: 20,
    minWords: 150,
    titleEn: 'How Used Plastic Bottles Are Recycled Into New Packaging',
    titleVi: 'Quy trình tái chế chai nhựa cũ thành bao bì mới',
    promptEn:
      'The diagram below shows the six-stage closed-loop process by which discarded plastic bottles are collected and transformed into new packaging products.',
    promptVi:
      'Sơ đồ mô tả quy trình khép kín 6 bước biến chai nhựa đã qua sử dụng thành bao bì mới. Chú ý dùng câu bị động thì hiện tại đơn.',
    chart: {
      kind: 'process',
      unit: 'steps',
      stages: [
        { step: 1, title: 'Collection', detail: 'Bottles gathered from bins' },
        { step: 2, title: 'Sorting', detail: 'Separated by color & resin' },
        { step: 3, title: 'Washing', detail: 'Cleaned & labels removed' },
        { step: 4, title: 'Shredding', detail: 'Crushed into fine flakes' },
        { step: 5, title: 'Melting', detail: 'Formed into pure pellets' },
        { step: 6, title: 'Molding', detail: 'Shaped into new bottles' },
      ],
    },
    vocabChips: [
      'begins with',
      'are subsequently sorted',
      'undergo thorough washing',
      'shredded into flakes',
      'melted down into pellets',
      'closed-loop cycle',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Paraphrase quy trình 6 bước tái chế chai nhựa đã dùng.' },
      { section: 'Overview', guideVi: 'Nhấn mạnh đây là quy trình khép kín gồm 6 giai đoạn từ thu gom → xử lý cơ học → tạo hạt và đúc mới.' },
      { section: 'Body 1', guideVi: 'Mô tả bước 1–3 (thu gom, phân loại theo màu/nhựa, rửa sạch bóc nhãn) bằng câu bị động.' },
      { section: 'Body 2', guideVi: 'Mô tả bước 4–6 (nghiền mảnh, nấu chảy tạo hạt nhựa, thổi khuôn thành chai mới).' },
    ],
  },
];

export const TASK2_ESSAY_PROMPTS: readonly EssayPromptItem[] = [
  {
    id: 't2-opinion-remote',
    taskType: 'task2',
    categoryLabel: 'Opinion (Đồng ý / Không đồng ý)',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Remote Work vs. Traditional Office Culture',
    titleVi: 'Làm việc từ xa có nên thay thế hoàn toàn văn phòng truyền thống?',
    promptEn:
      'Some people believe that remote work should permanently replace traditional office environments for most knowledge workers. To what extent do you agree or disagree?',
    promptVi:
      'Nhiều người cho rằng làm việc từ xa nên thay thế vĩnh viễn văn phòng truyền thống với đa số nhân sự tri thức. Bạn đồng ý hay không đồng ý ở mức độ nào?',
    vocabChips: [
      'work-life equilibrium',
      'spontaneous collaboration',
      'commuting overhead',
      'hybrid arrangement',
      'professional isolation',
      'sustain productivity',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Paraphrase bối cảnh làm việc từ xa + nêu rõ lập trường (ví dụ: đồng ý một phần, ủng hộ mô hình Hybrid).' },
      { section: 'Body 1', guideVi: 'Lợi ích của làm việc từ xa: tiết kiệm thời gian di chuyển, linh hoạt lịch trình, mở rộng nhân lực.' },
      { section: 'Body 2', guideVi: 'Giới hạn khi bỏ hẳn văn phòng: giảm gắn kết đội ngũ, khó kèm cặp nhân sự mới.' },
      { section: 'Conclusion', guideVi: 'Tóm tắt lại quan điểm cân bằng và đề xuất mô hình kết hợp linh hoạt.' },
    ],
  },
  {
    id: 't2-discussion-ai-education',
    taskType: 'task2',
    categoryLabel: 'Discussion (Thảo luận 2 mặt)',
    cefrLevel: 'C1',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Automated Tutoring Tools vs. Human Teachers in Schools',
    titleVi: 'Công cụ học tự động hay giáo viên thật giữ vai trò quyết định?',
    promptEn:
      'Some educators argue that digital learning platforms will eventually reduce the need for classroom teachers, while others insist human mentorship remains irreplaceable. Discuss both views and give your own opinion.',
    promptVi:
      'Một số nhà giáo dục cho rằng nền tảng học số sẽ giảm nhu cầu giáo viên đứng lớp, trong khi số khác khẳng định vai trò dẫn dắt của con người là không thể thay thế.',
    vocabChips: [
      'personalized pacing',
      'emotional intelligence',
      'pedagogical guidance',
      'critical inquiry',
      'complementary tools',
      'holistic development',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Nêu hai luồng quan điểm + khẳng định công nghệ chỉ bổ trợ chứ không thay thế giáo viên.' },
      { section: 'Body 1', guideVi: 'Phân tích ưu thế nền tảng số: cá nhân hóa tốc độ, truy cập 24/7, giảm chi phí.' },
      { section: 'Body 2', guideVi: 'Phân tích giá trị không thể thay thế của giáo viên: thấu cảm, truyền cảm hứng, rèn tư duy phản biện.' },
      { section: 'Conclusion', guideVi: 'Khẳng định kết hợp công nghệ + người thầy là hướng đi bền vững nhất.' },
    ],
  },
  {
    id: 't2-problem-traffic',
    taskType: 'task2',
    categoryLabel: 'Problem – Solution',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Urban Traffic Congestion and Air Pollution',
    titleVi: 'Ùn tắc giao thông đô thị: Nguyên nhân & Giải pháp bền vững',
    promptEn:
      'Traffic congestion and air pollution have reached critical levels in many rapidly growing cities. What are the primary causes of this problem, and what practical measures can governments take to address it?',
    promptVi:
      'Ùn tắc giao thông và ô nhiễm không khí đang báo động tại các đô thị phát triển nhanh. Nguyên nhân chính là gì và chính phủ có thể làm gì để giải quyết?',
    vocabChips: [
      'private vehicle reliance',
      'public transit infrastructure',
      'congestion pricing',
      'urban sprawl',
      'mitigate emissions',
      'viable alternative',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Dẫn nhập tình trạng kẹt xe đô thị + giới thiệu cấu trúc nguyên nhân & giải pháp.' },
      { section: 'Body 1 (Causes)', guideVi: '2 nguyên nhân chính: bùng nổ xe cá nhân do phương tiện công cộng thiếu tiện lợi & mật độ dân số tăng nhanh.' },
      { section: 'Body 2 (Solutions)', guideVi: '2 giải pháp: đầu tư metro/xe buýt điện đúng giờ + thu phí vào giờ cao điểm vùng trung tâm.' },
      { section: 'Conclusion', guideVi: 'Nhấn mạnh cần phối hợp quy hoạch hạ tầng và thay đổi thói quen đi lại.' },
    ],
  },
  {
    id: 't2-adv-disadv-gap-year',
    taskType: 'task2',
    categoryLabel: 'Advantages – Disadvantages',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Taking a Gap Year Before University',
    titleVi: 'Nghỉ một năm (Gap Year) trước khi vào đại học: Lợi hay Hại?',
    promptEn:
      'In many countries, young people are encouraged to work or travel for a year between finishing high school and starting university. Do the advantages of this trend outweigh the disadvantages?',
    promptVi:
      'Ở nhiều nước, bạn trẻ được khuyến khích đi làm hoặc trải nghiệm 1 năm trước đại học. Lợi ích có vượt trội hơn bất lợi không?',
    vocabChips: [
      'real-world exposure',
      'academic momentum',
      'career clarity',
      'financial independence',
      'structured itinerary',
      'outweigh the drawbacks',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Giới thiệu xu hướng Gap Year + tuyên bố lợi ích vượt trội nếu có kế hoạch rõ ràng.' },
      { section: 'Body 1 (Disadvantages)', guideVi: 'Rủi ro mất đà học tập, trì hoãn tốt nghiệp hoặc lãng phí thời gian nếu thiếu mục tiêu.' },
      { section: 'Body 2 (Advantages)', guideVi: 'Lợi ích lớn hơn: trưởng thành tâm lý, hiểu đúng ngành học, tích lũy kỹ năng mềm & tài chính.' },
      { section: 'Conclusion', guideVi: 'Khẳng định giá trị dài hạn của một năm trải nghiệm có định hướng.' },
    ],
  },
  {
    id: 't2-opinion-cashless',
    taskType: 'task2',
    categoryLabel: 'Opinion',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Moving Toward a Completely Cashless Society',
    titleVi: 'Xã hội hoàn toàn không tiền mặt: Tích cực hay tiêu cực?',
    promptEn:
      'Digital payments are rapidly replacing physical cash around the world. Is this a positive or negative development overall?',
    promptVi:
      'Thanh toán số đang nhanh chóng thay thế tiền mặt toàn cầu. Nhìn chung đây là xu hướng tích cực hay tiêu cực?',
    vocabChips: [
      'transaction transparency',
      'financial inclusion',
      'cybersecurity vulnerability',
      'elderly demographic',
      'frictionless commerce',
      'safeguard privacy',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Nêu sự chuyển dịch sang thanh toán số + nhận định chung là tích cực nếu có cơ chế bảo vệ.' },
      { section: 'Body 1', guideVi: 'Lợi ích rõ nét: minh bạch thuế, giao dịch nhanh gọn, giảm chi phí in/vận chuyển tiền mặt.' },
      { section: 'Body 2', guideVi: 'Thách thức cần kiểm soát: rủi ro lộ dữ liệu, phụ thuộc mạng điện và nhóm người lớn tuổi chưa quen công nghệ.' },
      { section: 'Conclusion', guideVi: 'Tổng kết: lợi ích vượt trội nhưng nên duy trì phương án dự phòng thân thiện.' },
    ],
  },
  {
    id: 't2-discussion-env-responsibility',
    taskType: 'task2',
    categoryLabel: 'Discussion',
    cefrLevel: 'C1',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Individual Action vs. Government Regulation on Climate Change',
    titleVi: 'Bảo vệ môi trường: Trách nhiệm cá nhân hay Luật pháp của Nhà nước?',
    promptEn:
      'Some argue that individual lifestyle changes are too small to combat climate change and that only strict government regulations can make a difference. Discuss both perspectives and state your opinion.',
    promptVi:
      'Có ý kiến cho rằng nỗ lực cá nhân quá nhỏ bé trước biến đổi khí hậu và chỉ luật pháp nghiêm ngặt mới tạo ra khác biệt. Thảo luận hai góc nhìn và nêu quan điểm của bạn.',
    vocabChips: [
      'systemic transformation',
      'carbon footprint',
      'regulatory framework',
      'collective demand',
      'corporate accountability',
      'mutually reinforcing',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Đặt vấn đề trách nhiệm khí hậu + lập luận cả hai phía hỗ trợ lẫn nhau.' },
      { section: 'Body 1', guideVi: 'Vai trò quyết định của quy định nhà nước (đánh thuế khí thải, chuyển đổi lưới điện, kiểm soát doanh nghiệp).' },
      { section: 'Body 2', guideVi: 'Sức mạnh cộng hưởng từ cá nhân (định hướng thị trường tiêu dùng xanh, tạo áp lực chính sách).' },
      { section: 'Conclusion', guideVi: 'Kết luận: chính sách tạo khung xương, hành động cá nhân tạo động lực bền vững.' },
    ],
  },
  {
    id: 't2-problem-screen-time',
    taskType: 'task2',
    categoryLabel: 'Problem – Solution',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Declining Attention Spans Among Young People',
    titleVi: 'Suy giảm khả năng tập trung ở giới trẻ do video ngắn',
    promptEn:
      'Short-form video platforms have been linked to shorter attention spans and sleep disruption among teenagers. What factors contribute to this trend, and how can families and schools respond effectively?',
    promptVi:
      'Các nền tảng video ngắn gắn liền với tình trạng giảm tập trung và rối loạn giấc ngủ ở thanh thiếu niên. Nguyên nhân và giải pháp từ gia đình – nhà trường là gì?',
    vocabChips: [
      'algorithmic feeds',
      'instant gratification',
      'cognitive fatigue',
      'digital literacy',
      'screen-free boundaries',
      'deep reading habits',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Nêu thực trạng nghiện nội dung ngắn ở tuổi teen + hướng giải quyết.' },
      { section: 'Body 1 (Causes)', guideVi: 'Thuật toán tối ưu hóa dopamine tức thì + thiếu hoạt động ngoại khóa thay thế.' },
      { section: 'Body 2 (Solutions)', guideVi: 'Gia đình thiết lập khung giờ không màn hình; nhà trường lồng ghép kỹ năng đọc sâu và giáo dục số.' },
      { section: 'Conclusion', guideVi: 'Tóm tắt vai trò phối hợp thay vì cấm đoán cực đoan.' },
    ],
  },
  {
    id: 't2-opinion-free-public-transport',
    taskType: 'task2',
    categoryLabel: 'Opinion',
    cefrLevel: 'B2',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Should Public Transportation Be Completely Free?',
    titleVi: 'Có nên miễn phí hoàn toàn giao thông công cộng?',
    promptEn:
      'Making public transportation free of charge for all residents is the most effective way to reduce urban car usage. To what extent do you agree or disagree?',
    promptVi:
      'Miễn phí hoàn toàn giao thông công cộng là cách hiệu quả nhất để giảm ô tô cá nhân tại thành phố. Bạn đồng ý ở mức độ nào?',
    vocabChips: [
      'service reliability',
      'fiscal burden',
      'subsidized fares',
      'modal shift',
      'maintenance standards',
      'targeted concessions',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Nêu quan điểm: miễn phí giúp ích nhưng chất lượng & độ đúng giờ mới là yếu tố quyết định.' },
      { section: 'Body 1', guideVi: 'Mặt tích cực của miễn phí vé: hỗ trợ người thu nhập thấp, khuyến khích thử đi xe buýt/tàu.' },
      { section: 'Body 2', guideVi: 'Hạn chế: áp lực ngân sách, nguy cơ xuống cấp chất lượng; người đi ô tô cần tốc độ và độ phủ tuyến hơn là vé 0 đồng.' },
      { section: 'Conclusion', guideVi: 'Đề xuất giảm giá cho học sinh/người cao tuổi kết hợp đầu tư nâng chất lượng dịch vụ.' },
    ],
  },
  {
    id: 't2-adv-disadv-global-english',
    taskType: 'task2',
    categoryLabel: 'Advantages – Disadvantages',
    cefrLevel: 'C1',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'English as a Global Lingua Franca and Local Languages',
    titleVi: 'Tiếng Anh toàn cầu hóa và sự bảo tồn ngôn ngữ bản địa',
    promptEn:
      'The growing dominance of English as an international language makes global communication easier, yet some fear it threatens minority languages and cultural diversity. Do the benefits outweigh the risks?',
    promptVi:
      'Vị thế quốc tế của tiếng Anh giúp giao tiếp toàn cầu thuận lợi hơn nhưng làm dấy lên lo ngại về mai một ngôn ngữ bản địa. Lợi ích có lớn hơn rủi ro không?',
    vocabChips: [
      'lingua franca',
      'cultural heritage',
      'bilingual proficiency',
      'cross-border scholarship',
      'linguistic erosion',
      'preserve identity',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Dẫn nhập vai trò lingua franca của tiếng Anh + nhận định lợi ích vượt trội nếu đi kèm giáo dục song ngữ.' },
      { section: 'Body 1 (Benefits)', guideVi: 'Mở cánh cửa tri thức khoa học, thương mại quốc tế và cơ hội việc làm toàn cầu.' },
      { section: 'Body 2 (Risks & Mitigation)', guideVi: 'Nguy cơ mai một tiếng mẹ đẻ ở giới trẻ, nhưng hoàn toàn khắc phục được nhờ chính sách bảo tồn song ngữ.' },
      { section: 'Conclusion', guideVi: 'Song ngữ hài hòa giúp vừa hội nhập toàn cầu vừa giữ vững bản sắc.' },
    ],
  },
  {
    id: 't2-discussion-housing-heritage',
    taskType: 'task2',
    categoryLabel: 'Discussion',
    cefrLevel: 'C1',
    recommendedMinutes: 40,
    minWords: 250,
    titleEn: 'Preserving Historic Buildings vs. Modern Urban Housing',
    titleVi: 'Bảo tồn công trình cổ hay xây mới khu đô thị hiện đại?',
    promptEn:
      'Some urban planners believe older historic buildings in city centers should be demolished to build modern housing and offices, whereas others contend they must be preserved at all costs. Discuss both views and give your opinion.',
    promptVi:
      'Một số nhà quy hoạch muốn phá bỏ công trình cũ ở trung tâm để xây nhà ở hiện đại, số khác cho rằng phải bảo tồn bằng mọi giá. Thảo luận hai quan điểm và nêu ý kiến của bạn.',
    vocabChips: [
      'architectural heritage',
      'housing affordability',
      'adaptive reuse',
      'urban density',
      'cultural continuity',
      'selective preservation',
    ],
    outlineSteps: [
      { section: 'Introduction', guideVi: 'Nêu mâu thuẫn giữa bảo tồn di sản và nhu cầu nhà ở đô thị + lập trường "bảo tồn có chọn lọc".' },
      { section: 'Body 1', guideVi: 'Lý do xây mới: giảm áp lực giá nhà, tiết kiệm năng lượng, nâng an toàn kết cấu.' },
      { section: 'Body 2', guideVi: 'Giá trị của công trình di sản: bản sắc thành phố, du lịch văn hóa; giải pháp "adaptive reuse" (cải tạo công năng bên trong).' },
      { section: 'Conclusion', guideVi: 'Kết hợp giữ công trình giá trị lịch sử cao và phát triển khu đô thị mới vệ tinh.' },
    ],
  },
];

export const ALL_ESSAY_PROMPTS: readonly EssayPromptItem[] = [
  ...TASK1_ESSAY_PROMPTS,
  ...TASK2_ESSAY_PROMPTS,
];

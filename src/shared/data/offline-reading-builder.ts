import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  computePassageWordCount,
  GrammarHighlightColorTag,
  READING_CATEGORY_LABELS,
  ReadingCategory,
  ReadingComprehensionQuestion,
  ReadingGrammarHighlight,
  ReadingParagraph,
  ReadingPassage,
  ReadingVocabularyNote,
} from '@/core/entities/reading.entity';
import { slugifyReadingTitle } from '@/infrastructure/ai/ai-reading.service';
import { attachGrammarLinksToHighlights } from '@/shared/utils/grammar-matcher';

const COLOR_TAGS: GrammarHighlightColorTag[] = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'violet',
  'sky',
];

interface LevelGrammarPattern {
  grammar_code: string;
  grammar_slug: string;
  grammar_point: string;
  formula: string;
  explanation_vi: string;
  examples: Array<{ en: string; vi: string }>;
}

const LEVEL_GRAMMAR_POOL: Record<CEFRLevel, LevelGrammarPattern[]> = {
  A1: [
    {
      grammar_code: 'GR-A1-02',
      grammar_slug: 'present-simple-verbs',
      grammar_point: 'Thì Hiện tại đơn với động từ thường (Present Simple)',
      formula: 'S + V(s/es) + O',
      explanation_vi: 'Diễn tả thói quen lặp lại hằng ngày hoặc sự thật đơn giản ở hiện tại.',
      examples: [
        { en: 'People enjoy this activity every week.', vi: 'Mọi người thích hoạt động này mỗi tuần.' },
        { en: 'She visits the quiet market on Sunday.', vi: 'Cô ấy ghé khu chợ yên tĩnh vào Chủ nhật.' },
      ],
    },
    {
      grammar_code: 'GR-A1-09',
      grammar_slug: 'there-is-there-are',
      grammar_point: 'Cấu trúc There is / There are',
      formula: 'There is + N số ít / There are + N số nhiều',
      explanation_vi: 'Dùng để giới thiệu sự tồn tại của người hoặc sự vật tại một địa điểm.',
      examples: [
        { en: 'There are many small details to notice.', vi: 'Có nhiều chi tiết nhỏ đáng chú ý.' },
        { en: 'There is a warm feeling in the room.', vi: 'Có một cảm giác ấm áp trong căn phòng.' },
      ],
    },
    {
      grammar_code: 'GR-A1-13',
      grammar_slug: 'prepositions-time-place-in-on-at',
      grammar_point: 'Giới từ chỉ nơi chốn & thời gian (in, on, at)',
      formula: 'in / on / at + danh từ chỉ thời gian hoặc nơi chốn',
      explanation_vi: 'Xác định bối cảnh thời gian và không gian chính xác trong câu.',
      examples: [
        { en: 'We meet in the morning for a fresh start.', vi: 'Chúng tôi gặp nhau vào buổi sáng để bắt đầu ngày mới.' },
        { en: 'Books sit neatly on the wooden table.', vi: 'Những cuốn sách nằm gọn gàng trên bàn gỗ.' },
      ],
    },
    {
      grammar_code: 'GR-A1-18',
      grammar_slug: 'conjunctions-basic-a1',
      grammar_point: 'Liên từ cơ bản nối ý (because / and / so)',
      formula: 'Mệnh đề 1 + because / so + Mệnh đề 2',
      explanation_vi: 'Dùng because để nêu lý do và so để nêu kết quả tự nhiên.',
      examples: [
        { en: 'They practice slowly because clear steps matter.', vi: 'Họ luyện tập chậm rãi vì các bước rõ ràng rất quan trọng.' },
        { en: 'It is simple, so everyone can join in.', vi: 'Nó đơn giản nên ai cũng có thể tham gia.' },
      ],
    },
    {
      grammar_code: 'GR-A1-08',
      grammar_slug: 'modals-can-could-ability-a1',
      grammar_point: 'Động từ khuyết thiếu chỉ khả năng (can + V)',
      formula: 'S + can + V (nguyên thể)',
      explanation_vi: 'Diễn tả ai đó có thể làm được việc gì một cách tự nhiên.',
      examples: [
        { en: 'Learners can remember more words with context.', vi: 'Người học có thể nhớ nhiều từ hơn khi có ngữ cảnh.' },
        { en: 'Anyone can start with ten quiet minutes.', vi: 'Ai cũng có thể bắt đầu với mười phút yên tĩnh.' },
      ],
    },
  ],
  A2: [
    {
      grammar_code: 'GR-A2-02',
      grammar_slug: 'past-continuous-vs-past-simple',
      grammar_point: 'Thì Quá khứ tiếp diễn kết hợp Quá khứ đơn',
      formula: 'S + was/were + V-ing + when + S + V2/ed',
      explanation_vi: 'Diễn tả hành động đang diễn ra trong quá khứ thì có sự việc khác xen vào.',
      examples: [
        { en: 'We were walking home when the sky cleared.', vi: 'Chúng tôi đang đi bộ về nhà thì bầu trời quang đãng.' },
        { en: 'She was checking notes while tea cooled down.', vi: 'Cô ấy đang xem lại ghi chú trong lúc trà nguội dần.' },
      ],
    },
    {
      grammar_code: 'GR-A2-03',
      grammar_slug: 'present-perfect-intro',
      grammar_point: 'Thì Hiện tại hoàn thành cơ bản (Present Perfect)',
      formula: 'S + have/has + V3/ed',
      explanation_vi: 'Diễn tả kinh nghiệm tích lũy hoặc hành động bắt đầu trong quá khứ kéo dài tới hiện tại.',
      examples: [
        { en: 'Local teams have built better habits together.', vi: 'Các đội địa phương đã cùng nhau xây dựng thói quen tốt hơn.' },
        { en: 'This small change has helped many visitors.', vi: 'Thay đổi nhỏ này đã giúp đỡ rất nhiều du khách.' },
      ],
    },
    {
      grammar_code: 'GR-A2-07',
      grammar_slug: 'zero-first-conditional-a2',
      grammar_point: 'Câu điều kiện loại 1 (First Conditional)',
      formula: 'If + S + V(s/es), S + will + V',
      explanation_vi: 'Diễn tả điều kiện hoàn toàn có thể xảy ra ở hiện tại hoặc tương lai.',
      examples: [
        { en: 'If you take steady notes, your memory will grow.', vi: 'Nếu bạn ghi chép đều đặn, trí nhớ của bạn sẽ cải thiện.' },
        { en: 'If weather stays calm, ferries will depart on time.', vi: 'Nếu thời tiết êm dịu, phà sẽ khởi hành đúng giờ.' },
      ],
    },
    {
      grammar_code: 'GR-A2-12',
      grammar_slug: 'comparatives-superlatives-a1',
      grammar_point: 'So sánh hơn với tính từ dài & ngắn (Comparatives)',
      formula: 'more + adj + than / adj-er + than',
      explanation_vi: 'Dùng để đối chiếu hai lựa chọn, thói quen hoặc phương pháp thực tế.',
      examples: [
        { en: 'Morning walks feel calmer than crowded evening rides.', vi: 'Đi bộ buổi sáng êm ả hơn các chuyến đi đông đúc buổi tối.' },
        { en: 'Direct practice is more useful than guessing alone.', vi: 'Thực hành trực tiếp hữu ích hơn việc tự đoán một mình.' },
      ],
    },
    {
      grammar_code: 'GR-A2-05',
      grammar_slug: 'modals-obligation-advice-possibility-a2',
      grammar_point: 'Động từ khuyết thiếu đưa lời khuyên (should / need to)',
      formula: 'S + should / need to + V (nguyên thể)',
      explanation_vi: 'Đưa ra gợi ý hữu ích hoặc sự cần thiết mang tính thực tiễn.',
      examples: [
        { en: 'Travelers should check signs carefully before boarding.', vi: 'Du khách nên kiểm tra biển báo cẩn thận trước khi lên tàu.' },
        { en: 'Students should pause briefly after each section.', vi: 'Học sinh nên dừng lại một chút sau mỗi phần.' },
      ],
    },
  ],
  B1: [
    {
      grammar_code: 'GR-B1-09',
      grammar_slug: 'defining-relative-clauses-a2',
      grammar_point: 'Mệnh đề quan hệ xác định (which / who / that)',
      formula: 'Danh từ + which / who / that + V...',
      explanation_vi: 'Bổ sung thông tin thiết yếu để làm rõ danh từ đứng trước.',
      examples: [
        { en: 'Tools that track daily progress build lasting confidence.', vi: 'Những công cụ theo dõi tiến độ hằng ngày tạo sự tự tin bền vững.' },
        { en: 'People who collaborate early solve issues faster.', vi: 'Những người hợp tác sớm giải quyết vấn đề nhanh hơn.' },
      ],
    },
    {
      grammar_code: 'GR-B1-08',
      grammar_slug: 'passive-voice-all-basic-tenses',
      grammar_point: 'Câu bị động ở thì hiện tại / quá khứ (Passive Voice)',
      formula: 'S + am/is/are (was/were) + V3/ed (+ by O)',
      explanation_vi: 'Nhấn mạnh đối tượng chịu tác động hoặc quy trình khách quan hơn chủ thể thực hiện.',
      examples: [
        { en: 'Clear standards are followed across every department.', vi: 'Các tiêu chuẩn rõ ràng được tuân thủ tại mọi bộ phận.' },
        { en: 'Historic wooden doors were restored by skilled artisans.', vi: 'Những cánh cửa gỗ cổ được phục chế bởi các nghệ nhân lành nghề.' },
      ],
    },
    {
      grammar_code: 'GR-B1-06',
      grammar_slug: 'second-conditional-intro-a2',
      grammar_point: 'Câu điều kiện loại 2 (Second Conditional)',
      formula: 'If + S + V2/ed, S + would + V',
      explanation_vi: 'Nêu tình huống giả định ở hiện tại để bàn luận kết quả mong muốn.',
      examples: [
        { en: 'If neighborhoods shared resources, daily costs would drop.', vi: 'Nếu các khu dân cư chia sẻ nguồn lực, chi phí hằng ngày sẽ giảm.' },
        { en: 'If learners reviewed weekly, retention would improve.', vi: 'Nếu người học ôn theo tuần, khả năng ghi nhớ sẽ tốt lên.' },
      ],
    },
    {
      grammar_code: 'GR-B1-14',
      grammar_slug: 'clauses-contrast-purpose-reason-b1',
      grammar_point: 'Mệnh đề nhượng bộ với Although / Even though',
      formula: 'Although + S + V, S + V',
      explanation_vi: 'Diễn đạt hai vế mang ý nghĩa tương phản tự nhiên trong câu ghép.',
      examples: [
        { en: 'Although initial effort feels slow, long-term results reward patience.', vi: 'Mặc dù nỗ lực ban đầu có vẻ chậm, kết quả dài hạn đền đáp sự kiên nhẫn.' },
        { en: 'Although challenges appeared early, volunteers stayed calm.', vi: 'Dù thử thách xuất hiện sớm, các tình nguyện viên vẫn giữ bình tĩnh.' },
      ],
    },
    {
      grammar_code: 'GR-B1-02',
      grammar_slug: 'used-to-would-be-used-to',
      grammar_point: 'Cấu trúc thói quen trong quá khứ (used to + V)',
      formula: 'S + used to + V (nguyên thể)',
      explanation_vi: 'Nhấn mạnh thói quen hoặc trạng thái từng phổ biến trong quá khứ nhưng nay đã thay đổi.',
      examples: [
        { en: 'Small shops used to rely solely on paper receipts.', vi: 'Các cửa hàng nhỏ từng chỉ dựa vào hóa đơn giấy.' },
        { en: 'Commuters used to wait longer without live schedules.', vi: 'Người đi làm từng phải chờ lâu hơn khi chưa có lịch trình trực tiếp.' },
      ],
    },
  ],
  B2: [
    {
      grammar_code: 'GR-B2-08',
      grammar_slug: 'passive-reporting-structures-b2',
      grammar_point: 'Cấu trúc bị động khách quan (It is widely recognized that)',
      formula: 'It is + widely recognized / believed / argued + that + S + V',
      explanation_vi: 'Dùng trong văn phong học thuật và báo chí để dẫn nhận định chung một cách khách quan.',
      examples: [
        { en: 'It is widely recognized that early planning lowers operational risk.', vi: 'Người ta công nhận rộng rãi rằng lập kế hoạch sớm giúp giảm rủi ro vận hành.' },
        { en: 'It is often argued that access outweighs mere ownership.', vi: 'Người ta thường lập luận rằng quyền tiếp cận quan trọng hơn sở hữu đơn thuần.' },
      ],
    },
    {
      grammar_code: 'GR-B2-11',
      grammar_slug: 'defining-vs-non-defining-relatives',
      grammar_point: 'Mệnh đề quan hệ không xác định với ", which"',
      formula: 'Mệnh đề chính, which + V (bổ nghĩa cho cả mệnh đề trước)',
      explanation_vi: 'Bổ sung nhận xét, hệ quả cho toàn bộ ý kiến ở mệnh đề đứng trước dấu phẩy.',
      examples: [
        { en: 'Designers prioritize airflow, which substantially trims cooling costs.', vi: 'Các nhà thiết kế ưu tiên luồng gió, điều này giúp cắt giảm đáng kể chi phí làm mát.' },
        { en: 'Teams documented lessons promptly, which prevented repeated errors.', vi: 'Các nhóm ghi nhận bài học kịp thời, giúp tránh lặp lại sai sót.' },
      ],
    },
    {
      grammar_code: 'GR-B2-13',
      grammar_slug: 'participle-clauses-adverbial-b2',
      grammar_point: 'Mệnh đề phân từ hiện tại đầu câu (Participle Clause)',
      formula: 'V-ing ..., S + V (cùng chủ ngữ)',
      explanation_vi: 'Rút gọn hai hành động có cùng chủ ngữ để câu văn súc tích, giàu tính liên kết.',
      examples: [
        { en: 'Combining field observation with careful analysis, researchers spotted clear trends.', vi: 'Kết hợp quan sát thực địa với phân tích kỹ lưỡng, các nhà nghiên cứu nhận ra xu hướng rõ rệt.' },
        { en: 'Evaluating both options carefully, leaders selected a balanced path.', vi: 'Đánh giá cẩn thận cả hai phương án, các nhà lãnh đạo đã chọn hướng đi cân bằng.' },
      ],
    },
    {
      grammar_code: 'GR-B2-15',
      grammar_slug: 'discourse-markers-b2',
      grammar_point: 'Từ nối diễn ngôn học thuật (Nevertheless / Consequently)',
      formula: 'Nevertheless, S + V / Consequently, S + V',
      explanation_vi: 'Tạo bước chuyển mạch logic sắc nét giữa các lập luận tương phản hoặc nhân quả.',
      examples: [
        { en: 'Nevertheless, practical adoption hinges on transparent communication.', vi: 'Tuy nhiên, việc áp dụng thực tế phụ thuộc vào giao tiếp minh bạch.' },
        { en: 'Consequently, smaller firms adapt faster to regional demand.', vi: 'Do đó, các doanh nghiệp nhỏ thích nghi nhanh hơn với nhu cầu khu vực.' },
      ],
    },
    {
      grammar_code: 'GR-B2-06',
      grammar_slug: 'mixed-conditionals-b2',
      grammar_point: 'Câu điều kiện hỗn hợp (Mixed Conditional)',
      formula: 'If + S + had + V3, S + would + V (now)',
      explanation_vi: 'Liên kết giả định khác quá khứ với hệ quả kéo dài đến hiện tại.',
      examples: [
        { en: 'If early engineers had overlooked safety, current systems would remain fragile.', vi: 'Nếu các kỹ sư đời đầu bỏ qua an toàn, hệ thống hiện tại vẫn sẽ mong manh.' },
        { en: 'If organizers had kept rigid rules, communities would enjoy fewer spaces today.', vi: 'Nếu ban tổ chức giữ quy định cứng nhắc, cộng đồng hôm nay hẳn có ít không gian hơn.' },
      ],
    },
  ],
  C1: [
    {
      grammar_code: 'GR-C1-01',
      grammar_slug: 'inversion-negative-adverbials-b2',
      grammar_point: 'Đảo ngữ với cụm phủ định đầu câu (Not only does...)',
      formula: 'Not only + trợ động từ + S + V, but S + also + V',
      explanation_vi: 'Nhấn mạnh hai khía cạnh song hành ở cấp độ văn phong học thuật C1.',
      examples: [
        { en: 'Not only does disciplined inquiry refine judgment, but it also fosters resilience.', vi: 'Sự tìm tòi kỷ luật không chỉ mài sắc phán đoán mà còn nuôi dưỡng sức bền.' },
        { en: 'Not only does ecological stewardship protect habitats, but it also strengthens trust.', vi: 'Việc quản lý sinh thái không chỉ bảo vệ môi trường sống mà còn củng cố niềm tin.' },
      ],
    },
    {
      grammar_code: 'GR-C1-05',
      grammar_slug: 'cleft-sentences-b2',
      grammar_point: 'Câu chẻ nhấn mạnh trọng tâm (Cleft Sentence)',
      formula: 'It is precisely + [Trọng tâm] + that + V...',
      explanation_vi: 'Tách và nhấn mạnh nguyên nhân hay yếu tố cốt lõi trong lập luận chuyên sâu.',
      examples: [
        { en: 'It is precisely this deliberate balance that sustains long-term vitality.', vi: 'Chính sự cân bằng có chủ đích này là yếu tố duy trì sức sống dài lâu.' },
        { en: 'It is precisely transparent governance that prevents institutional drift.', vi: 'Chính quản trị minh bạch mới ngăn chặn sự trượt dốc của thể chế.' },
      ],
    },
    {
      grammar_code: 'GR-C1-07',
      grammar_slug: 'reduced-relative-clauses-b2',
      grammar_point: 'Mệnh đề quan hệ rút gọn bị động (V3/ed)',
      formula: 'Danh từ + V3/ed (+ giới từ)...',
      explanation_vi: 'Cô đọng thông tin mô tả danh từ trong văn bản học thuật trình độ C1.',
      examples: [
        { en: 'Frameworks designed to withstand disruption require steady calibration.', vi: 'Các khung vận hành được thiết kế để chịu biến động đòi hỏi sự hiệu chỉnh đều đặn.' },
        { en: 'Policies grounded in empirical evidence earn lasting legitimacy.', vi: 'Những chính sách dựa trên bằng chứng thực nghiệm đạt được tính chính danh bền vững.' },
      ],
    },
    {
      grammar_code: 'GR-C1-10',
      grammar_slug: 'subjunctive-mood-formal-c1',
      grammar_point: 'Thức giả định trang trọng (Subjunctive Mood)',
      formula: 'insist / recommend + that + S + (should) + V (nguyên thể)',
      explanation_vi: 'Diễn tả khuyến nghị, đòi hỏi mang tính nguyên tắc trong văn bản chính sách và nghiên cứu.',
      examples: [
        { en: 'Scholars insist that public oversight remain independent and rigorous.', vi: 'Các học giả nhấn mạnh rằng sự giám sát công cần duy trì độc lập và chặt chẽ.' },
        { en: 'Reviewers recommend that methodology stay fully reproducible.', vi: 'Người phản biện khuyến nghị phương pháp luận phải giữ khả năng tái lập hoàn toàn.' },
      ],
    },
    {
      grammar_code: 'GR-C1-11',
      grammar_slug: 'epistemic-deontic-modal-hedging-c1',
      grammar_point: 'Ngôn ngữ rào đón học thuật (Academic Hedging)',
      formula: 'appears to + V / tends to indicate that...',
      explanation_vi: 'Trình bày nhận định thận trọng, chuẩn xác mà không khẳng định cực đoan.',
      examples: [
        { en: 'Comparative evidence appears to suggest a gradual shift in priorities.', vi: 'Bằng chứng so sánh dường như cho thấy sự dịch chuyển dần về thứ tự ưu tiên.' },
        { en: 'Longitudinal data tends to support cautious optimism.', vi: 'Dữ liệu theo chiều dài thời gian có xu hướng ủng hộ sự lạc quan thận trọng.' },
      ],
    },
  ],
  C2: [
    {
      grammar_code: 'GR-C2-01',
      grammar_slug: 'inverted-conditionals-b2',
      grammar_point: 'Đảo ngữ điều kiện loại 2 trang trọng (Were... to V)',
      formula: 'Were + S + to V, S + would + V',
      explanation_vi: 'Thể hiện giả định tinh tế, hàm súc đặc trưng của văn phong nghị luận và chuyên khảo C2.',
      examples: [
        { en: 'Were analysts to disregard contextual nuance, their conclusions would falter.', vi: 'Nếu giới phân tích bỏ qua sắc thái ngữ cảnh, kết luận của họ sẽ chệch hướng.' },
        { en: 'Were institutions to abandon deliberation, legitimacy would erode.', vi: 'Nếu các định chế từ bỏ sự cân nhắc kỹ lưỡng, tính chính danh sẽ xói mòn.' },
      ],
    },
    {
      grammar_code: 'GR-C2-03',
      grammar_slug: 'fronting-and-dislocation-c1',
      grammar_point: 'Đảo tính từ lên đầu câu nhượng bộ (Adj + though + S + V)',
      formula: 'Tính từ + though / as + S + V, Mệnh đề chính',
      explanation_vi: 'Nhấn mạnh mức độ tính chất trước khi chuyển sang vế tương phản sắc sảo.',
      examples: [
        { en: 'Formidable though these methodological hurdles remain, scholars persist.', vi: 'Dẫu những rào cản phương pháp luận này còn ghê gớm, giới học giả vẫn kiên trì.' },
        { en: 'Subtle though such lexical shifts appear, they alter cultural memory.', vi: 'Dù các dịch chuyển từ vựng ấy trông tinh vi, chúng làm biến đổi ký ức văn hóa.' },
      ],
    },
    {
      grammar_code: 'GR-C2-05',
      grammar_slug: 'complex-noun-phrases-nominalization-c2',
      grammar_point: 'Danh từ hóa học thuật tầng cao (Nominalization)',
      formula: 'The + N trừu tượng + of + Cụm danh từ mở rộng',
      explanation_vi: 'Nén quy trình phức tạp thành cụm danh từ cô đọng phục vụ lập luận chuyên sâu.',
      examples: [
        { en: 'The systematic recalibration of shared norms reshapes civic accountability.', vi: 'Sự hiệu chỉnh có hệ thống các chuẩn mực chung tái định hình trách nhiệm công dân.' },
        { en: 'The incremental erosion of epistemic trust complicates collective action.', vi: 'Sự xói mòn từng bước niềm tin tri thức làm phức tạp hành động tập thể.' },
      ],
    },
    {
      grammar_code: 'GR-C2-08',
      grammar_slug: 'irony-understatement-litotes-euphemism-c2',
      grammar_point: 'Phép nói giảm phủ định kép (Litotes)',
      formula: 'not without + N / far from trivial',
      explanation_vi: 'Sử dụng phủ định kép trang nhã để khẳng định ý nghĩa lớn lao một cách tiết chế.',
      examples: [
        { en: 'Such interpretive breakthroughs are not without far-reaching ethical consequences.', vi: 'Những đột phá diễn giải như vậy không hề thiếu hệ quả đạo đức sâu rộng.' },
        { en: 'This institutional transition proved far from trivial for smaller actors.', vi: 'Cuộc chuyển đổi thể chế này chứng tỏ không hề tầm thường với các chủ thể nhỏ.' },
      ],
    },
    {
      grammar_code: 'GR-C2-11',
      grammar_slug: 'complex-punctuation-mechanics-c2',
      grammar_point: 'Dấu gạch ngang & chấm phẩy điều nhịp câu phức (Em-dash & Semicolon)',
      formula: 'Mệnh đề 1; tuy nhiên / đồng thời, Mệnh đề 2 — lời bình mở rộng',
      explanation_vi: 'Điều khiển nhịp điệu lập luận dài và chêm xen bình luận sắc bén chuẩn C2.',
      examples: [
        { en: 'Precision demands humility; clarity, by contrast, requires ruthless editing.', vi: 'Sự chính xác đòi hỏi khiêm nhường; trái lại, sự mạch lạc cần biên tập quyết liệt.' },
        { en: 'Markets prize speed; enduring craft—however quiet—answers to longer rhythms.', vi: 'Thị trường chuộng tốc độ; tay nghề bền bỉ—dẫu thầm lặng—lại theo những nhịp điệu dài hơn.' },
      ],
    },
  ],
};

interface OfflineVocabEntry {
  word: string;
  lemma: string;
  ipa: string;
  part_of_speech: ReadingVocabularyNote['part_of_speech'];
  meaning_vi: string;
  context_meaning_vi: string;
  example_en: string;
  example_vi: string;
  synonyms: string[];
}

const LEVEL_VOCAB_BANK: Record<CEFRLevel, OfflineVocabEntry[]> = {
  A1: [
    {
      word: 'morning',
      lemma: 'morning',
      ipa: '/ˈmɔːr.nɪŋ/',
      part_of_speech: 'noun',
      meaning_vi: 'buổi sáng',
      context_meaning_vi: 'khoảng thời gian đầu ngày yên tĩnh',
      example_en: 'I read a short page every morning.',
      example_vi: 'Tôi đọc một trang ngắn mỗi buổi sáng.',
      synonyms: ['daybreak'],
    },
    {
      word: 'neighborhood',
      lemma: 'neighborhood',
      ipa: '/ˈneɪ.bər.hʊd/',
      part_of_speech: 'noun',
      meaning_vi: 'khu phố, xóm',
      context_meaning_vi: 'khu vực sinh sống thân quen quanh nhà',
      example_en: 'Our neighborhood is quiet and friendly.',
      example_vi: 'Khu phố của chúng tôi yên tĩnh và thân thiện.',
      synonyms: ['community', 'district'],
    },
    {
      word: 'enjoy',
      lemma: 'enjoy',
      ipa: '/ɪnˈdʒɔɪ/',
      part_of_speech: 'verb',
      meaning_vi: 'tận hưởng, thích thú',
      context_meaning_vi: 'cảm thấy vui vẻ khi làm điều gì đó',
      example_en: 'Visitors enjoy fresh snacks after walking.',
      example_vi: 'Khách tham quan thích các món ăn nhẹ sau khi đi bộ.',
      synonyms: ['like', 'appreciate'],
    },
    {
      word: 'simple',
      lemma: 'simple',
      ipa: '/ˈsɪm.pəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'đơn giản, dễ làm',
      context_meaning_vi: 'gọn nhẹ, không phức tạp để thực hiện mỗi ngày',
      example_en: 'Simple steps make learning easy.',
      example_vi: 'Các bước đơn giản giúp việc học trở nên dễ dàng.',
      synonyms: ['easy', 'plain'],
    },
    {
      word: 'clearly',
      lemma: 'clearly',
      ipa: '/ˈklɪr.li/',
      part_of_speech: 'adverb',
      meaning_vi: 'một cách rõ ràng',
      context_meaning_vi: 'dễ hiểu, mạch lạc',
      example_en: 'The sign explains rules clearly.',
      example_vi: 'Biển báo giải thích quy tắc một cách rõ ràng.',
      synonyms: ['plainly'],
    },
    {
      word: 'helpful',
      lemma: 'helpful',
      ipa: '/ˈhelp.fəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'hữu ích, hay giúp đỡ',
      context_meaning_vi: 'mang lại lợi ích thiết thực',
      example_en: 'Small notes are very helpful for beginners.',
      example_vi: 'Những ghi chú nhỏ rất hữu ích cho người mới bắt đầu.',
      synonyms: ['useful'],
    },
  ],
  A2: [
    {
      word: 'noticed',
      lemma: 'notice',
      ipa: '/ˈnoʊ.tɪs/',
      part_of_speech: 'verb',
      meaning_vi: 'nhận thấy, để ý',
      context_meaning_vi: 'quan sát thấy một chi tiết thú vị',
      example_en: 'She noticed a small lantern near the gate.',
      example_vi: 'Cô ấy nhận thấy một chiếc đèn lồng nhỏ gần cổng.',
      synonyms: ['observe', 'spot'],
    },
    {
      word: 'steadily',
      lemma: 'steadily',
      ipa: '/ˈsted.əl.i/',
      part_of_speech: 'adverb',
      meaning_vi: 'đều đặn, vững vàng',
      context_meaning_vi: 'tiến triển liên tục không gián đoạn',
      example_en: 'Her skills grew steadily each week.',
      example_vi: 'Kỹ năng của cô ấy tiến bộ đều đặn mỗi tuần.',
      synonyms: ['consistently'],
    },
    {
      word: 'comfortable',
      lemma: 'comfortable',
      ipa: '/ˈkʌm.fər.tə.bəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'thoải mái, tự tin',
      context_meaning_vi: 'cảm giác dễ chịu, không còn lo lắng',
      example_en: 'Practice helps travelers feel comfortable abroad.',
      example_vi: 'Luyện tập giúp du khách cảm thấy thoải mái ở nước ngoài.',
      synonyms: ['relaxed'],
    },
    {
      word: 'experience',
      lemma: 'experience',
      ipa: '/ɪkˈspɪr.i.əns/',
      part_of_speech: 'noun',
      meaning_vi: 'trải nghiệm, kinh nghiệm',
      context_meaning_vi: 'điều đã trực tiếp trải qua và học hỏi',
      example_en: 'The coastal trip became a favorite experience.',
      example_vi: 'Chuyến đi ven biển trở thành một trải nghiệm yêu thích.',
      synonyms: ['adventure'],
    },
    {
      word: 'carefully',
      lemma: 'carefully',
      ipa: '/ˈker.fəl.i/',
      part_of_speech: 'adverb',
      meaning_vi: 'một cách cẩn thận',
      context_meaning_vi: 'chú ý kỹ để tránh sai sót',
      example_en: 'Read every line carefully before answering.',
      example_vi: 'Hãy đọc từng dòng một cách cẩn thận trước khi trả lời.',
      synonyms: ['attentively'],
    },
    {
      word: 'budget',
      lemma: 'budget',
      ipa: '/ˈbʌdʒ.ɪt/',
      part_of_speech: 'noun',
      meaning_vi: 'ngân sách, khoản chi tiêu',
      context_meaning_vi: 'kế hoạch cân đối tiền bạc hợp lý',
      example_en: 'A weekly budget helps students save.',
      example_vi: 'Ngân sách hằng tuần giúp học sinh tiết kiệm.',
      synonyms: ['allowance'],
    },
  ],
  B1: [
    {
      word: 'initiative',
      lemma: 'initiative',
      ipa: '/ɪˈnɪʃ.ə.tɪv/',
      part_of_speech: 'noun',
      meaning_vi: 'sáng kiến, sự chủ động',
      context_meaning_vi: 'kế hoạch mới do cộng đồng tự khởi xướng',
      example_en: 'The local initiative attracted dozens of helpers.',
      example_vi: 'Sáng kiến địa phương thu hút hàng chục người hỗ trợ.',
      synonyms: ['project', 'enterprise'],
    },
    {
      word: 'practical',
      lemma: 'practical',
      ipa: '/ˈpræk.tɪ.kəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'thiết thực, thực tế',
      context_meaning_vi: 'áp dụng được ngay vào đời sống hằng ngày',
      example_en: 'They chose practical solutions over costly ones.',
      example_vi: 'Họ chọn giải pháp thiết thực thay vì giải pháp đắt đỏ.',
      synonyms: ['useful', 'pragmatic'],
    },
    {
      word: 'collaborate',
      lemma: 'collaborate',
      ipa: '/kəˈlæb.ə.reɪt/',
      part_of_speech: 'verb',
      meaning_vi: 'hợp tác, phối hợp',
      context_meaning_vi: 'cùng chung tay giải quyết nhiệm vụ',
      example_en: 'Students collaborate closely on weekend events.',
      example_vi: 'Sinh viên hợp tác chặt chẽ trong các sự kiện cuối tuần.',
      synonyms: ['cooperate', 'partner'],
    },
    {
      word: 'confidence',
      lemma: 'confidence',
      ipa: '/ˈkɑːn.fə.dəns/',
      part_of_speech: 'noun',
      meaning_vi: 'sự tự tin, lòng tin',
      context_meaning_vi: 'niềm tin vững vàng vào năng lực bản thân',
      example_en: 'Steady feedback builds real confidence.',
      example_vi: 'Phản hồi đều đặn xây dựng sự tự tin thực sự.',
      synonyms: ['assurance'],
    },
    {
      word: 'lasting',
      lemma: 'lasting',
      ipa: '/ˈlæs.tɪŋ/',
      part_of_speech: 'adjective',
      meaning_vi: 'bền vững, lâu dài',
      context_meaning_vi: 'duy trì giá trị qua nhiều năm',
      example_en: 'Small routines leave lasting benefits.',
      example_vi: 'Thói quen nhỏ mang lại lợi ích lâu dài.',
      synonyms: ['enduring', 'durable'],
    },
    {
      word: 'gradually',
      lemma: 'gradually',
      ipa: '/ˈɡrædʒ.u.ə.li/',
      part_of_speech: 'adverb',
      meaning_vi: 'dần dần, từng bước',
      context_meaning_vi: 'diễn tiến chậm rãi theo thời gian',
      example_en: 'Residents gradually replaced single-use bags.',
      example_vi: 'Người dân dần dần thay thế túi dùng một lần.',
      synonyms: ['progressively'],
    },
  ],
  B2: [
    {
      word: 'substantial',
      lemma: 'substantial',
      ipa: '/səbˈstæn.ʃəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'đáng kể, lớn',
      context_meaning_vi: 'có quy mô hoặc tác động rõ rệt',
      example_en: 'Passive ventilation delivered substantial savings.',
      example_vi: 'Thông gió tự nhiên mang lại mức tiết kiệm đáng kể.',
      synonyms: ['significant', 'considerable'],
    },
    {
      word: 'resilience',
      lemma: 'resilience',
      ipa: '/rɪˈzɪl.jəns/',
      part_of_speech: 'noun',
      meaning_vi: 'sức bền, khả năng phục hồi',
      context_meaning_vi: 'năng lực đứng vững trước biến động',
      example_en: 'Regional networks strengthen supply resilience.',
      example_vi: 'Mạng lưới khu vực củng cố khả năng chống chịu chuỗi cung ứng.',
      synonyms: ['adaptability', 'toughness'],
    },
    {
      word: 'prioritize',
      lemma: 'prioritize',
      ipa: '/praɪˈɔːr.ə.taɪz/',
      part_of_speech: 'verb',
      meaning_vi: 'ưu tiên',
      context_meaning_vi: 'đặt yếu tố quan trọng lên hàng đầu',
      example_en: 'Urban planners now prioritize shaded walkways.',
      example_vi: 'Các nhà quy hoạch đô thị nay ưu tiên lối đi rợp bóng mát.',
      synonyms: ['favor'],
    },
    {
      word: 'transparent',
      lemma: 'transparent',
      ipa: '/trænsˈpær.ənt/',
      part_of_speech: 'adjective',
      meaning_vi: 'minh bạch, rõ ràng',
      context_meaning_vi: 'công khai dễ kiểm chứng đối với cộng đồng',
      example_en: 'Transparent metrics earn lasting trust.',
      example_vi: 'Các chỉ số minh bạch tạo dựng niềm tin bền vững.',
      synonyms: ['clear', 'open'],
    },
    {
      word: 'consequently',
      lemma: 'consequently',
      ipa: '/ˈkɑːn.sə.kwent.li/',
      part_of_speech: 'adverb',
      meaning_vi: 'do đó, vì vậy',
      context_meaning_vi: 'dẫn đến kết quả logic tiếp theo',
      example_en: 'Consequently, fewer commuters drove alone.',
      example_vi: 'Do đó, ít người đi làm lái xe một mình hơn.',
      synonyms: ['therefore', 'accordingly'],
    },
    {
      word: 'framework',
      lemma: 'framework',
      ipa: '/ˈfreɪm.wɜːrk/',
      part_of_speech: 'noun',
      meaning_vi: 'khung cấu trúc, hệ thống quy chuẩn',
      context_meaning_vi: 'nền tảng định hướng quyết định dài hạn',
      example_en: 'A shared framework guides independent studies.',
      example_vi: 'Một khung chung định hướng các nghiên cứu độc lập.',
      synonyms: ['structure', 'system'],
    },
  ],
  C1: [
    {
      word: 'calibration',
      lemma: 'calibration',
      ipa: '/ˌkæl.əˈbreɪ.ʃən/',
      part_of_speech: 'noun',
      meaning_vi: 'sự hiệu chỉnh, cân chỉnh chính xác',
      context_meaning_vi: 'điều chỉnh liên tục để giữ sự cân bằng tinh tế',
      example_en: 'Complex models require continuous calibration.',
      example_vi: 'Các mô hình phức tạp đòi hỏi hiệu chỉnh liên tục.',
      synonyms: ['adjustment', 'refinement'],
    },
    {
      word: 'stewardship',
      lemma: 'stewardship',
      ipa: '/ˈstuː.ərd.ʃɪp/',
      part_of_speech: 'noun',
      meaning_vi: 'sự quản lý có trách nhiệm',
      context_meaning_vi: 'trách nhiệm gìn giữ di sản hoặc tài nguyên cho thế hệ sau',
      example_en: 'Long-term stewardship balances access and care.',
      example_vi: 'Quản lý có trách nhiệm cân bằng giữa tiếp cận và bảo tồn.',
      synonyms: ['guardianship', 'custodianship'],
    },
    {
      word: 'empirical',
      lemma: 'empirical',
      ipa: '/ɪmˈpɪr.ɪ.kəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'thuộc thực nghiệm, dựa trên quan sát',
      context_meaning_vi: 'được kiểm chứng bằng dữ liệu thực tế thay vì suy đoán',
      example_en: 'Researchers offered empirical grounds for reform.',
      example_vi: 'Các nhà nghiên cứu đưa ra cơ sở thực nghiệm cho cải cách.',
      synonyms: ['observational', 'factual'],
    },
    {
      word: 'fragmentation',
      lemma: 'fragmentation',
      ipa: '/ˌfræɡ.menˈteɪ.ʃən/',
      part_of_speech: 'noun',
      meaning_vi: 'sự phân mảnh, đứt gãy',
      context_meaning_vi: 'tình trạng chú ý hoặc hệ thống bị chia cắt vụn vặt',
      example_en: 'Attentional fragmentation erodes deep reading.',
      example_vi: 'Sự phân mảnh chú ý làm suy giảm khả năng đọc sâu.',
      synonyms: ['division', 'splintering'],
    },
    {
      word: 'rigorous',
      lemma: 'rigorous',
      ipa: '/ˈrɪɡ.ər.əs/',
      part_of_speech: 'adjective',
      meaning_vi: 'nghiêm ngặt, chặt chẽ',
      context_meaning_vi: 'tuân thủ chuẩn mực kiểm tra khắt khe',
      example_en: 'Policy claims demand rigorous verification.',
      example_vi: 'Các tuyên bố chính sách đòi hỏi kiểm chứng nghiêm ngặt.',
      synonyms: ['thorough', 'exacting'],
    },
    {
      word: 'foster',
      lemma: 'foster',
      ipa: '/ˈfɑː.stər/',
      part_of_speech: 'verb',
      meaning_vi: 'nuôi dưỡng, thúc đẩy',
      context_meaning_vi: 'tạo điều kiện để phẩm chất hoặc tư duy phát triển',
      example_en: 'Open debate helps foster epistemic humility.',
      example_vi: 'Tranh luận cởi mở giúp nuôi dưỡng sự khiêm nhường tri thức.',
      synonyms: ['cultivate', 'encourage'],
    },
  ],
  C2: [
    {
      word: 'epistemic',
      lemma: 'epistemic',
      ipa: '/ˌep.ɪˈstiː.mɪk/',
      part_of_speech: 'adjective',
      meaning_vi: 'thuộc tri thức luận, liên quan đến bản chất hiểu biết',
      context_meaning_vi: 'chỉ ranh giới và độ tin cậy của tri thức con người',
      example_en: 'The essay probes epistemic humility in science.',
      example_vi: 'Bài tiểu luận khảo sát sự khiêm nhường tri thức luận trong khoa học.',
      synonyms: ['cognitive'],
    },
    {
      word: 'deliberation',
      lemma: 'deliberation',
      ipa: '/dɪˌlɪb.əˈreɪ.ʃən/',
      part_of_speech: 'noun',
      meaning_vi: 'sự cân nhắc thấu đáo, nghị bàn sâu sắc',
      context_meaning_vi: 'quá trình suy xét cẩn trọng trước lựa chọn hệ trọng',
      example_en: 'Moral deliberation rarely yields tidy formulas.',
      example_vi: 'Sự cân nhắc đạo đức hiếm khi cho ra những công thức gọn gàng.',
      synonyms: ['contemplation', 'reflection'],
    },
    {
      word: 'legitimacy',
      lemma: 'legitimacy',
      ipa: '/ləˈdʒɪt.ɪ.mə.si/',
      part_of_speech: 'noun',
      meaning_vi: 'tính chính danh, sự hợp thức thuyết phục',
      context_meaning_vi: 'nền tảng đạo lý và đồng thuận xã hội của một định chế',
      example_en: 'Procedural transparency anchors public legitimacy.',
      example_vi: 'Sự minh bạch quy trình giữ vững tính chính danh công.',
      synonyms: ['validity', 'authority'],
    },
    {
      word: 'formidable',
      lemma: 'formidable',
      ipa: '/ˈfɔːr.mɪ.də.bəl/',
      part_of_speech: 'adjective',
      meaning_vi: 'đáng gờm, đầy thách thức lớn',
      context_meaning_vi: 'rất khó vượt qua và đòi hỏi nỗ lực bền bỉ',
      example_en: 'They confronted formidable archival gaps.',
      example_vi: 'Họ đối mặt với những khoảng trống lưu trữ đầy thách thức.',
      synonyms: ['daunting', 'redoubtable'],
    },
    {
      word: 'nuance',
      lemma: 'nuance',
      ipa: '/ˈnuː.ɑːns/',
      part_of_speech: 'noun',
      meaning_vi: 'sắc thái tinh tế',
      context_meaning_vi: 'khác biệt nhỏ nhưng quyết định ý nghĩa sâu xa',
      example_en: 'Translators listen closely for tonal nuance.',
      example_vi: 'Dịch giả lắng nghe kỹ từng sắc thái giọng điệu.',
      synonyms: ['subtlety', 'shade'],
    },
    {
      word: 'persist',
      lemma: 'persist',
      ipa: '/pərˈsɪst/',
      part_of_speech: 'verb',
      meaning_vi: 'kiên trì tiếp tục, tồn tại dai dẳng',
      context_meaning_vi: 'tiếp tục theo đuổi dẫu đối diện trở ngại tri thức',
      example_en: 'Careful scholars persist despite ambiguity.',
      example_vi: 'Những học giả cẩn trọng vẫn kiên trì dẫu có sự mơ hồ.',
      synonyms: ['persevere', 'endure'],
    },
  ],
};

const READING_CATEGORY_LABELS_EN: Record<ReadingCategory, string> = {
  short_story: 'Short Stories & Everyday Life',
  science_tech: 'Science & Technology',
  culture_travel: 'Culture & Travel',
  psychology_mindset: 'Psychology & Mindset',
  business_economics: 'Business & Economics',
  exam_prep: 'Academic & Exam Reading',
};

function buildOfflineParagraphsAndGrammar(
  level: CEFRLevel,
  category: ReadingCategory,
  topic: string
): {
  paragraphs: ReadingParagraph[];
  grammarHighlights: ReadingGrammarHighlight[];
} {
  const gram = LEVEL_GRAMMAR_POOL[level];
  const catLabelEn = READING_CATEGORY_LABELS_EN[category];

  if (level === 'A1') {
    const p1Phrase1 = 'Every morning, people enjoy';
    const p1Phrase2 = 'in the neighborhood';
    const p2Phrase1 = 'There are many small details';
    const p2Phrase2 = 'because simple habits work well';
    const p3Phrase = 'Anyone can learn';

    const paragraphs: ReadingParagraph[] = [
      {
        id: 'p1',
        text: `${p1Phrase1} learning about ${topic} right ${p1Phrase2}. It feels simple, warm, and very helpful for daily life. Neighbors greet each other kindly, share quick stories, and notice pleasant moments along quiet streets.`,
        translation_vi: `Mỗi buổi sáng, mọi người tận hưởng việc tìm hiểu về "${topic}" ngay trong khu phố. Điều đó thật đơn giản, ấm áp và rất hữu ích cho cuộc sống hằng ngày. Hàng xóm chào hỏi thân thiện, chia sẻ câu chuyện ngắn và nhận ra những khoảnh khắc dễ chịu dọc các con phố yên tĩnh.`,
      },
      {
        id: 'p2',
        text: `${p2Phrase1} to see when you look clearly and slowly. Many friendly learners take short notes during the afternoon ${p2Phrase2}. Step by step, ordinary moments turn into happy memories and useful English words for everyone around.`,
        translation_vi: `Có nhiều chi tiết nhỏ để nhận thấy khi bạn quan sát rõ ràng và chậm rãi. Nhiều người học thân thiện ghi chú ngắn vào buổi chiều bởi vì những thói quen đơn giản phát huy tác dụng rất tốt. Từng bước một, khoảnh khắc bình thường trở thành kỷ niệm vui và từ vựng tiếng Anh hữu ích cho mọi người xung quanh.`,
      },
      {
        id: 'p3',
        text: `${p3Phrase} something bright from ${topic}. You only need ten calm minutes, a pen, and a curious smile to enjoy each new day together.`,
        translation_vi: `Ai cũng có thể học được điều tươi sáng từ chủ đề "${topic}". Bạn chỉ cần mười phút bình yên, một cây bút và nụ cười tò mò để cùng tận hưởng mỗi ngày mới.`,
      },
    ];

    const grammarHighlights: ReadingGrammarHighlight[] = [
      { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: p1Phrase1, color_tag: COLOR_TAGS[0]! },
      { ...gram[2]!, id: 'g2', paragraph_id: 'p1', phrase: p1Phrase2, color_tag: COLOR_TAGS[1]! },
      { ...gram[1]!, id: 'g3', paragraph_id: 'p2', phrase: p2Phrase1, color_tag: COLOR_TAGS[2]! },
      { ...gram[3]!, id: 'g4', paragraph_id: 'p2', phrase: p2Phrase2, color_tag: COLOR_TAGS[3]! },
      { ...gram[4]!, id: 'g5', paragraph_id: 'p3', phrase: p3Phrase, color_tag: COLOR_TAGS[4]! },
    ];
    return { paragraphs, grammarHighlights };
  }

  if (level === 'A2') {
    const g1Phrase = 'I was looking through my notebook when I noticed';
    const g2Phrase = 'Local readers have shared';
    const g3Phrase = 'careful reflection is calmer and more comfortable than rushing blindly';
    const g4Phrase = 'If you pause steadily for five minutes, you will gain';
    const g5Phrase = 'Everyone should review';

    const paragraphs: ReadingParagraph[] = [
      {
        id: 'p1',
        text: `Yesterday evening, ${g1Phrase} how interesting ${topic} truly feels in everyday life. What looked ordinary at first quickly turned into a helpful experience within ${catLabelEn}. Friends talked freely about small lessons, practical routines, and friendly choices that stay clear.`,
        translation_vi: `Chiều tối hôm qua, tôi đang xem lại sổ tay thì nhận ra chủ đề "${topic}" thực sự thú vị nhường nào trong đời sống hằng ngày. Điều thoạt nhìn bình thường nhanh chóng trở thành trải nghiệm hữu ích thuộc mảng ${READING_CATEGORY_LABELS[category]}. Bạn bè trò chuyện thoải mái về những bài học nhỏ, thói quen thiết thực và lựa chọn thân thiện rõ ràng.`,
      },
      {
        id: 'p2',
        text: `${g2Phrase} many bright ideas on how to explore ${topic} on a sensible budget. When beginners read carefully without rushing, they remember details much better, notice useful expressions early, and build steady habits day after day with growing joy.`,
        translation_vi: `Người đọc địa phương đã chia sẻ nhiều ý tưởng sáng tạo về cách khám phá "${topic}" với ngân sách hợp lý. Khi người mới đọc kỹ mà không vội vàng, họ nhớ chi tiết tốt hơn nhiều, nhận ra cách diễn đạt hay và tạo thói quen vững vàng ngày qua ngày.`,
      },
      {
        id: 'p3',
        text: `In practice, ${g3Phrase}. Step by step, curious minds connect familiar words with clear real-world scenes, ask simple questions together, and make weekly study genuinely pleasant rather than tiring after busy workdays.`,
        translation_vi: `Trên thực tế, sự suy ngẫm cẩn thận êm ả và thoải mái hơn việc lao đi vội vã mù quáng. Từng bước một, tâm trí tò mò kết nối từ quen thuộc với bối cảnh đời thật rõ ràng, cùng đặt câu hỏi đơn giản và biến việc học hằng tuần trở nên dễ chịu.`,
      },
      {
        id: 'p4',
        text: `${g4Phrase} real confidence from the story. ${g5Phrase} favorite lines out loud before closing the book so every fresh expression remains vivid in memory.`,
        translation_vi: `Nếu bạn dừng lại đều đặn năm phút, bạn sẽ có được sự tự tin thật sự từ câu chuyện. Mọi người nên đọc to lại những câu yêu thích trước khi gấp sách để mọi cách diễn đạt mới luôn sống động trong trí nhớ.`,
      },
    ];

    const grammarHighlights: ReadingGrammarHighlight[] = [
      { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: g1Phrase, color_tag: COLOR_TAGS[0]! },
      { ...gram[1]!, id: 'g2', paragraph_id: 'p2', phrase: g2Phrase, color_tag: COLOR_TAGS[1]! },
      { ...gram[3]!, id: 'g3', paragraph_id: 'p3', phrase: g3Phrase, color_tag: COLOR_TAGS[2]! },
      { ...gram[2]!, id: 'g4', paragraph_id: 'p4', phrase: g4Phrase, color_tag: COLOR_TAGS[3]! },
      { ...gram[4]!, id: 'g5', paragraph_id: 'p4', phrase: g5Phrase, color_tag: COLOR_TAGS[4]! },
    ];
    return { paragraphs, grammarHighlights };
  }

  if (level === 'B1') {
    const g1Phrase = 'communities that collaborate early';
    const g2Phrase = 'practical rules are followed consistently';
    const g3Phrase = 'Although early changes look modest';
    const g4Phrase = 'Learners used to skip daily notes';
    const g5Phrase = 'If neighborhoods invested weekly in shared projects, confidence would grow';

    const paragraphs: ReadingParagraph[] = [
      {
        id: 'p1',
        text: `Across growing cities and quiet towns alike, ${topic} has sparked thoughtful conversations within ${catLabelEn}. Observers notice that ${g1Phrase} discover lasting benefits much sooner than individuals working in isolation. By turning small everyday challenges into structured teamwork, ordinary residents gradually transform local spaces into welcoming environments for both curious visitors and nearby families who deeply appreciate neighborhood warmth, dependable routines, and open doors.`,
        translation_vi: `Tại các thành phố đang phát triển lẫn những thị trấn yên bình, "${topic}" đã khơi dậy nhiều cuộc trò chuyện sâu sắc trong lĩnh vực ${READING_CATEGORY_LABELS[category]}. Giới quan sát nhận thấy những cộng đồng hợp tác sớm khám phá lợi ích bền vững nhanh hơn nhiều so với cá nhân làm việc đơn lẻ.`,
      },
      {
        id: 'p2',
        text: `One key reason behind every effective initiative lies in how ${g2Phrase} across daily operations and seasonal community plans. Rather than relying on vague promises or rushed guesswork, thoughtful organizers map out realistic weekly milestones, measure practical feedback honestly, compare local options side by side carefully, and listen attentively whenever someone faces unexpected hurdles or fresh questions during the busy opening month.`,
        translation_vi: `Một lý do then chốt đứng sau mọi sáng kiến hiệu quả nằm ở cách các quy tắc thiết thực được tuân thủ đều đặn trong vận hành hằng ngày. Thay vì dựa vào lời hứa mơ hồ, ban tổ chức vạch cột mốc thực tế hằng tuần và lắng nghe chăm chú.`,
      },
      {
        id: 'p3',
        text: `${g3Phrase}, they steadily reshape how everyday people plan personal schedules, manage monthly household budgets, organize shared neighborhood study corners, and share useful practical knowledge with younger friends. ${g4Phrase}, yet clear reminders, supportive local mentors, printed checklists, and lively group discussions soon make careful reflection feel natural rather than burdensome even during crowded weekdays or sudden weather shifts.`,
        translation_vi: `Mặc dù những thay đổi ban đầu trông khiêm tốn, chúng dần định hình lại cách mọi người sắp xếp lịch trình và chia sẻ tri thức. Người học từng bỏ qua việc ghi chép hằng ngày, thế nhưng lời nhắc rõ ràng và thảo luận nhóm sôi nổi nhanh chóng biến việc chiêm nghiệm trở nên tự nhiên.`,
      },
      {
        id: 'p4',
        text: `${g5Phrase} across every generation and social circle. Moreover, sharing real examples openly helps newcomers avoid common mistakes while keeping energy bright through demanding winter weeks. Ultimately, paying close, patient attention to ${topic} reminds us that consistent daily habits and curious, respectful dialogue yield dependable progress far beyond any quick shortcut or passing trend.`,
        translation_vi: `Nếu các khu phố đầu tư hằng tuần vào những dự án chung, sự tự tin sẽ lớn mạnh qua từng thế hệ. Sau cùng, việc quan tâm kỹ đến "${topic}" nhắc chúng ta rằng thói quen kiên nhẫn và đối thoại tò mò tạo nên tiến bộ đáng tin cậy.`,
      },
    ];

    const grammarHighlights: ReadingGrammarHighlight[] = [
      { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: g1Phrase, color_tag: COLOR_TAGS[0]! },
      { ...gram[1]!, id: 'g2', paragraph_id: 'p2', phrase: g2Phrase, color_tag: COLOR_TAGS[1]! },
      { ...gram[3]!, id: 'g3', paragraph_id: 'p3', phrase: g3Phrase, color_tag: COLOR_TAGS[2]! },
      { ...gram[4]!, id: 'g4', paragraph_id: 'p3', phrase: g4Phrase, color_tag: COLOR_TAGS[3]! },
      { ...gram[2]!, id: 'g5', paragraph_id: 'p4', phrase: g5Phrase, color_tag: COLOR_TAGS[4]! },
    ];
    return { paragraphs, grammarHighlights };
  }

  if (level === 'B2') {
    const g1Phrase = 'It is widely recognized that';
    const g2Phrase = 'which substantially boosts long-term resilience';
    const g3Phrase = 'Combining systematic field observation with transparent metrics,';
    const g4Phrase = 'Nevertheless, real-world adoption hinges on';
    const g5Phrase = 'If early coordinators had overlooked local feedback, current frameworks would remain fragile';

    const paragraphs: ReadingParagraph[] = [
      {
        id: 'p1',
        text: `Recent debates surrounding ${topic} illustrate vividly how rapidly contemporary perspectives inside ${catLabelEn} continue to evolve across regional associations and international research forums. ${g1Phrase} superficial fixes rarely resolve deeply rooted structural patterns in either everyday public habits or complex modern organizations. Independent analysts examining multi-year municipal data consistently emphasize that forward-looking leaders must prioritize balanced incentives, clear shared standards, credible accountability, and patient field execution over temporary excitement if meaningful progress is genuinely expected to endure reliably well beyond initial launch campaigns, pilot budgets, and short seasonal media cycles.`,
        translation_vi: `Các cuộc tranh luận gần đây xoay quanh "${topic}" cho thấy góc nhìn trong mảng ${READING_CATEGORY_LABELS[category]} đang biến đổi nhanh chóng ra sao. Người ta công nhận rộng rãi rằng những giải pháp bề nổi hiếm khi xử lý được các mô thức ăn sâu trong thói quen công chúng hay tổ chức hiện đại.`,
      },
      {
        id: 'p2',
        text: `Moreover, successful programs consistently build open, responsive feedback loops directly into their core operational framework, ${g2Phrase}. Instead of enforcing rigid top-down rules written far away in isolated central offices, experienced coordination teams actively invite candid evaluation from everyday participants, revising workflows promptly whenever practical constraints or unexpected supply bottlenecks surface during busy seasonal peaks. Consequently, unnecessary resource waste drops markedly while mutual confidence steadily deepens across cooperating community groups, local educators, small businesses, and regional institutional partner networks. Over multiple evaluation cycles, this transparent working habit helps organizations protect quality without exhausting daily operational teams.`,
        translation_vi: `Hơn thế nữa, các chương trình thành công luôn tích hợp vòng phản hồi cởi mở vào khung cốt lõi của mình, điều này giúp tăng cường đáng kể sức bền dài hạn. Do đó, lãng phí nguồn lực giảm rõ rệt trong khi niềm tin lẫn nhau sâu sắc thêm.`,
      },
      {
        id: 'p3',
        text: `${g3Phrase} dedicated practitioners regularly transform abstract strategic proposals into substantial, measurable improvements visible on the ground. Detailed empirical field reports repeatedly highlight how subtle adjustments in physical layout, weekly team scheduling, targeted staff training, or everyday public communication frequently unlock dramatically stronger civic participation than expensive structural expansions alone ever manage. ${g4Phrase} whether diverse stakeholders clearly understand why updated shared standards matter in practice before entrenched habits harden into quiet institutional resistance.`,
        translation_vi: `Kết hợp quan sát thực địa có hệ thống với các chỉ số minh bạch, những người thực hành chuyển hóa ý tưởng trừu tượng thành cải thiện đáng kể. Tuy nhiên, việc áp dụng thực tế phụ thuộc vào việc các bên liên quan có hiểu lý do đằng sau các chuẩn mực mới hay không.`,
      },
      {
        id: 'p4',
        text: `${g5Phrase} under ordinary operational pressure and seasonal staff turnover. By examining ${topic} carefully through multiple complementary analytical lenses—economic sustainability, everyday cultural meaning, practical resource allocation, and human decision behavior—thoughtful readers sharpen their ability to weigh competing empirical evidence objectively, separate durable reform from passing marketing slogans, examine hidden trade-offs calmly, verify underlying assumptions carefully, and articulate persuasive, well-reasoned conclusions supported by credible, concrete evidence across varied professional and everyday public contexts.`,
        translation_vi: `Nếu các điều phối viên đời đầu bỏ qua phản hồi địa phương, những khung vận hành hiện nay vẫn sẽ mong manh dưới áp lực thông thường. Khi xem xét "${topic}" qua nhiều góc độ bổ trợ, người đọc tinh tế sẽ mài sắc khả năng cân đo bằng chứng và diễn đạt kết luận thuyết phục.`,
      },
    ];

    const grammarHighlights: ReadingGrammarHighlight[] = [
      { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: g1Phrase, color_tag: COLOR_TAGS[0]! },
      { ...gram[1]!, id: 'g2', paragraph_id: 'p2', phrase: g2Phrase, color_tag: COLOR_TAGS[1]! },
      { ...gram[2]!, id: 'g3', paragraph_id: 'p3', phrase: g3Phrase, color_tag: COLOR_TAGS[2]! },
      { ...gram[3]!, id: 'g4', paragraph_id: 'p3', phrase: g4Phrase, color_tag: COLOR_TAGS[3]! },
      { ...gram[4]!, id: 'g5', paragraph_id: 'p4', phrase: g5Phrase, color_tag: COLOR_TAGS[4]! },
    ];
    return { paragraphs, grammarHighlights };
  }

  if (level === 'C1') {
    const g1Phrase = 'Not only does';
    const g2Phrase = 'frameworks designed to withstand institutional friction';
    const g3Phrase = 'It is precisely this disciplined calibration that';
    const g4Phrase = 'Empirical evidence appears to suggest';
    const g5Phrase = 'Experienced reviewers insist that evaluation remain transparent';

    const paragraphs: ReadingParagraph[] = [
      {
        id: 'p1',
        text: `Few contemporary developments capture the quiet analytical tension inside ${catLabelEn} quite as vividly as ${topic}. ${g1Phrase} careful examination clarify structural trade-offs hidden beneath everyday organizational routines, but it also exposes how surprisingly fragile comfortable working assumptions become once operational scale accelerates rapidly across interconnected regional sectors. As seasoned practitioners navigate competing economic, ethical, ecological, and human priorities under tight public budgets, rigorous long-horizon stewardship becomes wholly indispensable to preserving strategic clarity without sacrificing practical local adaptability across diverse regional, municipal, educational, and institutional social contexts worldwide.`,
        translation_vi: `Ít chuyển biến đương đại nào khắc họa căng thẳng phân tích ngầm bên trong ${READING_CATEGORY_LABELS[category]} sống động như chủ đề "${topic}". Việc khảo sát cẩn thận không chỉ làm rõ những đánh đổi mang tính cấu trúc ẩn sau thói quen thường nhật, mà còn phơi bày mức độ mong manh của các giả định một khi quy mô tăng tốc.`,
      },
      {
        id: 'p2',
        text: `Over the past decade, researchers studying cognitive fragmentation, public governance, and complex socio-technical design have systematically documented why rushed top-down interventions routinely fall short of their ambitious reform targets. Without ${g2Phrase}, even generously funded public or private initiatives gradually drift toward superficial procedural compliance rather than fostering genuine, creative collaborative learning among frontline contributors and community partners. Conversely, patient initiatives anchored in transparent empirical iteration foster noticeably deeper reciprocal trust among participants who directly observe measurable, fair improvements reflected concretely in their daily responsibilities, collaborative workflows, and long-term career opportunities.`,
        translation_vi: `Trong thập kỷ qua, các nhà nghiên cứu về sự phân mảnh chú ý và thiết kế tổ chức đã ghi nhận lý do các can thiệp vội vàng thường thất bại. Nếu thiếu những khung hệ thống được thiết kế để chịu ma sát thể chế, ngay cả chương trình dồi dào ngân sách cũng dễ trôi về tuân thủ hình thức.`,
      },
      {
        id: 'p3',
        text: `${g3Phrase} reliably distinguishes resilient public institutions from brittle short-term campaigns built purely around polished headline announcements. By pairing nuanced qualitative field observation with disciplined longitudinal data tracking, experienced analysts can diagnose subtle operational bottlenecks long before public confidence begins to erode or dedicated contributors disengage quietly from shared work. Every incremental institutional adjustment—whether refining incentive alignment across partner agencies, clarifying mutual accountability boundaries explicitly, updating practitioner training curricula, or protecting unhurried collective deliberation—reinforces cumulative reliability across entire interconnected human systems over entire decades rather than mere fleeting fiscal quarters or brief annual election cycles.`,
        translation_vi: `Chính sự hiệu chỉnh kỷ luật này là yếu tố phân biệt các định chế bền bỉ với những chiến dịch ngắn hạn dễ gãy. Bằng cách kết hợp quan sát định tính thực địa với theo dõi dọc theo thời gian, các nhà phân tích có thể chẩn đoán điểm nghẽn tinh vi rất lâu trước khi niềm tin công chúng xói mòn.`,
      },
      {
        id: 'p4',
        text: `${g4Phrase} that communities embracing shared, accountable governance adapt far more gracefully under rapid technological, ecological, or demographic shifts than insular hierarchies wedded strictly to static operational playbooks. Rather than dismissing principled internal dissent as inconvenient procedural delay, mature cross-functional teams intentionally interpret constructive skepticism as a vital early warning sensor that keeps collective judgment firmly grounded in verifiable reality rather than comforting institutional consensus, reputational caution, or unexamined bureaucratic inertia.`,
        translation_vi: `Bằng chứng thực nghiệm dường như cho thấy những cộng đồng đón nhận quản trị chia sẻ thích nghi uyển chuyển hơn nhiều trước biến động công nghệ hay kinh tế nhanh chóng. Thay vì coi bất đồng là trì hoãn thủ tục, các đội trưởng thành nhìn nhận sự hoài nghi mang tính xây dựng như cảm biến cảnh báo sớm.`,
      },
      {
        id: 'p5',
        text: `Looking ahead, ${g5Phrase} even when external commercial, regulatory, or political pressures intensify sharply during periods of unpredictable institutional transition. Engaging critically, honestly, and patiently with ${topic} ultimately equips discerning learners and practitioners to trace nuanced cause-and-effect chains accurately, question unstated background premises beneath competing reports, weigh complex trade-offs transparently, and articulate synthesis grounded in genuine intellectual rigor rather than facile rhetoric or premature certainty. Whenever independent evaluators publish clear analytical assumptions alongside honest methodological limitations, broader communities gain durable tools for collective self-correction and long-term learning.`,
        translation_vi: `Hướng về phía trước, các nhà phản biện giàu kinh nghiệm nhấn mạnh rằng việc đánh giá cần duy trì minh bạch ngay cả khi áp lực bên ngoài gia tăng. Tiếp cận phê phán chủ đề "${topic}" sau cùng trang bị cho người học sâu sắc khả năng lần theo chuỗi nhân quả tinh tế.`,
      },
    ];

    const grammarHighlights: ReadingGrammarHighlight[] = [
      { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: g1Phrase, color_tag: COLOR_TAGS[0]! },
      { ...gram[1]!, id: 'g2', paragraph_id: 'p2', phrase: g2Phrase, color_tag: COLOR_TAGS[1]! },
      { ...gram[2]!, id: 'g3', paragraph_id: 'p3', phrase: g3Phrase, color_tag: COLOR_TAGS[2]! },
      { ...gram[3]!, id: 'g4', paragraph_id: 'p4', phrase: g4Phrase, color_tag: COLOR_TAGS[3]! },
      { ...gram[4]!, id: 'g5', paragraph_id: 'p5', phrase: g5Phrase, color_tag: COLOR_TAGS[4]! },
    ];
    return { paragraphs, grammarHighlights };
  }

  // C2 (550-700 words)
  const c2G1 = 'Were observers to overlook these structural subtleties, their diagnoses would miss';
  const c2G2 = 'Formidable though such epistemic hurdles remain';
  const c2G3 = 'The systematic recalibration of shared expectations';
  const c2G4 = 'is not without far-reaching ethical consequences';
  const c2G5 = 'Precision demands humility; clarity, by contrast, requires ruthless discrimination';

  const paragraphs: ReadingParagraph[] = [
    {
      id: 'p1',
      text: `Any serious intellectual interrogation of ${topic} within ${catLabelEn} quickly confronts the inherent limits of tidy textbook abstractions. Beneath apparent surface consensus lie competing structural imperatives—operational efficiency versus democratic legibility, market velocity versus deliberate reflection, institutional continuity versus candid structural renewal—whose persistent friction defines modern civic and scholarly practice. ${c2G1} the quiet micro-mechanisms through which everyday human actors negotiate enduring meaning inside imperfect, evolving social systems. Understanding that complex interplay demands patience for unresolved ambiguity alongside disciplined empirical scrutiny of layered historical precedent. When scholars resist the temptation to reduce lived social reality to simple linear models, unexpected avenues for enduring cooperative reform consistently open up across divided communities. Careful historical comparison similarly reminds contemporary analysts that institutional arrangements appearing permanent today often emerged through contingent local negotiation.`,
      translation_vi: `Bất kỳ cuộc khảo vấn nghiêm túc nào về "${topic}" trong lĩnh vực ${READING_CATEGORY_LABELS[category]} cũng nhanh chóng chạm tới giới hạn của những khái niệm sách giáo khoa gọn gàng. Bên dưới sự đồng thuận bề mặt là các mệnh lệnh đối chọi—hiệu quả đối đầu tính khả đọc, tốc độ đối đầu chiêm nghiệm, tiếp nối định chế đối đầu đổi mới thẳng thắn. Nếu giới quan sát bỏ qua các sắc thái cấu trúc ấy, chẩn đoán của họ sẽ bỏ lỡ những cơ chế âm thầm giúp chủ thể đời thường thương lượng ý nghĩa bên trong hệ thống bất toàn.`,
    },
    {
      id: 'p2',
      text: `${c2G2}, sustained interdisciplinary deliberation repeatedly reveals underlying patterns that reductive quantitative metrics routinely flatten or obscure. When researchers and administrators privilege easily tabulated outputs over qualitative contextual nuance, vital tacit texture—regional memory, embodied craftsmanship, unquantified moral remainder—quietly drops out of official institutional ledgers. Over extended periods, organizations lose clear sight of why particular foundational norms emerged originally, mistaking hollow procedural ritual for substantive civic legitimacy. Recovering that lost interpretive texture requires patient, unglamorous attention to granular archival and observational detail rather than sweeping ideological generalizations. Carefully cross-referencing local testimonies against official administrative records frequently brings hidden systemic friction sharply into public view.`,
      translation_vi: `Dẫu những rào cản tri thức luận này vẫn hết sức đáng gờm, sự nghị bàn bền bỉ làm lộ diện các quy luật mà những thước đo quy giản thường san phẳng. Khi nhà nghiên cứu ưu ái đầu ra dễ định lượng hơn sắc thái định tính, kết cấu ngữ cảnh thiết yếu—ký ức vùng miền, tay nghề hàm ẩn, phần dư đạo đức—âm thầm rơi khỏi sổ sách chính thống. Dần dà, định chế đánh mất nhận thức về lý do chuẩn mực từng hình thành.`,
    },
    {
      id: 'p3',
      text: `${c2G3} across intergenerational stakeholders thus assumes decisive strategic importance whenever foundational transitions accelerate across connected societies. Rather than imposing rigid, uniform templates from distant centers of administrative authority, enduring governance intentionally cultivates deliberative spaces where localized practical judgment interacts productively with rigorous comparative evidence. Every thoughtful concession to real-world human complexity—far from weakening analytical coherence—actively fortifies public legitimacy against sudden external shocks that invariably expose brittle, overly centralized, or hyper-optimized institutional arrangements across vulnerable regions. Crucially, resilient public institutions balance consistent national baselines with responsive regional autonomy so frontline communities can adjust workflows rapidly whenever unexpected pressures arise.`,
      translation_vi: `Sự hiệu chỉnh có hệ thống các kỳ vọng chung giữa các bên liên quan liên thế hệ do đó mang tầm quan trọng quyết định mỗi khi quá trình chuyển đổi nền tảng tăng tốc. Thay vì áp đặt khuôn mẫu đồng nhất từ trung tâm quyền lực xa xôi, quản trị bền vững nuôi dưỡng không gian nơi phán đoán bản địa tương tác hiệu quả với bằng chứng đối chiếu. Từng nhượng bộ trước sự phức tạp thực tế củng cố tính chính danh công trước các cú sốc đột ngột.`,
    },
    {
      id: 'p4',
      text: `Crucially, shifting interpretive and conceptual boundaries around ${topic} ${c2G4} for how pluralistic communities allocate public voice, intellectual credit, and institutional accountability. Whose lived testimony registers as authoritative, and which subtle silences go largely unrecorded in official histories, seldom reflect purely neutral accident; they mirror entrenched, self-reinforcing habits of cultural attention that persist undisturbed until deliberately challenged from below. Discerning readers therefore resist taking polished executive summaries at face value, probing instead how framing choices quietly predetermine what counts as plausible evidence in formal scholarly, legal, or public inquiry. Examining those silent editorial exclusions directly empowers readers to question inherited consensus claims constructively and broaden democratic participation across specialized decision forums.`,
      translation_vi: `Điều cốt tử là việc dịch chuyển ranh giới diễn giải quanh "${topic}" không hề thiếu hệ quả đạo đức sâu rộng đối với cách cộng đồng phân bổ tiếng nói, công trạng và trách nhiệm giải trình. Lời chứng của ai được ghi nhận là có thẩm quyền hiếm khi là ngẫu nhiên thuần túy; chúng phản chiếu thói quen chú ý cố hữu tồn tại mãi cho đến khi bị chất vấn có chủ đích. Người đọc sâu sắc bởi vậy tránh chấp nhận bản tóm lược bóng bẩy một cách máy móc.`,
    },
    {
      id: 'p5',
      text: `${c2G5} among competing theoretical strands of argument. Ultimately, studying ${topic} in full depth invites committed learners into a slower, noticeably more demanding mode of critical literacy—one that prizes unvarnished intellectual honesty over decorative academic jargon, weighs sophisticated counterarguments charitably on their strongest terms before refuting them, and recognizes that lasting insight emerges precisely where tidy dogma gives way to sustained, disciplined curiosity. In cultivating this patient interpretive discipline across diverse topics, serious readers sharpen both moral imagination and analytical clarity for complex intellectual, civic, and professional challenges ahead. Such sustained critical attention gradually transforms passive information consumption into genuinely reflective, responsible, and humane civic engagement.`,
      translation_vi: `Sự chính xác đòi hỏi khiêm nhường; trái lại, sự mạch lạc cần khả năng phân biệt rạch ròi giữa các mạch lập luận đối lập. Sau cùng, nghiên cứu "${topic}" mời gọi người học bước vào phương thức đọc hiểu chậm rãi và đòi hỏi cao hơn—nơi tôn vinh trung thực tri thức hơn biệt ngữ trang trí, cân đo phản biện một cách công tâm và nhận ra rằng tuệ giác bền lâu nảy nở đúng vào điểm sự chắc chắn giản đơn nhường chỗ cho lòng hiếu kỳ kỷ luật.`,
    },
  ];

  const grammarHighlights: ReadingGrammarHighlight[] = [
    { ...gram[0]!, id: 'g1', paragraph_id: 'p1', phrase: c2G1, color_tag: COLOR_TAGS[0]! },
    { ...gram[1]!, id: 'g2', paragraph_id: 'p2', phrase: c2G2, color_tag: COLOR_TAGS[1]! },
    { ...gram[2]!, id: 'g3', paragraph_id: 'p3', phrase: c2G3, color_tag: COLOR_TAGS[2]! },
    { ...gram[3]!, id: 'g4', paragraph_id: 'p4', phrase: c2G4, color_tag: COLOR_TAGS[3]! },
    { ...gram[4]!, id: 'g5', paragraph_id: 'p5', phrase: c2G5, color_tag: COLOR_TAGS[4]! },
  ];
  return { paragraphs, grammarHighlights };
}

function buildOfflineQuestions(
  level: CEFRLevel,
  category: ReadingCategory,
  topic: string
): ReadingComprehensionQuestion[] {
  const catLabel = READING_CATEGORY_LABELS[category];
  return [
    {
      id: 'q1',
      prompt: `What is the central focus of this ${level} passage?`,
      options: [
        { id: 'A', text: `Key insights and lessons related to ${topic}` },
        { id: 'B', text: 'Replacing every traditional habit overnight with machinery' },
        { id: 'C', text: 'Why reading short contexts has zero value for memory' },
        { id: 'D', text: 'Avoiding all group dialogue and written reflection' },
      ],
      correctOptionId: 'A',
      explanation_vi: `Đoạn văn tập trung phân tích các góc nhìn và bài học xoay quanh "${topic}" thuộc chủ đề ${catLabel}. Các phương án B, C, D đi ngược hoàn toàn với nội dung bài.`,
    },
    {
      id: 'q2',
      prompt: 'According to the passage, what helps progress remain steady and dependable?',
      options: [
        { id: 'A', text: 'Ignoring practical feedback and rushing quickly' },
        { id: 'B', text: 'Consistent habits, careful observation, and clear steps' },
        { id: 'C', text: 'Stopping all reflection after the first try' },
        { id: 'D', text: 'Depending solely on temporary shortcuts' },
      ],
      correctOptionId: 'B',
      explanation_vi: 'Bài đọc nhấn mạnh thói quen nhất quán, quan sát cẩn thận và từng bước rõ ràng là nền tảng giúp tiến bộ bền vững.',
    },
    {
      id: 'q3',
      prompt: 'How are challenges or trade-offs portrayed in the passage?',
      options: [
        { id: 'A', text: 'As signals to give up immediately' },
        { id: 'B', text: 'As irrelevant issues unrelated to real life' },
        { id: 'C', text: 'As opportunities for thoughtful adaptation and learning' },
        { id: 'D', text: 'As proof that communication never helps' },
      ],
      correctOptionId: 'C',
      explanation_vi: 'Những thử thách hay đánh đổi được nhìn nhận như cơ hội để điều chỉnh thấu đáo, hợp tác và rút ra kinh nghiệm giá trị.',
    },
    {
      id: 'q4',
      prompt: 'What takeaway does the ending encourage readers to practice?',
      options: [
        { id: 'A', text: 'Skimming rapidly without checking meaning or context' },
        { id: 'B', text: 'Curiosity, patience, and connecting ideas with real context' },
        { id: 'C', text: 'Memorizing isolated fragments without understanding' },
        { id: 'D', text: 'Keeping rigid routines even when evidence changes' },
      ],
      correctOptionId: 'B',
      explanation_vi: 'Phần kết bài khuyến khích người đọc giữ sự tò mò, kiên nhẫn và gắn kết ý tưởng với ngữ cảnh thực tiễn.',
    },
  ];
}

/**
 * Deterministic offline generator producing full CEFR-leveled interactive ReadingPassages
 * complying with exact word-count bands, 4-6 grammar highlights linked to `public.grammar_topics`,
 * 6+ contextual vocabulary notes, and 4 comprehension questions.
 */
export function buildOfflineGradedPassage(options: {
  level: CEFRLevel;
  category: ReadingCategory;
  topic: string;
  slugTag: string;
  existingSlugs?: Set<string>;
}): ReadingPassage {
  const { paragraphs, grammarHighlights } = buildOfflineParagraphsAndGrammar(
    options.level,
    options.category,
    options.topic
  );

  const rawTextJoined = paragraphs
    .map((p) => p.text)
    .join(' ')
    .toLowerCase();

  // Keep vocabulary notes that actually occur in the passage text cleanly
  const levelVocab = LEVEL_VOCAB_BANK[options.level].filter((v) =>
    rawTextJoined.includes(v.word.toLowerCase())
  );
  const vocabNotes: ReadingVocabularyNote[] =
    levelVocab.length >= 4 ? levelVocab : LEVEL_VOCAB_BANK[options.level];

  const linkedHighlights = attachGrammarLinksToHighlights(
    grammarHighlights,
    options.level
  );

  let slug = slugifyReadingTitle(
    `${options.level}-${options.topic}`,
    options.slugTag
  );
  if (options.existingSlugs?.has(slug)) {
    slug = `${slug.slice(0, 68)}-${Date.now().toString(36).slice(-4)}`;
  }

  const wordCount = computePassageWordCount(paragraphs);
  const estimatedMinutes = Math.max(2, Math.ceil(wordCount / 110));

  return {
    id: `offline-${options.level.toLowerCase()}-${options.slugTag}`,
    slug,
    title: options.topic,
    titleVi: `${options.topic} (${READING_CATEGORY_LABELS[options.category]})`,
    cefrLevel: options.level,
    category: options.category,
    summaryVi: `Bài đọc chuẩn ${options.level} thuộc chủ đề ${READING_CATEGORY_LABELS[options.category]}: khám phá "${options.topic}" kèm chú giải từ vựng IPA và 5 cấu trúc ngữ pháp soi trực tiếp.`,
    estimatedMinutes,
    wordCount,
    paragraphs,
    vocabularyNotes: vocabNotes,
    grammarHighlights: linkedHighlights,
    comprehensionQuestions: buildOfflineQuestions(
      options.level,
      options.category,
      options.topic
    ),
    isPublic: true,
    createdAt: new Date().toISOString(),
  };
}

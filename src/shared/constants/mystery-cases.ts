export type SuspectPortraitStyle =
  | 'curator'
  | 'photographer'
  | 'guard'
  | 'cfo'
  | 'paralegal'
  | 'engineer'
  | 'archivist'
  | 'restorer'
  | 'security';

export interface TestimonyLine {
  id: string;
  textEn: string;
  translationVi: string;
  /** True when this statement contains a decisive grammar or timeline contradiction! */
  isContradiction: boolean;
  clueTitleVi?: string;
  grammarPointVi: string;
  explanationVi: string;
}

export interface MysterySuspect {
  id: string;
  name: string;
  roleVi: string;
  portrait: SuspectPortraitStyle;
  accentColor: string;
  alibiSummaryVi: string;
  testimonies: TestimonyLine[];
}

export interface GrammarMysteryCase {
  id: string;
  caseNumber: number;
  titleVi: string;
  subtitleVi: string;
  cefrLevel: 'A2–B1' | 'B1–B2' | 'B2–C1';
  grammarFocusVi: string;
  crimeSceneLogVi: string[];
  culpritId: string;
  solutionSummaryVi: string;
  suspects: MysterySuspect[];
}

export const GRAMMAR_MYSTERY_CASES: GrammarMysteryCase[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // CASE 1: BỨC ẢNH BỊ ĐÁNH TRÁO (A2–B1 — Past Simple / Past Continuous / Present Perfect)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'case-01-swapped-photo',
    caseNumber: 1,
    titleVi: 'Bức Ảnh Bị Đánh Tráo',
    subtitleVi: 'Vụ án tại Triển lãm Ánh Sáng Đêm — Ai đã tráo bức ảnh gốc lúc mất điện?',
    cefrLevel: 'A2–B1',
    grammarFocusVi: 'Past Simple vs Past Continuous vs Present Perfect',
    crimeSceneLogVi: [
      '20:00 — Triển lãm đóng cửa đón khách; bức ảnh gốc "Aurora 1920" vẫn còn nguyên trong tủ kính.',
      '20:15 — Toàn bộ phòng trưng bày mất điện đúng 3 phút (20:15 – 20:18).',
      '20:20 — Chuông báo động reo lên khi nhân viên phát hiện bức ảnh bị tráo bằng bản sao in phun.',
    ],
    culpritId: 'marcus',
    solutionSummaryVi:
      'Marcus là thủ phạm! Nhờ soi lệch thì quá khứ: anh ta khai lúc mất điện "đang khóa cửa từ bên ngoài" nhưng lại vô tình dùng thì Quá khứ đơn khẳng định chính mình đã mở tủ kính TRƯỚC khi mất điện và lỡ lời về chi tiết khung ảnh chỉ xuất hiện lúc 20:16.',
    suspects: [
      {
        id: 'elena',
        name: 'Elena Trần',
        roleVi: 'Giám tuyển triển lãm',
        portrait: 'curator',
        accentColor: '#34D399',
        alibiSummaryVi: 'Khai ở văn phòng tầng 2 kiểm tra danh sách khách mời lúc mất điện.',
        testimonies: [
          {
            id: 'c1-e1',
            textEn: 'I was checking the guest list in my office when the lights suddenly went out at 8:15.',
            translationVi: 'Tôi đang kiểm tra danh sách khách mời trong văn phòng thì đèn bất ngờ tắt lúc 8:15.',
            isContradiction: false,
            grammarPointVi: 'Past Continuous + when + Past Simple',
            explanationVi:
              'Hoàn toàn chuẩn ngữ pháp và khớp thời gian: hành động dài đang diễn ra ("was checking") bị cắt ngang bởi sự kiện ngắn ("went out").',
          },
          {
            id: 'c1-e2',
            textEn: 'I have worked at this museum for six years, and I have never touched the glass case alone.',
            translationVi: 'Tôi đã làm việc ở bảo tàng này 6 năm và chưa bao giờ tự ý chạm vào tủ kính một mình.',
            isContradiction: false,
            grammarPointVi: 'Present Perfect (for + khoảng thời gian / never)',
            explanationVi:
              'Hiện tại hoàn thành diễn tả kinh nghiệm kéo dài đến hiện tại ("for six years", "never") — chuẩn xác và không mâu thuẫn.',
          },
          {
            id: 'c1-e3',
            textEn: 'Before the blackout, I saw Marcus carrying a large black folder near the main hall.',
            translationVi: 'Trước lúc mất điện, tôi thấy Marcus mang một tập hồ sơ đen rất to gần sảnh chính.',
            isContradiction: true,
            clueTitleVi: 'Manh mối #1 — Tập hồ sơ đen trước 20:15',
            grammarPointVi: 'Past Simple xác định hành động chứng kiến trước mốc sự kiện',
            explanationVi:
              'Lời khai đúng ngữ pháp nhưng tạo manh mối quan trọng: Marcus mang tập hồ sơ đen cỡ bức ảnh vào sảnh chính ngay trước 20:15!',
          },
        ],
      },
      {
        id: 'marcus',
        name: 'Marcus Vũ',
        roleVi: 'Nhiếp ảnh gia cộng tác',
        portrait: 'photographer',
        accentColor: '#F59E0B',
        alibiSummaryVi: 'Khẳng định đã rời sảnh từ 19:50 và không hề lại gần tủ kính.',
        testimonies: [
          {
            id: 'c1-m1',
            textEn: 'I left the gallery at 7:50 PM and waited outside near the fountain.',
            translationVi: 'Tôi đã rời phòng trưng bày lúc 7:50 tối và đợi bên ngoài gần đài phun nước.',
            isContradiction: false,
            grammarPointVi: 'Past Simple với mốc thời gian cụ thể',
            explanationVi:
              'Câu kể chuỗi hành động quá khứ hoàn tất ("left ... and waited"). Chưa lộ sơ hở ở câu này.',
          },
          {
            id: 'c1-m2',
            textEn: 'While the power went out at 8:15, I was checking my camera lens inside the main hall... wait, I mean outside!',
            translationVi: 'Trong lúc mất điện lúc 8:15, tôi đang kiểm tra ống kính máy ảnh trong sảnh chính... khoan, ý tôi là bên ngoài!',
            isContradiction: true,
            clueTitleVi: 'Manh mối #2 — Lệch thì & Lộ vị trí lúc 20:15!',
            grammarPointVi: 'Past Continuous ("was checking") tiết lộ hành động đang diễn ra đúng thời điểm mất điện',
            explanationVi:
              'Bắt quả tang! Thứ nhất, "While" thường đi với Past Continuous ("While the power was out"), và chính thì "was checking ... inside the main hall" đã làm Marcus tự khai mình đang ở TRONG sảnh chính đúng 20:15!',
          },
          {
            id: 'c1-m3',
            textEn: 'I have inspected the fake print at 8:16 PM, so I know it was already swapped.',
            translationVi: 'Tôi đã kiểm tra bản in giả lúc 8:16 tối, nên tôi biết nó đã bị tráo sẵn.',
            isContradiction: true,
            clueTitleVi: 'Manh mối #3 — Sai thì Present Perfect + Mốc 8:16 PM!',
            grammarPointVi: 'Lỗi Present Perfect đi với mốc thời gian quá khứ xác định ("at 8:16 PM")',
            explanationVi:
              'Sơ hở kép! (1) Ngữ pháp: Có mốc "at 8:16 PM" phải dùng Past Simple ("inspected"), không dùng "have inspected". (2) Logic: 20:16 đang mất điện tối om, làm sao thấy bản in giả trừ khi chính Marcus là người đang cầm nó tráo?!',
          },
        ],
      },
      {
        id: 'liam',
        name: 'Liam Phạm',
        roleVi: 'Bảo vệ ca tối',
        portrait: 'guard',
        accentColor: '#38BDF8',
        alibiSummaryVi: 'Đang tuần tra tầng hầm khi cầu dao tổng bị ngắt.',
        testimonies: [
          {
            id: 'c1-l1',
            textEn: 'I was walking past the generator room when the main switch clicked off.',
            translationVi: 'Tôi đang đi ngang phòng máy phát thì công tắc tổng nhảy tắt.',
            isContradiction: false,
            grammarPointVi: 'Past Continuous + when + Past Simple',
            explanationVi:
              'Dùng thì hoàn toàn tự nhiên và khớp với mốc mất điện 20:15.',
          },
          {
            id: 'c1-l2',
            textEn: 'I turned the backup power on three minutes later and ran upstairs immediately.',
            translationVi: 'Tôi bật điện dự phòng ba phút sau đó và chạy ngay lên lầu.',
            isContradiction: false,
            grammarPointVi: 'Past Simple chuỗi hành động liên tiếp',
            explanationVi:
              'Khớp chính xác nhật ký điện (20:15 → 20:18 có điện lại).',
          },
          {
            id: 'c1-l3',
            textEn: 'Nobody has entered the basement since 7:30 PM except me.',
            translationVi: 'Không ai bước vào tầng hầm từ 7:30 tối ngoại trừ tôi.',
            isContradiction: false,
            grammarPointVi: 'Present Perfect + since + mốc thời gian',
            explanationVi:
              'Dùng "since 7:30 PM" với Present Perfect chuẩn 100%, chứng tỏ Liam không nói dối về ca trực.',
          },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CASE 2: BẢN HỢP ĐỒNG NỬA ĐÊM (B1–B2 — Past Perfect, Conditionals, Reported Speech)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'case-02-midnight-contract',
    caseNumber: 2,
    titleVi: 'Bản Hợp Đồng Nửa Đêm',
    subtitleVi: 'Ai đã âm thầm sửa điều khoản thanh toán trong file hợp đồng trước 00:30?',
    cefrLevel: 'B1–B2',
    grammarFocusVi: 'Past Perfect · Conditionals (Type 3) · Reported Speech',
    crimeSceneLogVi: [
      '23:45 — Giám đốc ký duyệt bản nháp gốc v1 và rời văn phòng.',
      '00:15 — Một tài khoản nội bộ mở file trên máy chủ và chèn thêm điều khoản hoa hồng 15%.',
      '00:30 — Hệ thống tự động gửi bản hợp đồng đã bị sửa (v2) sang đối tác.',
    ],
    culpritId: 'daniel',
    solutionSummaryVi:
      'Daniel là thủ phạm! Anh ta dùng Past Perfect ("had already edited") để khai đã sửa xong TRƯỚC 23:45 (khi v2 chưa tồn tại), lại trượt lời trong câu điều kiện loại 3 và câu tường thuật lệch lùi thì.',
    suspects: [
      {
        id: 'sophia',
        name: 'Sophia Lê',
        roleVi: 'Giám đốc Tài chính (CFO)',
        portrait: 'cfo',
        accentColor: '#A855F7',
        alibiSummaryVi: 'Đã rời công ty từ 23:00 và không truy cập máy chủ lúc nửa đêm.',
        testimonies: [
          {
            id: 'c2-s1',
            textEn: 'By the time the CEO signed draft v1 at 11:45 PM, I had already arrived home.',
            translationVi: 'Vào lúc CEO ký bản nháp v1 lúc 23:45, tôi đã về đến nhà rồi.',
            isContradiction: false,
            grammarPointVi: 'By the time + Past Simple, S + had + V3 (Past Perfect)',
            explanationVi:
              'Dùng Past Perfect chuẩn xác để diễn tả việc về nhà (23:20) xảy ra TRƯỚC mốc 23:45.',
          },
          {
            id: 'c2-s2',
            textEn: 'If I had noticed the 15% clause earlier, I would have blocked the transfer immediately.',
            translationVi: 'Nếu tôi phát hiện điều khoản 15% sớm hơn, tôi đã chặn giao dịch ngay lập tức.',
            isContradiction: false,
            grammarPointVi: 'Conditional Type 3 (If + had V3, would have + V3)',
            explanationVi:
              'Câu điều kiện loại 3 giả định trái quá khứ — hoàn toàn hợp lý và đúng cấu trúc.',
          },
          {
            id: 'c2-s3',
            textEn: 'Chloe told me that she had locked the server room before leaving.',
            translationVi: 'Chloe đã nói với tôi rằng cô ấy đã khóa phòng máy chủ trước khi về.',
            isContradiction: false,
            grammarPointVi: 'Reported Speech lùi thì (Past Simple → Past Perfect)',
            explanationVi:
              'Câu tường thuật lùi thì chuẩn xác.',
          },
        ],
      },
      {
        id: 'daniel',
        name: 'Daniel Hoàng',
        roleVi: 'Trợ lý Pháp lý',
        portrait: 'paralegal',
        accentColor: '#F43F5E',
        alibiSummaryVi: 'Khẳng định chỉ đọc bản v1 chứ không hề mở file lúc 00:15.',
        testimonies: [
          {
            id: 'c2-d1',
            textEn: 'Before the CEO left at 11:45 PM, I had already reviewed the 15% commission clause in version 2.',
            translationVi: 'Trước khi CEO rời đi lúc 23:45, tôi đã xem xong điều khoản hoa hồng 15% trong bản v2 rồi.',
            isContradiction: true,
            clueTitleVi: 'Manh mối #1 — Past Perfect phản chủ về mốc thời gian!',
            grammarPointVi: 'Past Perfect ("had already reviewed") khẳng định hành động xảy ra TRƯỚC 23:45',
            explanationVi:
              'Bẫy thì Quá khứ hoàn thành! Bản v2 chứa điều khoản 15% chỉ mới xuất hiện lúc 00:15. Nói "had already reviewed" trước 23:45 chứng tỏ Daniel đã chuẩn bị sẵn điều khoản gian lận từ trước!',
          },
          {
            id: 'c2-d2',
            textEn: 'If I stayed at the office until 00:15, I would have used my own password, not Chloe\'s!',
            translationVi: 'Nếu tôi ở lại văn phòng tới 00:15, tôi đã dùng mật khẩu của mình chứ không dùng của Chloe!',
            isContradiction: true,
            clueTitleVi: 'Manh mối #2 — Sai Điều kiện loại 3 & Lộ chi tiết mật khẩu!',
            grammarPointVi: 'Mixed/Broken Type 3: phải là "If I had stayed..." (chứ không dùng "If I stayed")',
            explanationVi:
              'Hai lỗ hổng! Về ngữ pháp: giả định quá khứ cần "If I had stayed". Về điều tra: chưa ai nhắc đến việc tài khoản của Chloe bị dùng lén — sao Daniel lại biết?!',
          },
          {
            id: 'c2-d3',
            textEn: 'Yesterday, the partner told me that he will sign version 2 tonight.',
            translationVi: 'Hôm qua, đối tác nói với tôi rằng ông ấy sẽ ký bản v2 tối nay.',
            isContradiction: true,
            clueTitleVi: 'Manh mối #3 — Câu tường thuật quên lùi thì & Lộ thông đồng!',
            grammarPointVi: 'Reported Speech quá khứ ("told me") cần lùi "will" → "would" (và "tonight" → "that night")',
            explanationVi:
              'Vừa quên lùi thì "will → would" sau động từ tường thuật "told", vừa tự khai đã bàn trước với đối tác về bản v2 ngay từ hôm qua!',
          },
        ],
      },
      {
        id: 'chloe',
        name: 'Chloe Nguyễn',
        roleVi: 'Chuyên viên IT',
        portrait: 'engineer',
        accentColor: '#38BDF8',
        alibiSummaryVi: 'Quên khóa máy tính 5 phút khi ra ngoài lấy nước lúc 00:10.',
        testimonies: [
          {
            id: 'c2-c1',
            textEn: 'If I had remembered to lock my screen, nobody would have accessed my terminal.',
            translationVi: 'Giá mà tôi nhớ khóa màn hình thì chẳng ai truy cập được máy trạm của tôi.',
            isContradiction: false,
            grammarPointVi: 'Conditional Type 3 chuẩn xác',
            explanationVi:
              'Lời hối tiếc đúng ngữ pháp và giải thích vì sao tài khoản của Chloe bị lợi dụng.',
          },
          {
            id: 'c2-c2',
            textEn: 'When I returned from the pantry at 00:18, the audit log showed a recent file upload.',
            translationVi: 'Khi tôi quay lại từ khu pha trà lúc 00:18, nhật ký hệ thống hiện một lần tải file vừa xảy ra.',
            isContradiction: false,
            grammarPointVi: 'Past Simple diễn tả sự việc tuần tự',
            explanationVi:
              'Khớp chính xác mốc 00:15 trên nhật ký máy chủ.',
          },
          {
            id: 'c2-c3',
            textEn: 'The guard asked me whether I had seen Daniel near the server desk.',
            translationVi: 'Bảo vệ hỏi tôi liệu tôi có thấy Daniel gần bàn máy chủ không.',
            isContradiction: false,
            grammarPointVi: 'Reported Yes/No question (asked + whether + S + had V3)',
            explanationVi:
              'Cấu trúc câu tường thuật câu hỏi Yes/No cực chuẩn!',
          },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CASE 3: CHÌA KHÓA PHÒNG LƯU TRỮ (B2–C1 — Modal Deduction & Discourse Connectors)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'case-03-archive-key',
    caseNumber: 3,
    titleVi: 'Chìa Khóa Phòng Lưu Trữ',
    subtitleVi: 'Bản thảo cổ thế kỷ 18 biến mất khỏi kho kín — Giải mã bằng suy luận Modal Deduction!',
    cefrLevel: 'B2–C1',
    grammarFocusVi: 'Modal Deduction (must have / can\'t have / might have) · Connectors',
    crimeSceneLogVi: [
      '18:00 — Khóa từ phòng lưu trữ chỉ nhận dấu vân tay của Dr. Owen và Cố vấn an ninh Victor.',
      '18:30 — Camera hành lang bị xoay lệch góc trong 4 phút; không có dấu hiệu cạy cửa.',
      '18:40 — Bản thảo biến mất; trên bàn chỉ còn một mảnh găng tay sợi tổng hợp màu xám.',
    ],
    culpritId: 'victor',
    solutionSummaryVi:
      'Victor là thủ phạm! Qua sắc thái Modal Deduction: Nadia KHÔNG THỂ ("can\'t have") mở cửa không vân tay, trong khi Victor dùng sai "mustn\'t have" để phủ định suy luận, lạm dụng liên từ nghịch lý "despite + mệnh đề" và tự tố mình biết camera xoay góc 4 phút!',
    suspects: [
      {
        id: 'owen',
        name: 'Dr. Owen Đặng',
        roleVi: 'Thủ thư trưởng',
        portrait: 'archivist',
        accentColor: '#10B981',
        alibiSummaryVi: 'Đang thuyết trình trước 40 học giả từ 17:45 đến 19:00.',
        testimonies: [
          {
            id: 'c3-o1',
            textEn: 'Because there were no forced-entry marks, the thief must have used an authorized fingerprint.',
            translationVi: 'Vì không có dấu cạy cửa, kẻ trộm hẳn đã dùng một dấu vân tay được cấp quyền.',
            isContradiction: false,
            grammarPointVi: 'must have + V3 (Suy luận chắc chắn gần 100% về quá khứ)',
            explanationVi:
              'Lập luận sắc bén và chuẩn ngữ pháp C1: dựa vào bằng chứng không cạy cửa → dùng "must have used".',
          },
          {
            id: 'c3-o2',
            textEn: 'I couldn\'t have entered the vault at 18:30; forty scholars were watching my lecture.',
            translationVi: 'Tôi không thể nào vào kho lúc 18:30; bốn mươi học giả đang theo dõi bài giảng của tôi.',
            isContradiction: false,
            grammarPointVi: "couldn't / can't have + V3 (Phủ định khả năng trong quá khứ)",
            explanationVi:
              'Dùng "couldn\'t have + V3" chuẩn mực kèm bằng chứng ngoại phạm vững chắc.',
          },
          {
            id: 'c3-o3',
            textEn: 'Nadia might have left her grey gloves in the corridor, yet she has no vault clearance.',
            translationVi: 'Nadia có thể đã bỏ quên găng tay xám ở hành lang, tuy nhiên cô ấy không có quyền mở kho.',
            isContradiction: false,
            grammarPointVi: 'might have + V3 (Khả năng không chắc chắn) + yet',
            explanationVi:
              'Suy luận khách quan, dùng đúng sắc thái "might have".',
          },
        ],
      },
      {
        id: 'nadia',
        name: 'Nadia Bùi',
        roleVi: 'Nhà phục chế cổ vật',
        portrait: 'restorer',
        accentColor: '#38BDF8',
        alibiSummaryVi: 'Làm mất đôi găng tay phục chế màu xám trên kệ hành lang buổi chiều.',
        testimonies: [
          {
            id: 'c3-n1',
            textEn: 'Someone must have picked up my grey gloves from the hallway bench to frame me.',
            translationVi: 'Chắc chắn có ai đó đã nhặt đôi găng tay xám của tôi trên ghế hành lang để đổ tội.',
            isContradiction: false,
            grammarPointVi: 'must have + V3',
            explanationVi:
              'Suy luận hợp lý dựa trên việc găng tay bị mất trước đó.',
          },
          {
            id: 'c3-n2',
            textEn: 'Despite lacking vault clearance, I always double-check my tools before signing out.',
            translationVi: 'Dù không có quyền vào kho, tôi luôn kiểm tra dụng cụ hai lần trước khi ký ra về.',
            isContradiction: false,
            grammarPointVi: 'Despite + V-ing / Noun phrase',
            explanationVi:
              'Dùng chuẩn cấu trúc "Despite + V-ing" (không dùng mệnh đề S+V sau Despite).',
          },
          {
            id: 'c3-n3',
            textEn: 'I can\'t have touched the lock because the biometric reader rejects my hand.',
            translationVi: 'Tôi không thể nào chạm mở khóa vì đầu đọc sinh trắc học từ chối vân tay tôi.',
            isContradiction: false,
            grammarPointVi: "can't have + V3",
            explanationVi:
              'Chuẩn xác cả về ngữ pháp lẫn thực tế kỹ thuật.',
          },
        ],
      },
      {
        id: 'victor',
        name: 'Victor Trương',
        roleVi: 'Cố vấn an ninh',
        portrait: 'security',
        accentColor: '#F59E0B',
        alibiSummaryVi: 'Một trong 2 người duy nhất có vân tay mở kho; tìm cách đổ tội cho Nadia.',
        testimonies: [
          {
            id: 'c3-v1',
            textEn: 'Dr. Owen mustn\'t have taken it, so Nadia must have bypassed the scanner!',
            translationVi: 'Tiến sĩ Owen chắc không lấy đâu, nên Nadia hẳn đã bẻ khóa máy quét!',
            isContradiction: true,
            clueTitleVi: 'Manh mối #1 — Dùng sai "mustn\'t have" để suy luận phủ định!',
            grammarPointVi: 'Suy luận phủ định quá khứ PHẢI dùng "can\'t / couldn\'t have V3" — KHÔNG tồn tại "mustn\'t have" cho suy luận!',
            explanationVi:
              'Bắt lỗi C1 kinh điển! "Must have" (chắc hẳn đã) có dạng phủ định là "CAN\'T HAVE" (không thể nào đã). Đồng thời Victor cố tình bỏ qua sự thật rằng chỉ có 2 người có vân tay hợp lệ: Owen và chính Victor!',
          },
          {
            id: 'c3-v2',
            textEn: 'Despite the corridor camera was turned away for four minutes, I stayed at the front desk.',
            translationVi: 'Mặc dù camera hành lang bị xoay đi trong bốn phút, tôi vẫn ngồi ở quầy lễ tân.',
            isContradiction: true,
            clueTitleVi: 'Manh mối #2 — Sai "Despite + mệnh đề" & Biết rõ thời lượng 4 phút!',
            grammarPointVi: '"Despite" chỉ đi với Cụm danh từ/V-ing (hoặc "Despite the fact that + S + V"), không đi trực tiếp với mệnh đề!',
            explanationVi:
              'Vừa sai ngữ pháp nối câu ("Despite + S + V"), vừa tự khai biết chính xác camera bị xoay đúng 4 phút trong khi báo cáo an ninh chưa hề công bố con số này!',
          },
          {
            id: 'c3-v3',
            textEn: 'The manuscript is priceless; consequently, I should have deleted the biometric log... I mean checked it!',
            translationVi: 'Bản thảo vô giá; vì vậy lẽ ra tôi nên xóa nhật ký vân tay... ý tôi là kiểm tra nó!',
            isContradiction: true,
            clueTitleVi: 'Manh mối #3 — "should have + V3" tự tố cáo hành vi phi tang!',
            grammarPointVi: 'should have + V3 diễn tả điều lẽ ra đã làm trong quá khứ (nhưng quên chưa làm)',
            explanationVi:
              'Lỡ miệng chí mạng! Dùng "should have deleted the biometric log" tiết lộ Victor hối tiếc vì quên xóa nhật ký vân tay của chính mình lúc 18:31!',
          },
        ],
      },
    ],
  },
];

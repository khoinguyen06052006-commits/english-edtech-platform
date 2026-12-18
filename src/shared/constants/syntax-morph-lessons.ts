export type SyntaxCategory =
  | 'active_passive'
  | 'statement_question'
  | 'cleft_emphasis'
  | 'inversion';

export type SyntaxRole =
  | 'S'
  | 'Aux'
  | 'V'
  | 'O'
  | 'AdvPrep'
  | 'Focus';

export interface SyntaxToken {
  /** Shared ID across forms enables smooth FLIP sliding when the token moves position! */
  id: string;
  text: string;
  role: SyntaxRole;
  /** Short hint shown below the tile, e.g., "S → by O", "V → V3" */
  tag?: string;
}

export interface SyntaxMorphForm {
  id: string;
  label: string;
  shortLabel: string;
  tokens: SyntaxToken[];
  fullSentence: string;
  meaningVi: string;
  transformationNoteVi: string;
}

export interface SyntaxMorphLesson {
  id: string;
  category: SyntaxCategory;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1';
  titleVi: string;
  formulaVi: string;
  forms: SyntaxMorphForm[];
}

export const SYNTAX_CATEGORY_META: Record<
  SyntaxCategory,
  { labelVi: string; shortLabel: string; descriptionVi: string }
> = {
  active_passive: {
    labelVi: 'Chủ động ⇄ Bị động',
    shortLabel: 'Active ⇄ Passive',
    descriptionVi:
      'Quan sát Tân ngữ (O) bay lên làm Chủ ngữ mới, Động từ biến thành be + V3 và Chủ ngữ cũ lui về sau giới từ by.',
  },
  statement_question: {
    labelVi: 'Khẳng định ⇄ Phủ định ⇄ Nghi vấn',
    shortLabel: 'Statement ⇄ Question',
    descriptionVi:
      'Mổ xẻ cơ chế mượn trợ động từ do/does/did, đảo to be và trợ động từ hoàn thành lên trước Chủ ngữ.',
  },
  cleft_emphasis: {
    labelVi: 'Câu thường ⇄ Câu chẻ nhấn mạnh',
    shortLabel: 'It-cleft / What-cleft',
    descriptionVi:
      'Tách phần thông tin muốn làm nổi bật vào khung It is/was ... that hoặc What ... is ...',
  },
  inversion: {
    labelVi: 'Câu thường ⇄ Đảo ngữ học thuật',
    shortLabel: 'Inversion (B2–C1)',
    descriptionVi:
      'Đưa trạng từ phủ định/nhấn mạnh (Never, Not only, Seldom, Hardly...) lên đầu câu và đảo trợ động từ lên trước Chủ ngữ.',
  },
};

export const SYNTAX_ROLE_STYLES: Record<
  SyntaxRole,
  { label: string; descVi: string; chipClass: string; badgeClass: string }
> = {
  S: {
    label: 'S',
    descVi: 'Chủ ngữ',
    chipClass:
      'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-100',
    badgeClass:
      'bg-emerald-600 text-white dark:bg-emerald-500/40 dark:text-emerald-200',
  },
  Aux: {
    label: 'Aux',
    descVi: 'Trợ động từ',
    chipClass:
      'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-100',
    badgeClass:
      'bg-amber-600 text-white dark:bg-amber-500/40 dark:text-amber-200',
  },
  V: {
    label: 'V',
    descVi: 'Động từ chính',
    chipClass:
      'border-purple-300 bg-purple-50 text-purple-950 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-100',
    badgeClass:
      'bg-purple-600 text-white dark:bg-purple-500/40 dark:text-purple-200',
  },
  O: {
    label: 'O',
    descVi: 'Tân ngữ',
    chipClass:
      'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-100',
    badgeClass: 'bg-sky-600 text-white dark:bg-sky-500/40 dark:text-sky-200',
  },
  AdvPrep: {
    label: 'Adv/Prep',
    descVi: 'Trạng ngữ / Giới từ',
    chipClass:
      'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-100',
    badgeClass: 'bg-rose-600 text-white dark:bg-rose-500/40 dark:text-rose-200',
  },
  Focus: {
    label: 'Focus/Cleft',
    descVi: 'Khung nhấn mạnh',
    chipClass:
      'border-cyan-300 bg-cyan-50 text-cyan-950 dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-100',
    badgeClass:
      'bg-cyan-600 text-white dark:bg-cyan-500/40 dark:text-cyan-200',
  },
};

export const SYNTAX_MORPH_LESSONS: SyntaxMorphLesson[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. ACTIVE ⇄ PASSIVE (6 lessons)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'ap-present-simple',
    category: 'active_passive',
    cefrLevel: 'A2',
    titleVi: 'Bị động Hiện tại đơn (am/is/are + V3)',
    formulaVi: 'S + V(s/es) + O  ⇄  O + am/is/are + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'Millions of learners use this platform every day.',
        meaningVi: 'Hàng triệu người học sử dụng nền tảng này mỗi ngày.',
        transformationNoteVi:
          'Câu gốc ở thì Hiện tại đơn: Chủ ngữ "Millions of learners" thực hiện hành động "use" lên Tân ngữ "this platform".',
        tokens: [
          { id: 'subj', text: 'Millions of learners', role: 'S' },
          { id: 'verb', text: 'use', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'this platform', role: 'O' },
          { id: 'adv', text: 'every day.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'This platform is used by millions of learners every day.',
        meaningVi: 'Nền tảng này được sử dụng bởi hàng triệu người học mỗi ngày.',
        transformationNoteVi:
          'Tân ngữ "This platform" trượt lên đầu làm Chủ ngữ (số ít → chèn "is"), động từ "use" đổi thành V3 "used", Chủ ngữ cũ đi sau giới từ "by".',
        tokens: [
          { id: 'obj', text: 'This platform', role: 'S', tag: 'O → S mới' },
          { id: 'aux-be', text: 'is', role: 'Aux', tag: '+ be' },
          { id: 'verb', text: 'used', role: 'V', tag: 'V → V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep', tag: '+ by' },
          { id: 'subj', text: 'millions of learners', role: 'O', tag: 'S → by O' },
          { id: 'adv', text: 'every day.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'ap-past-simple',
    category: 'active_passive',
    cefrLevel: 'A2',
    titleVi: 'Bị động Quá khứ đơn (was/were + V3)',
    formulaVi: 'S + V2 + O  ⇄  O + was/were + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'The engineers launched the new satellite last night.',
        meaningVi: 'Các kỹ sư đã phóng vệ tinh mới vào tối qua.',
        transformationNoteVi:
          'Thì Quá khứ đơn: động từ "launched" (V2) gắn với mốc thời gian "last night".',
        tokens: [
          { id: 'subj', text: 'The engineers', role: 'S' },
          { id: 'verb', text: 'launched', role: 'V', tag: 'V2' },
          { id: 'obj', text: 'the new satellite', role: 'O' },
          { id: 'adv', text: 'last night.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'The new satellite was launched by the engineers last night.',
        meaningVi: 'Vệ tinh mới đã được các kỹ sư phóng lên vào tối qua.',
        transformationNoteVi:
          '"The new satellite" (số ít) trượt lên đầu câu + chèn trợ động từ quá khứ "was" + V3 "launched". Trạng ngữ "last night" luôn đứng cuối.',
        tokens: [
          { id: 'obj', text: 'The new satellite', role: 'S', tag: 'O → S mới' },
          { id: 'aux-was', text: 'was', role: 'Aux', tag: '+ was' },
          { id: 'verb', text: 'launched', role: 'V', tag: 'V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep' },
          { id: 'subj', text: 'the engineers', role: 'O', tag: 'S cũ' },
          { id: 'adv', text: 'last night.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'ap-present-perfect',
    category: 'active_passive',
    cefrLevel: 'B1',
    titleVi: 'Bị động Hiện tại hoàn thành (have/has been + V3)',
    formulaVi: 'S + have/has + V3 + O  ⇄  O + have/has + been + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'The team has completed three reports this week.',
        meaningVi: 'Nhóm đã hoàn thành ba bản báo cáo trong tuần này.',
        transformationNoteVi:
          'Chủ ngữ số ít "The team" đi với trợ động từ "has" + V3 "completed".',
        tokens: [
          { id: 'subj', text: 'The team', role: 'S' },
          { id: 'aux', text: 'has', role: 'Aux' },
          { id: 'verb', text: 'completed', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'three reports', role: 'O', tag: 'Số nhiều' },
          { id: 'adv', text: 'this week.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'Three reports have been completed by the team this week.',
        meaningVi: 'Ba bản báo cáo đã được hoàn thành bởi nhóm trong tuần này.',
        transformationNoteVi:
          'Chú ý chia lại trợ động từ! "Three reports" là SỐ NHIỀU nên "has" đổi thành "have", rồi chèn thêm "been" trước V3 "completed".',
        tokens: [
          { id: 'obj', text: 'Three reports', role: 'S', tag: 'Số nhiều' },
          { id: 'aux', text: 'have', role: 'Aux', tag: 'has → have' },
          { id: 'aux-been', text: 'been', role: 'Aux', tag: '+ been' },
          { id: 'verb', text: 'completed', role: 'V', tag: 'V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep' },
          { id: 'subj', text: 'the team', role: 'O' },
          { id: 'adv', text: 'this week.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'ap-modal-verbs',
    category: 'active_passive',
    cefrLevel: 'B1',
    titleVi: 'Bị động với Động từ khuyết thiếu (Modal + be + V3)',
    formulaVi: 'S + must/can/should + V1 + O  ⇄  O + modal + be + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'All applicants must submit the form before Friday.',
        meaningVi: 'Tất cả ứng viên phải nộp đơn trước thứ Sáu.',
        transformationNoteVi:
          'Động từ khuyết thiếu "must" theo sau bởi động từ nguyên mẫu "submit".',
        tokens: [
          { id: 'subj', text: 'All applicants', role: 'S' },
          { id: 'aux', text: 'must', role: 'Aux', tag: 'Modal' },
          { id: 'verb', text: 'submit', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'the form', role: 'O' },
          { id: 'adv', text: 'before Friday.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'The form must be submitted by all applicants before Friday.',
        meaningVi: 'Đơn đăng ký phải được tất cả ứng viên nộp trước thứ Sáu.',
        transformationNoteVi:
          'Giữ nguyên modal "must", chèn "be" nguyên mẫu ngay sau "must", rồi đổi "submit" thành V3 "submitted".',
        tokens: [
          { id: 'obj', text: 'The form', role: 'S', tag: 'O → S mới' },
          { id: 'aux', text: 'must', role: 'Aux', tag: 'Giữ nguyên' },
          { id: 'aux-be', text: 'be', role: 'Aux', tag: '+ be' },
          { id: 'verb', text: 'submitted', role: 'V', tag: 'V1 → V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep' },
          { id: 'subj', text: 'all applicants', role: 'O' },
          { id: 'adv', text: 'before Friday.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'ap-present-continuous',
    category: 'active_passive',
    cefrLevel: 'B1',
    titleVi: 'Bị động Hiện tại tiếp diễn (is/are being + V3)',
    formulaVi: 'S + is/are + V-ing + O  ⇄  O + is/are + being + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'The chef is preparing a special dish right now.',
        meaningVi: 'Đầu bếp đang chuẩn bị một món ăn đặc biệt ngay lúc này.',
        transformationNoteVi:
          'Thì Hiện tại tiếp diễn dùng "is + preparing" diễn tả hành động đang diễn ra.',
        tokens: [
          { id: 'subj', text: 'The chef', role: 'S' },
          { id: 'aux', text: 'is', role: 'Aux' },
          { id: 'verb', text: 'preparing', role: 'V', tag: 'V-ing' },
          { id: 'obj', text: 'a special dish', role: 'O' },
          { id: 'adv', text: 'right now.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'A special dish is being prepared by the chef right now.',
        meaningVi: 'Một món ăn đặc biệt đang được đầu bếp chuẩn bị ngay lúc này.',
        transformationNoteVi:
          'Để giữ sắc thái "đang diễn ra", ta chèn "being" ngay sau "is", sau đó đưa "preparing" về V3 "prepared".',
        tokens: [
          { id: 'obj', text: 'A special dish', role: 'S' },
          { id: 'aux', text: 'is', role: 'Aux' },
          { id: 'aux-being', text: 'being', role: 'Aux', tag: '+ being' },
          { id: 'verb', text: 'prepared', role: 'V', tag: 'V-ing → V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep' },
          { id: 'subj', text: 'the chef', role: 'O' },
          { id: 'adv', text: 'right now.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'ap-future-will',
    category: 'active_passive',
    cefrLevel: 'B1',
    titleVi: 'Bị động Tương lai đơn (will be + V3)',
    formulaVi: 'S + will + V1 + O  ⇄  O + will + be + V3 + by S',
    forms: [
      {
        id: 'active',
        label: 'Câu Chủ động',
        shortLabel: 'Chủ động',
        fullSentence: 'The committee will announce the winner tomorrow.',
        meaningVi: 'Ban tổ chức sẽ công bố người chiến thắng vào ngày mai.',
        transformationNoteVi:
          'Cấu trúc tương lai đơn chủ động: will + động từ nguyên mẫu "announce".',
        tokens: [
          { id: 'subj', text: 'The committee', role: 'S' },
          { id: 'aux', text: 'will', role: 'Aux' },
          { id: 'verb', text: 'announce', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'the winner', role: 'O' },
          { id: 'adv', text: 'tomorrow.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'passive',
        label: 'Câu Bị động',
        shortLabel: 'Bị động',
        fullSentence: 'The winner will be announced by the committee tomorrow.',
        meaningVi: 'Người chiến thắng sẽ được ban tổ chức công bố vào ngày mai.',
        transformationNoteVi:
          'Đưa "The winner" lên đầu, giữ nguyên "will", thêm "be" và chuyển "announce" thành V3 "announced".',
        tokens: [
          { id: 'obj', text: 'The winner', role: 'S' },
          { id: 'aux', text: 'will', role: 'Aux' },
          { id: 'aux-be', text: 'be', role: 'Aux', tag: '+ be' },
          { id: 'verb', text: 'announced', role: 'V', tag: 'V3' },
          { id: 'by-prep', text: 'by', role: 'AdvPrep' },
          { id: 'subj', text: 'the committee', role: 'O' },
          { id: 'adv', text: 'tomorrow.', role: 'AdvPrep' },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. STATEMENT ⇄ NEGATIVE ⇄ QUESTION (6 lessons)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'sq-present-does-support',
    category: 'statement_question',
    cefrLevel: 'A2',
    titleVi: 'Mượn trợ động từ Does (Hiện tại đơn ngôi thứ 3)',
    formulaVi: 'S + V-s/es + O  ⇄  S + does not + V1  ⇄  Does + S + V1?',
    forms: [
      {
        id: 'affirmative',
        label: 'Khẳng định',
        shortLabel: 'Khẳng định',
        fullSentence: 'She speaks French fluently.',
        meaningVi: 'Cô ấy nói tiếng Pháp trôi chảy.',
        transformationNoteVi:
          'Động từ thường "speaks" đang mang đuôi -s vì Chủ ngữ là "She".',
        tokens: [
          { id: 'subj', text: 'She', role: 'S' },
          { id: 'verb', text: 'speaks', role: 'V', tag: 'V + s' },
          { id: 'obj', text: 'French', role: 'O' },
          { id: 'adv', text: 'fluently.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'negative',
        label: 'Phủ định',
        shortLabel: 'Phủ định',
        fullSentence: 'She does not speak French fluently.',
        meaningVi: 'Cô ấy không nói tiếng Pháp trôi chảy.',
        transformationNoteVi:
          'Chèn trợ động từ "does not" vào trước động từ chính; "does" đã gánh đuôi -es nên "speaks" lập tức trả về nguyên mẫu "speak"!',
        tokens: [
          { id: 'subj', text: 'She', role: 'S' },
          { id: 'aux-does', text: 'does not', role: 'Aux', tag: '+ does not' },
          { id: 'verb', text: 'speak', role: 'V', tag: 'Trả về V1' },
          { id: 'obj', text: 'French', role: 'O' },
          { id: 'adv', text: 'fluently.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'question',
        label: 'Nghi vấn',
        shortLabel: 'Nghi vấn',
        fullSentence: 'Does she speak French fluently?',
        meaningVi: 'Cô ấy có nói tiếng Pháp trôi chảy không?',
        transformationNoteVi:
          'Trợ động từ "Does" nhảy vượt qua Chủ ngữ "she" lên đầu câu; động từ "speak" vẫn giữ nguyên mẫu V1.',
        tokens: [
          { id: 'aux-does', text: 'Does', role: 'Aux', tag: 'Đảo lên đầu' },
          { id: 'subj', text: 'she', role: 'S' },
          { id: 'verb', text: 'speak', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'French', role: 'O' },
          { id: 'adv', text: 'fluently?', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'sq-past-did-support',
    category: 'statement_question',
    cefrLevel: 'A2',
    titleVi: 'Mượn trợ động từ Did (Quá khứ đơn)',
    formulaVi: 'S + V2 + O  ⇄  S + did not + V1  ⇄  Did + S + V1?',
    forms: [
      {
        id: 'affirmative',
        label: 'Khẳng định',
        shortLabel: 'Khẳng định',
        fullSentence: 'They visited Tokyo last summer.',
        meaningVi: 'Họ đã ghé thăm Tokyo vào mùa hè năm ngoái.',
        transformationNoteVi:
          'Câu khẳng định Quá khứ đơn dùng trực tiếp động từ V2 "visited".',
        tokens: [
          { id: 'subj', text: 'They', role: 'S' },
          { id: 'verb', text: 'visited', role: 'V', tag: 'V2' },
          { id: 'obj', text: 'Tokyo', role: 'O' },
          { id: 'adv', text: 'last summer.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'negative',
        label: 'Phủ định',
        shortLabel: 'Phủ định',
        fullSentence: 'They did not visit Tokyo last summer.',
        meaningVi: 'Họ đã không ghé thăm Tokyo vào mùa hè năm ngoái.',
        transformationNoteVi:
          'Mượn "did not" mang dấu hiệu quá khứ → "visited" BẮT BUỘC trả về nguyên mẫu "visit" (tránh lỗi Vietlish "didn\'t visited").',
        tokens: [
          { id: 'subj', text: 'They', role: 'S' },
          { id: 'aux-did', text: 'did not', role: 'Aux', tag: '+ did not' },
          { id: 'verb', text: 'visit', role: 'V', tag: 'V2 → V1' },
          { id: 'obj', text: 'Tokyo', role: 'O' },
          { id: 'adv', text: 'last summer.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'question',
        label: 'Nghi vấn',
        shortLabel: 'Nghi vấn',
        fullSentence: 'Did they visit Tokyo last summer?',
        meaningVi: 'Họ có ghé thăm Tokyo vào mùa hè năm ngoái không?',
        transformationNoteVi:
          'Đẩy "Did" lên đầu câu trước Chủ ngữ "they", giữ nguyên mẫu "visit".',
        tokens: [
          { id: 'aux-did', text: 'Did', role: 'Aux', tag: 'Đảo lên đầu' },
          { id: 'subj', text: 'they', role: 'S' },
          { id: 'verb', text: 'visit', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'Tokyo', role: 'O' },
          { id: 'adv', text: 'last summer?', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'sq-to-be-inversion',
    category: 'statement_question',
    cefrLevel: 'A2',
    titleVi: 'Đảo động từ To Be (không mượn do/does)',
    formulaVi: 'S + is/are + Adj/N  ⇄  S + is/are not  ⇄  Is/Are + S ...?',
    forms: [
      {
        id: 'affirmative',
        label: 'Khẳng định',
        shortLabel: 'Khẳng định',
        fullSentence: 'The final schedule is ready for review.',
        meaningVi: 'Lịch trình cuối cùng đã sẵn sàng để duyệt.',
        transformationNoteVi:
          '"To be" (is) tự nó là trợ động từ mạnh nên không bao giờ cần mượn do/does.',
        tokens: [
          { id: 'subj', text: 'The final schedule', role: 'S' },
          { id: 'aux-be', text: 'is', role: 'Aux', tag: 'to be' },
          { id: 'comp', text: 'ready', role: 'V', tag: 'Tính từ' },
          { id: 'adv', text: 'for review.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'negative',
        label: 'Phủ định',
        shortLabel: 'Phủ định',
        fullSentence: 'The final schedule is not ready for review.',
        meaningVi: 'Lịch trình cuối cùng chưa sẵn sàng để duyệt.',
        transformationNoteVi:
          'Chỉ cần đặt trực tiếp "not" ngay sau "is".',
        tokens: [
          { id: 'subj', text: 'The final schedule', role: 'S' },
          { id: 'aux-be', text: 'is not', role: 'Aux', tag: 'be + not' },
          { id: 'comp', text: 'ready', role: 'V' },
          { id: 'adv', text: 'for review.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'question',
        label: 'Nghi vấn',
        shortLabel: 'Nghi vấn',
        fullSentence: 'Is the final schedule ready for review?',
        meaningVi: 'Lịch trình cuối cùng đã sẵn sàng để duyệt chưa?',
        transformationNoteVi:
          'Chỉ cần hoán đổi trực tiếp "Is" ra trước Chủ ngữ "the final schedule".',
        tokens: [
          { id: 'aux-be', text: 'Is', role: 'Aux', tag: 'Đảo trực tiếp' },
          { id: 'subj', text: 'the final schedule', role: 'S' },
          { id: 'comp', text: 'ready', role: 'V' },
          { id: 'adv', text: 'for review?', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'sq-present-perfect-aux',
    category: 'statement_question',
    cefrLevel: 'B1',
    titleVi: 'Đảo trợ động từ Hoàn thành (Have / Has)',
    formulaVi: 'S + have/has + V3 + O  ⇄  S + haven\'t + V3  ⇄  Have + S + V3?',
    forms: [
      {
        id: 'affirmative',
        label: 'Khẳng định',
        shortLabel: 'Khẳng định',
        fullSentence: 'You have finished the grammar exercise already.',
        meaningVi: 'Bạn đã làm xong bài tập ngữ pháp rồi.',
        transformationNoteVi:
          'Câu đã có sẵn trợ động từ "have" đứng trước V3 "finished".',
        tokens: [
          { id: 'subj', text: 'You', role: 'S' },
          { id: 'aux', text: 'have', role: 'Aux' },
          { id: 'verb', text: 'finished', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'the grammar exercise', role: 'O' },
          { id: 'adv', text: 'already.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'negative',
        label: 'Phủ định',
        shortLabel: 'Phủ định',
        fullSentence: 'You have not finished the grammar exercise yet.',
        meaningVi: 'Bạn vẫn chưa làm xong bài tập ngữ pháp.',
        transformationNoteVi:
          'Thêm "not" sau "have" và đổi trạng từ "already" → "yet" trong câu phủ định.',
        tokens: [
          { id: 'subj', text: 'You', role: 'S' },
          { id: 'aux', text: 'have not', role: 'Aux', tag: 'have + not' },
          { id: 'verb', text: 'finished', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'the grammar exercise', role: 'O' },
          { id: 'adv', text: 'yet.', role: 'AdvPrep', tag: 'already → yet' },
        ],
      },
      {
        id: 'question',
        label: 'Nghi vấn',
        shortLabel: 'Nghi vấn',
        fullSentence: 'Have you finished the grammar exercise yet?',
        meaningVi: 'Bạn đã làm xong bài tập ngữ pháp chưa?',
        transformationNoteVi:
          'Đưa trợ động từ "Have" lên trước Chủ ngữ "you", giữ nguyên V3 "finished" và dùng "yet" ở cuối câu hỏi.',
        tokens: [
          { id: 'aux', text: 'Have', role: 'Aux', tag: 'Đảo lên đầu' },
          { id: 'subj', text: 'you', role: 'S' },
          { id: 'verb', text: 'finished', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'the grammar exercise', role: 'O' },
          { id: 'adv', text: 'yet?', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'sq-wh-question-do',
    category: 'statement_question',
    cefrLevel: 'A2',
    titleVi: 'Tạo câu hỏi WH- với Do-Support',
    formulaVi: 'S + V + O + Place  ⇄  Where + do + S + V + O?',
    forms: [
      {
        id: 'affirmative',
        label: 'Câu trần thuật',
        shortLabel: 'Trần thuật',
        fullSentence: 'They practice English speaking at the coffee shop.',
        meaningVi: 'Họ luyện nói tiếng Anh ở quán cà phê.',
        transformationNoteVi:
          'Cụm trạng ngữ chỉ nơi chốn "at the coffee shop" là thông tin ta muốn hỏi.',
        tokens: [
          { id: 'subj', text: 'They', role: 'S' },
          { id: 'verb', text: 'practice', role: 'V' },
          { id: 'obj', text: 'English speaking', role: 'O' },
          { id: 'place', text: 'at the coffee shop.', role: 'AdvPrep', tag: 'Nơi chốn' },
        ],
      },
      {
        id: 'question',
        label: 'Câu hỏi WH-',
        shortLabel: 'Câu hỏi Where',
        fullSentence: 'Where do they practice English speaking?',
        meaningVi: 'Họ luyện nói tiếng Anh ở đâu vậy?',
        transformationNoteVi:
          'Thay cụm nơi chốn bằng "Where" ở đầu câu, rồi chèn trợ động từ "do" vào trước Chủ ngữ "they".',
        tokens: [
          { id: 'place', text: 'Where', role: 'Focus', tag: 'Hỏi nơi chốn' },
          { id: 'aux-do', text: 'do', role: 'Aux', tag: '+ do' },
          { id: 'subj', text: 'they', role: 'S' },
          { id: 'verb', text: 'practice', role: 'V' },
          { id: 'obj', text: 'English speaking?', role: 'O' },
        ],
      },
    ],
  },
  {
    id: 'sq-modal-should',
    category: 'statement_question',
    cefrLevel: 'B1',
    titleVi: 'Đảo Động từ khuyết thiếu (Should / Could)',
    formulaVi: 'S + should + V1 + O  ⇄  S + should not + V1  ⇄  Should + S + V1?',
    forms: [
      {
        id: 'affirmative',
        label: 'Khẳng định',
        shortLabel: 'Khẳng định',
        fullSentence: 'We should review these flashcards tonight.',
        meaningVi: 'Chúng ta nên ôn những thẻ từ vựng này tối nay.',
        transformationNoteVi:
          'Modal verb "should" đứng ngay sau Chủ ngữ và trước động từ nguyên mẫu "review".',
        tokens: [
          { id: 'subj', text: 'We', role: 'S' },
          { id: 'aux', text: 'should', role: 'Aux', tag: 'Modal' },
          { id: 'verb', text: 'review', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'these flashcards', role: 'O' },
          { id: 'adv', text: 'tonight.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'negative',
        label: 'Phủ định',
        shortLabel: 'Phủ định',
        fullSentence: 'We should not skip these flashcards tonight.',
        meaningVi: 'Chúng ta không nên bỏ qua những thẻ từ này tối nay.',
        transformationNoteVi:
          'Chỉ cần thêm "not" sau "should", tuyệt đối không thêm "to" trước động từ.',
        tokens: [
          { id: 'subj', text: 'We', role: 'S' },
          { id: 'aux', text: 'should not', role: 'Aux', tag: 'modal + not' },
          { id: 'verb', text: 'skip', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'these flashcards', role: 'O' },
          { id: 'adv', text: 'tonight.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'question',
        label: 'Nghi vấn',
        shortLabel: 'Nghi vấn',
        fullSentence: 'Should we review these flashcards tonight?',
        meaningVi: 'Tối nay chúng ta có nên ôn những thẻ từ này không?',
        transformationNoteVi:
          'Trượt "Should" vượt qua Chủ ngữ "we" lên đầu câu hỏi.',
        tokens: [
          { id: 'aux', text: 'Should', role: 'Aux', tag: 'Đảo lên đầu' },
          { id: 'subj', text: 'we', role: 'S' },
          { id: 'verb', text: 'review', role: 'V', tag: 'V1' },
          { id: 'obj', text: 'these flashcards', role: 'O' },
          { id: 'adv', text: 'tonight?', role: 'AdvPrep' },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. NORMAL ⇄ IT-CLEFT / WHAT-CLEFT EMPHASIS (6 lessons)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'cf-it-subject',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'Câu chẻ It-cleft nhấn mạnh Chủ ngữ',
    formulaVi: 'S + V + O  ⇄  It was + S + who/that + V + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'Minh solved the hardest puzzle in five minutes.',
        meaningVi: 'Minh đã giải câu đố khó nhất trong năm phút.',
        transformationNoteVi:
          'Câu kể bình thường, chưa đặt trọng tâm đặc biệt vào ai là người giải.',
        tokens: [
          { id: 'subj', text: 'Minh', role: 'S' },
          { id: 'verb', text: 'solved', role: 'V' },
          { id: 'obj', text: 'the hardest puzzle', role: 'O' },
          { id: 'adv', text: 'in five minutes.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'cleft',
        label: 'Câu chẻ It-cleft',
        shortLabel: 'It-cleft',
        fullSentence: 'It was Minh who solved the hardest puzzle in five minutes.',
        meaningVi: 'Chính Minh là người đã giải câu đố khó nhất trong năm phút.',
        transformationNoteVi:
          'Bọc Chủ ngữ "Minh" trong khung nhấn mạnh "It was ... who" (dùng "was" vì câu gốc ở quá khứ "solved").',
        tokens: [
          { id: 'cleft-open', text: 'It was', role: 'Focus', tag: 'Khung chẻ' },
          { id: 'subj', text: 'Minh', role: 'S', tag: 'Được nhấn mạnh' },
          { id: 'cleft-rel', text: 'who', role: 'Focus', tag: 'Đại từ nối' },
          { id: 'verb', text: 'solved', role: 'V' },
          { id: 'obj', text: 'the hardest puzzle', role: 'O' },
          { id: 'adv', text: 'in five minutes.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'cf-it-object',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'Câu chẻ It-cleft nhấn mạnh Tân ngữ',
    formulaVi: 'S + V + O  ⇄  It is/was + O + that + S + V',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'She bought a vintage camera at the weekend market.',
        meaningVi: 'Cô ấy đã mua một chiếc máy ảnh cổ ở chợ cuối tuần.',
        transformationNoteVi:
          'Tân ngữ "a vintage camera" nằm ở giữa câu sau động từ "bought".',
        tokens: [
          { id: 'subj', text: 'She', role: 'S' },
          { id: 'verb', text: 'bought', role: 'V' },
          { id: 'obj', text: 'a vintage camera', role: 'O' },
          { id: 'adv', text: 'at the weekend market.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'cleft',
        label: 'Câu chẻ It-cleft',
        shortLabel: 'It-cleft',
        fullSentence: 'It was a vintage camera that she bought at the weekend market.',
        meaningVi: 'Chính một chiếc máy ảnh cổ là thứ cô ấy đã mua ở chợ cuối tuần.',
        transformationNoteVi:
          'Rút Tân ngữ "a vintage camera" trượt thẳng lên khung "It was ... that", giữ nguyên "she bought" phía sau.',
        tokens: [
          { id: 'cleft-open', text: 'It was', role: 'Focus' },
          { id: 'obj', text: 'a vintage camera', role: 'O', tag: 'Nhấn mạnh O' },
          { id: 'cleft-rel', text: 'that', role: 'Focus' },
          { id: 'subj', text: 'she', role: 'S' },
          { id: 'verb', text: 'bought', role: 'V' },
          { id: 'adv', text: 'at the weekend market.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'cf-it-adverbial',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'Câu chẻ It-cleft nhấn mạnh Trạng ngữ nơi chốn',
    formulaVi: 'S + V + O + Adv  ⇄  It was + Adv + that + S + V + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'We first met our mentor in Da Nang.',
        meaningVi: 'Chúng tôi gặp người cố vấn lần đầu tiên ở Đà Nẵng.',
        transformationNoteVi:
          'Cụm trạng ngữ nơi chốn "in Da Nang" đứng cuối câu.',
        tokens: [
          { id: 'subj', text: 'We', role: 'S' },
          { id: 'verb', text: 'first met', role: 'V' },
          { id: 'obj', text: 'our mentor', role: 'O' },
          { id: 'adv', text: 'in Da Nang.', role: 'AdvPrep', tag: 'Nơi chốn' },
        ],
      },
      {
        id: 'cleft',
        label: 'Câu chẻ It-cleft',
        shortLabel: 'It-cleft',
        fullSentence: 'It was in Da Nang that we first met our mentor.',
        meaningVi: 'Chính tại Đà Nẵng là nơi chúng tôi gặp người cố vấn lần đầu.',
        transformationNoteVi:
          'Bê trọn cụm giới từ "in Da Nang" lên khung "It was ... that" (luôn dùng "that", không dùng "where" sau giới từ "in").',
        tokens: [
          { id: 'cleft-open', text: 'It was', role: 'Focus' },
          { id: 'adv', text: 'in Da Nang', role: 'AdvPrep', tag: 'Nhấn mạnh' },
          { id: 'cleft-rel', text: 'that', role: 'Focus', tag: 'Dùng that' },
          { id: 'subj', text: 'we', role: 'S' },
          { id: 'verb', text: 'first met', role: 'V' },
          { id: 'obj', text: 'our mentor.', role: 'O' },
        ],
      },
    ],
  },
  {
    id: 'cf-what-object',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'Câu chẻ What-cleft nhấn mạnh Điều mong muốn',
    formulaVi: 'S + V + O  ⇄  What + S + V + is/was + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'Most learners need consistent daily practice.',
        meaningVi: 'Đa số người học cần sự luyện tập đều đặn hằng ngày.',
        transformationNoteVi:
          'Cấu trúc S–V–O tiêu chuẩn với Tân ngữ "consistent daily practice".',
        tokens: [
          { id: 'subj', text: 'Most learners', role: 'S' },
          { id: 'verb', text: 'need', role: 'V' },
          { id: 'obj', text: 'consistent daily practice.', role: 'O' },
        ],
      },
      {
        id: 'what-cleft',
        label: 'Câu chẻ What-cleft',
        shortLabel: 'What-cleft',
        fullSentence: 'What most learners need is consistent daily practice.',
        meaningVi: 'Điều mà đa số người học cần chính là sự luyện tập đều đặn hằng ngày.',
        transformationNoteVi:
          'Đặt "What" trước "most learners need" tạo thành 1 cụm Chủ ngữ mới, nối bằng "is" để chốt cực mạnh vào Tân ngữ ở cuối câu!',
        tokens: [
          { id: 'what-open', text: 'What', role: 'Focus', tag: 'Điều mà' },
          { id: 'subj', text: 'most learners', role: 'S' },
          { id: 'verb', text: 'need', role: 'V' },
          { id: 'cleft-be', text: 'is', role: 'Aux', tag: '+ is' },
          { id: 'obj', text: 'consistent daily practice.', role: 'O', tag: 'Đích nhấn' },
        ],
      },
    ],
  },
  {
    id: 'cf-what-action',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'What-cleft nhấn mạnh Hành động (What S did was...)',
    formulaVi: 'S + V2 + O  ⇄  What + S + did + was + (to) V1 + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'He backed up all the files immediately.',
        meaningVi: 'Anh ấy đã sao lưu toàn bộ tệp ngay lập tức.',
        transformationNoteVi:
          'Câu kể hành động quá khứ "backed up".',
        tokens: [
          { id: 'subj', text: 'He', role: 'S' },
          { id: 'verb', text: 'backed up', role: 'V' },
          { id: 'obj', text: 'all the files', role: 'O' },
          { id: 'adv', text: 'immediately.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'what-cleft',
        label: 'Câu chẻ What-cleft',
        shortLabel: 'What-cleft',
        fullSentence: 'What he did was back up all the files immediately.',
        meaningVi: 'Việc anh ấy làm chính là sao lưu toàn bộ tệp ngay lập tức.',
        transformationNoteVi:
          'Chèn khung "What [S] did was" rồi trả động từ chính về nguyên mẫu "back up" ở phần nhấn mạnh phía sau.',
        tokens: [
          { id: 'what-open', text: 'What', role: 'Focus' },
          { id: 'subj', text: 'he', role: 'S' },
          { id: 'did-was', text: 'did was', role: 'Aux', tag: 'did + was' },
          { id: 'verb', text: 'back up', role: 'V', tag: 'V2 → V1' },
          { id: 'obj', text: 'all the files', role: 'O' },
          { id: 'adv', text: 'immediately.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'cf-all-cleft',
    category: 'cleft_emphasis',
    cefrLevel: 'B2',
    titleVi: 'Câu chẻ All-cleft (Tất cả những gì... là...)',
    formulaVi: 'S + only + V + O  ⇄  All + S + V + is + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'I only want fifteen quiet minutes every morning.',
        meaningVi: 'Tôi chỉ muốn mười lăm phút yên tĩnh mỗi buổi sáng.',
        transformationNoteVi:
          'Câu gốc dùng phó từ "only" trước động từ "want".',
        tokens: [
          { id: 'subj', text: 'I', role: 'S' },
          { id: 'only', text: 'only', role: 'AdvPrep' },
          { id: 'verb', text: 'want', role: 'V' },
          { id: 'obj', text: 'fifteen quiet minutes', role: 'O' },
          { id: 'adv', text: 'every morning.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'all-cleft',
        label: 'Câu chẻ All-cleft',
        shortLabel: 'All-cleft',
        fullSentence: 'All I want is fifteen quiet minutes every morning.',
        meaningVi: 'Tất cả những gì tôi muốn chỉ là mười lăm phút yên tĩnh mỗi sáng.',
        transformationNoteVi:
          'Thay "only" bằng "All" ở đầu câu + thêm "is" nối sang phần trọng tâm "fifteen quiet minutes". Rất tự nhiên trong Speaking IELTS!',
        tokens: [
          { id: 'only', text: 'All', role: 'Focus', tag: 'only → All' },
          { id: 'subj', text: 'I', role: 'S' },
          { id: 'verb', text: 'want', role: 'V' },
          { id: 'aux-is', text: 'is', role: 'Aux', tag: '+ is' },
          { id: 'obj', text: 'fifteen quiet minutes', role: 'O' },
          { id: 'adv', text: 'every morning.', role: 'AdvPrep' },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. NORMAL ⇄ NEGATIVE / RESTRICTIVE INVERSION (6 lessons)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'inv-never',
    category: 'inversion',
    cefrLevel: 'B2',
    titleVi: 'Đảo ngữ với Never (Chưa bao giờ...)',
    formulaVi: 'S + have never + V3  ⇄  Never + have + S + V3',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'I have never seen such a vivid aurora.',
        meaningVi: 'Tôi chưa bao giờ nhìn thấy cực quang rực rỡ đến vậy.',
        transformationNoteVi:
          'Trạng từ phủ định "never" nằm giữa trợ động từ "have" và V3 "seen".',
        tokens: [
          { id: 'subj', text: 'I', role: 'S' },
          { id: 'aux', text: 'have', role: 'Aux' },
          { id: 'neg', text: 'never', role: 'AdvPrep', tag: 'Phủ định' },
          { id: 'verb', text: 'seen', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'such a vivid aurora.', role: 'O' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Never',
        fullSentence: 'Never have I seen such a vivid aurora.',
        meaningVi: 'Chưa bao giờ tôi được chứng kiến cực quang rực rỡ đến vậy!',
        transformationNoteVi:
          'Đẩy "Never" lên đầu câu → kích hoạt đảo ngữ giống câu hỏi: "have" nhảy lên trước Chủ ngữ "I"!',
        tokens: [
          { id: 'neg', text: 'Never', role: 'Focus', tag: 'Đưa lên đầu' },
          { id: 'aux', text: 'have', role: 'Aux', tag: 'Đảo trước S' },
          { id: 'subj', text: 'I', role: 'S' },
          { id: 'verb', text: 'seen', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'such a vivid aurora.', role: 'O' },
        ],
      },
    ],
  },
  {
    id: 'inv-not-only',
    category: 'inversion',
    cefrLevel: 'B2',
    titleVi: 'Đảo ngữ với Not only ... but also',
    formulaVi: 'S + not only + V2 ...  ⇄  Not only + did + S + V1 ...',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'She not only passed the exam, but she also topped the class.',
        meaningVi: 'Cô ấy không những đỗ kỳ thi mà còn đứng đầu lớp.',
        transformationNoteVi:
          'Động từ quá khứ "passed" nằm sau "not only" trong câu khẳng định thường.',
        tokens: [
          { id: 'subj', text: 'She', role: 'S' },
          { id: 'focus', text: 'not only', role: 'Focus' },
          { id: 'verb', text: 'passed', role: 'V', tag: 'V2' },
          { id: 'obj', text: 'the exam,', role: 'O' },
          { id: 'rest', text: 'but she also topped the class.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Not only',
        fullSentence: 'Not only did she pass the exam, but she also topped the class.',
        meaningVi: 'Không chỉ vượt qua kỳ thi, cô ấy còn xuất sắc đứng đầu lớp.',
        transformationNoteVi:
          'Đưa "Not only" lên đầu → phải mượn trợ động từ "did" đặt trước "she" và trả "passed" về V1 "pass". Vế sau giữ nguyên!',
        tokens: [
          { id: 'focus', text: 'Not only', role: 'Focus', tag: 'Đưa lên đầu' },
          { id: 'aux-did', text: 'did', role: 'Aux', tag: '+ did' },
          { id: 'subj', text: 'she', role: 'S' },
          { id: 'verb', text: 'pass', role: 'V', tag: 'V2 → V1' },
          { id: 'obj', text: 'the exam,', role: 'O' },
          { id: 'rest', text: 'but she also topped the class.', role: 'AdvPrep' },
        ],
      },
    ],
  },
  {
    id: 'inv-seldom',
    category: 'inversion',
    cefrLevel: 'B2',
    titleVi: 'Đảo ngữ với Seldom / Rarely (Hiếm khi...)',
    formulaVi: 'S + seldom + V(s/es)  ⇄  Seldom + do/does + S + V1',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'He seldom misses a morning workout.',
        meaningVi: 'Anh ấy hiếm khi bỏ lỡ buổi tập sáng.',
        transformationNoteVi:
          'Trạng từ bán phủ định "seldom" đứng trước động từ chia -es "misses".',
        tokens: [
          { id: 'subj', text: 'He', role: 'S' },
          { id: 'neg', text: 'seldom', role: 'AdvPrep', tag: 'Bán phủ định' },
          { id: 'verb', text: 'misses', role: 'V', tag: 'V + es' },
          { id: 'obj', text: 'a morning workout.', role: 'O' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Seldom',
        fullSentence: 'Seldom does he miss a morning workout.',
        meaningVi: 'Hiếm khi nào anh ấy bỏ lỡ một buổi tập sáng.',
        transformationNoteVi:
          'Đưa "Seldom" lên đầu → mượn "does" đặt trước "he", đồng thời trả "misses" về nguyên mẫu "miss".',
        tokens: [
          { id: 'neg', text: 'Seldom', role: 'Focus', tag: 'Đưa lên đầu' },
          { id: 'aux-does', text: 'does', role: 'Aux', tag: '+ does' },
          { id: 'subj', text: 'he', role: 'S' },
          { id: 'verb', text: 'miss', role: 'V', tag: 'Trả về V1' },
          { id: 'obj', text: 'a morning workout.', role: 'O' },
        ],
      },
    ],
  },
  {
    id: 'inv-hardly-when',
    category: 'inversion',
    cefrLevel: 'C1',
    titleVi: 'Đảo ngữ Hardly ... when (Vừa mới... thì đã...)',
    formulaVi: 'S + had hardly + V3 + when ...  ⇄  Hardly + had + S + V3 + when ...',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'We had hardly left the house when it started to rain.',
        meaningVi: 'Chúng tôi vừa mới rời khỏi nhà thì trời bắt đầu đổ mưa.',
        transformationNoteVi:
          'Thì Quá khứ hoàn thành "had hardly left" đi cặp chuẩn với liên từ "when".',
        tokens: [
          { id: 'subj', text: 'We', role: 'S' },
          { id: 'aux', text: 'had', role: 'Aux' },
          { id: 'neg', text: 'hardly', role: 'AdvPrep' },
          { id: 'verb', text: 'left', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'the house', role: 'O' },
          { id: 'rest', text: 'when it started to rain.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Hardly',
        fullSentence: 'Hardly had we left the house when it started to rain.',
        meaningVi: 'Vừa mới bước chân ra khỏi nhà thì trời đã đổ mưa tầm tã.',
        transformationNoteVi:
          'Đẩy "Hardly" lên đầu → đảo trợ động từ "had" lên ngay trước "we". Ghi nhớ: Hardly/Scarcely đi với WHEN (còn No sooner đi với THAN)!',
        tokens: [
          { id: 'neg', text: 'Hardly', role: 'Focus', tag: 'Đưa lên đầu' },
          { id: 'aux', text: 'had', role: 'Aux', tag: 'Đảo trước S' },
          { id: 'subj', text: 'we', role: 'S' },
          { id: 'verb', text: 'left', role: 'V', tag: 'V3' },
          { id: 'obj', text: 'the house', role: 'O' },
          { id: 'rest', text: 'when it started to rain.', role: 'AdvPrep', tag: 'Cặp when' },
        ],
      },
    ],
  },
  {
    id: 'inv-only-after',
    category: 'inversion',
    cefrLevel: 'C1',
    titleVi: 'Đảo ngữ Only after (Chỉ sau khi... mới...)',
    formulaVi: 'S + V2 + only after ...  ⇄  Only after ... + did + S + V1',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'They understood the rule only after reading the example.',
        meaningVi: 'Họ chỉ hiểu quy tắc sau khi đọc ví dụ.',
        transformationNoteVi:
          'Cụm "only after reading the example" đứng ở cuối câu nên mệnh đề chính không đảo ngữ.',
        tokens: [
          { id: 'subj', text: 'They', role: 'S' },
          { id: 'verb', text: 'understood', role: 'V', tag: 'V2' },
          { id: 'obj', text: 'the rule', role: 'O' },
          { id: 'only', text: 'only after reading the example.', role: 'AdvPrep' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Only after',
        fullSentence: 'Only after reading the example did they understand the rule.',
        meaningVi: 'Chỉ sau khi đọc ví dụ, họ mới thực sự hiểu quy tắc.',
        transformationNoteVi:
          'Khi kéo trọn cụm "Only after reading the example" lên đầu, mệnh đề chính phía sau PHẢI đảo ngữ: "did they understand"!',
        tokens: [
          { id: 'only', text: 'Only after reading the example', role: 'Focus', tag: 'Cụm điều kiện' },
          { id: 'aux-did', text: 'did', role: 'Aux', tag: '+ did' },
          { id: 'subj', text: 'they', role: 'S' },
          { id: 'verb', text: 'understand', role: 'V', tag: 'V2 → V1' },
          { id: 'obj', text: 'the rule.', role: 'O' },
        ],
      },
    ],
  },
  {
    id: 'inv-little',
    category: 'inversion',
    cefrLevel: 'C1',
    titleVi: 'Đảo ngữ với Little (Hầu như không hề hay biết)',
    formulaVi: 'S + little knew + O  ⇄  Little + did + S + know + O',
    forms: [
      {
        id: 'normal',
        label: 'Câu thường',
        shortLabel: 'Câu thường',
        fullSentence: 'She knew little about the surprise party.',
        meaningVi: 'Cô ấy hầu như không biết gì về bữa tiệc bất ngờ.',
        transformationNoteVi:
          'Từ "little" mang nghĩa phủ định ("hầu như không") đứng sau động từ "knew".',
        tokens: [
          { id: 'subj', text: 'She', role: 'S' },
          { id: 'verb', text: 'knew', role: 'V', tag: 'V2' },
          { id: 'neg', text: 'little', role: 'AdvPrep', tag: 'Mang nghĩa phủ định' },
          { id: 'obj', text: 'about the surprise party.', role: 'O' },
        ],
      },
      {
        id: 'inverted',
        label: 'Câu Đảo ngữ',
        shortLabel: 'Đảo ngữ Little',
        fullSentence: 'Little did she know about the surprise party.',
        meaningVi: 'Cô ấy hoàn toàn không hề hay biết gì về bữa tiệc bất ngờ!',
        transformationNoteVi:
          'Đưa "Little" lên đầu câu → mượn "did" trước "she" và trả "knew" về V1 "know". Cụm kể chuyện kinh điển đạt band 8.0+!',
        tokens: [
          { id: 'neg', text: 'Little', role: 'Focus', tag: 'Đưa lên đầu' },
          { id: 'aux-did', text: 'did', role: 'Aux', tag: '+ did' },
          { id: 'subj', text: 'she', role: 'S' },
          { id: 'verb', text: 'know', role: 'V', tag: 'V2 → V1' },
          { id: 'obj', text: 'about the surprise party.', role: 'O' },
        ],
      },
    ],
  },
];

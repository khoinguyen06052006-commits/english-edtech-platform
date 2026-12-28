export type BackshiftChangeType =
  | 'tense'
  | 'pronoun'
  | 'time-place'
  | 'order'
  | 'unchanged';

export interface BackshiftToken {
  directToken: string;
  reportedToken: string;
  changeType: BackshiftChangeType;
  noteVi?: string;
}

export interface BackshiftScenario {
  id: string;
  categoryLabel: string;
  ruleLabel: string;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1';
  speaker: string;
  directLead: string;
  reportedLead: string;
  tokens: BackshiftToken[];
  directFullEn: string;
  reportedFullEn: string;
  explanationVi: string;
}

export type ReportingVerbPatternId =
  | 'v-that'
  | 'v-o-that'
  | 'v-to-v'
  | 'v-o-to-v'
  | 'v-ving'
  | 'v-prep-ving';

export interface ReportingVerbEntry {
  verb: string;
  patternId: ReportingVerbPatternId;
  formula: string;
  meaningVi: string;
  exampleEn: string;
  trapNoteVi?: string;
}

export interface UpgradeSaidDemo {
  id: string;
  directQuote: string;
  contextVi: string;
  variants: Array<{
    verbLabel: string;
    formula: string;
    reportedEn: string;
    nuanceVi: string;
  }>;
}

export interface ReportedSpeechQuizItem {
  id: string;
  tag: string;
  directPromptEn: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  explanationVi: string;
}

export const BACKSHIFT_SCENARIOS: readonly BackshiftScenario[] = [
  {
    id: 'rs-01-pres-simple',
    categoryLabel: 'Lùi thì cơ bản',
    ruleLabel: 'Present Simple → Past Simple',
    cefrLevel: 'A2',
    speaker: 'Lan',
    directLead: 'Lan said,',
    reportedLead: 'Lan said that',
    tokens: [
      { directToken: '"I', reportedToken: 'she', changeType: 'pronoun', noteVi: 'Đổi đại từ I → she theo người nói' },
      { directToken: 'work', reportedToken: 'worked', changeType: 'tense', noteVi: 'Hiện tại đơn → Quá khứ đơn' },
      { directToken: 'near', reportedToken: 'near', changeType: 'unchanged' },
      { directToken: 'here."', reportedToken: 'there.', changeType: 'time-place', noteVi: 'here → there khi kể lại ở nơi khác' },
    ],
    directFullEn: 'Lan said, "I work near here."',
    reportedFullEn: 'Lan said that she worked near there.',
    explanationVi: 'Khi động từ tường thuật ở quá khứ ("said"), Present Simple lùi về Past Simple và "here" đổi thành "there".',
  },
  {
    id: 'rs-02-pres-cont',
    categoryLabel: 'Lùi thì cơ bản',
    ruleLabel: 'Present Continuous → Past Continuous',
    cefrLevel: 'A2',
    speaker: 'Minh',
    directLead: 'Minh said,',
    reportedLead: 'Minh said that',
    tokens: [
      { directToken: '"I', reportedToken: 'he', changeType: 'pronoun', noteVi: 'I → he' },
      { directToken: 'am preparing', reportedToken: 'was preparing', changeType: 'tense', noteVi: 'am preparing → was preparing' },
      { directToken: 'this', reportedToken: 'that', changeType: 'time-place', noteVi: 'this → that' },
      { directToken: 'report', reportedToken: 'report', changeType: 'unchanged' },
      { directToken: 'now."', reportedToken: 'then.', changeType: 'time-place', noteVi: 'now → then' },
    ],
    directFullEn: 'Minh said, "I am preparing this report now."',
    reportedFullEn: 'Minh said that he was preparing that report then.',
    explanationVi: 'Hiện tại tiếp diễn lùi về Quá khứ tiếp diễn; "this" → "that" và "now" → "then".',
  },
  {
    id: 'rs-03-pres-perf',
    categoryLabel: 'Lùi thì cơ bản',
    ruleLabel: 'Present Perfect → Past Perfect',
    cefrLevel: 'B1',
    speaker: 'Anna',
    directLead: 'Anna told me,',
    reportedLead: 'Anna told me that',
    tokens: [
      { directToken: '"I', reportedToken: 'she', changeType: 'pronoun', noteVi: 'I → she' },
      { directToken: 'have finished', reportedToken: 'had finished', changeType: 'tense', noteVi: 'have finished → had finished' },
      { directToken: 'my', reportedToken: 'her', changeType: 'pronoun', noteVi: 'my → her' },
      { directToken: 'draft."', reportedToken: 'draft.', changeType: 'unchanged' },
    ],
    directFullEn: 'Anna told me, "I have finished my draft."',
    reportedFullEn: 'Anna told me that she had finished her draft.',
    explanationVi: 'Hiện tại hoàn thành (have/has + V3) lùi một bậc về Quá khứ hoàn thành (had + V3).',
  },
  {
    id: 'rs-04-past-simple',
    categoryLabel: 'Lùi thì cơ bản',
    ruleLabel: 'Past Simple → Past Perfect',
    cefrLevel: 'B1',
    speaker: 'David',
    directLead: 'David said,',
    reportedLead: 'David said that',
    tokens: [
      { directToken: '"We', reportedToken: 'they', changeType: 'pronoun', noteVi: 'We → they' },
      { directToken: 'signed', reportedToken: 'had signed', changeType: 'tense', noteVi: 'Quá khứ đơn → Quá khứ hoàn thành' },
      { directToken: 'the contract', reportedToken: 'the contract', changeType: 'unchanged' },
      { directToken: 'yesterday."', reportedToken: 'the day before.', changeType: 'time-place', noteVi: 'yesterday → the day before / the previous day' },
    ],
    directFullEn: 'David said, "We signed the contract yesterday."',
    reportedFullEn: 'David said that they had signed the contract the day before.',
    explanationVi: 'Quá khứ đơn lùi về Quá khứ hoàn thành; mốc "yesterday" đổi sang "the day before".',
  },
  {
    id: 'rs-05-will-would',
    categoryLabel: 'Động từ khuyết thiếu',
    ruleLabel: 'will → would',
    cefrLevel: 'A2',
    speaker: 'Huy',
    directLead: 'Huy promised,',
    reportedLead: 'Huy promised that',
    tokens: [
      { directToken: '"I', reportedToken: 'he', changeType: 'pronoun', noteVi: 'I → he' },
      { directToken: 'will send', reportedToken: 'would send', changeType: 'tense', noteVi: 'will → would' },
      { directToken: 'the slides', reportedToken: 'the slides', changeType: 'unchanged' },
      { directToken: 'tomorrow."', reportedToken: 'the next day.', changeType: 'time-place', noteVi: 'tomorrow → the next day / the following day' },
    ],
    directFullEn: 'Huy promised, "I will send the slides tomorrow."',
    reportedFullEn: 'Huy promised that he would send the slides the next day.',
    explanationVi: '"will" lùi thành "would", và "tomorrow" chuyển thành "the next day".',
  },
  {
    id: 'rs-06-can-could',
    categoryLabel: 'Động từ khuyết thiếu',
    ruleLabel: 'can → could',
    cefrLevel: 'A2',
    speaker: 'Sarah',
    directLead: 'Sarah said,',
    reportedLead: 'Sarah said that',
    tokens: [
      { directToken: '"I', reportedToken: 'she', changeType: 'pronoun', noteVi: 'I → she' },
      { directToken: 'can join', reportedToken: 'could join', changeType: 'tense', noteVi: 'can → could' },
      { directToken: 'the call', reportedToken: 'the call', changeType: 'unchanged' },
      { directToken: 'tonight."', reportedToken: 'that night.', changeType: 'time-place', noteVi: 'tonight → that night' },
    ],
    directFullEn: 'Sarah said, "I can join the call tonight."',
    reportedFullEn: 'Sarah said that she could join the call that night.',
    explanationVi: '"can" lùi thành "could", còn "tonight" đổi thành "that night".',
  },
  {
    id: 'rs-07-may-might',
    categoryLabel: 'Động từ khuyết thiếu',
    ruleLabel: 'may → might',
    cefrLevel: 'B1',
    speaker: 'The manager',
    directLead: 'The manager said,',
    reportedLead: 'The manager said that',
    tokens: [
      { directToken: '"The launch', reportedToken: 'the launch', changeType: 'unchanged' },
      { directToken: 'may be', reportedToken: 'might be', changeType: 'tense', noteVi: 'may → might' },
      { directToken: 'delayed until', reportedToken: 'delayed until', changeType: 'unchanged' },
      { directToken: 'next week."', reportedToken: 'the following week.', changeType: 'time-place', noteVi: 'next week → the following week' },
    ],
    directFullEn: 'The manager said, "The launch may be delayed until next week."',
    reportedFullEn: 'The manager said that the launch might be delayed until the following week.',
    explanationVi: '"may" (khả năng xảy ra) lùi thành "might"; "next week" đổi thành "the following week".',
  },
  {
    id: 'rs-08-must-hadto',
    categoryLabel: 'Động từ khuyết thiếu',
    ruleLabel: 'must (nghĩa vụ) → had to',
    cefrLevel: 'B1',
    speaker: 'The doctor',
    directLead: 'The doctor told him,',
    reportedLead: 'The doctor told him that',
    tokens: [
      { directToken: '"You', reportedToken: 'he', changeType: 'pronoun', noteVi: 'You → he (người nghe)' },
      { directToken: 'must rest', reportedToken: 'had to rest', changeType: 'tense', noteVi: 'must (bắt buộc) → had to' },
      { directToken: 'for three days."', reportedToken: 'for three days.', changeType: 'unchanged' },
    ],
    directFullEn: 'The doctor told him, "You must rest for three days."',
    reportedFullEn: 'The doctor told him that he had to rest for three days.',
    explanationVi: 'Khi "must" chỉ nghĩa vụ/bắt buộc, thường chuyển sang "had to" trong câu gián tiếp quá khứ.',
  },
  {
    id: 'rs-09-yesno-do',
    categoryLabel: 'Câu hỏi Yes/No',
    ruleLabel: 'if / whether + S + V (bỏ do/does)',
    cefrLevel: 'B1',
    speaker: 'She',
    directLead: 'She asked me,',
    reportedLead: 'She asked me',
    tokens: [
      { directToken: '"Do', reportedToken: 'if', changeType: 'order', noteVi: 'Bỏ trợ động từ "Do", thêm "if / whether"' },
      { directToken: 'you', reportedToken: 'I', changeType: 'pronoun', noteVi: 'you → I' },
      { directToken: 'live', reportedToken: 'lived', changeType: 'tense', noteVi: 'live → lived (trật tự câu trần thuật)' },
      { directToken: 'nearby?"', reportedToken: 'nearby.', changeType: 'order', noteVi: 'Bỏ dấu chấm hỏi "?"' },
    ],
    directFullEn: 'She asked me, "Do you live nearby?"',
    reportedFullEn: 'She asked me if I lived nearby.',
    explanationVi: 'Câu hỏi Yes/No gián tiếp dùng "if / whether", bỏ "do/does/did", giữ trật tự S + V và KHÔNG dùng dấu hỏi chấm.',
  },
  {
    id: 'rs-10-yesno-be',
    categoryLabel: 'Câu hỏi Yes/No',
    ruleLabel: 'whether + S + was/were (đảo lại trật tự)',
    cefrLevel: 'B1',
    speaker: 'He',
    directLead: 'He asked,',
    reportedLead: 'He asked',
    tokens: [
      { directToken: '"Are', reportedToken: 'whether', changeType: 'order', noteVi: 'Thêm "whether" và bỏ đảo ngữ' },
      { directToken: 'you', reportedToken: 'I', changeType: 'pronoun', noteVi: 'you → I' },
      { directToken: '(be)', reportedToken: 'was', changeType: 'tense', noteVi: 'Đưa động từ "was" ra SAU chủ ngữ' },
      { directToken: 'ready?"', reportedToken: 'ready.', changeType: 'order', noteVi: 'Kết thúc bằng dấu chấm' },
    ],
    directFullEn: 'He asked, "Are you ready?"',
    reportedFullEn: 'He asked whether I was ready.',
    explanationVi: 'Tránh lỗi hay gặp "He asked whether was I ready?" — phải đảo lại thành "whether I was ready."',
  },
  {
    id: 'rs-11-wh-question',
    categoryLabel: 'Câu hỏi Wh-',
    ruleLabel: 'Wh- + S + V (bỏ did, bỏ "?")',
    cefrLevel: 'B1',
    speaker: 'The officer',
    directLead: 'The officer asked me,',
    reportedLead: 'The officer asked me',
    tokens: [
      { directToken: '"Where', reportedToken: 'where', changeType: 'unchanged' },
      { directToken: 'did', reportedToken: '∅', changeType: 'order', noteVi: 'Bỏ trợ động từ "did"' },
      { directToken: 'you', reportedToken: 'I', changeType: 'pronoun', noteVi: 'you → I' },
      { directToken: 'buy', reportedToken: 'had bought', changeType: 'tense', noteVi: 'Quá khứ đơn → had bought' },
      { directToken: 'this ticket?"', reportedToken: 'that ticket.', changeType: 'time-place', noteVi: 'this → that & bỏ dấu "?"' },
    ],
    directFullEn: 'The officer asked me, "Where did you buy this ticket?"',
    reportedFullEn: 'The officer asked me where I had bought that ticket.',
    explanationVi: 'Câu hỏi Wh- gián tiếp giữ từ để hỏi ("where"), bỏ "did", xếp lại S + V ("I had bought") và kết bằng dấu chấm.',
  },
  {
    id: 'rs-12-wh-time',
    categoryLabel: 'Câu hỏi Wh-',
    ruleLabel: 'What time does... → what time + S + V',
    cefrLevel: 'B1',
    speaker: 'A tourist',
    directLead: 'A tourist asked,',
    reportedLead: 'A tourist asked',
    tokens: [
      { directToken: '"What time', reportedToken: 'what time', changeType: 'unchanged' },
      { directToken: 'does', reportedToken: '∅', changeType: 'order', noteVi: 'Bỏ "does" trong câu gián tiếp' },
      { directToken: 'the museum', reportedToken: 'the museum', changeType: 'unchanged' },
      { directToken: 'close?"', reportedToken: 'closed.', changeType: 'tense', noteVi: 'close → closed & bỏ "?"' },
    ],
    directFullEn: 'A tourist asked, "What time does the museum close?"',
    reportedFullEn: 'A tourist asked what time the museum closed.',
    explanationVi: 'Không viết "what time did the museum close?" — trật tự câu gián tiếp luôn là câu trần thuật: "what time the museum closed."',
  },
  {
    id: 'rs-13-command',
    categoryLabel: 'Mệnh lệnh & Yêu cầu',
    ruleLabel: 'told / asked + O + to-V',
    cefrLevel: 'A2',
    speaker: 'The teacher',
    directLead: 'The teacher said to us,',
    reportedLead: 'The teacher told us',
    tokens: [
      { directToken: '"Submit', reportedToken: 'to submit', changeType: 'order', noteVi: 'Mệnh lệnh → to + V0' },
      { directToken: 'your', reportedToken: 'our', changeType: 'pronoun', noteVi: 'your → our' },
      { directToken: 'essays', reportedToken: 'essays', changeType: 'unchanged' },
      { directToken: 'today."', reportedToken: 'that day.', changeType: 'time-place', noteVi: 'today → that day' },
    ],
    directFullEn: 'The teacher said to us, "Submit your essays today."',
    reportedFullEn: 'The teacher told us to submit our essays that day.',
    explanationVi: 'Câu mệnh lệnh chuyển sang "told / asked + tân ngữ + to-V", không dùng "that".',
  },
  {
    id: 'rs-14-neg-command',
    categoryLabel: 'Mệnh lệnh phủ định',
    ruleLabel: 'warned / told + O + not to-V',
    cefrLevel: 'B1',
    speaker: 'The guide',
    directLead: 'The guide said to us,',
    reportedLead: 'The guide warned us',
    tokens: [
      { directToken: '"Don\'t', reportedToken: 'not to', changeType: 'order', noteVi: 'Don\'t + V → not to + V (tránh "to not")' },
      { directToken: 'touch', reportedToken: 'touch', changeType: 'unchanged' },
      { directToken: 'these', reportedToken: 'those', changeType: 'time-place', noteVi: 'these → those' },
      { directToken: 'artifacts."', reportedToken: 'artifacts.', changeType: 'unchanged' },
    ],
    directFullEn: 'The guide said to us, "Don\'t touch these artifacts."',
    reportedFullEn: 'The guide warned us not to touch those artifacts.',
    explanationVi: 'Mệnh lệnh phủ định dùng "not to + V0" ("warned us not to touch").',
  },
  {
    id: 'rs-15-universal-truth',
    categoryLabel: 'Ngoại lệ KHÔNG lùi thì',
    ruleLabel: 'Sự thật khoa học / Chân lý → Giữ nguyên thì',
    cefrLevel: 'B2',
    speaker: 'The professor',
    directLead: 'The professor explained,',
    reportedLead: 'The professor explained that',
    tokens: [
      { directToken: '"Water', reportedToken: 'water', changeType: 'unchanged' },
      { directToken: 'boils', reportedToken: 'boils', changeType: 'unchanged', noteVi: 'Sự thật hiển nhiên → giữ nguyên Hiện tại đơn!' },
      { directToken: 'at 100°C."', reportedToken: 'at 100°C.', changeType: 'unchanged' },
    ],
    directFullEn: 'The professor explained, "Water boils at 100°C."',
    reportedFullEn: 'The professor explained that water boils at 100°C.',
    explanationVi: 'Quy luật khoa học, chân lý hiển nhiên hoặc tình huống hiện vẫn còn đúng KHÔNG bắt buộc lùi thì.',
  },
  {
    id: 'rs-16-still-true',
    categoryLabel: 'Ngoại lệ KHÔNG lùi thì',
    ruleLabel: 'Động từ tường thuật ở Hiện tại (says) → Giữ nguyên',
    cefrLevel: 'B1',
    speaker: 'Linh',
    directLead: 'Linh says,',
    reportedLead: 'Linh says that',
    tokens: [
      { directToken: '"I', reportedToken: 'she', changeType: 'pronoun', noteVi: 'Vẫn đổi đại từ I → she' },
      { directToken: 'love', reportedToken: 'loves', changeType: 'unchanged', noteVi: '"says" ở hiện tại → KHÔNG lùi về quá khứ, chỉ chia ngôi 3 số ít' },
      { directToken: 'matcha tea."', reportedToken: 'matcha tea.', changeType: 'unchanged' },
    ],
    directFullEn: 'Linh says, "I love matcha tea."',
    reportedFullEn: 'Linh says that she loves matcha tea.',
    explanationVi: 'Khi động từ tường thuật là "says / tells / has said" (hiện tại), KHÔNG lùi thì động từ bên trong.',
  },
  {
    id: 'rs-17-past-cont',
    categoryLabel: 'Lùi thì nâng cao',
    ruleLabel: 'Past Continuous → Past Perfect Continuous',
    cefrLevel: 'B2',
    speaker: 'Tom',
    directLead: 'Tom said,',
    reportedLead: 'Tom said that',
    tokens: [
      { directToken: '"I', reportedToken: 'he', changeType: 'pronoun', noteVi: 'I → he' },
      { directToken: 'was driving', reportedToken: 'had been driving', changeType: 'tense', noteVi: 'was driving → had been driving' },
      { directToken: 'home', reportedToken: 'home', changeType: 'unchanged' },
      { directToken: 'last night."', reportedToken: 'the night before.', changeType: 'time-place', noteVi: 'last night → the night before' },
    ],
    directFullEn: 'Tom said, "I was driving home last night."',
    reportedFullEn: 'Tom said that he had been driving home the night before.',
    explanationVi: 'Quá khứ tiếp diễn có thể lùi sang Quá khứ hoàn thành tiếp diễn (had been + V-ing) để rõ trình tự thời gian.',
  },
  {
    id: 'rs-18-ago-before',
    categoryLabel: 'Mốc thời gian nâng cao',
    ruleLabel: 'two days ago → two days before',
    cefrLevel: 'B2',
    speaker: 'Mai',
    directLead: 'Mai mentioned,',
    reportedLead: 'Mai mentioned that',
    tokens: [
      { directToken: '"We', reportedToken: 'they', changeType: 'pronoun', noteVi: 'We → they' },
      { directToken: 'met', reportedToken: 'had met', changeType: 'tense', noteVi: 'met → had met' },
      { directToken: 'two days ago."', reportedToken: 'two days before.', changeType: 'time-place', noteVi: '... ago → ... before / earlier' },
    ],
    directFullEn: 'Mai mentioned, "We met two days ago."',
    reportedFullEn: 'Mai mentioned that they had met two days before.',
    explanationVi: 'Trạng từ "... ago" khi tường thuật lại ở thời điểm khác luôn chuyển sang "... before" hoặc "... earlier".',
  },
];

export const REPORTING_PATTERN_META: Record<
  ReportingVerbPatternId,
  { title: string; formula: string }
> = {
  'v-that': { title: '1. V + that-clause', formula: 'S + V + (that) + clause' },
  'v-o-that': { title: '2. V + O + that-clause', formula: 'S + V + O + (that) + clause' },
  'v-to-v': { title: '3. V + to-V', formula: 'S + V + to-V' },
  'v-o-to-v': { title: '4. V + O + to-V', formula: 'S + V + O + to-V' },
  'v-ving': { title: '5. V + V-ing', formula: 'S + V + V-ing' },
  'v-prep-ving': { title: '6. V + (O) + prep + V-ing', formula: 'S + V + (O) + prep + V-ing' },
};

export const REPORTING_VERBS_UPGRADE: readonly ReportingVerbEntry[] = [
  // 1. V + that-clause (5)
  { verb: 'admit', patternId: 'v-that', formula: 'admit + that-clause', meaningVi: 'thừa nhận rằng', exampleEn: 'He admitted that he had missed the deadline.' },
  { verb: 'claim', patternId: 'v-that', formula: 'claim + that-clause', meaningVi: 'khẳng định / tuyên bố (chưa chắc đúng)', exampleEn: 'She claimed that the invoice had already been paid.' },
  { verb: 'complain', patternId: 'v-that', formula: 'complain + that-clause', meaningVi: 'phàn nàn rằng', exampleEn: 'Customers complained that the checkout page was slow.' },
  { verb: 'insist', patternId: 'v-that', formula: 'insist + that-clause', meaningVi: 'khăng khăng rằng', exampleEn: 'He insisted that the numbers were accurate.' },
  { verb: 'explain', patternId: 'v-that', formula: 'explain + (to O) + that-clause', meaningVi: 'giải thích rằng', exampleEn: 'She explained to us that the flight was rerouted.', trapNoteVi: 'Tránh viết "explained me that" — phải có "to": "explained to me that".' },

  // 2. V + O + that-clause (5)
  { verb: 'tell', patternId: 'v-o-that', formula: 'tell + O + that-clause', meaningVi: 'nói với ai rằng', exampleEn: 'She told me that the workshop was rescheduled.' },
  { verb: 'remind', patternId: 'v-o-that', formula: 'remind + O + that-clause', meaningVi: 'nhắc ai nhớ rằng', exampleEn: 'He reminded the team that the deadline was Friday.' },
  { verb: 'warn', patternId: 'v-o-that', formula: 'warn + O + that-clause', meaningVi: 'cảnh báo ai rằng', exampleEn: 'They warned us that the road might flood.' },
  { verb: 'assure', patternId: 'v-o-that', formula: 'assure + O + that-clause', meaningVi: 'trấn an / cam đoan với ai', exampleEn: 'The support lead assured clients that their data was safe.' },
  { verb: 'persuade', patternId: 'v-o-that', formula: 'persuade + O + that-clause', meaningVi: 'thuyết phục ai tin rằng', exampleEn: 'She persuaded the board that the pilot was worth funding.' },

  // 3. V + to-V (5)
  { verb: 'offer', patternId: 'v-to-v', formula: 'offer + to-V', meaningVi: 'đề nghị tự làm giúp', exampleEn: 'Minh offered to review my slides before the meeting.' },
  { verb: 'promise', patternId: 'v-to-v', formula: 'promise + to-V', meaningVi: 'hứa sẽ làm gì', exampleEn: 'They promised to deliver the prototype by Monday.' },
  { verb: 'refuse', patternId: 'v-to-v', formula: 'refuse + to-V', meaningVi: 'từ chối làm gì', exampleEn: 'He refused to sign the contract without legal review.' },
  { verb: 'threaten', patternId: 'v-to-v', formula: 'threaten + to-V', meaningVi: 'dọa sẽ làm gì', exampleEn: 'The vendor threatened to pause shipments if unpaid.' },
  { verb: 'agree', patternId: 'v-to-v', formula: 'agree + to-V', meaningVi: 'đồng ý làm gì', exampleEn: 'Both sides agreed to extend the trial period.' },

  // 4. V + O + to-V (4)
  { verb: 'advise', patternId: 'v-o-to-v', formula: 'advise + O + to-V', meaningVi: 'khuyên ai nên làm gì', exampleEn: 'My mentor advised me to simplify the opening slide.' },
  { verb: 'invite', patternId: 'v-o-to-v', formula: 'invite + O + to-V', meaningVi: 'mời ai làm gì', exampleEn: 'They invited us to join the beta launch.' },
  { verb: 'encourage', patternId: 'v-o-to-v', formula: 'encourage + O + to-V', meaningVi: 'khuyến khích ai làm gì', exampleEn: 'She encouraged junior devs to speak up in reviews.' },
  { verb: 'order', patternId: 'v-o-to-v', formula: 'order + O + to-V', meaningVi: 'ra lệnh cho ai làm gì', exampleEn: 'The captain ordered passengers to remain seated.' },

  // 5. V + V-ing (3)
  { verb: 'suggest', patternId: 'v-ving', formula: 'suggest + V-ing', meaningVi: 'gợi ý làm gì', exampleEn: 'Lan suggested taking the morning train instead.', trapNoteVi: 'CẢNH BÁO: Tuyệt đối KHÔNG viết "suggested me to take"!' },
  { verb: 'recommend', patternId: 'v-ving', formula: 'recommend + V-ing', meaningVi: 'đề xuất / giới thiệu nên làm', exampleEn: 'The guide recommended visiting the museum early.' },
  { verb: 'deny', patternId: 'v-ving', formula: 'deny + V-ing', meaningVi: 'phủ nhận đã làm gì', exampleEn: 'He denied leaking the confidential memo.' },

  // 6. V + (O) + prep + V-ing (6)
  { verb: 'apologize for', patternId: 'v-prep-ving', formula: 'apologize (to O) for + V-ing', meaningVi: 'xin lỗi vì đã làm gì', exampleEn: 'She apologized for arriving ten minutes late.' },
  { verb: 'insist on', patternId: 'v-prep-ving', formula: 'insist on + V-ing', meaningVi: 'khăng khăng đòi làm gì', exampleEn: 'He insisted on paying for everyone’s coffee.' },
  { verb: 'accuse ... of', patternId: 'v-prep-ving', formula: 'accuse + O + of + V-ing', meaningVi: 'buộc tội ai đã làm gì', exampleEn: 'They accused the competitor of copying their design.' },
  { verb: 'blame ... for', patternId: 'v-prep-ving', formula: 'blame + O + for + V-ing', meaningVi: 'đổ lỗi cho ai về việc gì', exampleEn: 'He blamed the vendor for delaying the launch.' },
  { verb: 'congratulate ... on', patternId: 'v-prep-ving', formula: 'congratulate + O + on + V-ing', meaningVi: 'chúc mừng ai vì đã làm gì', exampleEn: 'We congratulated Mai on winning the scholarship.' },
  { verb: 'warn ... against', patternId: 'v-prep-ving', formula: 'warn + O + against + V-ing', meaningVi: 'cảnh báo ai không nên làm gì', exampleEn: 'Experts warned users against clicking unknown links.' },
];

export const UPGRADE_SAID_DEMOS: readonly UpgradeSaidDemo[] = [
  {
    id: 'up-01',
    directQuote: '"I broke the office coffee machine — I am really sorry!"',
    contextVi: 'Thay vì nói nhạt "He said he broke it", đổi động từ tường thuật theo sắc thái:',
    variants: [
      { verbLabel: 'admitted', formula: 'admit + V-ing / that', reportedEn: 'He admitted breaking the office coffee machine.', nuanceVi: 'Nhấn mạnh sự thừa nhận thẳng thắn.' },
      { verbLabel: 'apologized for', formula: 'apologize for + V-ing', reportedEn: 'He apologized for breaking the office coffee machine.', nuanceVi: 'Nhấn mạnh lời xin lỗi chân thành.' },
      { verbLabel: 'denied (trái ngược)', formula: 'deny + V-ing', reportedEn: 'He denied breaking the office coffee machine.', nuanceVi: 'Nếu anh ấy chối bay biến thì dùng "deny + V-ing"!' },
    ],
  },
  {
    id: 'up-02',
    directQuote: '"Why don\'t we move the launch to Friday? And I will test the links myself."',
    contextVi: 'Cùng một lời đề xuất trong cuộc họp, chọn động từ khớp đúng ý định:',
    variants: [
      { verbLabel: 'suggested', formula: 'suggest + V-ing', reportedEn: 'She suggested moving the launch to Friday.', nuanceVi: 'Gợi ý chung cho cả nhóm — nhớ KHÔNG có "us to move"!' },
      { verbLabel: 'offered', formula: 'offer + to-V', reportedEn: 'She offered to test the links herself.', nuanceVi: 'Chủ động xung phong làm giúp.' },
      { verbLabel: 'insisted on', formula: 'insist on + V-ing', reportedEn: 'She insisted on moving the launch to Friday.', nuanceVi: 'Khăng khăng bảo vệ đề xuất dời lịch.' },
    ],
  },
  {
    id: 'up-03',
    directQuote: '"You copied my slide layout! Don\'t ever use my template without asking!"',
    contextVi: 'Tường thuật câu nói căng thẳng mà không cần lặp chữ "said angrily":',
    variants: [
      { verbLabel: 'accused ... of', formula: 'accuse + O + of + V-ing', reportedEn: 'He accused his colleague of copying his slide layout.', nuanceVi: 'Tóm gọn sắc thái buộc tội cực kỳ chuẩn học thuật.' },
      { verbLabel: 'warned ... against', formula: 'warn + O + against + V-ing', reportedEn: 'He warned him against using his template without asking.', nuanceVi: 'Cảnh báo không nên lặp lại hành vi đó.' },
      { verbLabel: 'complained that', formula: 'complain + that-clause', reportedEn: 'He complained that his colleague had copied his layout.', nuanceVi: 'Giọng kể trung lập hơn kiểu báo chí.' },
    ],
  },
];

export const REPORTED_SPEECH_QUIZ: readonly ReportedSpeechQuizItem[] = [
  {
    id: 'rsq-1',
    tag: 'Wh-Question Order',
    directPromptEn: 'She asked me: "Where do you live?"',
    options: [
      { id: 'a', label: 'She asked me where did I live.' },
      { id: 'b', label: 'She asked me where I lived.' },
      { id: 'c', label: 'She asked me where do I live?' },
    ],
    correctId: 'b',
    explanationVi: 'Câu hỏi gián tiếp bỏ "do/did", dùng trật tự trần thuật S + V và lùi thì → "where I lived."',
  },
  {
    id: 'rsq-2',
    tag: 'Bẫy Suggest',
    directPromptEn: 'Minh said: "Let\'s book the flights early."',
    options: [
      { id: 'a', label: 'Minh suggested us to book the flights early.' },
      { id: 'b', label: 'Minh suggested booking the flights early.' },
      { id: 'c', label: 'Minh suggested to book the flights early.' },
    ],
    correctId: 'b',
    explanationVi: 'Tuyệt đối không dùng "suggest + O + to-V" → chuẩn là "suggested booking".',
  },
  {
    id: 'rsq-3',
    tag: 'Time Shift',
    directPromptEn: 'David said: "I finished the report yesterday."',
    options: [
      { id: 'a', label: 'David said he had finished the report the day before.' },
      { id: 'b', label: 'David said he finishes the report yesterday.' },
      { id: 'c', label: 'David said he has finished the report tomorrow.' },
    ],
    correctId: 'a',
    explanationVi: 'Past Simple → Past Perfect ("had finished") và "yesterday" → "the day before".',
  },
  {
    id: 'rsq-4',
    tag: 'Reporting Verb + Prep',
    directPromptEn: 'Lan said: "I\'m sorry I missed your call."',
    options: [
      { id: 'a', label: 'Lan apologized to miss my call.' },
      { id: 'b', label: 'Lan apologized for missing my call.' },
      { id: 'c', label: 'Lan apologized me for missing my call.' },
    ],
    correctId: 'b',
    explanationVi: 'Cấu trúc chuẩn: "apologize (to someone) for + V-ing".',
  },
  {
    id: 'rsq-5',
    tag: 'Negative Command',
    directPromptEn: 'The doctor told him: "Don\'t skip breakfast."',
    options: [
      { id: 'a', label: 'The doctor told him don\'t skip breakfast.' },
      { id: 'b', label: 'The doctor told him not to skip breakfast.' },
      { id: 'c', label: 'The doctor told him not skipping breakfast.' },
    ],
    correctId: 'b',
    explanationVi: 'Mệnh lệnh phủ định dùng "told + O + not to-V".',
  },
  {
    id: 'rsq-6',
    tag: 'Yes/No Question',
    directPromptEn: 'The recruiter asked: "Have you worked with SQL?"',
    options: [
      { id: 'a', label: 'The recruiter asked if had I worked with SQL.' },
      { id: 'b', label: 'The recruiter asked whether I had worked with SQL.' },
      { id: 'c', label: 'The recruiter asked that I had worked with SQL.' },
    ],
    correctId: 'b',
    explanationVi: 'Câu hỏi Yes/No dùng "if / whether + S + V" (không đảo ngữ).',
  },
  {
    id: 'rsq-7',
    tag: 'Reporting Verb + Prep',
    directPromptEn: 'They said to Mai: "Congrats! You passed the IELTS exam!"',
    options: [
      { id: 'a', label: 'They congratulated Mai on passing the IELTS exam.' },
      { id: 'b', label: 'They congratulated Mai for to pass the IELTS exam.' },
      { id: 'c', label: 'They congratulated Mai passing the IELTS exam.' },
    ],
    correctId: 'a',
    explanationVi: 'Cấu trúc cố định: "congratulate someone ON + V-ing".',
  },
  {
    id: 'rsq-8',
    tag: 'Bẫy Explain',
    directPromptEn: 'She explained the new policy to our team.',
    options: [
      { id: 'a', label: 'She explained us that the policy had changed.' },
      { id: 'b', label: 'She explained to us that the policy had changed.' },
      { id: 'c', label: 'She explained us to change the policy.' },
    ],
    correctId: 'b',
    explanationVi: '"explain" KHÔNG nhận tân ngữ người trực tiếp — phải có "to": "explained to us that...".',
  },
  {
    id: 'rsq-9',
    tag: 'Modal Backshift',
    directPromptEn: 'He said: "I will email you the contract tomorrow."',
    options: [
      { id: 'a', label: 'He said he would email me the contract the next day.' },
      { id: 'b', label: 'He said he will email me the contract yesterday.' },
      { id: 'c', label: 'He said he would emailed me the contract tomorrow.' },
    ],
    correctId: 'a',
    explanationVi: '"will" → "would + V0" và "tomorrow" → "the next day".',
  },
  {
    id: 'rsq-10',
    tag: 'Universal Truth',
    directPromptEn: 'The teacher said: "The Earth orbits the Sun."',
    options: [
      { id: 'a', label: 'The teacher said that the Earth orbits the Sun.' },
      { id: 'b', label: 'The teacher said that the Earth had orbited the Sun.' },
      { id: 'c', label: 'The teacher said that the Earth would orbit the Sun.' },
    ],
    correctId: 'a',
    explanationVi: 'Chân lý khoa học luôn đúng → giữ nguyên Present Simple ("orbits").',
  },
  {
    id: 'rsq-11',
    tag: 'Reporting Verb + O + of',
    directPromptEn: 'The editor said to him: "You copied this paragraph!"',
    options: [
      { id: 'a', label: 'The editor accused him for copying that paragraph.' },
      { id: 'b', label: 'The editor accused him of copying that paragraph.' },
      { id: 'c', label: 'The editor accused him to copy that paragraph.' },
    ],
    correctId: 'b',
    explanationVi: '"accuse someone OF + V-ing" (buộc tội ai làm gì).',
  },
  {
    id: 'rsq-12',
    tag: 'Reporting Verb + to-V',
    directPromptEn: 'He said: "No, I will not lower the price."',
    options: [
      { id: 'a', label: 'He refused lowering the price.' },
      { id: 'b', label: 'He refused to lower the price.' },
      { id: 'c', label: 'He refused me to lower the price.' },
    ],
    correctId: 'b',
    explanationVi: '"refuse" luôn đi trực tiếp với "to-V" ("refused to lower").',
  },
];
